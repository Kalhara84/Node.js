import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

interface EntryInput {
    attmacsno?: unknown;
    attinhh?: unknown;
    attinmm?: unknown;
    attouthh?: unknown;
    attoutmm?: unknown;
}

// Validate YYYY-MM-DD date string
function dateField(value: unknown): string {
    const raw = typeof value === 'string' ? value.trim() : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
        fail('Valid Date (YYYY-MM-DD) is required');
    }
    const d = new Date(`${raw}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) {
        fail('Invalid Date');
    }
    return raw;
}

// Validate positive integer ID / mapcode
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

// Validate 2-digit hour (0..23) or minute (0..59)
function twoDigitPart(value: unknown, max: number, label: string): string {
    const raw = String(value ?? '').trim();
    if (!raw || !/^\d{1,2}$/.test(raw)) {
        fail(`${label} must be between 0 and ${max}`);
    }
    const n = Number(raw);
    if (n < 0 || n > max) {
        fail(`${label} must be between 0 and ${max}`);
    }
    return String(n).padStart(2, '0');
}

// Validate machine number (0..99)
function macNo(value: unknown): string {
    const raw = String(value ?? '').trim();
    if (!raw || !/^\d+$/.test(raw) || Number(raw) < 0 || Number(raw) > 99) {
        fail('Mac No must be between 0 and 99');
    }
    return raw;
}

export const ACorrectattController = {
    // Load available attendance dates and active employees with map codes
    async options(_req: Request, res: Response): Promise<void> {
        const [dates, employees] = await Promise.all([
            //------------------------ SQL: Fetch distinct attendance dates
            pool.query(
                `SELECT DISTINCT to_char(attddt, 'YYYY-MM-DD') AS attddt
                 FROM a_atttran
                 WHERE attddt IS NOT NULL
                 ORDER BY attddt DESC`
            ),
            //------------------------ SQL: Fetch active employees with map codes
            pool.query(
                `SELECT empsno, empeno, empmapcode, empnam, empinital, empepfno
                 FROM p_empmast
                 WHERE empactflg = 'Y' AND empmapcode IS NOT NULL
                 ORDER BY empmapcode ASC`
            ),
        ]);

        res.json({
            dates: dates.rows.map((r) => String(r.attddt)),
            employees: employees.rows,
        });
    },

    // Load raw attendance punches paired into In/Out rows for the selected date and employee map code
    async display(req: Request, res: Response): Promise<void> {
        const attddt = dateField(req.query.attddt);
        const empmapcode = requiredInt(req.query.empmapcode, 'Emp MapCode');

        const [empRes, chkRes] = await Promise.all([
            //------------------------ SQL: Fetch active employee by map code
            pool.query(
                `SELECT empsno, empeno, empmapcode, empnam, empinital
                 FROM p_empmast
                 WHERE empactflg = 'Y' AND empmapcode = $1
                 ORDER BY empeno ASC
                 LIMIT 1`,
                [empmapcode]
            ),
            //------------------------ SQL: Fetch non-deleted attendance punches for date and card
            pool.query(
                `SELECT attsno, attcrdno, attmacsno,
                        to_char(atttime, 'HH24:MI:SS') AS atttime
                 FROM a_atttran
                 WHERE attddt = $1
                   AND attcrdno = $2
                   AND COALESCE(attdelflg, '') <> 'D'
                 ORDER BY attcrdno ASC, atttime ASC`,
                [attddt, empmapcode]
            ),
        ]);

        const emp = empRes.rows[0] ?? null;
        if (!emp) {
            res.json({
                attddt,
                empmapcode,
                employee: null,
                oldAttsnos: [],
                pairs: [],
                defaultMacNo: '',
            });
            return;
        }

        const oldAttsnos: number[] = [];
        const pairs: Array<{
            attmacsno: string;
            inHH: string;
            inMM: string;
            outHH: string;
            outMM: string;
        }> = [];

        let prevTime = '';
        let punchIndex = 0;
        let pendingIn: { mac: string; hh: string; mm: string } | null = null;
        let lastMac = '';

        for (const row of chkRes.rows) {
            oldAttsnos.push(Number(row.attsno));
            const timeStr = String(row.atttime ?? '');
            const mac = String(row.attmacsno ?? '');
            lastMac = mac;

            if (punchIndex > 0 && prevTime === timeStr) {
                continue;
            }
            prevTime = timeStr;
            punchIndex += 1;

            const parts = timeStr.split(':');
            const hh = parts[0] ?? '';
            const mm = parts[1] ?? '';

            if (punchIndex % 2 === 1) {
                pendingIn = { mac, hh, mm };
            } else {
                pairs.push({
                    attmacsno: mac,
                    inHH: pendingIn?.hh ?? '',
                    inMM: pendingIn?.mm ?? '',
                    outHH: hh,
                    outMM: mm,
                });
                pendingIn = null;
            }
        }

        if (pendingIn) {
            pairs.push({
                attmacsno: pendingIn.mac,
                inHH: pendingIn.hh,
                inMM: pendingIn.mm,
                outHH: '',
                outMM: '',
            });
        }

        res.json({
            attddt,
            empmapcode,
            employee: {
                empsno: emp.empsno,
                empeno: emp.empeno,
                empmapcode: emp.empmapcode,
                name: `${emp.empinital ?? ''} ${emp.empnam ?? ''}`.trim(),
            },
            oldAttsnos,
            pairs,
            defaultMacNo: lastMac,
        });
    },

    // Soft-delete existing punches for the date/employee and insert corrected In/Out times
    async save(req: Request, res: Response): Promise<void> {
        const body = req.body ?? {};
        const attddt = dateField(body.attddt);
        const empmapcode = requiredInt(body.empmapcode, 'Emp MapCode');
        const oldAttsnos = Array.isArray(body.oldAttsnos)
            ? body.oldAttsnos.map((v: unknown) => requiredInt(v, 'attsno'))
            : [];
        const entries = Array.isArray(body.entries) ? (body.entries as EntryInput[]) : null;
        if (!entries || entries.length === 0) {
            fail('At least one attendance entry is required');
        }

        const parsedEntries: Array<{ mac: string; inTime: string; outTime: string }> = [];

        for (let idx = 0; idx < entries.length; idx += 1) {
            const e = entries[idx];
            const hasIn = String(e.attinhh ?? '').trim() !== '' || String(e.attinmm ?? '').trim() !== '';
            const hasOut = String(e.attouthh ?? '').trim() !== '' || String(e.attoutmm ?? '').trim() !== '';

            // First row is mandatory (matching PHP valdata), additional rows are optional unless partially filled
            if (idx > 0 && !hasIn && !hasOut) {
                continue;
            }

            const mac = macNo(e.attmacsno);
            const inHH = twoDigitPart(e.attinhh, 23, 'In HH');
            const inMM = twoDigitPart(e.attinmm, 59, 'In MM');
            const outHH = twoDigitPart(e.attouthh, 23, 'Out HH');
            const outMM = twoDigitPart(e.attoutmm, 59, 'Out MM');

            const inTime = `${inHH}:${inMM}`;
            const outTime = `${outHH}:${outMM}`;

            if (inTime >= outTime) {
                fail(`Row ${idx + 1}: OUT TIME must be greater than IN TIME`);
            }

            parsedEntries.push({ mac, inTime, outTime });
        }

        const username = req.user!.usr;
        let inserted = 0;

        const client = await pool.connect();
        try {
            //------------------------ SQL: Begin transaction
            await client.query('BEGIN');

            if (oldAttsnos.length > 0) {
                //------------------------ SQL: Soft-delete previous attendance punches
                await client.query(
                    `UPDATE a_atttran
                     SET attdelflg = 'D'
                     WHERE attddt = $1 AND attsno = ANY($2::int[])`,
                    [attddt, oldAttsnos]
                );
            }

            for (const entry of parsedEntries) {
                //------------------------ SQL: Insert corrected IN attendance punch
                await client.query(
                    `INSERT INTO a_atttran (
                        attddt, attmacsno, attcrdno, atttime,
                        attucdame, attameddt, attametime
                     )
                     VALUES ($1, $2, $3, $4::interval, $5, CURRENT_DATE, LOCALTIME)`,
                    [attddt, entry.mac, empmapcode, entry.inTime, username]
                );
                //------------------------ SQL: Insert corrected OUT attendance punch
                await client.query(
                    `INSERT INTO a_atttran (
                        attddt, attmacsno, attcrdno, atttime,
                        attucdame, attameddt, attametime
                     )
                     VALUES ($1, $2, $3, $4::interval, $5, CURRENT_DATE, LOCALTIME)`,
                    [attddt, entry.mac, empmapcode, entry.outTime, username]
                );
                inserted += 2;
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
            inserted,
            message: `${parsedEntries.length} Pair(s) (${inserted} punches) Saved`,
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
