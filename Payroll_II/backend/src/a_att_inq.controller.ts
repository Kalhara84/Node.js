import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

// Validate and parse a positive integer ID
function requiredId(value: unknown, label: string): number {
    let raw = '';
    if (typeof value === 'string') {
        raw = value.trim();
    } else if (typeof value === 'number') {
        raw = String(value).trim();
    } else {
        raw = String(value ?? '').trim();
    }

    if (!raw || !/^\d+$/.test(raw)) {
        fail(`Invalid ${label}`);
    }

    const n = Number(raw);
    if (!Number.isSafeInteger(n) || n < 1 || n > 2147483647) {
        fail(`Invalid ${label}`);
    }

    return n;
}

// Validate optional positive integer ID
function optionalId(value: unknown, label: string): number | null {
    if (value === undefined || value === null) {
        return null;
    }

    const raw = String(value).trim();
    if (raw === '') {
        return null;
    }

    return requiredId(raw, label);
}

// Validate YYYY-MM-DD date string
function requiredDate(value: unknown, label: string): string {
    const raw = String(value ?? '').trim();
    if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        fail(`Invalid ${label}`);
    }

    const d = new Date(`${raw}T00:00:00Z`);
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== raw) {
        fail(`Invalid ${label}`);
    }

    return raw;
}

// Add N days to a YYYY-MM-DD string
function addDays(ymd: string, days: number): string {
    const d = new Date(`${ymd}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
}

export const AAttInqController = {
    //------------------------ Load filter dropdown options (Com, Dep, Sec, Are, Active Employees)
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, departments, sections, areas, employees] = await Promise.all([
            pool.query(
                `SELECT DISTINCT l.locsno, l.locnam
                 FROM p_empmast e
                 LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
                 WHERE l.locsno IS NOT NULL
                 ORDER BY l.locnam`
            ),
            pool.query(
                `SELECT DISTINCT d.depsno, d.depdes
                 FROM p_empmast e
                 LEFT JOIN p_depmast d ON e.empdepsno = d.depsno
                 WHERE d.depsno IS NOT NULL
                 ORDER BY d.depdes`
            ),
            pool.query(
                `SELECT syssno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 261
                 ORDER BY sysrno`
            ),
            pool.query(
                `SELECT syssno, sysdes
                 FROM a_sysmast
                 WHERE sysrtp = 202
                 ORDER BY sysrno`
            ),
            pool.query(
                `SELECT e.empeno, e.empepfno, e.empnam, l.locnam
                 FROM p_empmast e
                 LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
                 WHERE e.empactflg = 'Y'
                 ORDER BY e.emplocsno ASC NULLS LAST, e.empeno ASC`
            ),
        ]);

        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const firstOfMonth = `${year}-${month}-01`;

        res.json({
            locations: locations.rows,
            departments: departments.rows,
            sections: sections.rows,
            areas: areas.rows,
            employees: employees.rows,
            defaultFrddt: firstOfMonth,
            defaultToddt: firstOfMonth,
        });
    },

    //------------------------ CHECK : Query raw attendance punches (a_atttran) by date range & employee filters
    async check(req: Request, res: Response): Promise<void> {
        const teFrddty = requiredDate(req.query.frddt, 'Fr Date');
        const teToddtY = requiredDate(req.query.toddt, 'To Date');

        if (teFrddty > teToddtY) {
            fail('Date.. invalid range ..!');
        }

        const teLonlocsno = optionalId(req.query.locsno, 'Com');
        const teDepsno = optionalId(req.query.depsno, 'Department');
        const teSecsno = optionalId(req.query.secsno, 'Section');
        const teAresno = optionalId(req.query.aresno, 'Area');
        const teEmpeno = optionalId(req.query.empeno, 'Employee');

        const conditions = ["empactflg = 'Y'"];
        const params: unknown[] = [];

        if (teLonlocsno !== null) {
            params.push(teLonlocsno);
            conditions.push(`emplocsno = $${params.length}`);
        }

        if (teEmpeno !== null) {
            params.push(teEmpeno);
            conditions.push(`empeno = $${params.length}`);
        }

        if (teDepsno !== null) {
            params.push(teDepsno);
            conditions.push(`empdepsno = $${params.length}`);
        }

        if (teSecsno !== null) {
            params.push(teSecsno);
            conditions.push(`empsecsno = $${params.length}`);
        }

        if (teAresno !== null) {
            params.push(teAresno);
            conditions.push(`emparesno = $${params.length}`);
        }

        const sqlEmp = `
            SELECT empsno, empeno, empnam, empmapcode, empepfno, empinital
            FROM p_empmast
            WHERE ${conditions.join(' AND ')}
            ORDER BY empmapcode
        `;

        //------------------------ Seek active employees matching filters (p_empmast)
        const resultEmp = await pool.query(sqlEmp, params);

        const diffMs = new Date(`${teToddtY}T00:00:00Z`).getTime() - new Date(`${teFrddty}T00:00:00Z`).getTime();
        const teDifdate = Math.floor(diffMs / 86400000);

        //------------------------ Fetch raw attendance punches in date range (a_atttran)
        const tranRes = await pool.query(
            `SELECT
                attsno,
                attcrdno,
                attmacsno,
                attddt::text AS attddt,
                to_char(atttime, 'HH24:MI') AS atttime,
                attdelflg,
                atttrfflg
             FROM a_atttran
             WHERE attddt >= $1::date AND attddt <= $2::date
             ORDER BY attddt, attmacsno`,
            [teFrddty, teToddtY]
        );

        const tranMap = new Map<string, Array<{
            attsno: number;
            attcrdno: number;
            attmacsno: string;
            atttime: string;
            attdelflg: string;
            atttrfflg: string;
        }>>();

        for (let i = 0; i < tranRes.rows.length; i++) {
            const tr = tranRes.rows[i];
            const key = `${tr.attcrdno}|${tr.attddt}`;
            let list = tranMap.get(key);
            if (!list) {
                list = [];
                tranMap.set(key, list);
            }
            list.push({
                attsno: Number(tr.attsno),
                attcrdno: Number(tr.attcrdno),
                attmacsno: String(tr.attmacsno ?? ''),
                atttime: String(tr.atttime ?? '').slice(0, 5),
                attdelflg: String(tr.attdelflg ?? ''),
                atttrfflg: String(tr.atttrfflg ?? ''),
            });
        }

        const outputRows: Array<{
            epfno: number | null;
            attcrdno: number;
            empnam: string;
            attddt: string;
            attmacsno: string;
            atttime: string;
            atttrfflg: string;
            attsno: number;
        }> = [];

        let empIdx = 0;
        while (empIdx < resultEmp.rows.length) {
            const fieldsEmp = resultEmp.rows[empIdx];
            const teEmpmapcode = fieldsEmp.empmapcode;
            const teEmpepfno = fieldsEmp.empepfno !== null ? Number(fieldsEmp.empepfno) : null;
            const teEmpnam = `${String(fieldsEmp.empinital ?? '')}${String(fieldsEmp.empnam ?? '')}`;

            let x = 0;
            while (x <= teDifdate) {
                const teCurddty = addDays(teFrddty, x);
                const key = `${teEmpmapcode}|${teCurddty}`;
                const punches = tranMap.get(key);

                if (punches && punches.length > 0) {
                    let teAtttimex = '';
                    let pIdx = 0;
                    while (pIdx < punches.length) {
                        const fieldsChk2 = punches[pIdx];
                        teAtttimex += `${fieldsChk2.atttime} `;

                        outputRows.push({
                            epfno: teEmpepfno,
                            attcrdno: fieldsChk2.attcrdno,
                            empnam: teEmpnam,
                            attddt: teCurddty,
                            attmacsno: fieldsChk2.attmacsno,
                            atttime: teAtttimex.trimEnd(),
                            atttrfflg: fieldsChk2.atttrfflg,
                            attsno: fieldsChk2.attsno,
                        });

                        pIdx += 1;
                    }
                }

                x += 1;
            }

            empIdx += 1;
        }

        res.json({
            rows: outputRows,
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
