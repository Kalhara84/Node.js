import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

// Validate required positive integer
function requiredInt(value: unknown, label: string): number {
    const raw = String(value ?? '').trim();
    if (!raw || !/^\d+$/.test(raw)) {
        fail(`Invalid ${label}`);
    }
    const n = Number(raw);
    if (!Number.isSafeInteger(n) || n < 1 || n > 2147483647) {
        fail(`Invalid ${label}`);
    }
    return n;
}

// Validate optional positive integer
function optionalInt(value: unknown, label: string): number | null {
    const raw = String(value ?? '').trim();
    if (!raw) {
        return null;
    }
    return requiredInt(raw, label);
}

// Validate transaction type code
function requiredCode(value: unknown, label: string): string {
    const code = typeof value === 'string' ? value.trim() : String(value ?? '').trim();
    if (!code) {
        fail(`${label} is required`);
    }
    if (code.length > 10) {
        fail(`Invalid ${label}`);
    }
    return code;
}

// Validate amount (0..999999999999.99)
function requiredAmount(value: unknown): number {
    const raw = String(value ?? '').replace(/,/g, '').trim();
    if (!raw) {
        fail('Amount is required');
    }
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0 || num > 999999999999.99) {
        fail('Amount must be between 0 and 999999999999.99');
    }
    return num;
}

export const PTrfenterController = {
    // Load filter options, employee defaults, transaction types, and payroll period
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, departments, sections, employees, trnTypes, period] = await Promise.all([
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
            //------------------------ SQL: Fetch employee sections
            pool.query(
                `SELECT syssno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 261
                 ORDER BY sysrno`
            ),
            //------------------------ SQL: Fetch active employees
            pool.query(
                `SELECT empeno, empnam
                 FROM p_empmast
                 WHERE empactflg = 'Y'
                 ORDER BY empeno ASC`
            ),
            //------------------------ SQL: Fetch transferable transaction types
            pool.query(
                `SELECT sysrno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 4
                   AND ((sysrno >= '001' AND sysrno <= '089') OR sysrno = '092')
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

        const empList = employees.rows;

        res.json({
            locations: locations.rows,
            departments: departments.rows,
            sections: sections.rows,
            employees: empList,
            defaultEmpFrom: empList[0]?.empeno ? String(empList[0].empeno) : '',
            defaultEmpTo: empList.length > 0 ? String(empList[empList.length - 1].empeno) : '',
            trnTypes: trnTypes.rows,
            period: period.rows[0]?.sysdes ?? null,
        });
    },

    // Load active employees filtered by optional location, department, and section
    async employees(req: Request, res: Response): Promise<void> {
        const locsno = optionalInt(req.query.locsno, 'location');
        const depsno = optionalInt(req.query.depsno, 'department');
        const secsno = optionalInt(req.query.secsno, 'section');

        const conditions = ["empactflg = 'Y'"];
        const params: unknown[] = [];

        if (locsno !== null) {
            params.push(locsno);
            conditions.push(`emplocsno = $${params.length}`);
        }
        if (depsno !== null) {
            params.push(depsno);
            conditions.push(`empdepsno = $${params.length}`);
        }
        if (secsno !== null) {
            params.push(secsno);
            conditions.push(`empsecsno = $${params.length}`);
        }

        //------------------------ SQL: Fetch filtered active employees
        const result = await pool.query(
            `SELECT empeno, empnam
             FROM p_empmast
             WHERE ${conditions.join(' AND ')}
             ORDER BY empeno ASC`,
            params
        );

        res.json({ employees: result.rows });
    },

    // Transfer fixed / added / deducted amount to p_trnmast for the selected employee range
    async transfer(req: Request, res: Response): Promise<void> {
        const rights = res.locals.access?.p_trfenter;
        if (!rights?.add && !rights?.amend) {
            res.status(403).json({ message: 'You do not have permission to transfer fixed amounts' });
            return;
        }

        const body = req.body ?? {};
        const empsno1 = requiredInt(body.empsno1, 'From EMP #');
        const empsno2 = requiredInt(body.empsno2, 'To EMP #');
        const systyp = requiredCode(body.systyp, 'Transaction Type');
        const sysamt = requiredAmount(body.sysamt);
        const trfselect = ['add', 'ded', 'nml'].includes(String(body.trfselect))
            ? (String(body.trfselect) as 'add' | 'ded' | 'nml')
            : fail('Transfer Option must be add, ded, or nml');
        const locsno = optionalInt(body.locsno, 'location');
        const depsno = optionalInt(body.depsno, 'department');
        const secsno = optionalInt(body.secsno, 'section');

        const conditions = ['empeno >= $1', 'empeno <= $2', "empactflg = 'Y'"];
        const params: unknown[] = [empsno1, empsno2];

        if (locsno !== null) {
            params.push(locsno);
            conditions.push(`emplocsno = $${params.length}`);
        }
        if (depsno !== null) {
            params.push(depsno);
            conditions.push(`empdepsno = $${params.length}`);
        }
        if (secsno !== null) {
            params.push(secsno);
            conditions.push(`empsecsno = $${params.length}`);
        }

        const username = req.user!.usr;
        let empCount = 0;
        let count = 0;

        const client = await pool.connect();
        try {
            //------------------------ SQL: Begin transaction
            await client.query('BEGIN');

            //------------------------ SQL: Fetch active employee IDs within selected range and filters
            const empRes = await client.query(
                `SELECT empsno
                 FROM p_empmast
                 WHERE ${conditions.join(' AND ')}
                 ORDER BY empsno ASC`,
                params
            );

            empCount = empRes.rows.length;

            for (const row of empRes.rows) {
                const empsno = Number(row.empsno);
                let totamt = 0;

                //------------------------ SQL: Fetch existing transaction amount for employee and type
                const trnRes = await client.query(
                    'SELECT trnamt FROM p_trnmast WHERE trnempsno = $1 AND trntyp = $2',
                    [empsno, systyp]
                );

                if (trnRes.rowCount) {
                    const trnamt = Number(trnRes.rows[0].trnamt ?? 0);
                    //------------------------ SQL: Delete existing transaction for employee and type
                    await client.query(
                        'DELETE FROM p_trnmast WHERE trnempsno = $1 AND trntyp = $2',
                        [empsno, systyp]
                    );

                    if (trfselect === 'add') {
                        totamt = trnamt + sysamt;
                    } else if (trfselect === 'ded') {
                        totamt = trnamt - sysamt;
                    }
                }

                if (trfselect === 'nml') {
                    totamt = sysamt;
                }

                if (totamt > 0) {
                    //------------------------ SQL: Insert transferred transaction amount
                    await client.query(
                        `INSERT INTO p_trnmast (
                            trnempsno, trntyp, trnamt,
                            trnucdnew, trnentddt, trnenttime
                         )
                         VALUES ($1, $2, $3, $4, CURRENT_DATE, LOCALTIME)`,
                        [empsno, systyp, totamt, username]
                    );
                    count += 1;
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
            count,
            found: empCount > 0,
            message: empCount > 0
                ? `Fixed Amounts Transferred: ${count} Record(s) Inserted`
                : 'Records Not Found',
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
