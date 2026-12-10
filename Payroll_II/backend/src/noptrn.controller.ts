import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

const ALLOWED_TYPES = [
    '007', '008', '009', '010', '011', '012', '013', '014', '015', '016',
    '017', '018', '019', '020', '056', '060', '062', '063', '064', '066',
    '065', '070', '110', '111', '112', '055', '115', '444', '045',
];

// Validate and parse a positive integer ID
function optionalId(value: unknown, label: string): number | null {
    if (value === undefined || value === null || String(value).trim() === '') {
        return null;
    }

    if (!['string', 'number'].includes(typeof value) || !/^\d+$/.test(String(value))) {
        fail(`Invalid ${label}`);
    }

    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 1 || n > 2147483647) {
        fail(`Invalid ${label}`);
    }

    return n;
}

// Validate transaction type code
function trnType(value: unknown): string {
    if (typeof value !== 'string' || !value.trim()) {
        fail('Transaction type is required');
    }
    return value.trim();
}

// Parse transaction amount (commas allowed, empty string treated as 0)
function parseAmount(value: unknown): number {
    if (value === undefined || value === null || String(value).trim() === '') {
        return 0;
    }

    const cleaned = String(value).replace(/,/g, '').trim();
    const num = Number(cleaned);
    if (!Number.isFinite(num) || num < 0 || num > 9999999999.99) {
        fail('Amount must be between 0 and 9999999999.99');
    }

    return num;
}

export const NoptrnController = {
    // Load dropdown options for Type, Location, Department, Section, Area and Payroll period
    async options(_req: Request, res: Response): Promise<void> {
        const [types, locations, departments, sections, areas, period] = await Promise.all([
            //------------------------ SQL: Load allowed transaction types
            pool.query(
                `SELECT sysrno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 4 AND sysrno = ANY($1::text[])
                 ORDER BY sysdes`,
                [ALLOWED_TYPES]
            ),
            //------------------------ SQL: Load distinct employee locations
            pool.query(
                `SELECT DISTINCT l.locsno, l.locnam
                 FROM p_empmast e
                 LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
                 WHERE l.locsno IS NOT NULL
                 ORDER BY l.locnam`
            ),
            //------------------------ SQL: Load distinct employee departments
            pool.query(
                `SELECT DISTINCT d.depsno, d.depdes
                 FROM p_empmast e
                 LEFT JOIN p_depmast d ON e.empdepsno = d.depsno
                 WHERE d.depsno IS NOT NULL
                 ORDER BY d.depdes`
            ),
            //------------------------ SQL: Load sections
            pool.query(
                `SELECT syssno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 261
                 ORDER BY sysrno`
            ),
            //------------------------ SQL: Load areas
            pool.query(
                `SELECT syssno, sysdes
                 FROM a_sysmast
                 WHERE sysrtp = 202
                 ORDER BY sysrno`
            ),
            //------------------------ SQL: Load current payroll period
            pool.query(
                `SELECT sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 7 AND sysrno = '001'
                 LIMIT 1`
            ),
        ]);

        res.json({
            types: types.rows,
            locations: locations.rows,
            departments: departments.rows,
            sections: sections.rows,
            areas: areas.rows,
            period: period.rows[0]?.sysdes ?? null,
        });
    },

    // Load active employees and their existing transaction amounts for the selected type and filters
    async display(req: Request, res: Response): Promise<void> {
        const sysrno = trnType(req.query.sysrno);
        const locsno = optionalId(req.query.locsno, 'location');
        const depsno = optionalId(req.query.depsno, 'department');
        const secsno = optionalId(req.query.secsno, 'section');
        const aresno = optionalId(req.query.aresno, 'area');

        const conditions = ["e.empactflg = 'Y'"];
        const params: unknown[] = [sysrno];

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
        if (aresno !== null) {
            params.push(aresno);
            conditions.push(`e.emparesno = $${params.length}`);
        }

        //------------------------ SQL: Fetch active employees and existing transaction amounts
        const result = await pool.query(
            `SELECT e.empsno, e.empeno, e.empnam, e.empepfno, t.trnamt,
                    (t.trnsno IS NULL OR ($1 = '444' AND NOT EXISTS (
                        SELECT 1 FROM p_trnmast g WHERE g.trnempsno=e.empsno AND g.trntyp='045'
                    ))) AS needs_add,
                    (t.trnsno IS NOT NULL OR ($1 = '444' AND EXISTS (
                        SELECT 1 FROM p_trnmast g WHERE g.trnempsno=e.empsno AND g.trntyp='045'
                    ))) AS needs_amend
             FROM p_empmast e
             LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
             LEFT JOIN p_trnmast t ON t.trnempsno = e.empsno AND t.trntyp = $1
             WHERE ${conditions.join(' AND ')}
             ORDER BY l.locsno ASC NULLS LAST,
                      NULLIF(regexp_replace(COALESCE(e.empepfno::text, ''), '[^0-9]', '', 'g'), '')::int ASC NULLS LAST,
                      e.empepfno ASC`,
            params
        );

        res.json(result.rows);
    },

    // Save direct transaction amounts for all displayed employees
    async save(req: Request, res: Response): Promise<void> {
        const rights = res.locals.access?.noptrn;
        if (!rights?.add && !rights?.amend) {
            res.status(403).json({ message: 'You do not have permission to save direct transactions' });
            return;
        }
        const body = req.body ?? {};
        const sysrno = trnType(body.sysrno);
        const rows = Array.isArray(body.rows) ? body.rows : null;

        if (!rows || !rows.length) {
            fail('No employee rows to save');
        }

        const parsed: Array<{ empsno: number; trnamt: number }> = [];
        for (const raw of rows) {
            const r = (raw ?? {}) as Record<string, unknown>;
            const empsno = optionalId(r.empsno, 'employee');
            if (empsno === null) {
                fail('Invalid employee');
            }
            const trnamt = parseAmount(r.trnamt);
            parsed.push({ empsno, trnamt });
        }
        if (new Set(parsed.map(row => row.empsno)).size !== parsed.length) {
            fail('Duplicate employee rows are not allowed');
        }

        const client = await pool.connect();
        let count = 0;

        try {
            //------------------------ SQL: Begin transaction
            await client.query('BEGIN');

            // Keep existence checks and replacement writes atomic, including missing rows.
            await client.query('LOCK TABLE p_trnmast IN SHARE ROW EXCLUSIVE MODE');
            const types = sysrno === '444' ? [sysrno, '045'] : [sysrno];
            //------------------------ SQL: Check existing transactions for submitted employees
            const existing = await client.query(
                'SELECT trnempsno, trntyp FROM p_trnmast WHERE trnempsno = ANY($1::int[]) AND trntyp = ANY($2::text[])',
                [parsed.map(row => row.empsno), types]
            );
            const keys = new Set(existing.rows.map(row => `${row.trnempsno}:${row.trntyp}`));
            // Check the complete batch before changing any employee's records.
            for (const row of parsed) {
                for (const type of types) {
                    const action = keys.has(`${row.empsno}:${type}`) ? 'amend' : 'add';
                    if (!rights[action]) {
                        //------------------------ SQL: Roll back transaction on permission failure
                        await client.query('ROLLBACK');
                        res.status(403).json({ message: `You do not have permission to ${action} direct transactions` });
                        return;
                    }
                }
            }

            for (const row of parsed) {
                //------------------------ SQL: Delete existing transaction for employee and type
                await client.query(
                    'DELETE FROM p_trnmast WHERE trnempsno = $1 AND trntyp = $2',
                    [row.empsno, sysrno]
                );

                if (sysrno === '444') {
                    //------------------------ SQL: Delete existing OT amount transaction (045)
                    await client.query(
                        "DELETE FROM p_trnmast WHERE trnempsno = $1 AND trntyp = '045'",
                        [row.empsno]
                    );

                    const [salRes, incRes, budRes] = await Promise.all([
                        //------------------------ SQL: Fetch employee basic salary
                        client.query('SELECT empsal FROM p_empmast WHERE empsno = $1', [row.empsno]),
                        //------------------------ SQL: Fetch employee fixed increment (016)
                        client.query("SELECT ptramt FROM p_ptrmast WHERE ptrtyp = '016' AND ptrempsno = $1", [row.empsno]),
                        //------------------------ SQL: Fetch employee fixed allowance (002)
                        client.query("SELECT ptramt FROM p_ptrmast WHERE ptrtyp = '002' AND ptrempsno = $1", [row.empsno]),
                    ]);

                    const empsal = Number(salRes.rows[0]?.empsal ?? 0);
                    const inc016 = Number(incRes.rows[0]?.ptramt ?? 0);
                    const bud002 = Number(budRes.rows[0]?.ptramt ?? 0);
                    const salsal = empsal + inc016 + bud002;
                    const trnamtg = ((salsal / 25) / 8) * row.trnamt;

                    //------------------------ SQL: Insert calculated OT amount transaction (045)
                    await client.query(
                        `INSERT INTO p_trnmast (trnempsno, trntyp, trnamt, trnucdnew, trnentddt, trnenttime)
                         VALUES ($1, '045', $2, $3, CURRENT_DATE, LOCALTIME)`,
                        [row.empsno, trnamtg, req.user!.usr]
                    );
                    count += 1;
                }

                //------------------------ SQL: Insert direct transaction record
                await client.query(
                    `INSERT INTO p_trnmast (trnempsno, trntyp, trnamt, trnucdnew, trnentddt, trnenttime)
                     VALUES ($1, $2, $3, $4, CURRENT_DATE, LOCALTIME)`,
                    [row.empsno, sysrno, row.trnamt, req.user!.usr]
                );
                count += 1;
            }

            //------------------------ SQL: Commit transaction
            await client.query('COMMIT');
        } catch (error) {
            //------------------------ SQL: Roll back transaction on error
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

        res.status(200).json(
            { count, message: `${count} Records Inserted` }
        );
    },

    // Map validation errors to HTTP 400
    handleError(error: unknown, _req: Request, res: Response, next: NextFunction): void {
        const e = error as { status?: number; message?: string };
        if (e.status === 400) {
            res.status(400).json(
                { message: e.message }
            );
            return;
        }
        next(error);
    },
};
