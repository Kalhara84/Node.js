import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';
import { PPayslipnewController } from './p_payslipnew.controller';

interface PayrollRow {
    empsno: number;
    empeno: number;
    empepfno: number | null;
    empnam: string;
    earnings: Record<string, number>;
    deductions: Record<string, number>;
    totalEarnings: number;
    totalDeductions: number;
    netPay: number;
    nonCash: number;
    etf: number;
    epf: number;
}

function positiveId(value: unknown, label: string): number {
    if (!['string', 'number'].includes(typeof value) || !/^\d+$/.test(String(value))) {
        fail(`Invalid ${label}`);
    }
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < 1 || n > 2147483647) {
        fail(`Invalid ${label}`);
    }
    return n;
}
const money = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const PPayrolshtController = {
    // Use the same active employee and filter choices as the current pay slip screen.
    options: PPayslipnewController.options,
    employees: PPayslipnewController.employees,

    // DISPLAY and PRINT share one calculation so their totals always agree.
    async display(req: Request, res: Response): Promise<void> {
        const from = positiveId(req.query.empsno1, 'From EMP #');
        const to = positiveId(req.query.empsno2, 'To EMP #');
        if (from > to) {
            fail('From EMP # must not exceed To EMP #');
        }
        const params: number[] = [from, to];
        const conditions = ["e.empactflg = 'Y'", 'e.empeno BETWEEN $1 AND $2'];
        for (const [key, column] of [['locsno', 'emplocsno'], ['depsno', 'empdepsno'], ['secsno', 'empsecsno']]) {
            const value = req.query[key];
            if (value !== undefined && value !== '') {
                params.push(positiveId(value, key));
                conditions.push(`e.${column} = $${params.length}`);
            }
        }
        const [types, transactions, period, company] = await Promise.all([
            //------------------------ SQL: Fetch payroll earning and deduction type definitions
            pool.query(`SELECT sysrno, sysdes FROM p_sysmast WHERE sysrtp = 9 AND sysrno BETWEEN '001' AND '089' ORDER BY sysrno`),
            //------------------------ SQL: Fetch summed employee transactions matching filters
            pool.query(`SELECT e.empsno, e.empeno, e.empepfno, e.empnam, e.empinital, e.empdepsno,
                    t.trntyp, SUM(t.trnamt::numeric) AS trnamt
                FROM p_trnmast t JOIN p_empmast e ON e.empsno = t.trnempsno
                WHERE ${conditions.join(' AND ')}
                GROUP BY e.empsno, e.empeno, e.empepfno, e.empnam, e.empinital, e.empdepsno, t.trntyp
                ORDER BY e.empeno, e.empsno, t.trntyp`, params),
            //------------------------ SQL: Fetch current payroll period
            pool.query("SELECT sysdes FROM p_sysmast WHERE sysrtp = 7 AND sysrno = '001' LIMIT 1"),
            //------------------------ SQL: Fetch company location name
            pool.query('SELECT locnam FROM s_locmast ORDER BY locnam LIMIT 1'),
        ]);
        const earnings = types.rows.filter(t => String(t.sysrno) <= '050');
        const deductions = types.rows.filter(t => String(t.sysrno) >= '051');
        const earnCodes = new Set(earnings.map(t => String(t.sysrno).trim()));
        const dedCodes = new Set(deductions.map(t => String(t.sysrno).trim()));
        const employees = new Map<number, PayrollRow>();
        for (const transaction of transactions.rows) {
            const id = Number(transaction.empsno);
            let row = employees.get(id);
            if (!row) {
                row = {
                    empsno: id, empeno: Number(transaction.empeno), empepfno: transaction.empepfno == null ? null : Number(transaction.empepfno),
                    empnam: `${transaction.empinital ?? ''}${transaction.empnam ?? ''}`, earnings: {}, deductions: {},
                    totalEarnings: 0, totalDeductions: 0, netPay: 0, nonCash: 0, etf: 0, epf: 0
                };
                employees.set(id, row);
            }
            const code = String(transaction.trntyp).trim();
            const value = money(Number(transaction.trnamt ?? 0));
            // The PHP sheet suppresses transaction 016 for temporary departments 29 and 37.
            if (earnCodes.has(code) && !(code === '016' && [29, 37].includes(Number(transaction.empdepsno)))) {
                row.earnings[code] = value;
            }
            if (dedCodes.has(code)) {
                row.deductions[code] = value;
            }
            if (code === '092') {
                row.netPay = value;
            }
            if (code === '093') {
                row.etf = value;
            }
            if (code === '094') {
                row.epf = value;
            }
            if (code === '114') {
                row.nonCash = value;
            }
        }
        const total = {
            earnings: {} as Record<string, number>, deductions: {} as Record<string, number>,
            totalEarnings: 0, totalDeductions: 0, netPay: 0, nonCash: 0, etf: 0, epf: 0
        };
        const rows = [...employees.values()];
        for (const row of rows) {
            row.totalEarnings = money(Object.values(row.earnings).reduce((sum, value) => sum + value, 0));
            row.totalDeductions = money(Object.values(row.deductions).reduce((sum, value) => sum + value, 0));
            for (const code of earnCodes) {
                total.earnings[code] = money((total.earnings[code] ?? 0) + (row.earnings[code] ?? 0));
            }
            for (const code of dedCodes) {
                total.deductions[code] = money((total.deductions[code] ?? 0) + (row.deductions[code] ?? 0));
            }
            for (const key of ['totalEarnings', 'totalDeductions', 'netPay', 'nonCash', 'etf', 'epf'] as const) {
                total[key] = money(total[key] + row[key]);
            }
        }
        res.json({
            earnings, deductions, rows, total, period: period.rows[0]?.sysdes ?? null,
            company: company.rows[0]?.locnam ?? '', username: req.user!.usr, generatedAt: new Date().toISOString()
        });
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
