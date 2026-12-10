import type { NextFunction, Request, Response } from 'express';
import type { PoolClient } from 'pg';
import { pool } from './db';
import { fail } from './errors';

function filters(input: Record<string, unknown>): Array<number | null> {
    const keys = ['locsno', 'depsno', 'secsno', 'aresno'];
    const selected: Array<number | null> = [];

    for (let index = 0; index < keys.length; index += 1) {
        const key = keys[index];
        const raw = String(input[key] ?? '').trim();
        if (!raw) {
            selected.push(null);
        }
        else {
            const n = Number(raw);
            if (!/^\d+$/.test(raw) || !Number.isSafeInteger(n) || n < 1 || n > 2147483647) {
                fail(`Invalid ${key}`);
            }
            selected.push(n);
        }
    }

    return selected;
}

async function period(db: Pick<PoolClient, 'query'>): Promise<string> {
    //------------------------ SQL: Fetch configured payroll period start date
    const result = await db.query("SELECT sysdes FROM p_sysmast WHERE sysrtp = 7 AND sysrno = '001' LIMIT 1");
    const value = String(result.rows[0]?.sysdes ?? '').trim();
    const date = new Date(`${value}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        fail('Configure a valid payroll period in System Master first');
    }
    return value;
}

async function preview(db: Pick<PoolClient, 'query'>, start: string, selected: Array<number | null>) {
    //------------------------ SQL: Aggregate untransferred night attendance counts and amounts
    const result = await db.query(`
        SELECT e.empsno, e.empepfno, e.empnam, l.locnam, d.depdes,
               SUM(n.nigcoun)::integer AS nigcoun,
               CASE WHEN SUM(n.nigcoun) >= 10 THEN 1500
                    WHEN SUM(n.nigcoun) >= 7 THEN 1000 ELSE 0 END AS amount
        FROM a_nigtran n JOIN p_empmast e ON e.empsno = n.nigempsno
        LEFT JOIN s_locmast l ON l.locsno = e.emplocsno
        LEFT JOIN p_depmast d ON d.depsno = e.empdepsno
        WHERE n.nigddt >= $1::date
          AND n.nigddt < date_trunc('month', $1::date) + INTERVAL '1 month'
          AND e.empactflg = 'Y' AND n.nigcoun > 0
          AND UPPER(TRIM(COALESCE(n.nigtrfpay, ''))) <> 'Y'
          AND ($2::integer IS NULL OR e.emplocsno = $2)
          AND ($3::integer IS NULL OR e.empdepsno = $3)
          AND ($4::integer IS NULL OR e.empsecsno = $4)
          AND ($5::integer IS NULL OR e.emparesno = $5)
        GROUP BY e.empsno, e.empepfno, e.empnam, l.locnam, d.depdes, e.empdepsno
        ORDER BY e.empepfno, e.empdepsno, e.empsno`, [start, ...selected]);
    return result.rows;
}

export const ATransfnigattController = {
    //------------------------ Load Transfer Options
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, departments, sections, areas, start] = await Promise.all([
            //------------------------ SQL: Fetch distinct employee locations
            pool.query(`SELECT DISTINCT l.locsno, l.locnam FROM p_empmast e
                        JOIN s_locmast l ON l.locsno = e.emplocsno ORDER BY l.locnam`),
            //------------------------ SQL: Fetch all departments
            pool.query('SELECT depsno, depdes FROM p_depmast ORDER BY depdes'),
            //------------------------ SQL: Fetch all sections
            pool.query('SELECT syssno, sysdes FROM p_sysmast WHERE sysrtp = 261 ORDER BY sysrno'),
            //------------------------ SQL: Fetch all areas
            pool.query('SELECT syssno, sysdes FROM a_sysmast WHERE sysrtp = 202 ORDER BY sysrno'),
            period(pool),
        ]);
        res.json({ locations: locations.rows, departments: departments.rows, sections: sections.rows, areas: areas.rows, period: start });
    },

    //------------------------ Preview Untransferred Night Attendance
    async check(req: Request, res: Response): Promise<void> {
        const selected = filters(req.query);
        const start = await period(pool);
        res.json({ period: start, rows: await preview(pool, start, selected) });
    },

    //------------------------ Transfer Night Attendance to Payroll
    async save(req: Request, res: Response): Promise<void> {
        const rights = res.locals.access?.a_transfnigatt;
        if (!rights?.add && !rights?.amend) {
            res.status(403).json({ message: 'You do not have permission to transfer night attendance' });
            return;
        }
        const selected = filters(req.body ?? {});
        const client = await pool.connect();
        try {
            //------------------------ SQL: Begin transaction
            await client.query('BEGIN');
            // Serialize transfers and attendance edits so the preview and flags stay consistent.
            await client.query('LOCK TABLE a_nigtran IN SHARE ROW EXCLUSIVE MODE');
            const start = await period(client);
            if (req.body?.period !== start) {
                fail('Payroll period changed. Reload and CHECK again');
            }
            const rows = await preview(client, start, selected);
            for (let index = 0; index < rows.length; index += 1) {
                const row = rows[index];
                //------------------------ SQL: Remove existing night attendance payroll transaction
                await client.query("DELETE FROM p_trnmast WHERE trnempsno = $1 AND trntyp = '010'", [row.empsno]);
                //------------------------ SQL: Insert night attendance payroll transaction
                await client.query(`INSERT INTO p_trnmast
                    (trnempsno, trntyp, trnamt, trnucdnew, trnentddt, trnenttime)
                    VALUES ($1, '010', $2, $3, CURRENT_DATE, LOCALTIME)`, [row.empsno, row.amount, req.user!.usr]);
                //------------------------ SQL: Mark night attendance records as transferred
                await client.query(`UPDATE a_nigtran SET nigtrfpay = 'Y'
                    WHERE nigempsno = $1 AND nigddt >= $2::date
                      AND nigddt < date_trunc('month', $2::date) + INTERVAL '1 month'`, [row.empsno, start]);
            }
            //------------------------ SQL: Commit transaction
            await client.query('COMMIT');
            let message = 'No untransferred records found';
            if (rows.length > 0) {
                message = `${rows.length} employee(s) transferred to payroll`;
            }
            res.json({ transferred: rows.length, message: message });
        }
        catch (error) {
            //------------------------ SQL: Rollback transaction
            await client.query('ROLLBACK');
            throw error;
        }
        finally {
            client.release();
        }
    },

    //------------------------ Map Validation Errors
    handleError(error: unknown, _req: Request, res: Response, next: NextFunction): void {
        const e = error as { status?: number; message?: string };
        if (e.status === 400) {
            res.status(400).json({ message: e.message });
            return;
        }
        next(error);
    },
};
