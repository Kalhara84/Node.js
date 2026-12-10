import type { Request, Response } from 'express';
import { pool } from './db';

export interface Department {
    depsno: number;
    depdep: string;
    depdes: string | null;
}

export interface Location {
    locsno: number;
    locloc: string;
    locnam: string | null;
}

export interface SysItem {
    syssno: number;
    sysrtp: number;
    sysrno: string;
    sysdes: string;
}

export interface Lookups {
    locations: Location[];
    departments: Department[];
    sections: SysItem[];
    costCenters: SysItem[];
    basis: SysItem[];
    areas: SysItem[];
}

export interface Employee {
    empsno: number;
    empeno: number;
    empinital: string;
    empnam: string;
    empcat: string;
    empactflg: string;
    empsts: string;
    empmapcode: number | null;
    emplocsno: number | null;
    empdepsno: number | null;
    empsecsno: number | null;
    emparesno: number | null;
    empcossno: number | null;
    empbasisno: number | null;
    department_name?: string | null;
    location_name?: string | null;
    empsal: number;
    empscgpcn: number;
    empepfyn: string;
    empepfno: number;
    emppayeyn: string;
    emptno: number;
    empprl: number;
    emptax: number;
    empgin: number;
    emptin: string;
    empcob: number;
    empmof: string;
    empidno: string;
    emppasportno: string;
    empdob: string | null;
    empmrdtst: string;
    empdesig: string;
    empjoin: string | null;
    empleft: string | null;
    empbnkacno: string;
    empbnkcode: string;
    empbnkbranch: string;
    empbnkid: string;
    empad1: string;
    empad2: string;
    empad3: string;
    empad4: string;
    empemail: string;
    emptel: string;
    empanual: string;
    empcasal: string;
    empleuleu: string;
    empotflg: string;
    empnopflg: string;
    empattincflg: string;
    emplateflg: string;
    empnsatlflg: string;
}

export interface Paged<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

/** employee fields that can be sent when creating / updating */
export type EmployeeInput = Partial<Omit<Employee, 'empsno' | 'department_name' | 'location_name'>>;

// employee + department name + location name
const SELECT_JOINED = `
  SELECT e.*, d.depdes AS department_name, l.locnam AS location_name
  FROM p_empmast e
  LEFT JOIN p_depmast d ON d.depsno = e.empdepsno
  LEFT JOIN s_locmast l ON l.locsno = e.emplocsno`;

export const EmployeeModel = {
    //------------------------ nextNumber
    async nextNumber(): Promise<number> {
        //------------------------ SQL: Compute next sequential employee number
        const r = await pool.query<{ empeno: number }>(
            'SELECT GREATEST(COALESCE(MAX(empeno), 0), 0) + 1 AS empeno FROM p_empmast',
        );
        return r.rows[0].empeno;
    },

    /** list with search + paging */
    async list(search: string, page: number, limit: number, status = ''): Promise<Paged<Employee>> {
        const params: unknown[] = [];
        let where = '';
        if (search) {
            params.push(`%${search}%`);
            where = `WHERE (e.empnam ILIKE $1 OR CAST(e.empeno AS TEXT) LIKE $1 OR e.empidno ILIKE $1 OR e.empdesig ILIKE $1)`;
        }
        if (status) {
            params.push('Y');
            const condition = status === 'Y'
                ? `e.empactflg = $${params.length}`
                : `e.empactflg IS DISTINCT FROM $${params.length}`;
            where += `${where ? ' AND' : 'WHERE'} ${condition}`;
        }
        //------------------------ SQL: Count matching employees for pagination
        const count = await pool.query<{ count: string }>(
            `SELECT COUNT(*) FROM p_empmast e ${where}`,
            params
        );

        const total = Number(count.rows[0].count);
        //------------------------ SQL: Fetch paginated employee list with department and location
        const rows = await pool.query<Employee>(
            `${SELECT_JOINED} ${where} ORDER BY CASE WHEN e.empactflg = 'Y' THEN 0 ELSE 1 END, e.empeno ASC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
            [...params, limit, (page - 1) * limit]
        );

        return {
            data: rows.rows,
            total,
            page,
            limit,
            totalPages: Math.max(1, Math.ceil(total / limit))
        };
    },

    /** Fetch all employees for export and print */
    async all(): Promise<Employee[]> {
        //------------------------ SQL: Fetch all employees ordered by employee number
        const rows = await pool.query<Employee>(`${SELECT_JOINED} ORDER BY e.empeno ASC`);
        return rows.rows;
    },

    //------------------------ findById
    async findById(id: number): Promise<Employee | null> {
        //------------------------ SQL: Fetch single employee by primary key
        const r = await pool.query<Employee>(`${SELECT_JOINED} WHERE e.empsno = $1`, [id]);
        return r.rows[0] ?? null;
    },

    //------------------------ findByEmpNo
    async findByEmpNo(empeno: number): Promise<{ empsno: number } | null> {
        //------------------------ SQL: Find employee ID by employee number
        const r = await pool.query<{ empsno: number }>('SELECT empsno FROM p_empmast WHERE empeno = $1', [empeno]);
        return r.rows[0] ?? null;
    },

    //------------------------ findByMapCode
    async findByMapCode(code: number): Promise<{ empsno: number } | null> {
        //------------------------ SQL: Find employee ID by map code
        const r = await pool.query<{ empsno: number }>('SELECT empsno FROM p_empmast WHERE empmapcode = $1', [code]);
        return r.rows[0] ?? null;
    },

    /** column names come from the validator whitelist, values are always parameters */
    async create(data: EmployeeInput): Promise<number> {
        const client = await pool.connect();
        try {
            //------------------------ SQL: Start employee creation transaction
            await client.query('BEGIN');
            // Allocate and insert under the same lock so simultaneous saves get different numbers.
            await client.query('LOCK TABLE p_empmast IN SHARE ROW EXCLUSIVE MODE');
            //------------------------ SQL: Compute next employee number under lock
            const next = await client.query<{ empeno: number }>(
                'SELECT GREATEST(COALESCE(MAX(empeno), 0), 0) + 1 AS empeno FROM p_empmast',
            );

            const generated = { ...data, empeno: next.rows[0].empeno };
            const cols = Object.keys(generated);
            const marks = cols.map((_, i) => `$${i + 1}`);
            //------------------------ SQL: Insert new employee record and return ID
            const r = await client.query<{ empsno: number }>(
                `INSERT INTO p_empmast (${cols.join(', ')}) VALUES (${marks.join(', ')}) RETURNING empsno`,
                Object.values(generated),
            );

            //------------------------ SQL: Commit employee creation transaction
            await client.query('COMMIT');
            return r.rows[0].empsno;
        } catch (error) {
            //------------------------ SQL: Rollback employee creation transaction
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }
    },

    //------------------------ update
    async update(id: number, data: EmployeeInput): Promise<void> {
        data = { ...data };
        delete data.empeno;
        const cols = Object.keys(data);

        if (cols.length === 0) {
            return;
        }

        const sets = cols.map((c, i) => `${c} = $${i + 1}`);
        //------------------------ SQL: Update employee fields by ID
        await pool.query(
            `UPDATE p_empmast SET ${sets.join(', ')} WHERE empsno = $${cols.length + 1}`,
            [...Object.values(data), id]
        );
    },

    //------------------------ remove
    async remove(id: number): Promise<void> {
        //------------------------ SQL: Delete employee record by ID
        await pool.query('DELETE FROM p_empmast WHERE empsno = $1', [id]);
    },
};

const LookupModel = {
    async all(): Promise<Lookups> {
        const [locations, departments, sections, costCenters, basis, areas] = await Promise.all([
            //------------------------ SQL: Fetch all locations
            pool.query<Location>('SELECT locsno, locloc, locnam FROM s_locmast ORDER BY locnam'),
            //------------------------ SQL: Fetch all departments
            pool.query<Department>('SELECT depsno, depdep, depdes FROM p_depmast ORDER BY depdes'),
            //------------------------ SQL: Fetch employee sections lookup
            pool.query<SysItem>('SELECT syssno, sysrtp, sysrno, sysdes FROM p_sysmast WHERE sysrtp = 261 ORDER BY sysdes'),
            //------------------------ SQL: Fetch cost centers lookup
            pool.query<SysItem>('SELECT syssno, sysrtp, sysrno, sysdes FROM p_sysmast WHERE sysrtp = 260 ORDER BY sysrno'),
            //------------------------ SQL: Fetch employee basis lookup
            pool.query<SysItem>('SELECT syssno, sysrtp, sysrno, sysdes FROM p_sysmast WHERE sysrtp = 200 ORDER BY sysdes'),
            //------------------------ SQL: Fetch employee areas lookup
            pool.query<SysItem>('SELECT syssno, sysrtp, sysrno, sysdes FROM a_sysmast WHERE sysrtp = 202 ORDER BY sysrno'),
        ]);
        return {
            locations: locations.rows,
            departments: departments.rows,
            sections: sections.rows,
            costCenters: costCenters.rows,
            basis: basis.rows,
            areas: areas.rows,
        };
    },
};

type Kind = 'int' | 'intn' | 'float' | 'date' | 'yn' | 'cat' | 'mf' | 'str';
type Spec = [
    name: keyof EmployeeInput & string,
    kind: Kind,
    max?: number
];
const SPEC: Spec[] = [
    ['empinital', 'str', 20],
    ['empnam', 'str', 80],
    ['empcat', 'cat'],
    ['empactflg', 'yn'],
    ['empsts', 'str', 1],
    ['empmapcode', 'intn'],
    ['emplocsno', 'intn'],
    ['empdepsno', 'intn'],
    ['empsecsno', 'intn'],
    ['emparesno', 'intn'],
    ['empcossno', 'intn'],
    ['empbasisno', 'intn'],
    ['empsal', 'float'],
    ['empscgpcn', 'float'],
    ['empepfyn', 'yn'],
    ['empepfno', 'int'],
    ['emppayeyn', 'yn'],
    ['emptno', 'int'],
    ['empprl', 'float'],
    ['emptax', 'float'],
    ['empgin', 'float'],
    ['emptin', 'str', 18],
    ['empcob', 'float'],
    ['empmof', 'mf'],
    ['empidno', 'str', 20],
    ['emppasportno', 'str', 15],
    ['empdob', 'date'],
    ['empmrdtst', 'str', 1],
    ['empdesig', 'str', 60],
    ['empjoin', 'date'],
    ['empleft', 'date'],
    ['empbnkacno', 'str', 30],
    ['empbnkcode', 'str', 20],
    ['empbnkbranch', 'str', 20],
    ['empbnkid', 'str', 20],
    ['empad1', 'str', 40],
    ['empad2', 'str', 40],
    ['empad3', 'str', 40],
    ['empad4', 'str', 40],
    ['empemail', 'str', 40],
    ['emptel', 'str', 25],
    ['empanual', 'str', 4],
    ['empcasal', 'str', 4],
    ['empleuleu', 'str', 4],
    ['empotflg', 'yn'],
    ['empnopflg', 'yn'],
    ['empattincflg', 'yn'],
    ['emplateflg', 'yn'],
    ['empnsatlflg', 'yn'],
];
const isBlank = (v: unknown): boolean => {
    return v === undefined || v === null || v === '';
};
//------------------------ validateEmployee
export function validateEmployee(body: Record<string, unknown>, partial: boolean): {
    errors: string[];
    data: EmployeeInput;
} {
    const errors: string[] = [];
    // values are checked one by one below, so a loose record is fine while we fill it
    const data: Record<string, unknown> = {};
    if (!partial) {
        if (isBlank(body.empnam) || !String(body.empnam).trim()) {
            errors.push('empnam is required');
        }
    }
    for (const [name, kind, max] of SPEC) {
        if (!(name in body)) {
            continue;
        }
        // not sent -> leave as is (update) / DB default (create)
        const v = body[name];
        switch (kind) {
            case 'int':
            case 'intn': {
                if (isBlank(v)) {
                    if (kind === 'intn') {
                        data[name] = null;
                    } else {
                        errors.push(`${name} must be an integer number`);
                    }
                    break;
                }
                const n = Number(v);
                if (!Number.isInteger(n)) {
                    errors.push(`${name} must be an integer number`);
                } else {
                    data[name] = n;
                }
                break;
            }
            case 'float': {
                if (isBlank(v)) {
                    data[name] = 0;
                    break;
                }
                const n = Number(v);
                if (Number.isNaN(n)) {
                    errors.push(`${name} must be a number`);
                } else {
                    data[name] = n;
                }
                break;
            }
            case 'date': {
                if (isBlank(v)) {
                    data[name] = null;
                    break;
                }
                if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v))) {
                    errors.push(`${name} must be a date (YYYY-MM-DD)`);
                } else {
                    data[name] = String(v);
                }
                break;
            }
            case 'yn':
                if (v !== 'Y' && v !== 'N') {
                    errors.push(`${name} must be Y or N`);
                } else {
                    data[name] = v;
                }
                break;
            case 'cat':
                if (v !== 'W' && v !== 'E' && v !== 'S') {
                    errors.push(`${name} must be W, E or S`);
                } else {
                    data[name] = v;
                }
                break;
            case 'mf':
                if (v !== 'M' && v !== 'F') {
                    errors.push(`${name} must be M or F`);
                } else {
                    data[name] = v;
                }
                break;
            case 'str': {
                let s;
                if (isBlank(v)) {
                    s = '';
                } else {
                    s = String(v).trim();
                }
                if (max && s.length > max) {
                    errors.push(`${name} must be at most ${max} characters`);
                } else if (name === 'empnam' && !s) {
                    errors.push('empnam should not be empty');
                } else if (name === 'empemail' && s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) {
                    errors.push('empemail must be an email');
                } else {
                    data[name] = s;
                }
                break;
            }
        }
    }
    return { errors: Array.from(new Set(errors)), data: data as EmployeeInput };
}

// Helper to return error responses cleanly
const fail = (res: Response, message: string | string[], status: number): void => {
    res.status(status).json({ message });
};

// Parse numeric ID from route parameters
function parseId(raw: string): number | null {
    const n = Number(raw);
    return Number.isInteger(n) && n > 0 ? n : null;
}

// Check if value is a non-null object
const isObject = (b: unknown): b is Record<string, unknown> => !!b && typeof b === 'object' && !Array.isArray(b);

// Validate unique employee number and unique map code
async function duplicateError(data: EmployeeInput, ignoreId?: number): Promise<string | null> {
    if (typeof data.empeno === 'number') {
        const f = await EmployeeModel.findByEmpNo(data.empeno);
        if (f && f.empsno !== ignoreId) {
            return `Employee No ${data.empeno} already exists`;
        }
    }
    if (typeof data.empmapcode === 'number' && data.empmapcode !== 0) {
        const f = await EmployeeModel.findByMapCode(data.empmapcode);
        if (f && f.empsno !== ignoreId) {
            return `Map Code ${data.empmapcode} already exists`;
        }
    }
    return null;
}

export const EmployeeController = {
    // Generate next available employee number
    async nextNumber(_req: Request, res: Response): Promise<void> {
        res.json(
            { empeno: await EmployeeModel.nextNumber() }
        );
    },

    // List employees with search filter and pagination
    async list(req: Request, res: Response): Promise<void> {
        const search = String(req.query.search || '').trim();
        const status = String(req.query.status || '').trim();
        if (status !== '' && status !== 'Y' && status !== 'N') {
            return fail(res, 'Status must be Y or N', 400);
        }
        const page = Math.max(1, parseInt(String(req.query.page), 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit), 10) || 10));
        res.json(await EmployeeModel.list(search, page, limit, status));
    },

    // Fetch all employees without pagination for export/print
    async all(_req: Request, res: Response): Promise<void> {
        res.json(await EmployeeModel.all());
    },

    // Fetch employee by primary key ID
    async get(req: Request, res: Response): Promise<void> {
        const n = parseId(req.params.id);
        if (!n) {
            return fail(res, 'Invalid id', 400);
        }

        const emp = await EmployeeModel.findById(n);
        if (!emp) {
            return fail(res, `Employee #${n} not found`, 404);
        }

        res.json(emp);
    },

    // Create a new employee
    async create(req: Request, res: Response): Promise<void> {
        if (!isObject(req.body)) {
            return fail(res, 'Invalid JSON body', 400);
        }

        const { errors, data } = validateEmployee(req.body, false);
        if (errors.length) {
            return fail(res, errors, 400);
        }

        const dup = await duplicateError(data);
        if (dup) {
            return fail(res, dup, 409);
        }

        const id = await EmployeeModel.create(data);
        res.status(201).json(await EmployeeModel.findById(id));
    },

    // Update existing employee
    async update(req: Request, res: Response): Promise<void> {
        const n = parseId(req.params.id);
        if (!n) {
            return fail(res, 'Invalid id', 400);
        }

        if (!(await EmployeeModel.findById(n))) {
            return fail(res, `Employee #${n} not found`, 404);
        }

        if (!isObject(req.body)) {
            return fail(res, 'Invalid JSON body', 400);
        }

        const { errors, data } = validateEmployee(req.body, true);
        if (errors.length) {
            return fail(res, errors, 400);
        }

        const dup = await duplicateError(data, n);
        if (dup) {
            return fail(res, dup, 409);
        }

        await EmployeeModel.update(n, data);
        res.json(await EmployeeModel.findById(n));
    },

    // Delete employee by ID
    async remove(req: Request, res: Response): Promise<void> {
        const n = parseId(req.params.id);
        if (!n) {
            return fail(res, 'Invalid id', 400);
        }

        const emp = await EmployeeModel.findById(n);
        if (!emp) {
            return fail(res, `Employee #${n} not found`, 404);
        }

        await EmployeeModel.remove(n);
        res.json(
            { message: `Employee ${emp.empeno} deleted` }
        );
    },
};

export const LookupController = {
    // Return all system dropdown lookup tables
    async all(_req: Request, res: Response): Promise<void> {
        res.json(await LookupModel.all());
    },
};
