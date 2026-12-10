import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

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


function filters(query: Request['query']) {
    return {
        locsno: optionalInt(query.locsno, 'location'), depsno: optionalInt(query.depsno, 'department'),
        secsno: optionalInt(query.secsno, 'section'), aresno: optionalInt(query.aresno, 'area')
    };
}

function employeeConditions(filter: ReturnType<typeof filters>, params: unknown[]) {
    const conditions = ["e.empactflg = 'Y'"];
    for (const [column, value] of [['emplocsno', filter.locsno], ['empdepsno', filter.depsno], ['empsecsno', filter.secsno], ['emparesno', filter.aresno]] as const) {
        if (value !== null) {
            params.push(value);
            conditions.push(`e.${column} = $${params.length}`);
        }
    }
    return conditions;
}

const banks: Record<string, string> = {
    '7214': 'National Development Bank', '7135': 'Peoples Bank', '7719': 'National Savings Bank',
    '7056': 'Commercial Bank PLC', '7010': 'Bank of Ceylon', '7737': 'HDFC Bank',
    '7083': 'Hatton National Bank', '7287': 'Seylan Bank', '7278': 'Sampath Bank',
};
const hours = (minutes: number) => `${Math.floor(minutes / 60)}.${String(Math.floor(minutes % 60)).padStart(2, '0')}`;

export const NewPayslipController = {
    // Current payroll period and all four master filters.
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, departments, sections, areas, employees, period] = await Promise.all([
            //------------------------ SQL: Load locations
            pool.query('SELECT locsno, locnam FROM s_locmast ORDER BY locnam'),
            //------------------------ SQL: Load departments
            pool.query('SELECT depsno, depdes FROM p_depmast ORDER BY depdes'),
            //------------------------ SQL: Load sections
            pool.query('SELECT syssno, sysdes FROM p_sysmast WHERE sysrtp = 261 ORDER BY sysrno'),
            //------------------------ SQL: Load areas
            pool.query('SELECT syssno, sysdes FROM a_sysmast WHERE sysrtp = 202 ORDER BY sysrno'),
            //------------------------ SQL: Load active employees
            pool.query("SELECT empeno, empepfno, empnam FROM p_empmast WHERE empactflg = 'Y' ORDER BY empeno"),
            //------------------------ SQL: Load current payroll period
            pool.query("SELECT sysdes FROM p_sysmast WHERE sysrtp = 7 AND sysrno = '001' LIMIT 1"),
        ]);
        res.json({
            locations: locations.rows, departments: departments.rows, sections: sections.rows, areas: areas.rows,
            employees: employees.rows, defaultFrom: String(employees.rows[0]?.empeno ?? ''),
            defaultTo: String(employees.rows.at(-1)?.empeno ?? ''), period: period.rows[0]?.sysdes ?? null
        });
    },

    // Refresh the employee range whenever location, department, section, or area changes.
    async employees(req: Request, res: Response): Promise<void> {
        const params: unknown[] = [];
        const conditions = employeeConditions(filters(req.query), params);
        //------------------------ SQL: Fetch filtered active employees
        const result = await pool.query(`SELECT e.empeno, e.empepfno, e.empnam FROM p_empmast e WHERE ${conditions.join(' AND ')} ORDER BY e.empeno`, params);
        res.json({ employees: result.rows });
    },

    // Build current-month slips with the PHP Basic / B.R.A / Total Basic presentation.
    async printData(req: Request, res: Response): Promise<void> {
        const from = requiredInt(req.query.empsno1, 'From EMP #');
        const to = requiredInt(req.query.empsno2, 'To EMP #');
        if (from > to) {
            fail('From EMP # must not exceed To EMP #');
        }
        const noslp = slipsPerPage(req.query.noslp ?? '1');
        const selectedFilters = filters(req.query);
        //------------------------ SQL: Fetch current payroll period
        const periodResult = await pool.query("SELECT sysdes FROM p_sysmast WHERE sysrtp = 7 AND sysrno = '001' LIMIT 1");
        const payrollPeriod = String(periodResult.rows[0]?.sysdes ?? '');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(payrollPeriod)) {
            fail('A valid payroll period must be configured');
        }
        const year = Number(payrollPeriod.slice(0, 4)), month = Number(payrollPeriod.slice(5, 7));
        if (month < 1 || month > 12) {
            fail('A valid payroll period must be configured');
        }
        const params: unknown[] = [year, month, from, to];
        const conditions = employeeConditions(selectedFilters, params);
        conditions.push('e.empeno BETWEEN $3 AND $4');
        //------------------------ SQL: Fetch current-month payroll transactions and employee details
        const result = await pool.query(`SELECT e.empsno, e.empeno, e.empnam, e.empinital, e.empdesig,
                e.empepfno, e.empidno, e.empbnkcode, e.empbnkacno, e.empdepsno,
                l.locnam, d.depdes, t.trntyp, SUM(t.trnamt::numeric) AS trnamt,
                s.sysdes, w.workdays
            FROM p_trnmast t JOIN p_empmast e ON e.empsno = t.trnempsno
            LEFT JOIN s_locmast l ON l.locsno = e.emplocsno
            LEFT JOIN p_depmast d ON d.depsno = e.empdepsno
            LEFT JOIN p_sysmast s ON s.sysrno = t.trntyp AND s.sysrtp = 4
            LEFT JOIN LATERAL (SELECT workdays FROM a_wormast WHERE woryear = $1 AND LTRIM(TRIM(wormon), '0') = $2::integer::text
                AND worlocsno = e.emplocsno AND wordepsno = e.empdepsno LIMIT 1) w ON true
            WHERE ${conditions.join(' AND ')}
            GROUP BY e.empsno, e.empeno, e.empnam, e.empinital, e.empdesig, e.empepfno, e.empidno,
                e.empbnkcode, e.empbnkacno, e.empdepsno, l.locnam, d.depdes, t.trntyp, s.sysdes, w.workdays
            ORDER BY e.empeno, t.trntyp`, params);
        const employees = new Map<number, typeof result.rows>();
        for (const row of result.rows) {
            const id = Number(row.empsno);
            if (!employees.has(id)) {
                employees.set(id, []);
            }
            employees.get(id)!.push(row);
        }
        const slips = [...employees.values()].map((rows, index) => {
            const emp = rows[0];
            const values = new Map(rows.map(row => [String(row.trntyp).trim(), Number(row.trnamt)]));
            const amount = (code: string) => values.get(code) ?? 0;
            const sections: Array<{ category: string; items: Array<{ trntyp: string; sysdes: string; trnamt: number; hideAmount?: boolean }>; total: number | null }> = [];
            const increments = amount('016');
            let displayedBasic = 0;
            const bra = Math.max(0, amount('002'));
            for (const row of rows) {
                const code = String(row.trntyp).trim();
                let value = Number(row.trnamt);
                if (!row.sysdes || value <= 0 || code === '016' || (code === '018' && [29, 37].includes(Number(emp.empdepsno))) || !((code >= '001' && code <= '089') || ['090', '091', '092'].includes(code))) {
                    continue;
                }
                const category = code <= '050' ? 'EARNINGS' : code <= '089' ? 'DEDUCTIONS' : 'OTHERS';
                let section = sections.find(item => item.category === category);
                if (!section) {
                    section = { category, items: [], total: category === 'OTHERS' ? null : 0 };
                    sections.push(section);
                }
                let budget = 0;
                if (code === '001') {
                    value += increments;
                    if (Number(emp.empdepsno) === 29) {
                        // Preserve the PHP department-29 budgetary split, including its second increment addition.
                        const days = Number(emp.workdays ?? 0) - amount('112');
                        value += increments;
                        budget = Math.min(days * 40, 1000);
                        value -= budget;
                    }
                }
                if (code === '001') {
                    displayedBasic = value;
                }
                let label = code === '002' ? 'B.R.A' : String(row.sysdes || code);
                if (code === '005') {
                    label += ` (${hours(amount('110'))} hrs)`;
                }
                if (code === '006') {
                    label += ` (${hours(amount('111'))} hrs)`;
                }
                if (code === '045') {
                    label += ` (${amount('444')} hrs)`;
                }
                if (code === '054') {
                    label += ` (${amount('112')})`;
                }
                if (code === '063') {
                    label += ` (${amount('115')} min)`;
                }
                section.items.push({ trntyp: code, sysdes: label, trnamt: value, hideAmount: code === '045' });
                if (section.total !== null && code !== '045') {
                    section.total += value;
                }
                if (Number(emp.empdepsno) === 29 && code === '001') {
                    section.items.push({ trntyp: 'budget', sysdes: 'BUDGETARY REF.', trnamt: budget });
                    section.total! += budget;
                }
                // Presentation subtotal only; do not count Total Basic twice in earnings.
                if ((code === '001' && bra === 0) || (code === '002' && bra > 0)) {
                    section.items.push({ trntyp: 'totalbasic', sysdes: 'Total Basic', trnamt: Math.round((displayedBasic + bra) * 100) / 100 });
                }
            }
            for (const section of sections) {
                if (section.total !== null) {
                    section.total = Math.round((section.total + Number.EPSILON) * 100) / 100;
                }
            }
            const epf = Number(emp.empepfno ?? 0);
            return {
                slipNo: index + 1, empeno: Number(emp.empeno), empnam: `${emp.empinital ?? ''}${emp.empnam ?? ''}`,
                locnam: emp.locnam ?? '', depdes: emp.depdes ?? '', empdesig: emp.empdesig ?? '',
                empepfno: epf > 9000 && epf < 9999 ? epf - 9000 : epf, empidno: emp.empidno ?? '',
                bank: banks[String(emp.empbnkcode)] ?? String(emp.empbnkcode ?? ''), account: emp.empbnkacno ?? '',
                epfGross: (amount('051') + amount('094')) * 5, companyEtf: amount('093'), companyEpf: amount('094'),
                isTempDept: [29, 37].includes(Number(emp.empdepsno)), persal: amount('301'), sections
            };
        });
        res.json({ period: payrollPeriod, noslp, slips });
    },

    //------------------------ Map validation errors to HTTP responses
    handleError(error: unknown, _req: Request, res: Response, next: NextFunction): void {
        const e = error as { status?: number; message?: string };
        if (e.status === 400) {
            res.status(400).json({ message: e.message });
            return;
        }
        next(error);
    },
};
