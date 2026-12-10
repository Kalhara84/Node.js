import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

interface SaveRowInput {
    syssno?: unknown;
    sysflg?: unknown;
    sysrno?: unknown;
    sysdes?: unknown;
    sysdes1?: unknown;
    sysdes2?: unknown;
    sysdes3?: unknown;
    syssin?: unknown;
    systam?: unknown;
}

// Validate Record Type (sysrtp: integer 1..999999)
function recordType(value: unknown): number {
    const raw = String(value ?? '').trim();
    if (!raw || !/^\d+$/.test(raw)) {
        fail('TYPE must be a valid number between 1 and 999999');
    }

    const n = Number(raw);
    if (!Number.isSafeInteger(n) || n < 1 || n > 999999) {
        fail('TYPE must be a valid number between 1 and 999999');
    }

    return n;
}

// Validate positive integer syssno
function snoId(value: unknown): number {
    const raw = String(value ?? '').trim();
    if (!raw || !/^\d+$/.test(raw)) {
        fail('Invalid record ID (syssno)');
    }

    const n = Number(raw);
    if (!Number.isSafeInteger(n) || n < 1 || n > 2147483647) {
        fail('Invalid record ID (syssno)');
    }

    return n;
}

// Validate and trim string field up to maxLen
function textVal(value: unknown, label: string, maxLen: number): string {
    const text = typeof value === 'string' ? value.trim() : String(value ?? '').trim();
    if (text.length > maxLen) {
        fail(`${label} must be ${maxLen} characters or fewer`);
    }
    return text;
}

export const PSysenterallController = {
    // Load distinct Record Types from p_sysmast
    async options(_req: Request, res: Response): Promise<void> {
        //------------------------ SQL: Fetch distinct system master record types
        const result = await pool.query(
            `SELECT DISTINCT sysrtp
             FROM p_sysmast
             ORDER BY sysrtp ASC`
        );
        res.json({
            types: result.rows.map((r) => Number(r.sysrtp)),
        });
    },

    // Load all p_sysmast rows for the selected Record Type
    async display(req: Request, res: Response): Promise<void> {
        const sysrtp = recordType(req.query.sysrtp);

        //------------------------ SQL: Fetch system master rows for record type
        const result = await pool.query(
            `SELECT syssno, sysrno, sysdes, sysdes1, sysdes2, sysdes3, syssin, systam
             FROM p_sysmast
             WHERE sysrtp = $1
             ORDER BY
                (CASE WHEN sysrno ~ '^\\d+$' THEN sysrno::bigint ELSE 9223372036854775807 END),
                sysrno ASC`,
            [sysrtp]
        );

        res.json({
            sysrtp,
            rows: result.rows,
        });
    },

    // Bulk update, insert, and delete p_sysmast rows for the selected Record Type
    async save(req: Request, res: Response): Promise<void> {
        const body = req.body ?? {};
        const sysrtp = recordType(body.sysrtp);
        const rows = Array.isArray(body.rows) ? (body.rows as SaveRowInput[]) : null;
        if (!rows) {
            fail('rows array is required');
        }

        const rights = res.locals.access?.p_sysenterall;
        const username = req.user!.usr;

        let inserted = 0;
        let updated = 0;
        let deleted = 0;

        const client = await pool.connect();
        try {
            //------------------------ SQL: Begin transaction
            await client.query('BEGIN');

            for (const row of rows) {
                const sysflg = row.sysflg === 'Y' ? 'Y' : 'N';
                const sysrno = textVal(row.sysrno, 'Record No', 10);
                const sysdes = textVal(row.sysdes, 'Des', 40);
                const sysdes1 = textVal(row.sysdes1, 'Des1', 40);
                const sysdes2 = textVal(row.sysdes2, 'Des2', 30);
                const sysdes3 = textVal(row.sysdes3, 'Des3', 50);
                const syssin = textVal(row.syssin, 'Sinhala Description', 50);
                const systam = textVal(row.systam, 'Tamil Description', 50);

                if (sysflg === 'N') {
                    const syssno = snoId(row.syssno);
                    if (sysrno !== '') {
                        if (!rights?.amend) {
                            res.status(403).json({ message: 'You do not have permission to amend p_sysenterall' });
                            //------------------------ SQL: Rollback transaction
                            await client.query('ROLLBACK');
                            return;
                        }

                        //------------------------ SQL: Update system master row by syssno
                        await client.query(
                            `UPDATE p_sysmast
                             SET sysrno = $1,
                                 sysdes = $2,
                                 sysdes1 = $3,
                                 sysdes2 = $4,
                                 sysdes3 = $5,
                                 sysucdame = $6,
                                 sysameddt = CURRENT_DATE,
                                 sysametime = LOCALTIME,
                                 syssin = CASE WHEN $8 THEN $9 ELSE syssin END,
                                 systam = CASE WHEN $10 THEN $11 ELSE systam END
                             WHERE syssno = $7`,
                            [sysrno, sysdes, sysdes1 || null, sysdes2 || null, sysdes3, username, syssno, row.syssin !== undefined, syssin || null, row.systam !== undefined, systam || null]
                        );
                        updated += 1;
                    } else {
                        if (!rights?.delete) {
                            res.status(403).json({ message: 'You do not have permission to delete p_sysenterall' });
                            //------------------------ SQL: Rollback transaction
                            await client.query('ROLLBACK');
                            return;
                        }

                        //------------------------ SQL: Delete system master row by syssno
                        await client.query('DELETE FROM p_sysmast WHERE syssno = $1', [syssno]);
                        deleted += 1;
                    }
                } else if (sysrno !== '') {
                    //------------------------ SQL: Check if system master row exists for record type and number
                    const existing = await client.query(
                        'SELECT 1 FROM p_sysmast WHERE sysrtp = $1 AND sysrno = $2',
                        [sysrtp, sysrno]
                    );

                    if (existing.rowCount) {
                        if (!rights?.amend) {
                            res.status(403).json({ message: 'You do not have permission to amend p_sysenterall' });
                            //------------------------ SQL: Rollback transaction
                            await client.query('ROLLBACK');
                            return;
                        }

                        //------------------------ SQL: Update existing system master row by record type and number
                        await client.query(
                            `UPDATE p_sysmast
                             SET sysrno = $1,
                                 sysdes = $2,
                                 sysdes1 = $3,
                                 sysdes2 = $4,
                                 sysdes3 = $5,
                                 sysucdame = $6,
                                 sysameddt = CURRENT_DATE,
                                 sysametime = LOCALTIME,
                                 syssin = CASE WHEN $9 THEN $10 ELSE syssin END,
                                 systam = CASE WHEN $11 THEN $12 ELSE systam END
                             WHERE sysrtp = $7 AND sysrno = $8`,
                            [sysrno, sysdes, sysdes1 || null, sysdes2 || null, sysdes3, username, sysrtp, sysrno, row.syssin !== undefined, syssin || null, row.systam !== undefined, systam || null]
                        );
                        updated += 1;
                    } else {
                        if (!rights?.add) {
                            res.status(403).json({ message: 'You do not have permission to add p_sysenterall' });
                            //------------------------ SQL: Rollback transaction
                            await client.query('ROLLBACK');
                            return;
                        }

                        //------------------------ SQL: Insert new system master row
                        await client.query(
                            `INSERT INTO p_sysmast (
                                sysrtp, sysrno, sysdes, sysdes1, sysdes2, sysdes3, syssin, systam,
                                sysucdnew, sysentddt, sysenttime
                             )
                             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_DATE, LOCALTIME)`,
                            [sysrtp, sysrno, sysdes, sysdes1 || null, sysdes2 || null, sysdes3, syssin || null, systam || null, username]
                        );
                        inserted += 1;
                    }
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
            inserted,
            updated,
            deleted,
            message: `Saved (${inserted} inserted, ${updated} updated, ${deleted} deleted)`,
        });
    },

    // Map validation and constraint errors to HTTP responses
    handleError(error: unknown, _req: Request, res: Response, next: NextFunction): void {
        const e = error as { status?: number; message?: string; code?: string };
        if (e.status === 400) {
            res.status(400).json({ message: e.message });
            return;
        }
        if (e.code === '23505') {
            res.status(409).json({ message: 'Duplicate Record No in this Record Type' });
            return;
        }
        if (e.code === '23503') {
            res.status(409).json({ message: 'Cannot delete record because it is in use' });
            return;
        }
        next(error);
    },
};
