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

export const PPtrenter1Controller = {
    // Load filter options, employee defaults, permanent transaction type defaults, and payroll period
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, departments, sections, employees, ptrTypes, period] = await Promise.all([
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
            //------------------------ SQL: Fetch section options
            pool.query(
                `SELECT syssno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 261
                 ORDER BY sysrno`
            ),
            //------------------------ SQL: Fetch active employees with location names
            pool.query(
                `SELECT e.empeno, e.empepfno, e.empnam, l.locnam
                 FROM p_empmast e
                 LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
                 WHERE e.empactflg = 'Y'
                 ORDER BY e.empeno ASC`
            ),
            //------------------------ SQL: Fetch permanent transaction types
            pool.query(
                `SELECT typ4.sysrno, typ4.sysdes
                 FROM p_sysmast typ51
                 LEFT JOIN p_sysmast typ4
                    ON typ51.sysdes = typ4.sysrno AND typ4.sysrtp = 4
                 WHERE typ51.sysrtp = 51
                   AND typ4.sysrno IS NOT NULL
                 ORDER BY typ51.sysrno ASC`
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
        const typeList = ptrTypes.rows;

        res.json({
            locations: locations.rows,
            departments: departments.rows,
            sections: sections.rows,
            employees: empList,
            defaultEmpFrom: empList[0]?.empeno ? String(empList[0].empeno) : '',
            defaultEmpTo: empList.length > 0 ? String(empList[empList.length - 1].empeno) : '',
            ptrTypes: typeList,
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

        //------------------------ SQL: Fetch filtered active employees with location names
        const result = await pool.query(
            `SELECT e.empeno, e.empepfno, e.empnam, l.locnam
             FROM p_empmast e
             LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
             WHERE ${conditions.join(' AND ')}
             ORDER BY e.empeno ASC`,
            params
        );

        res.json({ employees: result.rows });
    },

    // Transfer permanent transactions from p_ptrmast into p_trnmast for the selected range
    async transfer(req: Request, res: Response): Promise<void> {
        const rights = res.locals.access?.p_ptrenter1;
        if (!rights?.add && !rights?.amend) {
            res.status(403).json({ message: 'You do not have permission to transfer permanent transactions' });
            return;
        }

        const body = req.body ?? {};
        const ptrempsno1 = requiredInt(body.ptrempsno1, 'From EMP #');
        const ptrempsno2 = requiredInt(body.ptrempsno2, 'To EMP #');
        const ptrtyp1 = requiredCode(body.ptrtyp1, 'From Trn.Typ.');
        const ptrtyp2 = requiredCode(body.ptrtyp2, 'To Trn.Typ.');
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

            //------------------------ SQL: Clear existing transactions in employee and type range
            await client.query(
                `DELETE FROM p_trnmast
                 WHERE trntyp >= $1 AND trntyp <= $2
                   AND trnempsno IN (
                       SELECT empsno FROM p_empmast
                       WHERE empeno >= $3 AND empeno <= $4 ${filterClause}
                   )`,
                [ptrtyp1, ptrtyp2, ptrempsno1, ptrempsno2, ...empFilterParams]
            );

            //------------------------ SQL: Fetch permanent transactions matching range and filters
            const seekRes = await client.query(
                `SELECT p.ptrempsno, p.ptrtyp, p.ptramt
                 FROM p_ptrmast p
                 LEFT JOIN p_empmast e ON p.ptrempsno = e.empsno
                 WHERE e.empeno >= $3 AND e.empeno <= $4
                   ${filterClause}
                   AND p.ptrtyp >= $1 AND p.ptrtyp <= $2
                 ORDER BY p.ptrempsno ASC`,
                [ptrtyp1, ptrtyp2, ptrempsno1, ptrempsno2, ...empFilterParams]
            );

            for (const row of seekRes.rows) {
                const ptrempsno = Number(row.ptrempsno);
                const ptrtyp = String(row.ptrtyp);
                const ptramt = Number(row.ptramt ?? 0);

                //------------------------ SQL: Delete existing transaction for employee and type
                await client.query(
                    'DELETE FROM p_trnmast WHERE trnempsno = $1 AND trntyp = $2',
                    [ptrempsno, ptrtyp]
                );

                //------------------------ SQL: Insert transferred permanent transaction record
                await client.query(
                    `INSERT INTO p_trnmast (
                        trnempsno, trntyp, trnamt,
                        trnucdnew, trnentddt, trnenttime
                     )
                     VALUES ($1, $2, $3, $4, CURRENT_DATE, LOCALTIME)`,
                    [ptrempsno, ptrtyp, ptramt, username]
                );

                count += 1;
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
            found: count > 0,
            message: count > 0
                ? `Permanent Transactions Transferred: ${count} Record(s) Inserted`
                : 'Permanent Transactions Not Found for selected Employee(s)',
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
