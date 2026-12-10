import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

// Validate and parse a positive integer ID
function requiredId(value: unknown, label: string): number {
    let raw = '';
    if (typeof value === 'string') {
        raw = value.trim();
    } else if (typeof value === 'number') {
        raw = String(value).trim();
    } else {
        raw = String(value ?? '').trim();
    }

    if (!raw || !/^\d+$/.test(raw)) {
        fail(`Invalid ${label}`);
    }

    const n = Number(raw);
    if (!Number.isSafeInteger(n) || n < 1 || n > 2147483647) {
        fail(`Invalid ${label}`);
    }

    return n;
}

// Validate optional positive integer ID
function optionalId(value: unknown, label: string): number | null {
    if (value === undefined || value === null) {
        return null;
    }

    const raw = String(value).trim();
    if (raw === '') {
        return null;
    }

    return requiredId(raw, label);
}

// Build SQL filter conditions for location, department, section, and area
function buildFilterConditions(
    locsno: number | null,
    depsno: number | null,
    secsno: number | null,
    aresno: number | null,
    params: unknown[]
): string[] {
    const conditions: string[] = [];

    if (depsno !== null) {
        params.push(depsno);
        conditions.push(`e.empdepsno = $${params.length}`);
    }

    if (locsno !== null) {
        params.push(locsno);
        conditions.push(`e.emplocsno = $${params.length}`);
    }

    if (secsno !== null) {
        params.push(secsno);
        conditions.push(`e.empsecsno = $${params.length}`);
    }

    if (aresno !== null) {
        params.push(aresno);
        conditions.push(`e.emparesno = $${params.length}`);
    }

    return conditions;
}

export const ATransfernopController = {
    //------------------------ Load filter options (Loc, Dep, Sec, Are) & current payroll period
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, departments, sections, areas, period] = await Promise.all([
            pool.query(
                `SELECT DISTINCT l.locsno, l.locnam
                 FROM p_empmast e
                 LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
                 WHERE l.locsno IS NOT NULL
                 ORDER BY l.locnam`
            ),
            pool.query(
                `SELECT depsno, depdes
                 FROM p_depmast
                 ORDER BY depdes`
            ),
            pool.query(
                `SELECT syssno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 261
                 ORDER BY sysrno`
            ),
            pool.query(
                `SELECT syssno, sysdes
                 FROM a_sysmast
                 WHERE sysrtp = 202
                 ORDER BY sysrno`
            ),
            pool.query(
                `SELECT sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 7 AND sysrno = '001'
                 LIMIT 1`
            ),
        ]);

        let teFrddt: string | null = null;
        if (period.rows.length > 0 && period.rows[0].sysdes) {
            teFrddt = String(period.rows[0].sysdes).trim();
        }

        res.json({
            locations: locations.rows,
            departments: departments.rows,
            sections: sections.rows,
            areas: areas.rows,
            period: teFrddt,
        });
    },

    //------------------------ CHECK : Pending No-Pay Days from a_levtran (empactflg='Y', empnopflg='Y', leavenp>0, levdelflg!='D', levtrfpay!='y')
    async check(req: Request, res: Response): Promise<void> {
        const teLonlocsno = optionalId(req.query.lonlocsno, 'Location');
        const teDepsno = optionalId(req.query.depsno, 'Department');
        const teSecsno = optionalId(req.query.secsno, 'Section');
        const teAresno = optionalId(req.query.aresno, 'Area');

        const periodRes = await pool.query(
            `SELECT sysdes
             FROM p_sysmast
             WHERE sysrtp = 7 AND sysrno = '001'
             LIMIT 1`
        );

        let teFrddt = '';
        if (periodRes.rows.length > 0 && periodRes.rows[0].sysdes) {
            teFrddt = String(periodRes.rows[0].sysdes).trim();
        }

        if (!teFrddt || !/^\d{4}-\d{2}-\d{2}$/.test(teFrddt)) {
            fail('Payroll date (sysrtp=7, sysrno=001) not configured');
        }

        const lastDateRes = await pool.query(
            `SELECT (date_trunc('month', $1::date) + interval '1 month - 1 day')::date::text AS lastdate`,
            [teFrddt]
        );
        const teToddt = String(lastDateRes.rows[0].lastdate);

        const params: unknown[] = [teFrddt, teToddt];
        const extraConditions = buildFilterConditions(
            teLonlocsno,
            teDepsno,
            teSecsno,
            teAresno,
            params
        );

        let filterSql = '';
        for (let i = 0; i < extraConditions.length; i++) {
            filterSql += ` AND ${extraConditions[i]}`;
        }

        const sqlEmpseek = `
            SELECT
                d.depdes,
                e.empmapcode,
                e.empnam,
                e.empsal,
                SUM(a.leavenp) AS leavenp,
                l.locnam,
                e.empepfno,
                e.empsno
            FROM a_levtran a
            LEFT JOIN p_empmast e ON a.levempsno = e.empsno
            LEFT JOIN p_depmast d ON e.empdepsno = d.depsno
            LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
            WHERE a.levddt >= $1::date
              AND a.levddt <= $2::date
              AND e.empactflg = 'Y'
              AND e.empnopflg = 'Y'
              AND a.leavenp > 0
              AND a.levdelflg != 'D'
              AND LOWER(a.levtrfpay) != 'y'
              ${filterSql}
            GROUP BY
                a.levempsno,
                e.empsno,
                e.empdepsno,
                d.depdes,
                e.empmapcode,
                e.empnam,
                e.empsal,
                l.locnam,
                e.empepfno
            ORDER BY e.empdepsno, a.levempsno
        `;

        const resultEmpseek = await pool.query(sqlEmpseek, params);

        res.json({
            te_frddt: teFrddt,
            te_toddt: teToddt,
            rows: resultEmpseek.rows,
        });
    },

    //------------------------ SAVE : Transfer No-Pay Days to p_trnmast (trntyp='112') & mark a_levtran.levtrfpay='Y'
    async save(req: Request, res: Response): Promise<void> {
        const rights = res.locals.access?.a_transfernop;
        if (!rights?.add && !rights?.amend) {
            res.status(403).json({ message: 'You do not have permission to save Transfer Nopay Days' });
            return;
        }

        const body = req.body ?? {};
        const teLonlocsno = optionalId(body.lonlocsno, 'Location');
        const teDepsno = optionalId(body.depsno, 'Department');
        const teSecsno = optionalId(body.secsno, 'Section');
        const teAresno = optionalId(body.aresno, 'Area');
        const teUcdnew = req.user!.usr;

        const client = await pool.connect();
        let insertedCount = 0;

        try {
            await client.query('BEGIN');

            const periodRes = await client.query(
                `SELECT sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 7 AND sysrno = '001'
                 LIMIT 1`
            );

            let teFrddt = '';
            if (periodRes.rows.length > 0 && periodRes.rows[0].sysdes) {
                teFrddt = String(periodRes.rows[0].sysdes).trim();
            }

            if (!teFrddt || !/^\d{4}-\d{2}-\d{2}$/.test(teFrddt)) {
                fail('Payroll date (sysrtp=7, sysrno=001) not configured');
            }

            const lastDateRes = await client.query(
                `SELECT (date_trunc('month', $1::date) + interval '1 month - 1 day')::date::text AS lastdate`,
                [teFrddt]
            );
            const teToddt = String(lastDateRes.rows[0].lastdate);

            const params: unknown[] = [teFrddt, teToddt];
            const extraConditions = buildFilterConditions(
                teLonlocsno,
                teDepsno,
                teSecsno,
                teAresno,
                params
            );

            let filterSql = '';
            for (let i = 0; i < extraConditions.length; i++) {
                filterSql += ` AND ${extraConditions[i]}`;
            }

            const sqlEmpseek = `
                SELECT
                    d.depdes,
                    e.empmapcode,
                    e.empnam,
                    e.empsal,
                    SUM(a.leavenp) AS leavenp,
                    l.locnam,
                    e.empepfno,
                    e.empsno
                FROM a_levtran a
                LEFT JOIN p_empmast e ON a.levempsno = e.empsno
                LEFT JOIN p_depmast d ON e.empdepsno = d.depsno
                LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
                WHERE a.levddt >= $1::date
                  AND a.levddt <= $2::date
                  AND e.empactflg = 'Y'
                  AND e.empnopflg = 'Y'
                  AND a.leavenp > 0
                  AND a.levdelflg != 'D'
                  AND LOWER(a.levtrfpay) != 'y'
                  ${filterSql}
                GROUP BY
                    a.levempsno,
                    e.empsno,
                    e.empdepsno,
                    d.depdes,
                    e.empmapcode,
                    e.empnam,
                    e.empsal,
                    l.locnam,
                    e.empepfno
                ORDER BY e.empdepsno, a.levempsno
            `;

            const resultEmpseek = await client.query(sqlEmpseek, params);

            let idx = 0;
            while (idx < resultEmpseek.rows.length) {
                const fldEmpseek = resultEmpseek.rows[idx];
                const teEmpsno = Number(fldEmpseek.empsno);
                const teLeavenp = Number(fldEmpseek.leavenp);
                const teTrntyp = '112';

                //------------------------ Delete existing No-Pay Days (trntyp='112') in p_trnmast
                await client.query(
                    `DELETE FROM p_trnmast
                     WHERE trnempsno = $1 AND trntyp = $2`,
                    [teEmpsno, teTrntyp]
                );

                //------------------------ Insert summed No-Pay Days into p_trnmast
                await client.query(
                    `INSERT INTO p_trnmast (
                        trnempsno, trntyp, trnamt,
                        trnucdnew, trnentddt, trnenttime
                     )
                     VALUES ($1, $2, $3, $4, CURRENT_DATE, LOCALTIME)`,
                    [teEmpsno, teTrntyp, teLeavenp, teUcdnew]
                );

                //------------------------ Mark a_levtran rows as transferred (levtrfpay='Y')
                await client.query(
                    `UPDATE a_levtran
                     SET levtrfpay = 'Y'
                     WHERE levempsno = $1
                       AND levddt >= $2::date
                       AND levddt <= $3::date`,
                    [teEmpsno, teFrddt, teToddt]
                );

                insertedCount += 1;
                idx += 1;
            }

            await client.query('COMMIT');
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

        res.status(200).json({
            count: insertedCount,
            message: insertedCount > 0 ? 'Records Insert' : 'Records Not Found',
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
