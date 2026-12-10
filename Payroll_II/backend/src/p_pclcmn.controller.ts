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
    const scaled = Math.abs(val) * factor;
    // PHP's default is half away from zero, including negative deductions.
    return Math.sign(val) * Math.round(scaled + Number.EPSILON * scaled) / factor;
}

// Format YYYY-MM-DD as MMM-YYYY (matching PHP substr($te_frddtf, -8))
function formatMonthLabel(period: string): string {
    const d = new Date(`${period}T00:00:00`);
    if (Number.isNaN(d.getTime())) {
        return period;
    }
    return `${d.toLocaleDateString('en-US', { month: 'short' })}-${d.getFullYear()}`;
}

//------------------------ seek_trn() : Lookup transaction amount in p_trnmast by employee & type
async function seek_trn(client: PoolClient, te_empsno: number, typ: string): Promise<number> {
    const res = await client.query(
        'SELECT trnamt FROM p_trnmast WHERE trnempsno = $1 AND trntyp = $2 LIMIT 1',
        [te_empsno, typ]
    );
    if (!res.rowCount) {
        return 0;
    }
    return Number(res.rows[0].trnamt) || 0;
}

//------------------------ mov_1() : Replace calculated transaction amount in p_trnmast
async function mov_1(
    client: PoolClient,
    te_empsno: number,
    typ: string,
    amt: number,
    username: string
): Promise<void> {
    // Delete existing p_trnmast row for employee & type
    await client.query(
        'DELETE FROM p_trnmast WHERE trnempsno = $1 AND trntyp = $2',
        [te_empsno, typ]
    );

    if (!Number.isFinite(amt)) {
        fail(`Invalid calculated amount for employee ${te_empsno}, type ${typ}`);
    }
    const safeAmt = amt;
    if (safeAmt !== 0) {
        // Insert non-zero calculated amount into p_trnmast
        await client.query(
            `INSERT INTO p_trnmast (
                trnempsno, trntyp, trnamt,
                trnucdnew, trnentddt, trnenttime
             )
             VALUES ($1, $2, $3, $4, CURRENT_DATE, LOCALTIME)`,
            [te_empsno, typ, safeAmt, username]
        );
    }
}

//------------------------ cal_equ() : Evaluate equation step (+/-/ * / or constant /C)
async function cal_equ(
    client: PoolClient,
    te_empsno: number,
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
        temAmt = await seek_trn(client, te_empsno, typ);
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
    //------------------------ Load filter dropdown options, active employee range defaults, and payroll period
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, departments, sections, employees, period] = await Promise.all([
            // SQL: Distinct locations from p_empmast + s_locmast
            pool.query(
                `SELECT DISTINCT l.locsno, l.locnam
                 FROM p_empmast e
                 LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
                 WHERE l.locsno IS NOT NULL
                 ORDER BY l.locnam`
            ),
            // SQL: Distinct departments from p_empmast + p_depmast
            pool.query(
                `SELECT DISTINCT d.depsno, d.depdes
                 FROM p_empmast e
                 LEFT JOIN p_depmast d ON e.empdepsno = d.depsno
                 WHERE d.depsno IS NOT NULL
                 ORDER BY d.depdes`
            ),
            // SQL: Sections from p_sysmast (sysrtp=261)
            pool.query(
                `SELECT syssno, sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 261
                 ORDER BY sysrno`
            ),
            // SQL: Active employees (empactflg='Y') for From/To EMP # defaults
            pool.query(
                `SELECT e.empeno, e.empepfno, e.empnam, l.locnam
                 FROM p_empmast e
                 LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
                 WHERE e.empactflg = 'Y'
                 ORDER BY e.empeno ASC`
            ),
            // SQL: Current payroll date from p_sysmast (sysrtp=7, sysrno='001')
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
        const te_empsno1 = requiredInt(body.empsno1, 'From EMP #');
        const te_empsno2 = requiredInt(body.empsno2, 'To EMP #');
        if (te_empsno1 > te_empsno2) {
            fail('From EMP # must not be greater than To EMP #');
        }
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
            const te_frddt = String(periodRes.rows[0]?.sysdes ?? '').trim();
            if (!te_frddt || !/^\d{4}-\d{2}-\d{2}$/.test(te_frddt)) {
                fail('Payroll date (sysrtp=7, sysrno=001) not configured');
            }
            const [yearStr, monStr] = te_frddt.split('-');
            const te_woryear = Number(yearStr);
            const te_wormon = monStr;
            const monthLabel = formatMonthLabel(te_frddt);

            //------------------------ Rounding Amount (sysrtp='10')
            const ramtRes = await client.query('SELECT sysdes FROM p_sysmast WHERE sysrtp = 10 LIMIT 1');
            if (!ramtRes.rowCount) {
                fail('Rounding Off Amount Not Found ...!');
            }
            const te_ramt = Number(ramtRes.rows[0].sysdes) || 0;

            //------------------------ Rounding Method (sysrtp='26')
            const rmtdRes = await client.query('SELECT sysdes FROM p_sysmast WHERE sysrtp = 26 LIMIT 1');
            if (!rmtdRes.rowCount) {
                fail('Rounding Method Not Found ...!');
            }
            const te_rndmtd = String(rmtdRes.rows[0].sysdes ?? '').slice(0, 1);
            if (!['M', 'H', 'L', 'N'].includes(te_rndmtd)) {
                fail('Invalid Rounding Method');
            }
            if (!Number.isFinite(te_ramt) || (te_rndmtd !== 'N' && te_ramt <= 0)) {
                fail('Rounding Off Amount must be greater than zero');
            }

            //------------------------ EPF/ETF Rates (sysrtp='6')
            const epfrRes = await client.query(
                'SELECT sysrno, sysdes FROM p_sysmast WHERE sysrtp = 6 ORDER BY sysrno'
            );
            let epr_rate = 0;
            let epe_rate = 0;
            let etr_rate = 0;
            for (const row of epfrRes.rows) {
                const rno = String(row.sysrno ?? '').trim();
                const des = String(row.sysdes ?? '').trim();
                if (rno === '001') {        // EPF RATE(EMPLOYER)
                    if (!des) {
                        fail('Epf Rate(Employer) Not Found ...!');
                    }
                    epr_rate = Number(des);
                } else if (rno === '002') { // EPF RATE(EMPLOYEE)
                    if (!des) {
                        fail('Epf Rate(Employee) Not Found ...!');
                    }
                    epe_rate = Number(des);
                } else if (rno === '003') { // ETF RATE
                    if (!des) {
                        fail('Etf Rate Not Found ...!');
                    }
                    etr_rate = Number(des);
                }
            }

            //------------------------ Equations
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

            //------------------------ EPF Equation (sysrtp='11')
            const ve_epf = await loadEq(11, 'EPF Equation Not Found ...!');
            //------------------------ ETF Equation (12 -> 11)
            const ve_etf = ve_epf;
            //------------------------ Tax Regular Equation (sysrtp='13')
            const ve_payer = await loadEq(13, 'Tax Regular Equation Not Found ...!');
            //------------------------ OT1(W) Equation (sysrtp='16')
            const ve_ot1w = await loadEq(16, 'OT1(W) Equation Not Found ...!');
            //------------------------ No Pay(W) Equation (sysrtp='17')
            const ve_npw = await loadEq(17, 'No Pay(W) Equation Not Found ...!');
            //------------------------ OT1(E) Equation (sysrtp='18')
            await loadEq(18, 'OT1(E) Equation Not Found ...!');
            //------------------------ No Pay(E) Equation (sysrtp='19')
            await loadEq(19, 'No Pay(E) Equation Not Found ...!');
            //------------------------ OT2(W) Equation (sysrtp='20')
            const ve_ot2w = await loadEq(20, 'OT2(W) Equation Not Found ...!');
            //------------------------ OT2(E) Equation (sysrtp='21')
            await loadEq(21, 'OT2(E) Equation Not Found ...!');

            //------------------------ Stamp Duty Rates (sysrtp='41')
            const sdrRes = await client.query(
                'SELECT sysdes, sysdes1 FROM p_sysmast WHERE sysrtp = 41 ORDER BY sysrno DESC'
            );
            if (!sdrRes.rowCount) {
                fail('Stamp Duty Rates Not Found ...!');
            }

            //============================= seek empmast ===================================//
            const conditions = ['empeno >= $1', 'empeno <= $2', "empactflg = 'Y'"];
            const params: unknown[] = [te_empsno1, te_empsno2];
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
                const te_empsno = Number(emp.empsno);
                let te_empsal = Number(emp.empsal) || 0;
                const te_empsalc = te_empsal;
                const te_empepfyn = String(emp.empepfyn ?? '');
                const te_empcob = Number(emp.empcob) || 0;
                const te_empprl = Number(emp.empprl) || 0;
                const te_emptno = Number(emp.emptno) || 0;
                const te_empbnkacno = String(emp.empbnkacno ?? '').trim();
                const te_empdepsno = Number(emp.empdepsno) || 0;
                const te_emplocsno = Number(emp.emplocsno) || 0;
                const te_empepfno = emp.empepfno ?? '';
                const te_empbasisno = String(emp.empbasisno ?? '');
                const te_empnam = String(emp.empnam ?? '');

                const te_nopdays = await seek_trn(client, te_empsno, '112');
                const te_salincrc = await seek_trn(client, te_empsno, '016');

                // Working days
                const worRes = await client.query(
                    `SELECT workdays
                     FROM a_wormast
                     WHERE woryear = $1 AND wormon = $2 AND worlocsno = $3 AND wordepsno = $4
                     LIMIT 1`,
                    [te_woryear, te_wormon, te_emplocsno, te_empdepsno]
                );
                let te_workdays = 0;
                if (worRes.rowCount) {
                    te_workdays = Number(worRes.rows[0].workdays) || 0;
                } else {
                    warnings.push(`EPF - ${te_empepfno} Working Days For Month Not Found`);
                }

                let te_empsalc1 = 0;
                let te_tempflg: 'Y' | 'N' = 'N';
                if (te_empdepsno === 3777 || te_empdepsno === 29) {
                    const te_actualday = te_workdays - te_nopdays;
                    const te_dayincr = te_salincrc / 25;
                    te_empsalc1 = te_empsalc + te_dayincr;
                    te_empsal = te_empsalc1 * te_actualday;
                    te_tempflg = 'Y';
                }

                // p_basic($te_empsno,$te_empsal) -> Basic Salary (001)
                await mov_1(client, te_empsno, '001', te_empsal, username);
                // p_perbasic($te_empsno,$te_empsalc1) -> Perday Rate (301)
                await mov_1(client, te_empsno, '301', te_empsalc1, username);

                // p_otpay(...) -> OT Amount
                // 110 - OT HOURS - NORMAL
                const ot1Eq =
                    te_tempflg === 'N'
                        ? [ve_ot1w[0], ve_ot1w[1], ve_ot1w[2], `/C${te_workdays}`, ve_ot1w[3], ve_ot1w[4], ve_ot1w[5]]
                        : ['+301', ve_ot1w[3], ve_ot1w[4], ve_ot1w[5]];
                let te_ot1amt = 0;
                for (const eq of ot1Eq) {
                    te_ot1amt = await cal_equ(client, te_empsno, eq, te_ot1amt);
                }
                const te_oth1 = await seek_trn(client, te_empsno, '110');
                te_ot1amt = roundTo(te_ot1amt * te_oth1, 2);
                await mov_1(client, te_empsno, '005', te_ot1amt, username); // OT - NORMAL

                //-------------------------- OT DOUBLE (111 - OT HOURS - DOUBLE)
                const ot2Eq =
                    te_tempflg === 'N'
                        ? [ve_ot2w[0], ve_ot2w[1], ve_ot2w[2], `/C${te_workdays}`, ve_ot2w[3], ve_ot2w[4], ve_ot2w[5]]
                        : ['+301', ve_ot2w[3], ve_ot2w[4], ve_ot2w[5]];
                let te_ot2amt = 0;
                for (const eq of ot2Eq) {
                    te_ot2amt = await cal_equ(client, te_empsno, eq, te_ot2amt);
                }
                const te_oth2 = await seek_trn(client, te_empsno, '111');
                te_ot2amt = roundTo(te_ot2amt * te_oth2, 2);
                await mov_1(client, te_empsno, '006', te_ot2amt, username); // OT - DOUBLE

                // p_nopay(...) -> No Pay Amount (112 - No Pay Days)
                const npEq = [ve_npw[0], ve_npw[1], ve_npw[2], `/C${te_workdays}`];
                let te_nopamt = 0;
                for (const eq of npEq) {
                    te_nopamt = await cal_equ(client, te_empsno, eq, te_nopamt);
                }
                te_nopamt = te_tempflg === 'Y' ? 0 : roundTo(te_nopamt * te_nopdays, 2);
                await mov_1(client, te_empsno, '054', te_nopamt, username); // No Pay

                // p_payer(...) -> Tax 1 (P.A.Y.E. REGULAR)
                if (te_empprl !== 0 && te_emptno !== 1) {
                    fail('If Tax Direction Exists --- Table Number Should Be One ...!');
                }
                let tot_ern = 0;
                for (const eq of ve_payer) {
                    tot_ern = await cal_equ(client, te_empsno, eq, tot_ern);
                }
                const tem_ern = tot_ern - te_empprl;
                let te_taxamt = 0;

                if (te_emptno === 1) {
                    if (tem_ern <= 150000) {
                        te_taxamt = 0;
                    } else if (tem_ern > 150000 && tem_ern <= 233333) {
                        te_taxamt = roundTo((tem_ern * 6) / 100, 0) - 9000;
                    } else if (tem_ern > 233333 && tem_ern <= 275000) {
                        te_taxamt = roundTo((tem_ern * 18) / 100, 0) - 37000;
                    } else if (tem_ern > 275000 && tem_ern <= 316667) {
                        te_taxamt = roundTo((tem_ern * 24) / 100, 0) - 53500;
                    } else if (tem_ern > 316667 && tem_ern <= 358333) {
                        te_taxamt = roundTo((tem_ern * 30) / 100, 0) - 72500;
                    } else if (tem_ern > 358333) {
                        te_taxamt = roundTo((tem_ern * 36) / 100, 0) - 94000;
                    }
                } else if (te_emptno === 5) {
                    const te_curyer = te_woryear;
                    const te_curmon = Number(te_wormon);
                    const te_curyermon = te_curyer * 100 + te_curmon;
                    const te_apryermon = te_curyermon >= te_curyer * 100 + 4 ? te_curyer * 100 + 4 : (te_curyer - 1) * 100 + 4;

                    const hstRes = await client.query(
                        `SELECT
                            SUM(CASE WHEN hsttyp = '102' THEN hstamt ELSE 0 END) AS grsamt,
                            SUM(CASE WHEN hsttyp = '061' THEN hstamt ELSE 0 END) AS taxamt
                         FROM p_hstmast
                         WHERE hstempsno = $1
                           AND hsttyp IN ('102', '061')
                           AND (hstyer * 100 + hstmon) >= $2
                           AND (hstyer * 100 + hstmon) < $3`,
                        [te_empsno, te_apryermon, te_curyermon]
                    );
                    const te_hstgrsamt = Number(hstRes.rows[0]?.grsamt) || 0;
                    const te_hsttaxamt = Number(hstRes.rows[0]?.taxamt) || 0;
                    const te_totgrsamt = roundTo(te_hstgrsamt + tot_ern, 0);

                    const taxRes = await client.query(
                        `SELECT taxamt
                         FROM p_taxmast
                         WHERE taxtable = 5 AND taxframt <= $1 AND taxtoamt >= $1
                         LIMIT 1`,
                        [te_totgrsamt]
                    );
                    if (taxRes.rowCount) {
                        te_taxamt = (Number(taxRes.rows[0].taxamt) || 0) - te_hsttaxamt;
                    }
                }

                await mov_1(client, te_empsno, '061', Math.trunc(te_taxamt), username); // P.A.Y.E. (REGULAR)
                await mov_1(client, te_empsno, '102', tot_ern, username);             // GROSS - TAX REGULAR
                await mov_1(client, te_empsno, '105', te_empprl, username);           // TAX DIRECTION (RELIEF)

                // p_latedic(...) -> late (063)
                const te_latemin = await seek_trn(client, te_empsno, '115');
                let te_lateamt = 0;
                if (te_latemin > 15 && te_empsal > 0 && te_workdays > 0) {
                    te_lateamt = roundTo(((te_empsal / te_workdays) / 8 / 60) * te_latemin, 2);
                }
                await mov_1(client, te_empsno, '063', te_lateamt, username);

                // p_epf(...) & p_etf(...) -> EPF & ETF
                if (te_empepfyn === 'Y') {
                    let epfBase = 0;
                    for (const eq of ve_epf) {
                        epfBase = await cal_equ(client, te_empsno, eq, epfBase);
                    }
                    const tot_epf = roundTo(epfBase, 2);
                    await mov_1(client, te_empsno, '051', roundTo((tot_epf * epe_rate) / 100, 2), username); // EPF - 8%
                    await mov_1(client, te_empsno, '094', roundTo((tot_epf * epr_rate) / 100, 2), username); // EPF - 12%
                    await mov_1(client, te_empsno, '101', tot_epf, username);                                // EPF GROSS

                    let etfBase = 0;
                    for (const eq of ve_etf) {
                        etfBase = await cal_equ(client, te_empsno, eq, etfBase);
                    }
                    const tot_etf = roundTo(etfBase, 2);
                    const etfAmt = te_empbasisno === '660' ? 0 : roundTo((tot_etf * etr_rate) / 100, 2);
                    await mov_1(client, te_empsno, '093', etfAmt, username);                                 // ETF - 3%
                }

                // p_net(...) -> NET
                const netRes = await client.query(
                    `SELECT trntyp, trnamt
                     FROM p_trnmast
                     WHERE trnempsno = $1
                       AND trntyp >= '001' AND trntyp <= '089' AND trntyp != '045'
                     ORDER BY trntyp`,
                    [te_empsno]
                );
                let te_net = 0;
                let m_ccb = 0;
                if (netRes.rowCount) {
                    for (const tr of netRes.rows) {
                        const t = String(tr.trntyp);
                        const a = Number(tr.trnamt) || 0;
                        if (t >= '001' && t <= '050') {
                            if (!(te_tempflg === 'Y' && t === '016')) {
                                te_net += a;
                            }
                        } else if (t >= '051' && t <= '089') {
                            te_net -= a;
                        }
                    }

                    te_net += te_empcob;

                    if (te_net < 0) {
                        warnings.push(`Warning Negative Pay ......... ${te_empepfno} - ${te_empnam}`);
                        te_net = 0;
                    }

                    if (!te_empbnkacno && te_ramt > 0) {
                        m_ccb = te_net - Math.trunc(te_net / te_ramt) * te_ramt;
                        if (te_rndmtd === 'M') {
                            if (m_ccb >= te_ramt / 2) {
                                m_ccb = te_ramt - m_ccb;
                                te_net += m_ccb;
                            } else {
                                m_ccb = m_ccb * -1;
                                te_net += m_ccb;
                            }
                        } else if (te_rndmtd === 'H') {
                            m_ccb = te_ramt - m_ccb;
                            te_net += m_ccb;
                        } else if (te_rndmtd === 'L') {
                            m_ccb = m_ccb * -1;
                            te_net += m_ccb;
                        } else if (te_rndmtd === 'N') {
                            m_ccb = 0;
                        }
                    }
                }

                await mov_1(client, te_empsno, '090', te_empcob, username); // LAST MONTH COIN
                await mov_1(client, te_empsno, '091', m_ccb, username);     // THIS MONTH COIN
                await mov_1(client, te_empsno, '092', te_net, username);    // NET PAY

                count += 1;
            }

            // log ----------------------------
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
