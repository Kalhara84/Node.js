import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

export interface SlipItem {
    trntyp: string;
    sysdes: string;
    trnamt: number;
}

export interface SlipSection {
    category: 'EARNINGS' | 'DEDUCTIONS' | 'OTHERS';
    items: SlipItem[];
    total: number | null;
}

export interface PaySlipRecord {
    slipNo: number;
    empsno: number;
    empeno: number;
    empnam: string;
    locnam: string;
    depdes: string;
    empepfno: number | null;
    empidno: string;
    workdays: number | string;
    nopdays: number;
    otText: string;
    latemin: number;
    gratuity: number | null;
    basicLine: string;
    isTempDept: boolean;
    persal: number;
    sections: SlipSection[];
}

// Validate required positive integer
function requiredInt(value: unknown, label: string): number {
    const raw = String(value ?? '').trim();
    if (!raw || !/^\d+$/.test(raw)) {
        fail(`Invalid ${label}`);
    }
    const n = Number(raw);
    if (!Number.isSafeInteger(n) || n < 1 || n > 2147483647) {
        fail(`Invalid ${label}`);
    }
    return n;
}

// Validate optional positive integer
function optionalInt(value: unknown, label: string): number | null {
    const raw = String(value ?? '').trim();
    if (!raw) {
        return null;
    }
    return requiredInt(raw, label);
}

// Validate slips-per-page count (1..4)
function slipsPerPage(value: unknown): number {
    const raw = String(value ?? '4').trim();
    if (!/^\d+$/.test(raw)) {
        fail('Slips Per Page must be between 1 and 4');
    }
    const n = Number(raw);
    if (n < 1 || n > 4) {
        fail('Slips Per Page must be between 1 and 4');
    }
    return n;
}

function categoryFor(trntyp: string): SlipSection['category'] {
    if (trntyp >= '001' && trntyp <= '050') {
        return 'EARNINGS';
    }
    if (trntyp >= '051' && trntyp <= '089') {
        return 'DEDUCTIONS';
    }
    return 'OTHERS';
}

function isSlipType(trntyp: string): boolean {
    return (trntyp >= '001' && trntyp <= '089')
        || ['090', '091', '092', '093', '094'].includes(trntyp);
}

export const PPayslipnewController = {
    // Load filter options, active employee range, and payroll period
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, departments, sections, employees, period] = await Promise.all([
            //------------------------ SQL: Fetch distinct employee locations
            pool.query(
                `SELECT DISTINCT l.locsno, l.locnam
                 FROM p_empmast e
                 LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
                 WHERE l.locsno IS NOT NULL
                 ORDER BY l.locnam`
            ),
            //------------------------ SQL: Fetch distinct employee departments
            pool.query(
                `SELECT DISTINCT d.depsno, d.depdes
                 FROM p_empmast e
                 LEFT JOIN p_depmast d ON e.empdepsno = d.depsno
                 WHERE d.depsno IS NOT NULL
                 ORDER BY d.depdes`
            ),
            //------------------------ SQL: Fetch section options
            pool.query(
                `SELECT syssno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 261
                 ORDER BY sysrno`
            ),
            //------------------------ SQL: Fetch active employees
            pool.query(
                `SELECT empeno, empepfno, empnam
                 FROM p_empmast
                 WHERE empactflg = 'Y'
                 ORDER BY empeno ASC`
            ),
            //------------------------ SQL: Fetch current payroll period
            pool.query(
                `SELECT sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 7 AND sysrno = '001'
                 LIMIT 1`
            ),
        ]);

        const empList = employees.rows;
        res.json({
            locations: locations.rows,
            departments: departments.rows,
            sections: sections.rows,
            employees: empList,
            defaultFrom: empList[0]?.empeno ? String(empList[0].empeno) : '',
            defaultTo: empList.length > 0 ? String(empList[empList.length - 1].empeno) : '',
            period: period.rows[0]?.sysdes ?? null,
        });
    },

    // Load active employees filtered by optional location, department, and section
    async employees(req: Request, res: Response): Promise<void> {
        const locsno = optionalInt(req.query.locsno, 'location');
        const depsno = optionalInt(req.query.depsno, 'department');
        const secsno = optionalInt(req.query.secsno, 'section');

        const conditions = ["empactflg = 'Y'"];
        const params: unknown[] = [];

        if (locsno !== null) {
            params.push(locsno);
            conditions.push(`emplocsno = $${params.length}`);
        }
        if (depsno !== null) {
            params.push(depsno);
            conditions.push(`empdepsno = $${params.length}`);
        }
        if (secsno !== null) {
            params.push(secsno);
            conditions.push(`empsecsno = $${params.length}`);
        }

        //------------------------ SQL: Fetch filtered active employees
        const result = await pool.query(
            `SELECT empeno, empepfno, empnam
             FROM p_empmast
             WHERE ${conditions.join(' AND ')}
             ORDER BY empeno ASC`,
            params
        );

        res.json({ employees: result.rows });
    },

    // Build pay slip records for the requested employee range and filters
    async printData(req: Request, res: Response): Promise<void> {
        const empsno1 = requiredInt(req.query.empsno1, 'From EMP #');
        const empsno2 = requiredInt(req.query.empsno2, 'To EMP #');
        const noslp = slipsPerPage(req.query.noslp);
        const locsno = optionalInt(req.query.locsno, 'location');
        const depsno = optionalInt(req.query.depsno, 'department');
        const secsno = optionalInt(req.query.secsno, 'section');

        //------------------------ SQL: Fetch current payroll period
        const periodRes = await pool.query(
            `SELECT sysdes FROM p_sysmast WHERE sysrtp = 7 AND sysrno = '001' LIMIT 1`
        );
        const period: string | null = periodRes.rows[0]?.sysdes ?? null;
        const periodParts = period ? period.split('-') : [];
        const worYear = periodParts[0] ? Number(periodParts[0]) : null;
        const worMon = periodParts[1] ? periodParts[1].padStart(2, '0') : null;

        const conditions = ['e.empeno >= $1', 'e.empeno <= $2', "e.empactflg = 'Y'"];
        const params: unknown[] = [empsno1, empsno2];

        if (locsno !== null) {
            params.push(locsno);
            conditions.push(`e.emplocsno = $${params.length}`);
        }
        if (depsno !== null) {
            params.push(depsno);
            conditions.push(`e.empdepsno = $${params.length}`);
        }
        if (secsno !== null) {
            params.push(secsno);
            conditions.push(`e.empsecsno = $${params.length}`);
        }

        //------------------------ SQL: Fetch employees in range with department and location details
        const empRes = await pool.query(
            `SELECT e.empsno, e.empeno, e.empnam, d.depdes, e.empinital, l.locnam,
                    e.empidno, e.empepfno, e.emplocsno, e.empdepsno,
                    e.empbasisno, e.empsal, to_char(e.empjoin, 'YYYY-MM-DD') AS empjoin
             FROM p_empmast e
             LEFT JOIN p_depmast d ON e.empdepsno = d.depsno
             LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
             WHERE ${conditions.join(' AND ')}
             ORDER BY e.empeno ASC`,
            params
        );

        const slips: PaySlipRecord[] = [];
        let slipNo = 0;

        for (const emp of empRes.rows) {
            slipNo += 1;
            const empsno = Number(emp.empsno);

            const [trnRes, ptrRes, worRes] = await Promise.all([
                //------------------------ SQL: Fetch employee payroll transactions with descriptions
                pool.query(
                    `SELECT t.trntyp, t.trnamt, s.sysdes
                     FROM p_trnmast t
                     LEFT JOIN p_sysmast s ON t.trntyp = s.sysrno AND s.sysrtp = 4
                     WHERE t.trnempsno = $1
                     ORDER BY t.trntyp ASC`,
                    [empsno]
                ),
                emp.empbasisno === 228 || emp.empbasisno === 229
                    ?
                    //------------------------ SQL: Sum permanent allowances for gratuity calculation
                    pool.query(
                        `SELECT COALESCE(SUM(ptramt), 0) AS totallow
                           FROM p_ptrmast
                           WHERE ptrempsno = $1 AND ptrtyp IN ('002', '016')`,
                        [empsno]
                    )
                    : Promise.resolve({ rows: [{ totallow: 0 }] }),
                worYear && worMon
                    ?
                    //------------------------ SQL: Fetch working days for payroll month, location, and department
                    pool.query(
                        `SELECT workdays
                           FROM a_wormast
                           WHERE woryear = $1 AND wormon = $2 AND worlocsno = $3 AND wordepsno = $4
                           LIMIT 1`,
                        [worYear, worMon, emp.emplocsno ?? 0, emp.empdepsno ?? 0]
                    )
                    : Promise.resolve({ rows: [] }),
            ]);

            const seekMap = new Map<string, number>();
            for (const row of trnRes.rows) {
                seekMap.set(String(row.trntyp).trim(), Number(row.trnamt ?? 0));
            }

            const ot1 = seekMap.get('110') ?? 0;
            const ot2 = seekMap.get('111') ?? 0;
            const totOtMin = ot1 + ot2;
            let otText = '0';
            if (totOtMin > 0) {
                const hh = Math.floor(totOtMin / 60);
                const mm = String(Math.floor(totOtMin % 60)).padStart(2, '0');
                otText = `${hh}.${mm}`;
            }

            const nopdays = seekMap.get('112') ?? 0;
            const latemin = seekMap.get('115') ?? 0;
            const persal = seekMap.get('301') ?? 0;

            const amt001 = seekMap.get('001') ?? 0;
            const amt002 = seekMap.get('002') ?? 0;
            const amt016 = seekMap.get('016') ?? 0;

            let basicLine = '';
            if (amt001 > 0) {
                basicLine += `Basic:${Math.round(amt001).toLocaleString('en-US')} `;
            }
            if (amt002 > 0) {
                basicLine += `Bud.Alw:${Math.round(amt002).toLocaleString('en-US')} `;
            }

            let gratuity: number | null = null;
            if ((emp.empbasisno === 228 || emp.empbasisno === 229) && emp.empjoin && period) {
                const totAllow = Number(ptrRes.rows[0]?.totallow ?? 0);
                const basicSal = Number(emp.empsal ?? 0) + totAllow;
                const d1 = new Date(`${emp.empjoin}T00:00:00Z`).getTime();
                const d2 = new Date(`${period}T00:00:00Z`).getTime();
                if (!Number.isNaN(d1) && !Number.isNaN(d2)) {
                    const years = Math.floor(Math.abs(d2 - d1) / (365 * 24 * 60 * 60 * 1000));
                    if (years >= 5) {
                        gratuity = Math.round(((basicSal / 2) * years) * 100) / 100;
                    }
                }
            }

            const isTempDept = emp.empdepsno === 37 || emp.empdepsno === 29;
            const sections: SlipSection[] = [];
            let currentSection: SlipSection | null = null;

            for (const row of trnRes.rows) {
                const trntyp = String(row.trntyp ?? '').trim();
                let trnamt = Number(row.trnamt ?? 0);
                if (trnamt <= 0 || trntyp === '002' || trntyp === '016' || !row.sysdes) {
                    continue;
                }
                if (!isSlipType(trntyp)) {
                    continue;
                }
                if (isTempDept && trntyp === '016') {
                    continue;
                }

                if (trntyp === '001') {
                    trnamt += amt002 + amt016;
                }

                const category = categoryFor(trntyp);
                if (!currentSection || currentSection.category !== category) {
                    currentSection = {
                        category,
                        items: [],
                        total: category === 'OTHERS' ? null : 0,
                    };
                    sections.push(currentSection);
                }

                currentSection.items.push({
                    trntyp,
                    sysdes: String(row.sysdes),
                    trnamt,
                });

                if (trntyp >= '001' && trntyp <= '089' && currentSection.total !== null) {
                    currentSection.total += trnamt;
                }
            }

            slips.push({
                slipNo,
                empsno,
                empeno: Number(emp.empeno),
                empnam: `${emp.empinital ?? ''}${emp.empnam ?? ''}`,
                locnam: String(emp.locnam ?? ''),
                depdes: String(emp.depdes ?? ''),
                empepfno: emp.empepfno !== null ? Number(emp.empepfno) : null,
                empidno: String(emp.empidno ?? ''),
                workdays: worRes.rows[0]?.workdays ?? '',
                nopdays,
                otText,
                latemin,
                gratuity,
                basicLine: basicLine.trim(),
                isTempDept,
                persal,
                sections,
            });
        }

        res.json({
            period,
            noslp,
            slips,
        });
    },

    // Map validation errors to HTTP 400
    handleError(error: unknown, _req: Request, res: Response, next: NextFunction): void {
        const e = error as { status?: number; message?: string };
        if (e.status === 400) {
            res.status(400).json({ message: e.message });
            return;
        }
        next(error);
    },
};
