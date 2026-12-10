import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

interface Item { trntyp: string; sysdes: string; syssin: string; systam: string; trnamt: number; }
interface PaySlipSection { category: 'EARNINGS' | 'DEDUCTIONS' | 'OTHERS'; items: Item[]; total: number | null; }
const rounded = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

// Validate and parse a positive integer ID (returns null when omitted)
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

// Validate and parse a required positive integer ID
function requiredId(value: unknown, label: string): number {
    const n = optionalId(value, label);
    if (n === null) {
        fail(`${label} is required`);
    }
    return n;
}

// Categorize transaction type code into EARNINGS, DEDUCTIONS, or OTHERS
function categoryFor(trntyp: string): PaySlipSection['category'] {
    if (trntyp >= '001' && trntyp <= '050') {
        return 'EARNINGS';
    }
    if (trntyp >= '051' && trntyp <= '089') {
        return 'DEDUCTIONS';
    }
    return 'OTHERS';
}


export const PDisppayslpAllLangEmpAllController = {
    // Active employee ranges and department choices, using the established master tables.
    async options(_req: Request, res: Response): Promise<void> {
        const [departments, employees, period] = await Promise.all([
            //------------------------ SQL: Fetch all departments ordered by description
            pool.query('SELECT depsno, depdes FROM p_depmast ORDER BY depdes'),
            //------------------------ SQL: Fetch active employees ordered by employee number
            pool.query("SELECT empeno, empnam FROM p_empmast WHERE empactflg = 'Y' ORDER BY empeno"),
            //------------------------ SQL: Fetch current payroll period description
            pool.query("SELECT sysdes FROM p_sysmast WHERE sysrtp = 7 AND sysrno = '001' LIMIT 1"),
        ]);
        res.json({ departments: departments.rows, employees: employees.rows, period: period.rows[0]?.sysdes ?? null });
    },

    //------------------------ Load active employees filtered by optional department
    async employees(req: Request, res: Response): Promise<void> {
        const department = optionalId(req.query.depsno, 'department');
        //------------------------ SQL: Fetch active employees filtered by optional department
        const result = await pool.query(`SELECT empeno, empnam FROM p_empmast WHERE empactflg = 'Y'
            AND ($1::integer IS NULL OR empdepsno = $1) ORDER BY empeno`, [department]);
        res.json({ employees: result.rows });
    },

    // All configured type-4 transactions are displayed; only 001-089 contribute to net pay.
    async display(req: Request, res: Response): Promise<void> {
        const from = requiredId(req.query.empsno1, 'From EMP #');
        const to = requiredId(req.query.empsno2, 'To EMP #');
        const department = optionalId(req.query.depsno, 'department');
        if (from > to) {
            fail('From EMP # must not exceed To EMP #');
        }
        const [records, period, company] = await Promise.all([
            //------------------------ SQL: Fetch aggregated pay slip transactions and multilingual descriptions for employee range
            pool.query(`SELECT e.empsno, e.empeno, e.empnam, e.empdesig, e.empmof, d.depdes, l.locnam,
                    e.empbnkacno, e.empbnkcode, e.empbnkbranch, t.trntyp, SUM(t.trnamt::numeric) AS trnamt,
                    s.sysdes, s.syssin, s.systam
                FROM p_empmast e JOIN p_trnmast t ON t.trnempsno = e.empsno
                JOIN p_sysmast s ON s.sysrtp = 4 AND s.sysrno = t.trntyp
                LEFT JOIN p_depmast d ON d.depsno = e.empdepsno
                LEFT JOIN s_locmast l ON l.locsno = e.emplocsno
                WHERE e.empactflg = 'Y' AND e.empeno BETWEEN $1 AND $2 AND ($3::integer IS NULL OR e.empdepsno = $3)
                GROUP BY e.empsno, e.empeno, e.empnam, e.empdesig, e.empmof, d.depdes, l.locnam,
                    e.empbnkacno, e.empbnkcode, e.empbnkbranch, t.trntyp, s.sysdes, s.syssin, s.systam
                ORDER BY e.empeno, e.empsno, t.trntyp`, [from, to, department]),
            //------------------------ SQL: Fetch current payroll period description
            pool.query("SELECT sysdes FROM p_sysmast WHERE sysrtp = 7 AND sysrno = '001' LIMIT 1"),
            //------------------------ SQL: Fetch company name from location master
            pool.query('SELECT locnam FROM s_locmast ORDER BY locnam LIMIT 1'),
        ]);
        const groups = new Map<number, typeof records.rows>();
        for (const row of records.rows) {
            const id = Number(row.empsno);
            if (!groups.has(id)) {
                groups.set(id, []);
            }
            groups.get(id)!.push(row);
        }
        const slips = [...groups.values()].map(rows => {
            const employee = rows[0];
            const sections: PaySlipSection[] = [];
            let earnings = 0, deductions = 0;
            for (const row of rows) {
                const code = String(row.trntyp).trim();
                const category = categoryFor(code);
                let section = sections.find(item => item.category === category);
                if (!section) {
                    section = { category, items: [], total: category === 'OTHERS' ? null : 0 };
                    sections.push(section);
                }
                const value = rounded(Number(row.trnamt));
                section.items.push({ trntyp: code, sysdes: String(row.sysdes ?? ''), syssin: String(row.syssin ?? '').trim(), systam: String(row.systam ?? '').trim(), trnamt: value });
                if (section.total !== null) {
                    section.total = rounded(section.total + value);
                }
                if (category === 'EARNINGS') {
                    earnings = rounded(earnings + value);
                }
                if (category === 'DEDUCTIONS') {
                    deductions = rounded(deductions + value);
                }
            }
            return {
                empsno: Number(employee.empsno), empeno: Number(employee.empeno), empnam: employee.empnam ?? '',
                designation: employee.empdesig ?? '', gender: employee.empmof === 'F' ? 'Female' : employee.empmof === 'M' ? 'Male' : '',
                department: employee.depdes ?? '', company: employee.locnam || company.rows[0]?.locnam || '',
                bankAccount: employee.empbnkacno ?? '', bank: employee.empbnkcode ?? '', branch: employee.empbnkbranch ?? '',
                sections, earnings, deductions, netPay: rounded(earnings - deductions)
            };
        });
        res.json({ slips, period: period.rows[0]?.sysdes ?? null });
    },

    //------------------------ Map validation errors to HTTP 400
    handleError(error: unknown, _req: Request, res: Response, next: NextFunction): void {
        const e = error as { status?: number; message?: string };
        if (e.status === 400) {
            res.status(400).json({ message: e.message });
            return;
        }
        next(error);
    },
};
