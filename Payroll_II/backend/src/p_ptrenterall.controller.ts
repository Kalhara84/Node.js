import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

//------------------------ SQL: Base query for configured permanent transaction types
const typeQuery = `SELECT typ4.sysrno, typ4.sysdes, MIN(typ51.sysrno) AS display_order
    FROM p_sysmast typ51 JOIN p_sysmast typ4 ON typ51.sysdes = typ4.sysrno AND typ4.sysrtp = 4
    WHERE typ51.sysrtp = 51 GROUP BY typ4.sysrno, typ4.sysdes ORDER BY display_order, typ4.sysrno`;

function id(value: unknown): number {
    if (!['number', 'string'].includes(typeof value) || !/^\d+$/.test(String(value))) {
        fail('Invalid employee or filter ID');
    }
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 1 || n > 2147483647) {
        fail('Invalid employee or filter ID');
    }
    return n;
}
function scope(input: Record<string, unknown>) {
    const params: number[] = [];
    const conditions = ["e.empactflg = 'Y'"];
    for (const [key, column] of [['locsno', 'emplocsno'], ['depsno', 'empdepsno'], ['secsno', 'empsecsno']]) {
        if (input[key] !== undefined && input[key] !== null && input[key] !== '') {
            params.push(id(input[key]));
            conditions.push(`e.${column} = $${params.length}`);
        }
    }
    return { params, where: conditions.join(' AND ') };
}
function amount(value: unknown): number {
    if (value === '' || value === null) {
        return 0;
    }
    if (!['number', 'string'].includes(typeof value) || !/^\d+(?:\.\d{1,2})?$/.test(String(value).trim())) {
        fail('Amounts must have at most two decimal places');
    }
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0 || n > 9999999999.99) {
        fail('Amount must be between 0 and 9999999999.99');
    }
    return n;
}
function reject(status: number, message: string): never {
    throw Object.assign(new Error(message), { status });
}

export const PPtrenterallController = {
    // Load all filter choices before CHECK, including configured transaction types.
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, departments, sections, types] = await Promise.all([
            //------------------------ SQL: Fetch distinct employee locations
            pool.query(`SELECT DISTINCT l.locsno, l.locnam FROM p_empmast e
                JOIN s_locmast l ON e.emplocsno=l.locsno ORDER BY l.locnam`),
            //------------------------ SQL: Fetch distinct employee departments
            pool.query(`SELECT DISTINCT d.depsno, d.depdes FROM p_empmast e
                JOIN p_depmast d ON e.empdepsno=d.depsno ORDER BY d.depdes`),
            //------------------------ SQL: Fetch employee sections
            pool.query('SELECT syssno, sysdes FROM p_sysmast WHERE sysrtp=261 ORDER BY sysrno'),
            //------------------------ SQL: Fetch configured permanent transaction types
            pool.query(typeQuery),
        ]);
        res.json({ locations: locations.rows, departments: departments.rows, sections: sections.rows, types: types.rows });
    },

    // CHECK: all active employees against all configured permanent transaction types.
    async display(req: Request, res: Response): Promise<void> {
        const filter = scope(req.query);
        const [types, employees] = await Promise.all([
            //------------------------ SQL: Fetch configured permanent transaction types
            pool.query(typeQuery),
            //------------------------ SQL: Fetch active employees matching filter scope
            pool.query(`SELECT e.empsno, e.empeno, e.empepfno, e.empnam FROM p_empmast e
                WHERE ${filter.where} ORDER BY e.empeno`, filter.params),
        ]);
        //------------------------ SQL: Fetch existing permanent transaction amounts
        const values = await pool.query(`SELECT ptrempsno, ptrtyp, ptramt FROM p_ptrmast WHERE ptrempsno = ANY($1::integer[])
            AND ptrtyp = ANY($2::varchar[])`, [employees.rows.map(e => e.empsno), types.rows.map(t => t.sysrno)]);
        res.json({ types: types.rows, employees: employees.rows, values: values.rows });
    },

    // SAVE: validate every changed cell and its permission before writing the batch.
    async save(req: Request, res: Response): Promise<void> {
        const body = req.body ?? {};
        const filter = scope(body);
        if (!Array.isArray(body.cells) || body.cells.length === 0 || body.cells.length > 10000) {
            fail('Submit between 1 and 10000 changed amounts');
        }
        const seen = new Set<string>();
        const cells: Array<{ empsno: number; ptrtyp: string; ptramt: number; original: number | null }> = body.cells.map((cell: Record<string, unknown>) => {
            if (!cell || typeof cell !== 'object') {
                fail('Invalid transaction cell');
            }
            const empsno = id(cell.empsno);
            const ptrtyp = typeof cell.ptrtyp === 'string' ? cell.ptrtyp.trim() : '';
            if (!ptrtyp || ptrtyp.length > 4) {
                fail('Invalid transaction type');
            }
            const key = `${empsno}:${ptrtyp}`;
            if (seen.has(key)) {
                fail('Duplicate employee / transaction type');
            }
            seen.add(key);
            return { empsno, ptrtyp, ptramt: amount(cell.ptramt), original: cell.original === null ? null : amount(cell.original) };
        });
        const client = await pool.connect();
        let inserted = 0, updated = 0, deleted = 0;
        try {
            //------------------------ SQL: Begin transaction
            await client.query('BEGIN');
            //------------------------ SQL: Lock system and employee master tables in share mode
            await client.query('LOCK TABLE p_sysmast, p_empmast IN SHARE MODE');
            //------------------------ SQL: Lock permanent transaction table for batch update
            await client.query('LOCK TABLE p_ptrmast IN SHARE ROW EXCLUSIVE MODE');
            //------------------------ SQL: Fetch configured permanent transaction types
            const types = new Set((await client.query(typeQuery)).rows.map(row => String(row.sysrno).trim()));
            //------------------------ SQL: Fetch active employee IDs matching filter scope
            const employees = new Set((await client.query(`SELECT e.empsno FROM p_empmast e WHERE ${filter.where}`, filter.params)).rows.map(row => Number(row.empsno)));
            //------------------------ SQL: Fetch existing permanent transactions for changed employees
            const existing = await client.query(`SELECT ptrempsno, ptrtyp, ptramt FROM p_ptrmast WHERE ptrempsno = ANY($1::integer[])
                AND ptrtyp = ANY($2::varchar[])`, [[...new Set(cells.map(c => c.empsno))], [...types]]);
            const stored = new Map(existing.rows.map(row => [`${row.ptrempsno}:${String(row.ptrtyp).trim()}`, Number(row.ptramt)]));
            const changes = cells.map(cell => {
                if (!employees.has(cell.empsno) || !types.has(cell.ptrtyp)) {
                    fail('Employee or transaction selection changed; CHECK again');
                }
                const previous = stored.get(`${cell.empsno}:${cell.ptrtyp}`) ?? null;
                if (previous !== cell.original) {
                    reject(409, 'Amounts changed since CHECK. Reload the grid before saving.');
                }
                const action = cell.ptramt === 0 ? (previous === null ? null : 'delete') : previous === null ? 'add' : previous === cell.ptramt ? null : 'amend';
                if (action && !res.locals.access?.p_ptrenterall?.[action]) {
                    reject(403, `You do not have permission to ${action} permanent transactions`);
                }
                return { ...cell, action };
            });
            for (const cell of changes) {
                if (cell.action === 'delete') {
                    //------------------------ SQL: Delete permanent transaction record
                    await client.query('DELETE FROM p_ptrmast WHERE ptrempsno = $1 AND ptrtyp = $2', [cell.empsno, cell.ptrtyp]);
                    deleted++;
                } else if (cell.action === 'amend') {
                    //------------------------ SQL: Update permanent transaction amount and audit fields
                    await client.query(`UPDATE p_ptrmast SET ptramt = $1, ptrucdame = $2, ptrameddt = CURRENT_DATE, ptrametime = LOCALTIME
                        WHERE ptrempsno = $3 AND ptrtyp = $4`, [cell.ptramt, req.user!.usr, cell.empsno, cell.ptrtyp]);
                    updated++;
                } else if (cell.action === 'add') {
                    //------------------------ SQL: Insert new permanent transaction record
                    await client.query(`INSERT INTO p_ptrmast (ptrempsno, ptrtyp, ptramt, ptrucdnew, ptrentddt, ptrenttime)
                        VALUES ($1, $2, $3, $4, CURRENT_DATE, LOCALTIME)`, [cell.empsno, cell.ptrtyp, cell.ptramt, req.user!.usr]);
                    inserted++;
                }
            }
            //------------------------ SQL: Commit transaction
            await client.query('COMMIT');
        } catch (error) {
            //------------------------ SQL: Rollback transaction
            await client.query('ROLLBACK');
            throw error;
        }
        finally {
            client.release();
        }
        res.json({ inserted, updated, deleted, message: `Saved (${inserted} added, ${updated} updated, ${deleted} deleted)` });
    },

    //------------------------ Handle controller errors
    handleError(error: unknown, _req: Request, res: Response, next: NextFunction): void {
        const e = error as { status?: number; message?: string };
        if (e.status && [400, 403, 409].includes(e.status)) {
            res.status(e.status).json({ message: e.message });
            return;
        }
        next(error);
    },
};
