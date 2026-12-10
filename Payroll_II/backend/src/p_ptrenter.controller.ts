import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

interface SaveRowInput {
    ptrtyp?: unknown;
    ptramt?: unknown;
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

// Validate permanent transaction type code (max 4 chars)
function ptrType(value: unknown): string {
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

export const PPtrenterController = {
    // Load filter dropdown options (locations, departments, sections)
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, departments, sections] = await Promise.all([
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
        ]);

        res.json({
            locations: locations.rows,
            departments: departments.rows,
            sections: sections.rows,
        });
    },

    // Load active employees filtered by optional location, department, and section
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

        //------------------------ SQL: Fetch filtered active employees with location names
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

    // Load permanent transaction types (sysrtp=51 -> sysrtp=4) and existing amounts for an employee
    async display(req: Request, res: Response): Promise<void> {
        const ptrempsno = requiredId(req.query.ptrempsno, 'Employee');

        //------------------------ SQL: Fetch permanent transaction types and employee amounts
        const result = await pool.query(
            `SELECT typ4.sysrno, typ4.sysdes, p.ptramt
             FROM p_sysmast typ51
             LEFT JOIN p_sysmast typ4
                ON typ51.sysdes = typ4.sysrno AND typ4.sysrtp = 4
             LEFT JOIN p_ptrmast p
                ON p.ptrempsno = $1 AND p.ptrtyp = typ4.sysrno
             WHERE typ51.sysrtp = 51
               AND typ4.sysrno IS NOT NULL
             ORDER BY typ51.sysrno ASC`,
            [ptrempsno]
        );

        res.json({
            ptrempsno,
            rows: result.rows,
        });
    },

    // Save permanent transactions for the selected employee
    async save(req: Request, res: Response): Promise<void> {
        const body = req.body ?? {};
        const ptrempsno = requiredId(body.ptrempsno, 'Employee');
        const rows = Array.isArray(body.rows) ? (body.rows as SaveRowInput[]) : null;
        if (!rows) {
            fail('rows array is required');
        }

        const rights = res.locals.access?.p_ptrenter;
        const parsed = rows.map((r) => ({
            ptrtyp: ptrType(r.ptrtyp),
            ptramt: parseAmount(r.ptramt),
        }));

        const username = req.user!.usr;
        let count = 0;

        const client = await pool.connect();
        try {
            //------------------------ SQL: Begin transaction
            await client.query('BEGIN');

            for (const row of parsed) {
                //------------------------ SQL: Check existing permanent transaction for employee and type
                const existing = await client.query(
                    'SELECT ptramt FROM p_ptrmast WHERE ptrempsno = $1 AND ptrtyp = $2',
                    [ptrempsno, row.ptrtyp]
                );

                if (existing.rowCount) {
                    if (row.ptramt === 0) {
                        if (!rights?.delete && !rights?.amend) {
                            res.status(403).json({ message: 'You do not have permission to delete p_ptrenter' });
                            //------------------------ SQL: Rollback transaction on missing delete permission
                            await client.query('ROLLBACK');
                            return;
                        }
                    } else if (!rights?.amend) {
                        res.status(403).json({ message: 'You do not have permission to amend p_ptrenter' });
                        //------------------------ SQL: Rollback transaction on missing amend permission
                        await client.query('ROLLBACK');
                        return;
                    }

                    //------------------------ SQL: Delete existing permanent transaction record
                    await client.query(
                        'DELETE FROM p_ptrmast WHERE ptrempsno = $1 AND ptrtyp = $2',
                        [ptrempsno, row.ptrtyp]
                    );
                } else if (row.ptramt !== 0 && !rights?.add) {
                    res.status(403).json({ message: 'You do not have permission to add p_ptrenter' });
                    //------------------------ SQL: Rollback transaction on missing add permission
                    await client.query('ROLLBACK');
                    return;
                }

                if (row.ptramt !== 0) {
                    //------------------------ SQL: Insert permanent transaction record
                    await client.query(
                        `INSERT INTO p_ptrmast (
                            ptrempsno, ptrtyp, ptramt,
                            ptrucdnew, ptrentddt, ptrenttime
                         )
                         VALUES ($1, $2, $3, $4, CURRENT_DATE, LOCALTIME)`,
                        [ptrempsno, row.ptrtyp, row.ptramt, username]
                    );
                    count += 1;
                }
            }

            //------------------------ SQL: Commit transaction
            await client.query('COMMIT');
        } catch (error) {
            //------------------------ SQL: Rollback transaction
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
