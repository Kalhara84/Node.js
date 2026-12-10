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

export const PLonenterController = {
    // Load filter options, employee range defaults, loan type range defaults, and payroll period
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, departments, sections, employees, loanTypes, period] = await Promise.all([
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
            //------------------------ SQL: Fetch active employees ordered by employee number
            pool.query(
                `SELECT empeno, empepfno, empnam
                 FROM p_empmast
                 WHERE empactflg = 'Y'
                 ORDER BY empeno ASC`
            ),
            //------------------------ SQL: Fetch loan transaction types from system master
            pool.query(
                `SELECT sysrno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 2
                 ORDER BY sysrno ASC`
            ),
            //------------------------ SQL: Fetch current payroll period description
            pool.query(
                `SELECT sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 7 AND sysrno = '001'
                 LIMIT 1`
            ),
        ]);

        const empList = employees.rows;
        const typeList = loanTypes.rows;

        res.json({
            locations: locations.rows,
            departments: departments.rows,
            sections: sections.rows,
            employees: empList,
            defaultEmpFrom: empList[0]?.empeno ? String(empList[0].empeno) : '',
            defaultEmpTo: empList.length > 0 ? String(empList[empList.length - 1].empeno) : '',
            loanTypes: typeList,
            defaultTypFrom: typeList[0]?.sysrno ? String(typeList[0].sysrno) : '',
            defaultTypTo: typeList.length > 0 ? String(typeList[typeList.length - 1].sysrno) : '',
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

        //------------------------ SQL: Fetch active employees matching location, department, and section filters
        const result = await pool.query(
            `SELECT empeno, empepfno, empnam
             FROM p_empmast
             WHERE ${conditions.join(' AND ')}
             ORDER BY empeno ASC`,
            params
        );

        res.json({ employees: result.rows });
    },

    // Transfer active loan instalments from p_lonmast into p_trnmast for the selected range
    async transfer(req: Request, res: Response): Promise<void> {
        const rights = res.locals.access?.p_lonenter;
        if (!rights?.add && !rights?.amend) {
            res.status(403).json({ message: 'You do not have permission to transfer loans' });
            return;
        }
        const body = req.body ?? {};
        const lonempsno1 = requiredInt(body.lonempsno1, 'From EMP #');
        const lonempsno2 = requiredInt(body.lonempsno2, 'To EMP #');
        const lontyp1 = requiredCode(body.lontyp1, 'From Trn.Typ.');
        const lontyp2 = requiredCode(body.lontyp2, 'To Trn.Typ.');
        const locsno = optionalInt(body.locsno, 'location');
        const depsno = optionalInt(body.depsno, 'department');
        const secsno = optionalInt(body.secsno, 'section');

        const empFilters: string[] = [];
        const empFilterParams: unknown[] = [];

        if (locsno !== null) {
            empFilterParams.push(locsno);
            empFilters.push(`emplocsno = $${empFilterParams.length + 4}`);
        }
        if (depsno !== null) {
            empFilterParams.push(depsno);
            empFilters.push(`empdepsno = $${empFilterParams.length + 4}`);
        }
        if (secsno !== null) {
            empFilterParams.push(secsno);
            empFilters.push(`empsecsno = $${empFilterParams.length + 4}`);
        }

        const filterClause = empFilters.length > 0 ? `AND ${empFilters.join(' AND ')}` : '';
        const username = req.user!.usr;
        let count = 0;

        const client = await pool.connect();
        try {
            //------------------------ SQL: Begin transaction
            await client.query('BEGIN');

            //------------------------ SQL: Delete existing loan transactions in selected range before re-transferring
            await client.query(
                `DELETE FROM p_trnmast
                 WHERE trntyp >= $1 AND trntyp <= $2
                   AND trnempsno IN (
                       SELECT empsno FROM p_empmast
                       WHERE empeno >= $3 AND empeno <= $4 ${filterClause}
                   )`,
                [lontyp1, lontyp2, lonempsno1, lonempsno2, ...empFilterParams]
            );

            //------------------------ SQL: Fetch matching loan master records for selected employee and loan type ranges
            const seekRes = await client.query(
                `SELECT l.lonempsno, l.lontyp, l.lonins, l.lonout, l.londedamt
                 FROM p_lonmast l
                 LEFT JOIN p_empmast e ON l.lonempsno = e.empsno
                 WHERE e.empeno >= $3 AND e.empeno <= $4
                   AND l.lontyp >= $1 AND l.lontyp <= $2
                   ${filterClause}
                 ORDER BY l.lonempsno ASC`,
                [lontyp1, lontyp2, lonempsno1, lonempsno2, ...empFilterParams]
            );

            for (const row of seekRes.rows) {
                const lonempsno = Number(row.lonempsno);
                const lontyp = String(row.lontyp);
                let amt = Number(row.lonins ?? 0);
                const lonout = Number(row.lonout ?? 0);
                const londedamt = Number(row.londedamt ?? 0);

                if (lonout < amt) {
                    amt = lonout;
                }
                if (lonout !== 0 && londedamt !== 0) {
                    amt = londedamt;
                }

                //------------------------ SQL: Remove any existing transaction for employee and loan type
                await client.query(
                    'DELETE FROM p_trnmast WHERE trnempsno = $1 AND trntyp = $2',
                    [lonempsno, lontyp]
                );

                //------------------------ SQL: Insert transferred loan deduction transaction into p_trnmast
                await client.query(
                    `INSERT INTO p_trnmast (
                        trnempsno, trntyp, trnamt,
                        trnucdnew, trnentddt, trnenttime
                     )
                     VALUES ($1, $2, $3, $4, CURRENT_DATE, LOCALTIME)`,
                    [lonempsno, lontyp, amt, username]
                );

                count += 1;
            }

            //------------------------ SQL: Commit transaction
            await client.query('COMMIT');
        } catch (error) {
            //------------------------ SQL: Rollback transaction on error
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

        res.status(200).json({
            count,
            found: count > 0,
            message: count > 0
                ? `Loans Transferred: ${count} Record(s) Inserted`
                : 'Loan(s) Not Found for selected Employee(s)',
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
