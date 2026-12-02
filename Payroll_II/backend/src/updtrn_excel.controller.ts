import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

interface ExcelRowInput {
    empeno?: unknown;
    trnamt?: unknown;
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
    if (!raw) {
        return 0;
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
            pool.query(
                `SELECT sysrno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 4
                 ORDER BY sysrno ASC`
            ),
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
        const rows = Array.isArray(body.rows) ? (body.rows as ExcelRowInput[]) : null;
        if (!rows) {
            fail('Excel rows are required');
        }

        const typeRes = await pool.query(
            `SELECT sysrno, sysdes
             FROM p_sysmast
             WHERE sysrtp = 4 AND sysrno = $1
             LIMIT 1`,
            [sysrno]
        );
        if (!typeRes.rowCount) {
            fail('No Transaction type selected!');
        }

        const sysdes = String(typeRes.rows[0].sysdes ?? '').trim();
        const warning =
            headerType && sysdes !== headerType
                ? `Excel header (B1) is "${headerType}", which differs from selected type "${sysdes}". Please verify before saving.`
                : null;

        const empRes = await pool.query(
            `SELECT empsno, empeno, empnam
             FROM p_empmast`
        );
        const empMap = new Map<number, { empsno: number; empnam: string }>();
        for (const r of empRes.rows) {
            empMap.set(Number(r.empeno), {
                empsno: Number(r.empsno),
                empnam: String(r.empnam ?? ''),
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
        const rows = Array.isArray(body.rows) ? (body.rows as ExcelRowInput[]) : null;
        if (!rows || rows.length === 0) {
            fail('No rows selected to save');
        }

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
            await client.query('BEGIN');

            for (const row of rows) {
                const rawEmp = String(row.empeno ?? '').trim();
                const empNo = parseEmpNo(rawEmp);
                const trnamt = parseAmount(row.trnamt);

                if (empNo === null) {
                    notFound.push(rawEmp);
                    continue;
                }

                const empRes = await client.query(
                    `SELECT empsno, empeno
                     FROM p_empmast
                     WHERE empactflg = 'Y' AND empeno = $1
                     ORDER BY empeno ASC
                     LIMIT 1`,
                    [empNo]
                );

                if (!empRes.rowCount) {
                    notFound.push(rawEmp);
                    continue;
                }

                const empsno = Number(empRes.rows[0].empsno);

                const trnRes = await client.query(
                    'SELECT trnsno FROM p_trnmast WHERE trntyp = $1 AND trnempsno = $2',
                    [sysrno, empsno]
                );

                if (trnRes.rowCount) {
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
                    await client.query(
                        `INSERT INTO p_trnmast (
                            trntyp, trnempsno, trnamt,
                            trnucdnew, trnentddt, trnenttime
                         )
                         VALUES ($1, $2, $3, $4, CURRENT_DATE, LOCALTIME)`,
                        [sysrno, empsno, trnamt, username]
                    );
                }

                await client.query(
                    `DELETE FROM p_hstmast
                     WHERE hstempsno = $1 AND hsttyp = $2 AND hstyer = $3 AND hstmon = $4`,
                    [empsno, sysrno, hstyer, hstmon]
                );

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

            await client.query('COMMIT');
        } catch (error) {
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
        if (e.status === 400) {
            res.status(400).json({ message: e.message });
            return;
        }
        next(error);
    },
};
