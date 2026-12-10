import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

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

// Validate Loan Type code (max 4 chars)
function loanType(value: unknown): string {
    const code = typeof value === 'string' ? value.trim() : String(value ?? '').trim();
    if (!code) {
        fail('Loan Type is required');
    }
    if (code.length > 4) {
        fail('Loan Type must be 4 characters or fewer');
    }
    return code;
}

// Validate monetary amount (0..999999999.99)
function amountField(value: unknown, label: string, required: boolean): number {
    const raw = String(value ?? '').replace(/,/g, '').trim();
    if (!raw) {
        if (required) {
            fail(`${label} is required`);
        }
        return 0;
    }

    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0 || num > 999999999.99) {
        fail(`${label} must be between 0 and 999999999.99`);
    }
    return num;
}

// Validate instalment count (0..99)
function instalmentField(value: unknown, label: string): number {
    const raw = String(value ?? '').trim();
    if (!raw) {
        return 0;
    }

    if (!/^\d+$/.test(raw)) {
        fail(`${label} must be a whole number between 0 and 99`);
    }
    const n = Number(raw);
    if (n < 0 || n > 99) {
        fail(`${label} must be between 0 and 99`);
    }
    return n;
}

// Validate YYYY-MM-DD date string
function dateField(value: unknown, label: string): string {
    const raw = typeof value === 'string' ? value.trim() : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        fail(`${label} must be a valid date (YYYY-MM-DD)`);
    }
    const d = new Date(`${raw}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) {
        fail(`${label} is invalid`);
    }
    return raw;
}

const SELECT_LIST = `
    SELECT l.lonsno, l.lonempsno, l.lontyp,
           l.lonamt, l.lonins, l.lonout, l.londedamt,
           to_char(l.londdt, 'YYYY-MM-DD') AS londdt,
           l.lontotinstol, l.londidinstol,
           d.depdes, e.empeno, e.empepfno, e.empnam,
           s.sysdes AS loan_type_name
    FROM p_lonmast l
    LEFT JOIN p_empmast e ON l.lonempsno = e.empsno
    LEFT JOIN p_depmast d ON e.empdepsno = d.depsno
    LEFT JOIN p_sysmast s ON l.lontyp = s.sysrno AND s.sysrtp = 2
`;

export const PLonmController = {
    // Load filter dropdown options (locations, departments, sections, loan types)
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, departments, sections, loanTypes] = await Promise.all([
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
            //------------------------ SQL: Fetch employee sections from system master
            pool.query(
                `SELECT syssno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 261
                 ORDER BY sysrno`
            ),
            //------------------------ SQL: Fetch loan types from system master
            pool.query(
                `SELECT sysrno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 2
                 ORDER BY sysdes`
            ),
        ]);

        res.json({
            locations: locations.rows,
            departments: departments.rows,
            sections: sections.rows,
            loanTypes: loanTypes.rows,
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

        //------------------------ SQL: Fetch active employees matching location, department, and section filters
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

    // List all loan master records
    async list(_req: Request, res: Response): Promise<void> {
        //------------------------ SQL: Fetch all loan master records with employee, department, and loan type details
        const result = await pool.query(
            `${SELECT_LIST}
             ORDER BY e.empnam ASC NULLS LAST, l.lontyp ASC`
        );
        res.json(result.rows);
    },

    // Create a new loan master record
    async create(req: Request, res: Response): Promise<void> {
        const body = req.body ?? {};
        const lonempsno = requiredId(body.lonempsno, 'Employee');
        const lontyp = loanType(body.lontyp);
        const lonamt = amountField(body.lonamt, 'Amount', true);
        const lonins = amountField(body.lonins, 'Instalment Amount', true);
        const lonout = amountField(body.lonout, 'Outstanding', false);
        const londedamt = amountField(body.londedamt, 'Loan Deduction', false);
        const londdt = dateField(body.londdt, 'Loan Given Date');
        const lontotinstol = instalmentField(body.lontotinstol, 'Total Instalment');
        const londidinstol = instalmentField(body.londidinstol, 'Deduct Instalment');

        //------------------------ SQL: Check if loan record already exists for employee and loan type
        const existing = await pool.query(
            'SELECT 1 FROM p_lonmast WHERE lonempsno = $1 AND lontyp = $2',
            [lonempsno, lontyp]
        );
        if (existing.rowCount) {
            res.status(409).json({ message: 'Record already exists' });
            return;
        }

        //------------------------ SQL: Insert new loan master record
        const inserted = await pool.query(
            `INSERT INTO p_lonmast (
                lonempsno, lontyp, lonamt, lonins, lonout, londedamt,
                londdt, lontotinstol, londidinstol,
                lonucdnew, lonentddt, lonenttime
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_DATE, LOCALTIME)
             RETURNING lonsno`,
            [
                lonempsno, lontyp, lonamt, lonins, lonout, londedamt,
                londdt, lontotinstol, londidinstol, req.user!.usr,
            ]
        );

        //------------------------ SQL: Fetch newly created loan record with joined details
        const rowRes = await pool.query(
            `${SELECT_LIST} WHERE l.lonsno = $1`,
            [inserted.rows[0].lonsno]
        );
        res.status(201).json(rowRes.rows[0]);
    },

    // Update an existing loan master record
    async update(req: Request, res: Response): Promise<void> {
        const lonsno = requiredId(req.params.id, 'loan record');
        const body = req.body ?? {};
        const lonamt = amountField(body.lonamt, 'Amount', true);
        const lonins = amountField(body.lonins, 'Instalment Amount', true);
        const lonout = amountField(body.lonout, 'Outstanding', false);
        const londedamt = amountField(body.londedamt, 'Loan Deduction', false);
        const londdt = dateField(body.londdt, 'Loan Given Date');
        const lontotinstol = instalmentField(body.lontotinstol, 'Total Instalment');
        const londidinstol = instalmentField(body.londidinstol, 'Deduct Instalment');

        //------------------------ SQL: Update existing loan master record
        const result = await pool.query(
            `UPDATE p_lonmast
             SET lonamt = $1,
                 lonins = $2,
                 lonout = $3,
                 londedamt = $4,
                 londdt = $5,
                 lontotinstol = $6,
                 londidinstol = $7,
                 lonucdame = $8,
                 lonameddt = CURRENT_DATE,
                 lonametime = LOCALTIME
             WHERE lonsno = $9
             RETURNING lonsno`,
            [
                lonamt, lonins, lonout, londedamt,
                londdt, lontotinstol, londidinstol, req.user!.usr, lonsno,
            ]
        );

        if (!result.rowCount) {
            res.status(404).json({ message: 'Record not found' });
            return;
        }

        //------------------------ SQL: Fetch updated loan record with joined details
        const rowRes = await pool.query(
            `${SELECT_LIST} WHERE l.lonsno = $1`,
            [lonsno]
        );
        res.status(200).json(rowRes.rows[0]);
    },

    // Delete a loan master record
    async remove(req: Request, res: Response): Promise<void> {
        const lonsno = requiredId(req.params.id, 'loan record');
        //------------------------ SQL: Delete loan master record by ID
        const result = await pool.query(
            'DELETE FROM p_lonmast WHERE lonsno = $1 RETURNING lonsno',
            [lonsno]
        );

        if (!result.rowCount) {
            res.status(404).json({ message: 'Record not found' });
            return;
        }

        res.status(200).json({ deleted: lonsno });
    },

    // Map validation and constraint errors to HTTP responses
    handleError(error: unknown, _req: Request, res: Response, next: NextFunction): void {
        const e = error as { status?: number; message?: string; code?: string };
        if (e.status === 400) {
            res.status(400).json({ message: e.message });
            return;
        }
        if (e.code === '23505') {
            res.status(409).json({ message: 'Record already exists' });
            return;
        }
        if (e.code === '23503') {
            res.status(409).json({ message: 'Cannot delete record because it is in use' });
            return;
        }
        next(error);
    },
};
