import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

const TRANSACTION_TYPES = [
    '007', '008', '009', '010', '011', '012', '013', '014', '015', '016',
    '017', '018', '019', '020', '056', '060', '062', '063', '064', '066',
    '065', '070', '110', '111', '112', '055', '115', '444', '045',
];

function requiredId(value: unknown, label: string): number {
    const raw = String(value ?? '').trim();
    const number = Number(raw);
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(number) || number < 1 || number > 2147483647) {
        fail(`Invalid ${label}`);
    }
    return number;
}

function transactionType(value: unknown): string {
    const code = typeof value === 'string' ? value.trim() : '';
    if (!TRANSACTION_TYPES.includes(code)) {
        fail('Please select a valid direct transaction type');
    }
    return code;
}

function transactionAmount(value: unknown): number {
    const raw = String(value ?? '').replace(/,/g, '').trim();
    if (raw === '') {
        return 0;
    }
    if (!/^\d+(?:\.\d{1,2})?$/.test(raw) || Number(raw) > 9999999999.99) {
        fail('Amounts must be between 0 and 9999999999.99 with at most two decimal places');
    }
    return Number(raw);
}

function employeeFilters(input: Record<string, unknown>, params: unknown[]): string {
    const conditions = ["e.empactflg = 'Y'"];
    const fields = [
        ['locsno', 'emplocsno'],
        ['depsno', 'empdepsno'],
        ['secsno', 'empsecsno'],
        ['aresno', 'emparesno'],
    ];
    for (const [key, column] of fields) {
        if (input[key] !== undefined && input[key] !== null && input[key] !== '') {
            params.push(requiredId(input[key], key));
            conditions.push(`e.${column} = $${params.length}`);
        }
    }
    return conditions.join(' AND ');
}

// Independent implementation of the workflow in p_noptrn.php.
export const PNoptrnController = {
    //------------------------ Load filter options and current payroll period
    async options(_req: Request, res: Response): Promise<void> {
        const [types, locations, departments, sections, areas, period] = await Promise.all([
            //------------------------ SQL: Fetch configured direct transaction types
            pool.query(`SELECT sysrno, sysdes FROM p_sysmast
                WHERE sysrtp = 4 AND sysrno = ANY($1::text[]) ORDER BY sysdes`, [TRANSACTION_TYPES]),
            //------------------------ SQL: Fetch distinct employee locations
            pool.query(`SELECT DISTINCT l.locsno, l.locnam FROM p_empmast e
                JOIN s_locmast l ON e.emplocsno = l.locsno ORDER BY l.locnam`),
            //------------------------ SQL: Fetch distinct employee departments
            pool.query(`SELECT DISTINCT d.depsno, d.depdes FROM p_empmast e
                JOIN p_depmast d ON e.empdepsno = d.depsno ORDER BY d.depdes`),
            //------------------------ SQL: Fetch section options
            pool.query('SELECT syssno, sysdes FROM p_sysmast WHERE sysrtp = 261 ORDER BY sysrno'),
            //------------------------ SQL: Fetch area options
            pool.query('SELECT syssno, sysdes FROM a_sysmast WHERE sysrtp = 202 ORDER BY sysrno'),
            //------------------------ SQL: Fetch current payroll period
            pool.query("SELECT sysdes FROM p_sysmast WHERE sysrtp = 7 AND sysrno = '001' LIMIT 1"),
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

    //------------------------ Load active employees and existing direct transactions
    async display(req: Request, res: Response): Promise<void> {
        const type = transactionType(req.query.sysrno);
        const params: unknown[] = [type];
        const where = employeeFilters(req.query, params);
        //------------------------ SQL: Verify transaction type is configured
        const configured = await pool.query('SELECT 1 FROM p_sysmast WHERE sysrtp = 4 AND sysrno = $1', [type]);
        if (!configured.rowCount) {
            fail('Transaction type is not configured');
        }
        //------------------------ SQL: Fetch active employees with existing direct transaction amounts
        const result = await pool.query(`SELECT e.empsno, e.empeno, e.empepfno, e.empnam, t.trnamt,
                (t.trnsno IS NOT NULL) AS existing,
                EXISTS (SELECT 1 FROM p_trnmast g WHERE g.trnempsno = e.empsno AND g.trntyp = '045') AS ero_existing
            FROM p_empmast e
            LEFT JOIN p_trnmast t ON t.trnempsno = e.empsno AND t.trntyp = $1
            WHERE ${where}
            ORDER BY e.emplocsno, NULLIF(regexp_replace(COALESCE(e.empepfno::text, ''), '[^0-9]', '', 'g'), '')::numeric NULLS LAST,
                e.empeno, e.empsno`, params);
        res.json(result.rows);
    },

    //------------------------ Save direct transactions for selected employees
    async save(req: Request, res: Response): Promise<void> {
        const rights = res.locals.access?.p_noptrn;
        if (!rights?.add && !rights?.amend) {
            res.status(403).json({ message: 'You do not have permission to save direct transactions' });
            return;
        }
        const body = req.body ?? {};
        const type = transactionType(body.sysrno);
        if (!Array.isArray(body.rows) || body.rows.length === 0 || body.rows.length > 10000) {
            fail('Submit between 1 and 10000 employee rows');
        }
        const seen = new Set<number>();
        const rows: Array<{ empsno: number; amount: number }> = [];
        for (const input of body.rows) {
            if (!input || typeof input !== 'object') {
                fail('Invalid employee row');
            }
            const empsno = requiredId(input.empsno, 'employee');
            if (seen.has(empsno)) {
                fail('Duplicate employee rows are not allowed');
            }
            seen.add(empsno);
            rows.push({ empsno, amount: transactionAmount(input.trnamt) });
        }
        const params: unknown[] = [rows.map(row => row.empsno)];
        const where = employeeFilters(body, params);
        const client = await pool.connect();
        let count = 0;
        try {
            //------------------------ SQL: Begin transaction
            await client.query('BEGIN');
            //------------------------ SQL: Verify transaction type is configured with row lock
            const configured = await client.query('SELECT 1 FROM p_sysmast WHERE sysrtp = 4 AND sysrno = $1 FOR SHARE', [type]);
            if (!configured.rowCount) {
                fail('Transaction type is not configured');
            }
            //------------------------ SQL: Fetch and lock matching active employees and salaries
            const employees = await client.query(`SELECT e.empsno, e.empsal FROM p_empmast e
                WHERE e.empsno = ANY($1::integer[]) AND ${where} ORDER BY e.empsno FOR SHARE`, params);
            if (employees.rowCount !== rows.length) {
                fail('An employee is missing, inactive or outside the selected filters. Display the employees again.');
            }
            const salaries = new Map(employees.rows.map(row => [Number(row.empsno), Number(row.empsal ?? 0)]));
            //------------------------ SQL: Lock transaction table for safe upsert
            await client.query('LOCK TABLE p_trnmast IN SHARE ROW EXCLUSIVE MODE');
            const affectedTypes = type === '444' ? ['444', '045'] : [type];
            //------------------------ SQL: Fetch existing transactions for permission check
            const existing = await client.query(`SELECT trnempsno, trntyp FROM p_trnmast
                WHERE trnempsno = ANY($1::integer[]) AND trntyp = ANY($2::text[])`, [params[0], affectedTypes]);
            const existingKeys = new Set(existing.rows.map(row => `${row.trnempsno}:${row.trntyp}`));
            for (const row of rows) {
                for (const code of affectedTypes) {
                    const action = existingKeys.has(`${row.empsno}:${code}`) ? 'amend' : 'add';
                    if (!rights[action]) {
                        throw Object.assign(new Error(`You do not have permission to ${action} direct transactions`), { status: 403 });
                    }
                }
            }
            for (const row of rows) {
                //------------------------ SQL: Delete existing employee transactions for affected types
                await client.query('DELETE FROM p_trnmast WHERE trnempsno = $1 AND trntyp = ANY($2::text[])', [row.empsno, affectedTypes]);
                if (type === '444') {
                    //------------------------ SQL: Sum permanent allowances for ERO calculation
                    const allowances = await client.query(`SELECT COALESCE(SUM(ptramt), 0) AS total FROM p_ptrmast
                        WHERE ptrempsno = $1 AND ptrtyp IN ('016', '002')`, [row.empsno]);
                    const salary = (salaries.get(row.empsno) ?? 0) + Number(allowances.rows[0]?.total ?? 0);
                    const eroAmount = Math.round(((salary / 25) / 8) * row.amount * 100) / 100;
                    if (!Number.isFinite(eroAmount) || eroAmount < 0 || eroAmount > 9999999999.99) {
                        fail('Calculated ERO amount is outside the allowed range');
                    }
                    //------------------------ SQL: Insert calculated ERO (045) transaction
                    await client.query(`INSERT INTO p_trnmast (trnempsno, trntyp, trnamt, trnucdnew, trnentddt, trnenttime)
                        VALUES ($1, '045', $2, $3, CURRENT_DATE, LOCALTIME)`, [row.empsno, eroAmount, req.user!.usr]);
                    count++;
                }
                //------------------------ SQL: Insert direct transaction record
                await client.query(`INSERT INTO p_trnmast (trnempsno, trntyp, trnamt, trnucdnew, trnentddt, trnenttime)
                    VALUES ($1, $2, $3, $4, CURRENT_DATE, LOCALTIME)`, [row.empsno, type, row.amount, req.user!.usr]);
                count++;
            }
            //------------------------ SQL: Commit transaction
            await client.query('COMMIT');
            res.json({ count, message: `${count} Records Inserted` });
        } catch (error) {
            //------------------------ SQL: Rollback transaction
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    },

    //------------------------ Map validation and permission errors
    handleError(error: unknown, _req: Request, res: Response, next: NextFunction): void {
        const problem = error as { status?: number; message?: string };
        if (problem.status === 400 || problem.status === 403) {
            res.status(problem.status).json({ message: problem.message });
            return;
        }
        next(error);
    },
};
