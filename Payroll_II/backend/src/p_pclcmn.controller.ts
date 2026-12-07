import type { NextFunction, Request, Response } from 'express';
import type { PoolClient } from 'pg';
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

// Round to N decimal places matching PHP round()
function roundTo(val: number, decimals = 2): number {
    const factor = 10 ** decimals;
    return Math.round((val + Number.EPSILON) * factor) / factor;
}

// Format YYYY-MM-DD as MMM-YYYY (matching PHP substr($te_frddtf, -8))
function formatMonthLabel(period: string): string {
    const d = new Date(`${period}T00:00:00`);
    if (Number.isNaN(d.getTime())) {
        return period;
    }
    return `${d.toLocaleDateString('en-US', { month: 'short' })}-${d.getFullYear()}`;
}

async function seekTrn(client: PoolClient, empsno: number, typ: string): Promise<number> {
    const res = await client.query(
        'SELECT trnamt FROM p_trnmast WHERE trnempsno = $1 AND trntyp = $2 LIMIT 1',
        [empsno, typ]
    );
    if (!res.rowCount) {
        return 0;
    }
    return Number(res.rows[0].trnamt) || 0;
}

async function mov1(
    client: PoolClient,
    empsno: number,
    typ: string,
    amt: number,
    username: string
): Promise<void> {
    await client.query(
        'DELETE FROM p_trnmast WHERE trnempsno = $1 AND trntyp = $2',
        [empsno, typ]
    );

    const safeAmt = Number.isFinite(amt) ? amt : 0;
    if (safeAmt !== 0) {
        await client.query(
            `INSERT INTO p_trnmast (
                trnempsno, trntyp, trnamt,
                trnucdnew, trnentddt, trnenttime
             )
             VALUES ($1, $2, $3, $4, CURRENT_DATE, LOCALTIME)`,
            [empsno, typ, safeAmt, username]
        );
    }
}

async function calEqu(
    client: PoolClient,
    empsno: number,
    expr: string | undefined,
    amt: number
): Promise<number> {
    if (!expr) {
        return amt;
    }
    let temAmt = 0;
    if (expr.slice(1, 2) === 'C') {
        temAmt = Number(expr.slice(2, 10)) || 0;
    } else {
        const typ = expr.slice(1, 9).trim();
        temAmt = await seekTrn(client, empsno, typ);
    }

    if (temAmt === 0) {
        return amt;
    }

    const op = expr.slice(0, 1);
    if (op === '+') {
        return amt + temAmt;
    }
    if (op === '-') {
        return amt - temAmt;
    }
    if (op === '*') {
        return amt * temAmt;
    }
    if (op === '/') {
        return amt / temAmt;
    }
    return amt;
}

export const PPclcmnController = {
    // Load filter dropdown options, active employee range defaults, and payroll period
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, departments, sections, employees, period] = await Promise.all([
            pool.query(
                `SELECT DISTINCT l.locsno, l.locnam
                 FROM p_empmast e
                 LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
                 WHERE l.locsno IS NOT NULL
                 ORDER BY l.locnam`
            ),
            pool.query(
                `SELECT DISTINCT d.depsno, d.depdes
                 FROM p_empmast e
                 LEFT JOIN p_depmast d ON e.empdepsno = d.depsno
                 WHERE d.depsno IS NOT NULL
                 ORDER BY d.depdes`
            ),
            pool.query(
                `SELECT syssno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 261
                 ORDER BY sysrno`
            ),
            pool.query(
                `SELECT e.empeno, e.empepfno, e.empnam, l.locnam
                 FROM p_empmast e
                 LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
                 WHERE e.empactflg = 'Y'
                 ORDER BY e.empeno ASC`
            ),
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

    // Run monthly payroll calculation for the selected employee range
    async calculate(req: Request, res: Response): Promise<void> {
        const rights = res.locals.access?.p_pclcmn;
        if (!rights?.add && !rights?.amend) {
            res.status(403).json({ message: 'You do not have permission to run Pay Calculation' });
            return;
        }

        const body = req.body ?? {};
        const empsno1 = requiredInt(body.empsno1, 'From EMP #');
        const empsno2 = requiredInt(body.empsno2, 'To EMP #');
        const locsno = optionalInt(body.locsno, 'location');
        const depsno = optionalInt(body.depsno, 'department');
        const secsno = optionalInt(body.secsno, 'section');

        const username = req.user!.usr;
        const warnings: string[] = [];
        let count = 0;

        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // Current payroll date
            const periodRes = await client.query(
                `SELECT sysdes FROM p_sysmast WHERE sysrtp = 7 AND sysrno = '001' LIMIT 1`
            );
            const frddt = String(periodRes.rows[0]?.sysdes ?? '').trim();
            if (!frddt || !/^\d{4}-\d{2}-\d{2}$/.test(frddt)) {
                fail('Payroll date (sysrtp=7, sysrno=001) not configured');
            }
            const [yearStr, monStr] = frddt.split('-');
            const woryear = Number(yearStr);
            const wormon = monStr;
            const monthLabel = formatMonthLabel(frddt);

            // Rounding Amount (sysrtp=10)
            const ramtRes = await client.query('SELECT sysdes FROM p_sysmast WHERE sysrtp = 10 LIMIT 1');
            if (!ramtRes.rowCount) {
                fail('Rounding Off Amount Not Found ...!');
            }
            const ramt = Number(ramtRes.rows[0].sysdes) || 0;

            // Rounding Method (sysrtp=26)
            const rmtdRes = await client.query('SELECT sysdes FROM p_sysmast WHERE sysrtp = 26 LIMIT 1');
            if (!rmtdRes.rowCount) {
                fail('Rounding Method Not Found ...!');
            }
            const rndmtd = String(rmtdRes.rows[0].sysdes ?? '').slice(0, 1);

            // EPF/ETF Rates (sysrtp=6)
            const epfrRes = await client.query(
                'SELECT sysrno, sysdes FROM p_sysmast WHERE sysrtp = 6 ORDER BY sysrno'
            );
            let eprRate = 0;
            let epeRate = 0;
            let etrRate = 0;
            for (const row of epfrRes.rows) {
                const rno = String(row.sysrno ?? '').trim();
                const des = String(row.sysdes ?? '').trim();
                if (rno === '001') {
                    if (!des) {
                        fail('Epf Rate(Employer) Not Found ...!');
                    }
                    eprRate = Number(des);
                } else if (rno === '002') {
                    if (!des) {
                        fail('Epf Rate(Employee) Not Found ...!');
                    }
                    epeRate = Number(des);
                } else if (rno === '003') {
                    if (!des) {
                        fail('Etf Rate Not Found ...!');
                    }
                    etrRate = Number(des);
                }
            }

            // Equations
            const loadEq = async (rtp: number, missingMsg: string): Promise<string[]> => {
                const r = await client.query(
                    'SELECT sysdes FROM p_sysmast WHERE sysrtp = $1 ORDER BY sysrno',
                    [rtp]
                );
                if (!r.rowCount) {
                    fail(missingMsg);
                }
                return r.rows.map((x) => String(x.sysdes ?? ''));
            };

            const veEpf = await loadEq(11, 'EPF Equation Not Found ...!');
            const veEtf = veEpf; // 12 -> 11 as in PHP
            const vePayer = await loadEq(13, 'Tax Regular Equation Not Found ...!');
            const veOt1w = await loadEq(16, 'OT1(W) Equation Not Found ...!');
            const veNpw = await loadEq(17, 'No Pay(W) Equation Not Found ...!');
            await loadEq(18, 'OT1(E) Equation Not Found ...!');
            await loadEq(19, 'No Pay(E) Equation Not Found ...!');
            const veOt2w = await loadEq(20, 'OT2(W) Equation Not Found ...!');
            await loadEq(21, 'OT2(E) Equation Not Found ...!');

            const sdrRes = await client.query(
                'SELECT sysdes, sysdes1 FROM p_sysmast WHERE sysrtp = 41 ORDER BY sysrno DESC'
            );
            if (!sdrRes.rowCount) {
                fail('Stamp Duty Rates Not Found ...!');
            }

            // Seek employees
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

            const empRes = await client.query(
                `SELECT empsno, empnam, empsal, empsala, empsalb, empepfyn, empcob,
                        empcat, empprl, emptno, empbnkacno, empdepsno, emplocsno,
                        empepfno, empbasisno
                 FROM p_empmast
                 WHERE ${conditions.join(' AND ')}
                 ORDER BY empsno`,
                params
            );

            for (const emp of empRes.rows) {
                const empsno = Number(emp.empsno);
                let empsal = Number(emp.empsal) || 0;
                const empsalc = empsal;
                const empepfyn = String(emp.empepfyn ?? '');
                const empcob = Number(emp.empcob) || 0;
                const empprl = Number(emp.empprl) || 0;
                const emptno = Number(emp.emptno) || 0;
                const empbnkacno = String(emp.empbnkacno ?? '').trim();
                const empdepsno = Number(emp.empdepsno) || 0;
                const emplocsno = Number(emp.emplocsno) || 0;
                const empepfno = emp.empepfno ?? '';
                const empbasisno = String(emp.empbasisno ?? '');
                const empnam = String(emp.empnam ?? '');

                const nopdays = await seekTrn(client, empsno, '112');
                const salincrc = await seekTrn(client, empsno, '016');

                // Working days
                const worRes = await client.query(
                    `SELECT workdays
                     FROM a_wormast
                     WHERE woryear = $1 AND wormon = $2 AND worlocsno = $3 AND wordepsno = $4
                     LIMIT 1`,
                    [woryear, wormon, emplocsno, empdepsno]
                );
                let workdays = 0;
                if (worRes.rowCount) {
                    workdays = Number(worRes.rows[0].workdays) || 0;
                } else {
                    warnings.push(`EPF - ${empepfno} Working Days For Month Not Found`);
                }

                let empsalc1 = 0;
                let tempflg: 'Y' | 'N' = 'N';
                if (empdepsno === 3777 || empdepsno === 29) {
                    const actualday = workdays - nopdays;
                    const dayincr = salincrc / 25;
                    empsalc1 = empsalc + dayincr;
                    empsal = empsalc1 * actualday;
                    tempflg = 'Y';
                }

                // Basic Salary (001) & Per-day Rate (301)
                await mov1(client, empsno, '001', empsal, username);
                await mov1(client, empsno, '301', empsalc1, username);

                // OT Normal (005)
                const ot1Eq =
                    tempflg === 'N'
                        ? [veOt1w[0], veOt1w[1], veOt1w[2], `/C${workdays}`, veOt1w[3], veOt1w[4], veOt1w[5]]
                        : ['+301', veOt1w[3], veOt1w[4], veOt1w[5]];
                let ot1Amt = 0;
                for (const eq of ot1Eq) {
                    ot1Amt = await calEqu(client, empsno, eq, ot1Amt);
                }
                const oth1 = await seekTrn(client, empsno, '110');
                ot1Amt = roundTo(ot1Amt * oth1, 2);
                await mov1(client, empsno, '005', ot1Amt, username);

                // OT Double (006)
                const ot2Eq =
                    tempflg === 'N'
                        ? [veOt2w[0], veOt2w[1], veOt2w[2], `/C${workdays}`, veOt2w[3], veOt2w[4], veOt2w[5]]
                        : ['+301', veOt2w[3], veOt2w[4], veOt2w[5]];
                let ot2Amt = 0;
                for (const eq of ot2Eq) {
                    ot2Amt = await calEqu(client, empsno, eq, ot2Amt);
                }
                const oth2 = await seekTrn(client, empsno, '111');
                ot2Amt = roundTo(ot2Amt * oth2, 2);
                await mov1(client, empsno, '006', ot2Amt, username);

                // No Pay (054)
                const npEq = [veNpw[0], veNpw[1], veNpw[2], `/C${workdays}`];
                let npAmt = 0;
                for (const eq of npEq) {
                    npAmt = await calEqu(client, empsno, eq, npAmt);
                }
                npAmt = tempflg === 'Y' ? 0 : roundTo(npAmt * nopdays, 2);
                await mov1(client, empsno, '054', npAmt, username);

                // PAYE Regular (061, 102, 105)
                if (empprl !== 0 && emptno !== 1) {
                    fail('If Tax Direction Exists --- Table Number Should Be One ...!');
                }
                let totErn = 0;
                for (const eq of vePayer) {
                    totErn = await calEqu(client, empsno, eq, totErn);
                }
                const temErn = totErn - empprl;
                let taxAmt = 0;

                if (emptno === 1) {
                    if (temErn <= 150000) {
                        taxAmt = 0;
                    } else if (temErn > 150000 && temErn <= 233333) {
                        taxAmt = Math.round((temErn * 6) / 100) - 9000;
                    } else if (temErn > 233333 && temErn <= 275000) {
                        taxAmt = Math.round((temErn * 18) / 100) - 37000;
                    } else if (temErn > 275000 && temErn <= 316667) {
                        taxAmt = Math.round((temErn * 24) / 100) - 53500;
                    } else if (temErn > 316667 && temErn <= 358333) {
                        taxAmt = Math.round((temErn * 30) / 100) - 72500;
                    } else if (temErn > 358333) {
                        taxAmt = Math.round((temErn * 36) / 100) - 94000;
                    }
                } else if (emptno === 5) {
                    const curYer = woryear;
                    const curMon = Number(wormon);
                    const curYerMon = curYer * 100 + curMon;
                    const aprYerMon = curYerMon >= curYer * 100 + 4 ? curYer * 100 + 4 : (curYer - 1) * 100 + 4;

                    const hstRes = await client.query(
                        `SELECT
                            SUM(CASE WHEN hsttyp = '102' THEN hstamt ELSE 0 END) AS grsamt,
                            SUM(CASE WHEN hsttyp = '061' THEN hstamt ELSE 0 END) AS taxamt
                         FROM p_hstmast
                         WHERE hstempsno = $1
                           AND hsttyp IN ('102', '061')
                           AND (hstyer * 100 + hstmon) >= $2
                           AND (hstyer * 100 + hstmon) < $3`,
                        [empsno, aprYerMon, curYerMon]
                    );
                    const hstGrsAmt = Number(hstRes.rows[0]?.grsamt) || 0;
                    const hstTaxAmt = Number(hstRes.rows[0]?.taxamt) || 0;
                    const totGrsAmt = Math.round(hstGrsAmt + totErn);

                    const taxRes = await client.query(
                        `SELECT taxamt
                         FROM p_taxmast
                         WHERE taxtable = 5 AND taxframt <= $1 AND taxtoamt >= $1
                         LIMIT 1`,
                        [totGrsAmt]
                    );
                    if (taxRes.rowCount) {
                        taxAmt = (Number(taxRes.rows[0].taxamt) || 0) - hstTaxAmt;
                    }
                }

                await mov1(client, empsno, '061', Math.trunc(taxAmt), username);
                await mov1(client, empsno, '102', totErn, username);
                await mov1(client, empsno, '105', empprl, username);

                // Late Deduction (063)
                const latemin = await seekTrn(client, empsno, '115');
                let lateAmt = 0;
                if (latemin > 15 && empsal > 0 && workdays > 0) {
                    lateAmt = roundTo(((empsal / workdays) / 8 / 60) * latemin, 2);
                }
                await mov1(client, empsno, '063', lateAmt, username);

                // EPF & ETF
                if (empepfyn === 'Y') {
                    let epfBase = 0;
                    for (const eq of veEpf) {
                        epfBase = await calEqu(client, empsno, eq, epfBase);
                    }
                    const totEpf = roundTo(epfBase, 2);
                    await mov1(client, empsno, '051', roundTo((totEpf * epeRate) / 100, 2), username);
                    await mov1(client, empsno, '094', roundTo((totEpf * eprRate) / 100, 2), username);
                    await mov1(client, empsno, '101', totEpf, username);

                    let etfBase = 0;
                    for (const eq of veEtf) {
                        etfBase = await calEqu(client, empsno, eq, etfBase);
                    }
                    const totEtf = roundTo(etfBase, 2);
                    const etfAmt = empbasisno === '660' ? 0 : roundTo((totEtf * etrRate) / 100, 2);
                    await mov1(client, empsno, '093', etfAmt, username);
                }

                // Net Pay (090, 091, 092)
                const netRes = await client.query(
                    `SELECT trntyp, trnamt
                     FROM p_trnmast
                     WHERE trnempsno = $1
                       AND trntyp >= '001' AND trntyp <= '089' AND trntyp != '045'
                     ORDER BY trntyp`,
                    [empsno]
                );
                let netPay = 0;
                let mCcb = 0;
                if (netRes.rowCount) {
                    for (const tr of netRes.rows) {
                        const t = String(tr.trntyp);
                        const a = Number(tr.trnamt) || 0;
                        if (t >= '001' && t <= '050') {
                            if (!(tempflg === 'Y' && t === '016')) {
                                netPay += a;
                            }
                        } else if (t >= '051' && t <= '089') {
                            netPay -= a;
                        }
                    }

                    netPay += empcob;

                    if (netPay < 0) {
                        warnings.push(`Warning Negative Pay ......... ${empepfno} - ${empnam}`);
                        netPay = 0;
                    }

                    if (!empbnkacno && ramt > 0) {
                        mCcb = netPay - Math.trunc(netPay / ramt) * ramt;
                        if (rndmtd === 'M') {
                            if (mCcb >= ramt / 2) {
                                mCcb = ramt - mCcb;
                                netPay += mCcb;
                            } else {
                                mCcb = mCcb * -1;
                                netPay += mCcb;
                            }
                        } else if (rndmtd === 'H') {
                            mCcb = ramt - mCcb;
                            netPay += mCcb;
                        } else if (rndmtd === 'L') {
                            mCcb = mCcb * -1;
                            netPay += mCcb;
                        } else if (rndmtd === 'N') {
                            mCcb = 0;
                        }
                    }
                }

                await mov1(client, empsno, '090', empcob, username);
                await mov1(client, empsno, '091', mCcb, username);
                await mov1(client, empsno, '092', netPay, username);

                count += 1;
            }

            // Audit log
            await client.query(
                `INSERT INTO p_logmast (logucd, logddt, logtime, logprgnam, logaction, logdes)
                 VALUES ($1, CURRENT_DATE, LOCALTIME, 'p_pclcmn.php', 'PAYCALC', $2)`,
                [username, `Pay Calculated for Month "${monthLabel}"`]
            );

            await client.query('COMMIT');
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

        res.status(200).json({
            count,
            warnings,
            message: `${count} Record(s) Inserted`,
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
