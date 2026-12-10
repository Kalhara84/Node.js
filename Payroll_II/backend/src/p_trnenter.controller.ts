import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

interface SaveRowInput {
    trntyp?: unknown;
    trnamt?: unknown;
}

// Validate and parse a positive integer ID
function requiredId(value: unknown, label: string): number {
    if (!['string', 'number'].includes(typeof value) || !/^\d+$/.test(String(value).trim())) {
        fail(`Invalid ${label}`);
    }

    const n = Number(String(value).trim());
    if (!Number.isSafeInteger(n) || n < 1 || n > 2147483647) {
        fail(`Invalid ${label}`);
    }

    return n;
}

// Validate optional positive integer ID
function optionalId(value: unknown, label: string): number | null {
    if (value === undefined || value === null || String(value).trim() === '') {
        return null;
    }
    return requiredId(value, label);
}

// Validate monthly transaction type code (max 4 chars)
function trnType(value: unknown): string {
    const code = typeof value === 'string' ? value.trim() : String(value ?? '').trim();
    if (!code) {
        fail('Transaction type is required');
    }
    if (code.length > 4) {
        fail('Transaction type must be 4 characters or fewer');
    }
    return code;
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

export const PTrnenterController = {
    //------------------------ Load filter dropdown options & current payroll period (sysrtp=7, sysrno='001')
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, departments, sections, period] = await Promise.all([
            // SQL: Distinct locations from p_empmast + s_locmast
            pool.query(
                `SELECT DISTINCT l.locsno, l.locnam
                 FROM p_empmast e
                 LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
                 WHERE l.locsno IS NOT NULL
                 ORDER BY l.locnam`
            ),
            // SQL: Distinct departments from p_empmast + p_depmast
            pool.query(
                `SELECT DISTINCT d.depsno, d.depdes
                 FROM p_empmast e
                 LEFT JOIN p_depmast d ON e.empdepsno = d.depsno
                 WHERE d.depsno IS NOT NULL
                 ORDER BY d.depdes`
            ),
            // SQL: Sections from p_sysmast (sysrtp=261)
            pool.query(
                `SELECT syssno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 261
                 ORDER BY sysrno`
            ),
            // SQL: Current payroll date from p_sysmast (sysrtp=7, sysrno='001')
            pool.query(
                `SELECT sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 7 AND sysrno = '001'
                 LIMIT 1`
            ),
        ]);

        res.json({
            locations: locations.rows,
            departments: departments.rows,
            sections: sections.rows,
            period: period.rows[0]?.sysdes ?? null,
        });
    },

    //------------------------ load_emp() : Active employees filtered by Loc, Dep, Sec
    async employees(req: Request, res: Response): Promise<void> {
        const locsno = optionalId(req.query.locsno, 'location');
        const depsno = optionalId(req.query.depsno, 'department');
        const secsno = optionalId(req.query.secsno, 'section');

        const conditions = ["e.empactflg = 'Y'"];
        const params: unknown[] = [];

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

        // SQL: Join monthly transaction types (sysrtp=50 -> sysrtp=4) with existing p_trnmast amounts
        const result = await pool.query(
            `SELECT e.empsno, e.empeno, e.empepfno, e.empnam, l.locnam
             FROM p_empmast e
             LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
             WHERE ${conditions.join(' AND ')}
             ORDER BY e.emplocsno ASC NULLS LAST, e.empepfno ASC, e.empnam ASC`,
            params
        );

        res.json({ employees: result.rows });
    },

    //------------------------ Display Monthly Transaction Types (sysrtp='50' -> sysrtp='4') & p_trnmast amounts
    async display(req: Request, res: Response): Promise<void> {
        const trnempsno = requiredId(req.query.trnempsno, 'Employee');

        // SQL: Join monthly transaction types (sysrtp=50 -> sysrtp=4) with existing p_trnmast amounts
        const result = await pool.query(
            `SELECT typ4.sysrno, typ4.sysdes, t.trnamt
             FROM p_sysmast typ50
             LEFT JOIN p_sysmast typ4
                ON typ50.sysdes = typ4.sysrno AND typ4.sysrtp = 4
             LEFT JOIN p_trnmast t
                ON t.trnempsno = $1 AND t.trntyp = typ4.sysrno
             WHERE typ50.sysrtp = 50
               AND typ4.sysrno IS NOT NULL
             ORDER BY typ50.sysrno ASC`,
            [trnempsno]
        );

        res.json({
            trnempsno,
            rows: result.rows,
        });
    },

    //------------------------ Save Monthly Transactions to p_trnmast (DELETE existing + INSERT non-zero)
    async save(req: Request, res: Response): Promise<void> {
        const body = req.body ?? {};
        const trnempsno = requiredId(body.trnempsno, 'Employee');
        const rows = Array.isArray(body.rows) ? (body.rows as SaveRowInput[]) : null;
        if (!rows) {
            fail('rows array is required');
        }

        const rights = res.locals.access?.p_trnenter;
        const parsed = rows.map((r) => ({
            trntyp: trnType(r.trntyp),
            trnamt: parseAmount(r.trnamt),
        }));

        const username = req.user!.usr;
        let count = 0;

        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            for (const row of parsed) {
                // SQL: Check if record already exists in p_trnmast
                const existing = await client.query(
                    'SELECT trnamt FROM p_trnmast WHERE trnempsno = $1 AND trntyp = $2',
                    [trnempsno, row.trntyp]
                );

                if (existing.rowCount) {
                    if (row.trnamt === 0) {
                        if (!rights?.delete && !rights?.amend) {
                            res.status(403).json({ message: 'You do not have permission to delete p_trnenter' });
                            await client.query('ROLLBACK');
                            return;
                        }
                    } else if (!rights?.amend) {
                        res.status(403).json({ message: 'You do not have permission to amend p_trnenter' });
                        await client.query('ROLLBACK');
                        return;
                    }

                    // SQL: Delete existing p_trnmast record before re-insert
                    await client.query(
                        'DELETE FROM p_trnmast WHERE trnempsno = $1 AND trntyp = $2',
                        [trnempsno, row.trntyp]
                    );
                } else if (row.trnamt !== 0 && !rights?.add) {
                    res.status(403).json({ message: 'You do not have permission to add p_trnenter' });
                    await client.query('ROLLBACK');
                    return;
                }

                if (row.trnamt !== 0) {
                    // SQL: Insert new non-zero transaction into p_trnmast
                    await client.query(
                        `INSERT INTO p_trnmast (
                            trnempsno, trntyp, trnamt,
                            trnucdnew, trnentddt, trnenttime
                         )
                         VALUES ($1, $2, $3, $4, CURRENT_DATE, LOCALTIME)`,
                        [trnempsno, row.trntyp, row.trnamt, username]
                    );
                    count += 1;
                }
            }

            await client.query('COMMIT');
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

        res.status(200).json({
            count,
            message: `${count} Record(s) Inserted`,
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
