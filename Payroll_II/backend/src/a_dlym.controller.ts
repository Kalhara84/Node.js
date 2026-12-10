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

export const ADlymController = {
    //------------------------ Load Com, Area, Dep dropdowns & all a_dlymast records
    async options(_req: Request, res: Response): Promise<void> {
        const [companies, areas, departments, rows] = await Promise.all([
            //------------------------ SQL: Load companies from s_locmast
            pool.query(
                `SELECT locsno, locnam
                 FROM s_locmast
                 ORDER BY locnam`
            ),
            //------------------------ SQL: Load areas from a_sysmast (sysrtp=202)
            pool.query(
                `SELECT syssno, sysrno, sysdes
                 FROM a_sysmast
                 WHERE sysrtp = 202
                 ORDER BY sysrno`
            ),
            //------------------------ SQL: Load departments from p_depmast
            pool.query(
                `SELECT depsno, depdes
                 FROM p_depmast
                 ORDER BY depdes`
            ),
            //------------------------ SQL: Load all daily shift rows from a_dlymast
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
                 ORDER BY d.dlyddt DESC, l.locnam`
            ),
        ]);

        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');

        res.json({
            companies: companies.rows,
            areas: areas.rows,
            departments: departments.rows,
            rows: rows.rows,
            defaultDate: `${yyyy}-${mm}-${dd}`,
        });
    },

    //------------------------ ADD : Insert new Daily Shift record into a_dlymast
    async create(req: Request, res: Response): Promise<void> {
        const body = req.body ?? {};
        const teDlyddtchk = requiredDate(body.dlyddt, 'Date');
        const teDlycomsno = requiredId(body.dlycomsno, 'Com');
        const teDlyaresno = requiredId(body.dlyaresno, 'Area');
        const teDlydepsno = requiredId(body.dlydepsno, 'Dep');

        const teDlysthh = requiredIntInRange(body.dlysthh, 'Start HH', 0, 23);
        const teDlystmm = requiredIntInRange(body.dlystmm, 'Start MM', 0, 59);
        const teDlyfnhh = requiredIntInRange(body.dlyfnhh, 'Finish HH', 0, 23);
        const teDlyfnmm = requiredIntInRange(body.dlyfnmm, 'Finish MM', 0, 59);
        const teDlyholsthh = requiredIntInRange(body.dlyholsthh, 'Hol Start HH', 0, 23);
        const teDlyholstmm = requiredIntInRange(body.dlyholstmm, 'Hol Start MM', 0, 59);
        const teDlyholfnhh = requiredIntInRange(body.dlyholfnhh, 'Hol Finish HH', 0, 23);
        const teDlyholfnmm = requiredIntInRange(body.dlyholfnmm, 'Hol Finish MM', 0, 59);
        const teDlyucdnew = req.user!.usr;

        //------------------------ SQL: Check duplicate key (Date, Com, Dep, Area) in a_dlymast
        const existing = await pool.query(
            `SELECT dlysno
             FROM a_dlymast
             WHERE dlyddt = $1::date
               AND dlycomsno = $2
               AND dlydepsno = $3
               AND dlyaresno = $4`,
            [teDlyddtchk, teDlycomsno, teDlydepsno, teDlyaresno]
        );

        if (existing.rows.length > 0) {
            fail(`Records already found for Date : ${teDlyddtchk}`);
        }

        //------------------------ SQL: Insert new shift hours into a_dlymast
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

        res.status(201).json({ message: `Inserted Date : ${teDlyddtchk}` });
    },

    //------------------------ AMEND : Update Daily Shift working hours in a_dlymast by dlysno
    async update(req: Request, res: Response): Promise<void> {
        const dlysno = requiredId(req.params.id, 'Daily Shift ID');
        const body = req.body ?? {};

        const teDlysthh = requiredIntInRange(body.dlysthh, 'Start HH', 0, 23);
        const teDlystmm = requiredIntInRange(body.dlystmm, 'Start MM', 0, 59);
        const teDlyfnhh = requiredIntInRange(body.dlyfnhh, 'Finish HH', 0, 23);
        const teDlyfnmm = requiredIntInRange(body.dlyfnmm, 'Finish MM', 0, 59);
        const teDlyholsthh = requiredIntInRange(body.dlyholsthh, 'Hol Start HH', 0, 23);
        const teDlyholstmm = requiredIntInRange(body.dlyholstmm, 'Hol Start MM', 0, 59);
        const teDlyholfnhh = requiredIntInRange(body.dlyholfnhh, 'Hol Finish HH', 0, 23);
        const teDlyholfnmm = requiredIntInRange(body.dlyholfnmm, 'Hol Finish MM', 0, 59);
        const teDlyucdame = req.user!.usr;

        const result = await pool.query(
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
             WHERE dlysno = $10
             RETURNING dlyddt::text AS dlyddt`,
            [
                teDlysthh,
                teDlystmm,
                teDlyfnhh,
                teDlyfnmm,
                teDlyholsthh,
                teDlyholstmm,
                teDlyholfnhh,
                teDlyholfnmm,
                teDlyucdame,
                dlysno,
            ]
        );

        if (result.rows.length === 0) {
            res.status(404).json({ message: 'Daily shift record not found' });
            return;
        }

        res.status(200).json({ message: `Updated Date : ${result.rows[0].dlyddt}` });
    },

    //------------------------ DELETE : Remove Daily Shift record from a_dlymast by dlysno
    async remove(req: Request, res: Response): Promise<void> {
        const dlysno = requiredId(req.params.id, 'Daily Shift ID');
        const result = await pool.query(
            `DELETE FROM a_dlymast
             WHERE dlysno = $1
             RETURNING dlyddt::text AS dlyddt`,
            [dlysno]
        );

        if (result.rows.length === 0) {
            res.status(404).json({ message: 'Daily shift record not found' });
            return;
        }

        res.status(200).json({ message: `Deleted Date : ${result.rows[0].dlyddt}` });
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
