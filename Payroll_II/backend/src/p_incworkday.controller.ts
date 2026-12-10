import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

interface SaveRowInput {
    depsno?: unknown;
    incworkdays?: unknown;
}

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

// Validate integer within an inclusive range
function requiredIntInRange(value: unknown, label: string, min: number, max: number): number {
    let raw = '';
    if (typeof value === 'string') {
        raw = value.trim();
    } else if (typeof value === 'number') {
        raw = String(value).trim();
    } else {
        raw = String(value ?? '').trim();
    }

    if (raw === '' || !/^\d+$/.test(raw)) {
        fail(`${label} is required and must be numeric`);
    }

    const n = Number(raw);
    if (!Number.isSafeInteger(n) || n < min || n > max) {
        fail(`${label} must be between ${min} and ${max}`);
    }

    return n;
}

// Parse working days (empty treated as 0)
function parseDays(value: unknown): number {
    if (value === undefined || value === null) {
        return 0;
    }
    const raw = String(value).replace(/,/g, '').trim();
    if (raw === '') {
        return 0;
    }
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 0 || num > 31) {
        fail('Working days must be between 0 and 31');
    }
    return num;
}

export const PIncworkdayController = {
    //------------------------ Load Loc dropdown & current payroll period (sysrtp='7', sysrno='001')
    async options(_req: Request, res: Response): Promise<void> {
        const [locations, period] = await Promise.all([
            pool.query(
                `SELECT DISTINCT l.locsno, l.locnam
                 FROM p_empmast e
                 LEFT JOIN s_locmast l ON e.emplocsno = l.locsno
                 WHERE l.locsno IS NOT NULL
                 ORDER BY l.locnam`
            ),
            pool.query(
                `SELECT sysdes
                 FROM p_sysmast
                 WHERE sysrtp = 7 AND sysrno = '001'
                 LIMIT 1`
            ),
        ]);

        let teFrddt: string | null = null;
        let teIncworyear = String(new Date().getFullYear());
        let teIncwormon = String(new Date().getMonth() + 1).padStart(2, '0');

        if (period.rows.length > 0 && period.rows[0].sysdes) {
            teFrddt = String(period.rows[0].sysdes).trim();
            if (/^\d{4}-\d{2}-\d{2}$/.test(teFrddt)) {
                teIncworyear = teFrddt.slice(0, 4);
                teIncwormon = teFrddt.slice(5, 7);
            }
        }

        res.json({
            locations: locations.rows,
            period: teFrddt,
            defaultYear: teIncworyear,
            defaultMon: teIncwormon,
        });
    },

    //------------------------ DISPLAY : Load p_depmast departments & existing a_incwormast working days
    async display(req: Request, res: Response): Promise<void> {
        const teIncworyear = requiredIntInRange(req.query.incworyear, 'Year', 2012, 2100);
        const monNum = requiredIntInRange(req.query.incwormon, 'Month', 1, 12);
        const teIncwormon = String(monNum).padStart(2, '0');
        const teLonlocsno = requiredId(req.query.lonlocsno, 'Loc');

        //------------------------ SQL: Load all departments with saved a_incwormast working days
        const result = await pool.query(
            `SELECT d.depsno, d.depdes, w.incworkdays
             FROM p_depmast d
             LEFT JOIN a_incwormast w
               ON w.incwordepsno = d.depsno
              AND w.incworyear = $1
              AND w.incwormon = $2
              AND w.incworlocsno = $3
             ORDER BY d.depdes`,
            [teIncworyear, teIncwormon, teLonlocsno]
        );

        res.json({
            incworyear: teIncworyear,
            incwormon: teIncwormon,
            lonlocsno: teLonlocsno,
            rows: result.rows,
        });
    },

    //------------------------ SAVE : Update existing or Insert new (>0) working days into a_incwormast
    async save(req: Request, res: Response): Promise<void> {
        const rights = res.locals.access?.p_incworkday;
        if (!rights?.add && !rights?.amend) {
            res.status(403).json({ message: 'You do not have permission to save Attendance Incentive Workingdays' });
            return;
        }

        const body = req.body ?? {};
        const teIncworyear = requiredIntInRange(body.incworyear, 'Year', 2012, 2100);
        const monNum = requiredIntInRange(body.incwormon, 'Month', 1, 12);
        const teIncwormon = String(monNum).padStart(2, '0');
        const teLonlocsno = requiredId(body.lonlocsno, 'Loc');

        if (!Array.isArray(body.rows)) {
            fail('rows array is required');
        }

        const rawRows = body.rows as SaveRowInput[];
        const parsed: Array<{ depsno: number; incworkdays: number }> = [];
        for (let i = 0; i < rawRows.length; i++) {
            parsed.push({
                depsno: requiredId(rawRows[i].depsno, 'Department'),
                incworkdays: parseDays(rawRows[i].incworkdays),
            });
        }

        const teHolucdnew = req.user!.usr;
        let teCount = 0;

        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            let i = 0;
            while (i < parsed.length) {
                const teIncwordepsno = parsed[i].depsno;
                const teIncworkdays = parsed[i].incworkdays;

                //------------------------ SQL: Check if (year, mon, loc, dep) exists in a_incwormast
                const resultCheck = await client.query(
                    `SELECT incworkdays
                     FROM a_incwormast
                     WHERE incworyear = $1
                       AND incwormon = $2
                       AND incworlocsno = $3
                       AND incwordepsno = $4`,
                    [teIncworyear, teIncwormon, teLonlocsno, teIncwordepsno]
                );

                if (resultCheck.rows.length > 0) {
                    //------------------------ SQL: Update existing incworkdays in a_incwormast
                    await client.query(
                        `UPDATE a_incwormast
                         SET incworkdays = $1,
                             incworucdame = $2,
                             incworameddt = CURRENT_DATE,
                             incworametime = LOCALTIME
                         WHERE incworyear = $3
                           AND incwormon = $4
                           AND incworlocsno = $5
                           AND incwordepsno = $6`,
                        [
                            teIncworkdays,
                            teHolucdnew,
                            teIncworyear,
                            teIncwormon,
                            teLonlocsno,
                            teIncwordepsno,
                        ]
                    );
                } else {
                    if (teIncworkdays > 0) {
                        //------------------------ SQL: Insert new non-zero incworkdays into a_incwormast
                        await client.query(
                            `INSERT INTO a_incwormast (
                                incworyear, incwormon, incworlocsno, incwordepsno,
                                incworkdays, incworucdnew, incworentddt, incworenttime
                             )
                             VALUES (
                                $1, $2, $3, $4,
                                $5, $6, CURRENT_DATE, EXTRACT(HOUR FROM LOCALTIME)::integer
                             )`,
                            [
                                teIncworyear,
                                teIncwormon,
                                teLonlocsno,
                                teIncwordepsno,
                                teIncworkdays,
                                teHolucdnew,
                            ]
                        );
                    }
                }

                teCount += 1;
                i += 1;
            }

            await client.query('COMMIT');
        } catch (error) {
            await client.query('ROLLBACK');
            throw error;
        } finally {
            client.release();
        }

        res.status(200).json({
            count: teCount,
            message: `${teCount} Records Inserted`,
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
