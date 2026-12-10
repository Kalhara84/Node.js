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

export const ANiginqController = {
    //------------------------ Load Area, Active Employees & PHP default date range ('2024-10-01'..'2024-10-31')
    async options(_req: Request, res: Response): Promise<void> {
        const [areas, employees] = await Promise.all([
            pool.query(
                `SELECT syssno, sysdes
                 FROM a_sysmast
                 WHERE sysrtp = 202
                 ORDER BY sysrno`
            ),
            pool.query(
                `SELECT empsno, empeno, empmapcode, empnam
                 FROM p_empmast
                 WHERE empactflg = 'Y'
                 ORDER BY empeno ASC`
            ),
        ]);

        // Match PHP default date range ($te_frddt = '01/10/2024', $te_toddt = '31/10/2024')
        res.json({
            areas: areas.rows,
            employees: employees.rows,
            defaultFrddt: '2024-10-01',
            defaultToddt: '2024-10-31',
        });
    },

    //------------------------ CHECK : Query night attendance records (a_nigtran) for active employees
    async check(req: Request, res: Response): Promise<void> {
        const teFrddty = requiredDate(req.query.frddt, 'From Date');
        const teToddty = requiredDate(req.query.toddt, 'To Date');

        if (teFrddty > teToddty) {
            fail('Date.. invalid range ..!');
        }

        const teAresno = optionalId(req.query.aresno, 'Area');
        const teEmpsno = optionalId(req.query.empsno, 'Employee');

        const params: unknown[] = [teFrddty, teToddty];
        let strSql = '';

        if (teAresno !== null) {
            params.push(teAresno);
            strSql += ` AND e.emparesno = $${params.length}`;
        }

        if (teEmpsno !== null) {
            params.push(teEmpsno);
            strSql += ` AND e.empsno = $${params.length}`;
        }

        const sqlNig = `
            SELECT
                n.nigsno,
                n.nigempsno,
                e.empeno,
                e.empepfno,
                e.empmapcode,
                n.nigddt::text AS nigddt,
                n.nigcoun,
                n.nigtrfpay
            FROM a_nigtran n
            LEFT JOIN p_empmast e ON n.nigempsno = e.empsno
            WHERE n.nigddt >= $1::date
              AND n.nigddt <= $2::date
              ${strSql}
              AND e.empactflg = 'Y'
            ORDER BY e.empepfno, n.nigddt
        `;

        //------------------------ SQL: Query night records from a_nigtran joined with p_empmast
        const resultNig = await pool.query(sqlNig, params);

        res.json({
            rows: resultNig.rows,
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
