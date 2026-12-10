import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

interface ExcelRowInput {
    empeno?: unknown;
    trnamt?: unknown;
}

function matchingType(header: unknown, selected: unknown, types: Array<{ sysrno: string; sysdes: string }>) {
    const value = String(header ?? '').trim().toLowerCase();
    if (!value) {
        fail('Excel cell B1 must contain a transaction type code or name');
    }
    const matches = types.filter(type => String(type.sysrno).trim().toLowerCase() === value ||
        String(type.sysdes).trim().toLowerCase() === value ||
        (/^\d+$/.test(value) && /^\d+$/.test(String(type.sysrno).trim()) && Number(type.sysrno) === Number(value)));
    if (matches.length !== 1) {
        fail('Excel cell B1 must match exactly one configured transaction type');
    }
    const type = matches[0];
    if (requiredType(selected) !== String(type.sysrno).trim()) {
        fail('Selected transaction type does not match Excel cell B1');
    }
    return type;
}

function validatedRows(input: unknown): Array<{ empeno: number; trnamt: number }> {
    if (!Array.isArray(input) || input.length === 0 || input.length > 10000) {
        fail('Excel must contain between 1 and 10000 employee rows');
    }
    const seen = new Set<number>();
    return input.map((row: ExcelRowInput, index: number) => {
        if (!row || typeof row !== 'object') {
            fail(`Invalid Excel row ${index + 2}`);
        }
        const empeno = parseEmpNo(row.empeno);
        if (empeno === null) {
            fail(`Invalid employee number at Excel row ${index + 2}`);
        }
        if (seen.has(empeno)) {
            fail(`Duplicate employee number ${empeno}`);
        }
        seen.add(empeno);
        return { empeno, trnamt: parseAmount(row.trnamt) };
    });
}

// Validate transaction type code
function requiredType(value: unknown): string {
    const code = typeof value === 'string' ? value.trim() : String(value ?? '').trim();
    if (!code) {
        fail('Transaction Type is required');
    }
    if (code.length > 4) {
        fail('Invalid Transaction Type');
    }
    return code;
}

// Validate positive integer employee number
function parseEmpNo(value: unknown): number | null {
    const raw = String(value ?? '').trim();
    if (!raw || !/^\d+$/.test(raw)) {
        return null;
    }
    const n = Number(raw);
    return Number.isSafeInteger(n) && n > 0 && n <= 2147483647 ? n : null;
}

// Parse numeric transaction amount
function parseAmount(value: unknown): number {
    const raw = String(value ?? '').replace(/,/g, '').trim();
    if (!/^\d+(?:\.\d{1,2})?$/.test(raw)) {
        fail('Amount is required and must have at most two decimal places');
    }
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0 || n > 9999999999.99) {
        fail('Amount must be between 0 and 9999999999.99');
    }
    return n;
}

export const UpdtrnExcelController = {
    // Load transaction types (sysrtp = 4) and current payroll period
    async options(_req: Request, res: Response): Promise<void> {
        const [types, period] = await Promise.all([
            //------------------------ SQL: Fetch configured transaction types
            pool.query(
                `SELECT sysrno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 4
                 ORDER BY sysrno ASC`
            ),
            //------------------------ SQL: Fetch current payroll period
            pool.query(
                `SELECT sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 7 AND sysrno = '001'
                 LIMIT 1`
            ),
        ]);

        res.json({
            types: types.rows,
            period: period.rows[0]?.sysdes ?? null,
        });
    },

    // Validate Excel header type (cell B1) and look up employees in p_empmast
    async check(req: Request, res: Response): Promise<void> {
        const body = req.body ?? {};
        const sysrno = requiredType(body.sysrno);
        const headerType = typeof body.headerType === 'string' ? body.headerType.trim() : String(body.headerType ?? '').trim();
        const rows = validatedRows(body.rows);

        //------------------------ SQL: Fetch configured transaction types
        const typeRes = await pool.query(
            `SELECT sysrno, sysdes
             FROM p_sysmast
             WHERE sysrtp = 4`
        );
        if (!typeRes.rowCount) {
            fail('No Transaction type selected!');
        }

        const type = matchingType(headerType, sysrno, typeRes.rows);
        const sysdes = String(type.sysdes ?? '').trim();
        const warning = null;

        //------------------------ SQL: Fetch employees matching uploaded employee numbers
        const empRes = await pool.query(
            `SELECT empsno, empeno, empnam, empactflg
             FROM p_empmast WHERE empeno = ANY($1::integer[])`,
            [rows.map(row => row.empeno)]
        );
        const empMap = new Map<number, { empsno: number; empnam: string; active: boolean }>();
        for (const r of empRes.rows) {
            if (empMap.has(Number(r.empeno))) {
                fail(`Duplicate employee number ${r.empeno} in employee master. Upload blocked.`);
            }
            empMap.set(Number(r.empeno), {
                empsno: Number(r.empsno),
                empnam: String(r.empnam ?? ''),
                active: r.empactflg === 'Y',
            });
        }

        const checkedRows: Array<{
            empeno: string;
            empsno: number | null;
            empnam: string;
            found: boolean;
            trnamt: number;
            selected: boolean;
        }> = [];

        let totalAmount = 0;

        for (const row of rows) {
            const rawEmp = String(row.empeno ?? '').trim();
            if (!rawEmp) {
                continue;
            }

            const empNo = parseEmpNo(rawEmp);
            const emp = empNo !== null ? empMap.get(empNo) : undefined;
            if (!emp) {
                fail(`Employee ${rawEmp} does not exist. Upload blocked.`);
            }
            if (!emp.active) {
                fail(`Employee ${rawEmp} is inactive. Upload blocked.`);
            }
            const trnamt = parseAmount(row.trnamt);

            checkedRows.push({
                empeno: rawEmp,
                empsno: emp?.empsno ?? null,
                empnam: emp ? emp.empnam : 'Not Found',
                found: Boolean(emp),
                trnamt,
                selected: Boolean(emp),
            });

            totalAmount += trnamt;
        }

        res.status(200).json({
            sysrno,
            sysdes,
            totalAmount,
            warning,
            rows: checkedRows,
        });
    },

    // Save selected Excel transaction rows into p_trnmast and p_hstmast
    async save(req: Request, res: Response): Promise<void> {
        const rights = res.locals.access?.updtrn_excel;
        if (!rights?.add && !rights?.amend) {
            res.status(403).json({ message: 'You do not have permission to upload transactions' });
            return;
        }

        const body = req.body ?? {};
        const sysrno = requiredType(body.sysrno);
        const rows = validatedRows(body.rows);

        //------------------------ SQL: Fetch current payroll period
        const periodRes = await pool.query(
            `SELECT sysdes
             FROM p_sysmast
             WHERE sysrtp = 7 AND sysrno = '001'
             LIMIT 1`
        );
        const period: string | null = periodRes.rows[0]?.sysdes ?? null;
        const now = new Date();
        const hstyer = period ? Number(period.slice(0, 4)) : now.getFullYear();
        const hstmon = period ? Number(period.slice(5, 7)) : now.getMonth() + 1;

        const username = req.user!.usr;
        let updatedCount = 0;
        const notFound: string[] = [];

        const client = await pool.connect();
        try {
            //------------------------ SQL: Begin transaction
            await client.query('BEGIN');

            //------------------------ SQL: Lock and fetch configured transaction types
            const typeRes = await client.query('SELECT sysrno, sysdes FROM p_sysmast WHERE sysrtp = 4 FOR SHARE');
            matchingType(body.headerType, sysrno, typeRes.rows);

            for (const row of rows) {
                const rawEmp = String(row.empeno ?? '').trim();
                const empNo = parseEmpNo(rawEmp);
                const trnamt = parseAmount(row.trnamt);

                if (empNo === null) {
                    fail(`Invalid employee number ${rawEmp}`);
                }

                //------------------------ SQL: Lock and fetch employee master record
                const empRes = await client.query(
                    `SELECT empsno, empeno, empactflg
                     FROM p_empmast
                     WHERE empeno = $1
                     FOR SHARE`,
                    [empNo]
                );

                if (empRes.rowCount !== 1) {
                    fail(`Employee ${rawEmp} is missing or has duplicate employee numbers. Upload blocked.`);
                }
                if (empRes.rows[0].empactflg !== 'Y') {
                    fail(`Employee ${rawEmp} is inactive. Upload blocked.`);
                }

                const empsno = Number(empRes.rows[0].empsno);

                //------------------------ SQL: Check existing transaction in p_trnmast
                const trnRes = await client.query(
                    'SELECT trnsno FROM p_trnmast WHERE trntyp = $1 AND trnempsno = $2',
                    [sysrno, empsno]
                );

                if (trnRes.rowCount) {
                    if (!rights.amend) {
                        throw Object.assign(new Error('You do not have permission to amend existing transactions'), { status: 403 });
                    }
                    //------------------------ SQL: Update existing transaction amount and audit fields
                    await client.query(
                        `UPDATE p_trnmast
                         SET trnamt = $1,
                             trnucdame = $2,
                             trnameddt = CURRENT_DATE,
                             trnametime = LOCALTIME
                         WHERE trnsno = $3`,
                        [trnamt, username, trnRes.rows[0].trnsno]
                    );
                } else {
                    if (!rights.add) {
                        throw Object.assign(new Error('You do not have permission to add transactions'), { status: 403 });
                    }
                    //------------------------ SQL: Insert new transaction into p_trnmast
                    await client.query(
                        `INSERT INTO p_trnmast (
                            trntyp, trnempsno, trnamt,
                            trnucdnew, trnentddt, trnenttime
                         )
                         VALUES ($1, $2, $3, $4, CURRENT_DATE, LOCALTIME)`,
                        [sysrno, empsno, trnamt, username]
                    );
                }

                //------------------------ SQL: Delete existing history record for period
                await client.query(
                    `DELETE FROM p_hstmast
                     WHERE hstempsno = $1 AND hsttyp = $2 AND hstyer = $3 AND hstmon = $4`,
                    [empsno, sysrno, hstyer, hstmon]
                );

                //------------------------ SQL: Insert transaction history record into p_hstmast
                await client.query(
                    `INSERT INTO p_hstmast (
                        hstempsno, hsttyp, hstyer, hstmon, hstamt, hstempeno,
                        hstucdnew, hstentddt, hstenttime
                     )
                     VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_DATE, LOCALTIME)`,
                    [empsno, sysrno, hstyer, hstmon, trnamt, String(empNo), username]
                );

                updatedCount += 1;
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
            updatedCount,
            notFound,
            message: notFound.length > 0
                ? `Transaction(s) Updated (${updatedCount} saved, ${notFound.length} not found: ${notFound.join(', ')})`
                : `Transaction(s) Updated..!! (${updatedCount} saved)`,
        });
    },

    // Map validation errors to HTTP 400
    handleError(error: unknown, _req: Request, res: Response, next: NextFunction): void {
        const e = error as { status?: number; message?: string };
        if (e.status === 400 || e.status === 403) {
            res.status(e.status).json({ message: e.message });
            return;
        }
        next(error);
    },
};
