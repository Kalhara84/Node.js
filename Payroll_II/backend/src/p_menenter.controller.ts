import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

// Validate and parse an integer within an inclusive range
function requiredIntInRange(value: unknown, label: string, min: number, max: number): number {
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
    if (!Number.isSafeInteger(n) || n < min || n > max) {
        fail(`${label} must be between ${min} and ${max}`);
    }

    return n;
}

// Format YYYY-MM-DD as MMM-YYYY (matching PHP substr($te_frddtf, -8))
function formatMonthLabel(period: string): string {
    const d = new Date(`${period}T00:00:00`);
    if (Number.isNaN(d.getTime())) {
        return period;
    }
    return `${d.toLocaleDateString('en-US', { month: 'short' })}-${d.getFullYear()}`;
}

export const PMenenterController = {
    //------------------------ Load current payroll period (sysrtp='7', sysrno='001') & default Year/Month
    async options(_req: Request, res: Response): Promise<void> {
        const periodRes = await pool.query(
            `SELECT sysdes
             FROM p_sysmast
             WHERE sysrtp = 7 AND sysrno = '001'
             LIMIT 1`
        );

        let teFrddt: string | null = null;
        let teYear = '';
        let teMon = '';

        if (periodRes.rows.length > 0 && periodRes.rows[0].sysdes) {
            teFrddt = String(periodRes.rows[0].sysdes).trim();
            if (/^\d{4}-\d{2}-\d{2}$/.test(teFrddt)) {
                teYear = teFrddt.slice(0, 4);
                teMon = String(Number(teFrddt.slice(5, 7)));
            }
        }

        const now = new Date();
        const defaultYear = String(now.getFullYear());
        const defaultMon = String(now.getMonth() + 1);

        res.json({
            te_frddt: teFrddt,
            te_year: teYear,
            te_mon: teMon,
            defaultYear,
            defaultMon,
        });
    },

    //------------------------ Month End Programme : Archive p_trnmast -> p_hstmast, Update COB (091) & Loans (050..089), Advance sysmast, Truncate p_trnmast
    async run(req: Request, res: Response): Promise<void> {
        const rights = res.locals.access?.p_menenter;
        if (!rights?.add && !rights?.amend) {
            res.status(403).json({ message: 'You do not have permission to run Month End Programme' });
            return;
        }

        const body = req.body ?? {};
        const teHstyer = requiredIntInRange(body.hstyer, 'Year', 1980, 3000);
        const teHstmon = requiredIntInRange(body.hstmon, 'Month', 1, 12);
        const teUcdnew = req.user!.usr;

        const warnings: string[] = [];
        let count = 0;
        let nextPeriod = '';
        let completed = false;

        const client = await pool.connect();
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
                fail('Current Process Month is Not Found in sysmast 7,001');
            }

            const teYear = Number(teFrddt.slice(0, 4));
            const teMon = Number(teFrddt.slice(5, 7));

            if (teYear !== teHstyer || teMon !== teHstmon) {
                fail('Current Process Month is Not Found in sysmast 7,001');
            }

            const sqlEmpseek = `
                SELECT
                    t.trnempsno,
                    t.trntyp,
                    t.trnamt,
                    e.empnam,
                    s.sysdes,
                    e.empeno
                FROM p_trnmast t
                LEFT JOIN p_empmast e ON t.trnempsno = e.empsno
                LEFT JOIN p_sysmast s ON t.trntyp = s.sysrno AND s.sysrtp = 4
                WHERE e.empactflg = 'Y'
                ORDER BY t.trnempsno
            `;

            const resultEmpseek = await client.query(sqlEmpseek);

            if (resultEmpseek.rows.length > 0) {
                let idx = 0;
                while (idx < resultEmpseek.rows.length) {
                    const fieldsEmpseek = resultEmpseek.rows[idx];
                    const teTrnempsno = Number(fieldsEmpseek.trnempsno);
                    const teEmpnam = String(fieldsEmpseek.empnam ?? '');
                    const teSysdes = String(fieldsEmpseek.sysdes ?? '');
                    const teTrntyp = String(fieldsEmpseek.trntyp ?? '');
                    const teTrnamt = Number(fieldsEmpseek.trnamt) || 0;
                    const teEmpeno = String(fieldsEmpseek.empeno ?? '');

                    //------------------------ Check if record already exists in p_hstmast
                    const resultHstseek = await client.query(
                        `SELECT hstamt
                         FROM p_hstmast
                         WHERE hstempsno = $1
                           AND hsttyp = $2
                           AND hstyer = $3
                           AND hstmon = $4`,
                        [teTrnempsno, teTrntyp, teHstyer, teHstmon]
                    );

                    if (resultHstseek.rows.length > 0) {
                        warnings.push(
                            `Type : ${teSysdes} , Already Inserted to History File for Emp : ${teEmpnam}`
                        );
                    } else {
                        //---------------- Insert p_hstmast ----------------------------------------//
                        await client.query(
                            `INSERT INTO p_hstmast (
                                hstempsno, hsttyp, hstyer, hstmon, hstamt,
                                hstempeno, hstucdnew, hstentddt, hstenttime
                             )
                             VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_DATE, LOCALTIME)`,
                            [teTrnempsno, teTrntyp, teHstyer, teHstmon, teTrnamt, teEmpeno, teUcdnew]
                        );

                        //---------------- Update empmast (091 - THIS MONTH COIN) ----------------//
                        if (teTrntyp === '091') {
                            await client.query(
                                `UPDATE p_empmast
                                 SET empcob = $1,
                                     empucdame = $2,
                                     empameddt = CURRENT_DATE,
                                     empametime = LOCALTIME
                                 WHERE empsno = $3`,
                                [teTrnamt, teUcdnew, teTrnempsno]
                            );
                        }

                        //---------------- Update p_lonmast (050..089 Deductions) ----------------//
                        if (teTrntyp >= '050' && teTrntyp <= '089') {
                            const resultLon = await client.query(
                                `SELECT lonout, londedamt, londidinstol
                                 FROM p_lonmast
                                 WHERE lonempsno = $1 AND lontyp = $2`,
                                [teTrnempsno, teTrntyp]
                            );

                            if (resultLon.rows.length > 0) {
                                const fieldsLon = resultLon.rows[0];
                                let teLonout = Number(fieldsLon.lonout) || 0;
                                let teLondedamt = Number(fieldsLon.londedamt) || 0;
                                let teLondidinstol = Number(fieldsLon.londidinstol) || 0;

                                if (teLondedamt === 0) {
                                    teLonout = teLonout - teTrnamt;
                                } else {
                                    teLonout = teLonout - teLondedamt;
                                }

                                if (teLondedamt === 0) {
                                    // keep 0
                                } else {
                                    teLondedamt = 0;
                                }

                                teLondidinstol += 1;

                                await client.query(
                                    `UPDATE p_lonmast
                                     SET lonout = $1,
                                         londedamt = $2,
                                         londidinstol = $3,
                                         lonucdame = $4,
                                         lonameddt = CURRENT_DATE,
                                         lonametime = LOCALTIME
                                     WHERE lonempsno = $5 AND lontyp = $6`,
                                    [teLonout, teLondedamt, teLondidinstol, teUcdnew, teTrnempsno, teTrntyp]
                                );

                                if (teLonout <= 0) {
                                    await client.query(
                                        `DELETE FROM p_lonmast
                                         WHERE lonempsno = $1 AND lontyp = $2`,
                                        [teTrnempsno, teTrntyp]
                                    );
                                }
                            }
                        }
                    }

                    count += 1;
                    idx += 1;
                }

                //---------------- Update p_sysmast - Month of Pay Cal ----------------//
                const nextDateRes = await client.query(
                    `SELECT ($1::date + interval '1 month')::date::text AS nextddt`,
                    [teFrddt]
                );
                nextPeriod = String(nextDateRes.rows[0].nextddt);

                await client.query(
                    `UPDATE p_sysmast
                     SET sysdes = $1,
                         sysucdame = $2,
                         sysameddt = CURRENT_DATE,
                         sysametime = LOCALTIME
                     WHERE sysrtp = 7 AND sysrno = '001'`,
                    [nextPeriod, teUcdnew]
                );

                //---------------- Delete p_trnmast -----------------------------------//
                await client.query('TRUNCATE TABLE p_trnmast');

                //---------------- Log month-end run (p_logmast) ----------------------//
                const teMonth = formatMonthLabel(teFrddt);
                await client.query(
                    `INSERT INTO p_logmast (logucd, logddt, logtime, logprgnam, logaction, logdes)
                     VALUES ($1, CURRENT_DATE, LOCALTIME, 'p_menenter.php', 'MONTEND', $2)`,
                    [teUcdnew, `Run Month End for Month-"${teMonth}"`]
                );

                completed = true;
            }

            await client.query('COMMIT');
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

        if (completed) {
            res.status(200).json({
                completed: true,
                count,
                nextPeriod,
                warnings,
                message: 'History File Updation Successfully Completed',
            });
        } else {
            res.status(200).json({
                completed: false,
                count: 0,
                nextPeriod: null,
                warnings,
                message: 'Transactions Not Found',
            });
        }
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
