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

// Validate integer within an inclusive range (e.g. 0..23 for hours, 0..59 for minutes)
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

// Validate YYYY-MM-DD date string
function requiredDate(value: unknown, label: string): string {
    const raw = String(value ?? '').trim();
    if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        fail(`Invalid ${label}`);
    }

    const d = new Date(`${raw}T00:00:00Z`);
    if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== raw) {
        fail(`Invalid ${label}`);
    }

    return raw;
}

// Validate cmdopt ('add' | 'ame' | 'del')
function requiredCmdopt(value: unknown): 'add' | 'ame' | 'del' {
    const raw = String(value ?? '').trim();
    if (raw === 'add') {
        return 'add';
    } else if (raw === 'ame') {
        return 'ame';
    } else if (raw === 'del') {
        return 'del';
    } else {
        fail('Invalid mode (cmdopt)');
    }
}

// Pad a number to 2 digits
function pad2(val: unknown): string {
    const n = Number(val) || 0;
    return String(n).padStart(2, '0');
}

export const ADlymController = {
    // Load dropdown options for ADD/AMEND/DELETE and existing summary rows
    async options(_req: Request, res: Response): Promise<void> {
        const [dates, companies, areas, departments, rows] = await Promise.all([
            pool.query(
                `SELECT DISTINCT dlyddt::text AS dlyddt
                 FROM a_dlymast
                 WHERE dlyddt IS NOT NULL
                 ORDER BY dlyddt`
            ),
            pool.query(
                `SELECT locsno, locnam
                 FROM s_locmast
                 ORDER BY locnam`
            ),
            pool.query(
                `SELECT syssno, sysrno, sysdes
                 FROM a_sysmast
                 WHERE sysrtp = 202
                 ORDER BY sysrno`
            ),
            pool.query(
                `SELECT depsno, depdes
                 FROM p_depmast
                 ORDER BY depdes`
            ),
            pool.query(
                `SELECT
                    d.dlysno,
                    d.dlyddt::text AS dlyddt,
                    d.dlycomsno,
                    l.locnam,
                    d.dlyaresno,
                    s.sysdes,
                    d.dlydepsno,
                    p.depdes,
                    d.dlysthh,
                    d.dlystmm,
                    d.dlyfnhh,
                    d.dlyfnmm,
                    d.dlyholsthh,
                    d.dlyholstmm,
                    d.dlyholfnhh,
                    d.dlyholfnmm
                 FROM a_dlymast d
                 LEFT JOIN s_locmast l ON d.dlycomsno = l.locsno
                 LEFT JOIN p_depmast p ON d.dlydepsno = p.depsno
                 LEFT JOIN a_sysmast s ON d.dlyaresno = s.syssno
                 ORDER BY d.dlyddt, l.locnam`
            ),
        ]);

        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');

        res.json({
            dates: dates.rows.map((r) => String(r.dlyddt)),
            companies: companies.rows,
            areas: areas.rows,
            departments: departments.rows,
            rows: rows.rows,
            defaultDate: `${yyyy}-${mm}-${dd}`,
        });
    },

    // Cascading companies for AMEND/DELETE given dlyddt
    async companies(req: Request, res: Response): Promise<void> {
        const teDlyddt = requiredDate(req.query.dlyddt, 'Date');
        const result = await pool.query(
            `SELECT DISTINCT l.locsno, l.locnam
             FROM a_dlymast d
             LEFT JOIN s_locmast l ON d.dlycomsno = l.locsno
             WHERE d.dlyddt = $1::date AND l.locsno IS NOT NULL
             ORDER BY l.locnam`,
            [teDlyddt]
        );
        res.json({ companies: result.rows });
    },

    // Cascading areas for AMEND/DELETE given dlyddt and dlycomsno
    async areas(req: Request, res: Response): Promise<void> {
        const teDlyddt = requiredDate(req.query.dlyddt, 'Date');
        const teDlycomsno = requiredId(req.query.dlycomsno, 'Com');
        const result = await pool.query(
            `SELECT DISTINCT s.syssno, s.sysrno, s.sysdes
             FROM a_dlymast d
             LEFT JOIN a_sysmast s ON d.dlyaresno = s.syssno
             WHERE d.dlyddt = $1::date
               AND d.dlycomsno = $2
               AND s.syssno IS NOT NULL
             ORDER BY s.sysrno`,
            [teDlyddt, teDlycomsno]
        );
        res.json({ areas: result.rows });
    },

    // Cascading departments for AMEND/DELETE given dlyddt, dlycomsno, and dlyaresno
    async departments(req: Request, res: Response): Promise<void> {
        const teDlyddt = requiredDate(req.query.dlyddt, 'Date');
        const teDlycomsno = requiredId(req.query.dlycomsno, 'Com');
        const teDlyaresno = requiredId(req.query.dlyaresno, 'Area');
        const result = await pool.query(
            `SELECT DISTINCT p.depsno, p.depdes
             FROM a_dlymast d
             LEFT JOIN p_depmast p ON d.dlydepsno = p.depsno
             WHERE d.dlyddt = $1::date
               AND d.dlycomsno = $2
               AND d.dlyaresno = $3
               AND p.depsno IS NOT NULL
             ORDER BY p.depdes`,
            [teDlyddt, teDlycomsno, teDlyaresno]
        );
        res.json({ departments: result.rows });
    },

    // Check key before ADD / AMEND / DELETE
    async check(req: Request, res: Response): Promise<void> {
        const teCmdopt = requiredCmdopt(req.query.cmdopt);
        const teDlyddtchk = requiredDate(req.query.dlyddt, 'Date');
        const teDlycomsno = requiredId(req.query.dlycomsno, 'Com');
        const teDlyaresno = requiredId(req.query.dlyaresno, 'Area');
        const teDlydepsno = requiredId(req.query.dlydepsno, 'Dep');

        const resultOk = await pool.query(
            `SELECT
                d.dlyddt::text AS dlyddt,
                d.dlycomsno,
                l.locnam,
                d.dlydepsno,
                p.depdes,
                d.dlysthh,
                d.dlystmm,
                d.dlyfnhh,
                d.dlyfnmm,
                d.dlyholsthh,
                d.dlyholstmm,
                d.dlyholfnhh,
                d.dlyholfnmm
             FROM a_dlymast d
             LEFT JOIN s_locmast l ON d.dlycomsno = l.locsno
             LEFT JOIN p_depmast p ON d.dlydepsno = p.depsno
             WHERE d.dlyddt = $1::date
               AND d.dlycomsno = $2
               AND d.dlydepsno = $3
               AND d.dlyaresno = $4
             ORDER BY d.dlyddt, l.locnam`,
            [teDlyddtchk, teDlycomsno, teDlydepsno, teDlyaresno]
        );

        if (resultOk.rows.length > 0) {
            if (teCmdopt === 'add') {
                fail(`Records already found for Date : ${teDlyddtchk}`);
            } else {
                const fields = resultOk.rows[0];
                res.json({
                    found: true,
                    record: {
                        dlyddt: String(fields.dlyddt),
                        dlysthh: pad2(fields.dlysthh),
                        dlystmm: pad2(fields.dlystmm),
                        dlyfnhh: pad2(fields.dlyfnhh),
                        dlyfnmm: pad2(fields.dlyfnmm),
                        dlyholsthh: pad2(fields.dlyholsthh),
                        dlyholstmm: pad2(fields.dlyholstmm),
                        dlyholfnhh: pad2(fields.dlyholfnhh),
                        dlyholfnmm: pad2(fields.dlyholfnmm),
                    },
                });
            }
        } else {
            if (teCmdopt === 'ame' || teCmdopt === 'del') {
                fail(`Records not found for Date : ${teDlyddtchk}`);
            } else {
                res.json({
                    found: false,
                    record: null,
                });
            }
        }
    },

    // Save (ADD / AMEND / DELETE) daily shift record
    async save(req: Request, res: Response): Promise<void> {
        const body = req.body ?? {};
        const teCmdopt = requiredCmdopt(body.cmdopt);
        const teDlyddtchk = requiredDate(body.dlyddt, 'Date');
        const teDlycomsno = requiredId(body.dlycomsno, 'Com');
        const teDlyaresno = requiredId(body.dlyaresno, 'Area');
        const teDlydepsno = requiredId(body.dlydepsno, 'Dep');
        const teDlyucdnew = req.user!.usr;

        const rights = res.locals.access?.a_dlym;
        if (teCmdopt === 'add' && !rights?.add) {
            res.status(403).json({ message: 'You do not have permission to add Daily Shift' });
            return;
        }
        if (teCmdopt === 'ame' && !rights?.amend) {
            res.status(403).json({ message: 'You do not have permission to amend Daily Shift' });
            return;
        }
        if (teCmdopt === 'del' && !rights?.delete) {
            res.status(403).json({ message: 'You do not have permission to delete Daily Shift' });
            return;
        }

        let teDlysthh = 0;
        let teDlystmm = 0;
        let teDlyfnhh = 0;
        let teDlyfnmm = 0;
        let teDlyholsthh = 0;
        let teDlyholstmm = 0;
        let teDlyholfnhh = 0;
        let teDlyholfnmm = 0;

        if (teCmdopt === 'add' || teCmdopt === 'ame') {
            teDlysthh = requiredIntInRange(body.dlysthh, 'Start HH', 0, 23);
            teDlystmm = requiredIntInRange(body.dlystmm, 'Start MM', 0, 59);
            teDlyfnhh = requiredIntInRange(body.dlyfnhh, 'Finish HH', 0, 23);
            teDlyfnmm = requiredIntInRange(body.dlyfnmm, 'Finish MM', 0, 59);
            teDlyholsthh = requiredIntInRange(body.dlyholsthh, 'Hol Start HH', 0, 23);
            teDlyholstmm = requiredIntInRange(body.dlyholstmm, 'Hol Start MM', 0, 59);
            teDlyholfnhh = requiredIntInRange(body.dlyholfnhh, 'Hol Finish HH', 0, 23);
            teDlyholfnmm = requiredIntInRange(body.dlyholfnmm, 'Hol Finish MM', 0, 59);
        }

        const existing = await pool.query(
            `SELECT dlysno
             FROM a_dlymast
             WHERE dlyddt = $1::date
               AND dlycomsno = $2
               AND dlydepsno = $3
               AND dlyaresno = $4`,
            [teDlyddtchk, teDlycomsno, teDlydepsno, teDlyaresno]
        );

        let message = '';

        if (existing.rows.length > 0) {
            if (teCmdopt === 'add') {
                fail(`Records already found for Date : ${teDlyddtchk}`);
            } else if (teCmdopt === 'ame') {
                await pool.query(
                    `UPDATE a_dlymast
                     SET dlysthh = $1,
                         dlystmm = $2,
                         dlyfnhh = $3,
                         dlyfnmm = $4,
                         dlyholsthh = $5,
                         dlyholstmm = $6,
                         dlyholfnhh = $7,
                         dlyholfnmm = $8,
                         dlyucdame = $9,
                         dlyameddt = CURRENT_DATE,
                         dlyametime = LOCALTIME
                     WHERE dlyddt = $10::date
                       AND dlycomsno = $11
                       AND dlyaresno = $12
                       AND dlydepsno = $13`,
                    [
                        teDlysthh,
                        teDlystmm,
                        teDlyfnhh,
                        teDlyfnmm,
                        teDlyholsthh,
                        teDlyholstmm,
                        teDlyholfnhh,
                        teDlyholfnmm,
                        teDlyucdnew,
                        teDlyddtchk,
                        teDlycomsno,
                        teDlyaresno,
                        teDlydepsno,
                    ]
                );
                message = `Updated Date : ${teDlyddtchk}`;
            } else if (teCmdopt === 'del') {
                await pool.query(
                    `DELETE FROM a_dlymast
                     WHERE dlyddt = $1::date
                       AND dlycomsno = $2
                       AND dlyaresno = $3
                       AND dlydepsno = $4`,
                    [teDlyddtchk, teDlycomsno, teDlyaresno, teDlydepsno]
                );
                message = `Deleted Date : ${teDlyddtchk}`;
            }
        } else {
            if (teCmdopt === 'add') {
                await pool.query(
                    `INSERT INTO a_dlymast (
                        dlyddt, dlycomsno, dlyaresno, dlydepsno,
                        dlysthh, dlystmm, dlyfnhh, dlyfnmm,
                        dlyholsthh, dlyholstmm, dlyholfnhh, dlyholfnmm,
                        dlyucdnew, dlyentddt, dlyenttime
                     )
                     VALUES (
                        $1::date, $2, $3, $4,
                        $5, $6, $7, $8,
                        $9, $10, $11, $12,
                        $13, CURRENT_DATE, LOCALTIME
                     )`,
                    [
                        teDlyddtchk,
                        teDlycomsno,
                        teDlyaresno,
                        teDlydepsno,
                        teDlysthh,
                        teDlystmm,
                        teDlyfnhh,
                        teDlyfnmm,
                        teDlyholsthh,
                        teDlyholstmm,
                        teDlyholfnhh,
                        teDlyholfnmm,
                        teDlyucdnew,
                    ]
                );
                message = `Inserted Date : ${teDlyddtchk}`;
            } else {
                fail(`Records not found for Date : ${teDlyddtchk}`);
            }
        }

        res.status(200).json({ message });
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
