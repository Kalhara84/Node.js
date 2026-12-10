import type { Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';
import { PLonmController } from './p_lonm.controller';

const fields = ['lonamt', 'lonins', 'lonout', 'londedamt', 'londdt', 'lontotinstol', 'londidinstol'] as const;
type Values = Record<typeof fields[number], string | number>;
function values(input: Record<string, unknown>): Values {
    const result = {} as Values;
    for (const field of fields) {
        const raw = String(input[field] ?? '').trim();
        if (field === 'londdt') {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || !Number.isFinite(Date.parse(raw)) || new Date(raw).toISOString().slice(0, 10) !== raw) {
                fail('Invalid loan date');
            }
            result[field] = raw;
        } else {
            const count = field === 'lontotinstol' || field === 'londidinstol';
            if (!(count ? /^\d+$/ : /^\d+(\.\d{1,2})?$/).test(raw)) {
                fail(`Invalid ${field}`);
            }
            const n = Number(raw);
            if (!Number.isFinite(n) || n > (count ? 99 : 999999999.99)) {
                fail(`Invalid ${field}`);
            }
            result[field] = n;
        }
    }
    return result;
}

export const PLonmAllController = {
    list: PLonmController.list,
    handleError: PLonmController.handleError,
    //------------------------ Bulk update loan master records with optimistic concurrency check
    async save(req: Request, res: Response): Promise<void> {
        const rows = req.body?.rows;
        if (!Array.isArray(rows) || !rows.length || rows.length > 10000) {
            fail('Submit between 1 and 10000 loan records');
        }
        const seen = new Set<number>();
        const changes = rows.map(row => {
            if (!row || typeof row !== 'object' || !row.original || typeof row.original !== 'object') {
                fail('Invalid loan record');
            }
            const id = Number(row.lonsno);
            if (!Number.isSafeInteger(id) || id < 1 || id > 2147483647 || seen.has(id)) {
                fail('Invalid or duplicate loan ID');
            }
            seen.add(id);
            return { id, data: values(row), original: values(row.original) };
        }).sort((a, b) => a.id - b.id);
        const client = await pool.connect();
        try {
            //------------------------ SQL: Begin transaction
            await client.query('BEGIN');
            for (const row of changes) {
                //------------------------ SQL: Lock and fetch current loan record for concurrency check
                const current = await client.query('SELECT * FROM p_lonmast WHERE lonsno = $1 FOR UPDATE', [row.id]);
                const record = current.rows[0];
                if (!record || fields.some(field => field === 'londdt'
                    ? record[field] !== row.original[field]
                    : Number(record[field] ?? 0) !== row.original[field])) {
                    throw Object.assign(new Error('A loan was changed or deleted by another user. Reload before saving.'), { status: 409 });
                }
                //------------------------ SQL: Update loan master record values and audit fields
                await client.query(`UPDATE p_lonmast SET
                    lonamt=$1, lonins=$2, lonout=$3, londedamt=$4, londdt=$5,
                    lontotinstol=$6, londidinstol=$7, lonucdame=$8,
                    lonameddt=CURRENT_DATE, lonametime=LOCALTIME WHERE lonsno=$9`,
                    [...fields.map(field => row.data[field]), req.user!.usr, row.id]);
            }
            //------------------------ SQL: Commit transaction
            await client.query('COMMIT');
            res.json({ updated: changes.length });
        } catch (error) {
            //------------------------ SQL: Rollback transaction on error
            await client.query('ROLLBACK');
            if ((error as { status?: number }).status === 409) {
                res.status(409).json({ message: (error as Error).message });
                return;
            }
            throw error;
        } finally {
            client.release();
        }
    },
};
