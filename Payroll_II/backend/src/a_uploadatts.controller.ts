import type { NextFunction, Request, Response } from 'express';
import { pool } from './db';
import { fail } from './errors';

export interface ParsedPunchRow {
    lineNo: number;
    raw: string;
    macCode: number | null;
    empeno: number | null;
    empnam: string | null;
    date: string;
    time: string;
    status: 'valid' | 'duplicate' | 'error';
    message: string;
}

// Validate real YYYY-MM-DD calendar date
function isValidDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }
    const [y, m, d] = value.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

// Validate HH:MM or HH:MM:SS time
function normalizeTime(value: string): string | null {
    const trimmed = value.trim();
    const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(trimmed);
    if (!match) {
        return null;
    }
    const hh = Number(match[1]);
    const mm = Number(match[2]);
    const ss = match[3] ? Number(match[3]) : 0;
    if (hh < 0 || hh > 23 || mm < 0 || mm > 59 || ss < 0 || ss > 59) {
        return null;
    }
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

// Parse fixed-width attendance text lines (matching a_uploadatts.php) and validate against DB
async function parseAndValidate(content: string): Promise<{
    totalLines: number;
    validCount: number;
    duplicateCount: number;
    errorCount: number;
    rows: ParsedPunchRow[];
}> {
    const rawLines = content.split(/\r?\n/);

    // Preload all employee mapcodes for fast lookup
    const empRes = await pool.query(
        `SELECT empmapcode, empeno, empnam
         FROM p_empmast
         WHERE empmapcode IS NOT NULL`
    );
    const empByMapCode = new Map<number, { empeno: number; empnam: string }>();
    for (const r of empRes.rows) {
        empByMapCode.set(Number(r.empmapcode), {
            empeno: Number(r.empeno),
            empnam: String(r.empnam ?? ''),
        });
    }

    const parsed: ParsedPunchRow[] = [];
    const seenInFile = new Set<string>();
    const candidateDates = new Set<string>();

    for (let i = 0; i < rawLines.length; i += 1) {
        const line = rawLines[i].trim();
        if (!line) {
            continue;
        }

        const lineNo = i + 1;
        let macCode = NaN;
        let rawDate = '';
        let rawTime = '';

        // Support whitespace/tab-delimited lines (any length empmapcode) as well as PHP fixed-width format
        const wsMatch = /^(\d+)\s+(\d{4}-\d{2}-\d{2})\s+(\d{1,2}:\d{2}(?::\d{2})?)/.exec(line);
        if (wsMatch) {
            macCode = Number(wsMatch[1]);
            rawDate = wsMatch[2];
            rawTime = wsMatch[3];
        } else {
            const macRaw = line.slice(0, 4).trim();
            macCode = /^\d+$/.test(macRaw) ? Number(macRaw) : NaN;
            // Preserve PHP special offset for macCode 42
            rawDate = (macCode === 42 ? line.slice(3, 14) : line.slice(4, 15)).trim();
            rawTime = (macCode === 42 ? line.slice(14, 23) : line.slice(15, 24)).trim();
        }

        if (!Number.isFinite(macCode) || macCode <= 0) {
            parsed.push({
                lineNo,
                raw: line,
                macCode: null,
                empeno: null,
                empnam: null,
                date: '',
                time: '',
                status: 'error',
                message: `Invalid machine code on line ${lineNo}`,
            });
            continue;
        }

        if (!isValidDate(rawDate)) {
            parsed.push({
                lineNo,
                raw: line,
                macCode,
                empeno: null,
                empnam: null,
                date: rawDate,
                time: rawTime,
                status: 'error',
                message: `Invalid date "${rawDate}"`,
            });
            continue;
        }

        const normTime = normalizeTime(rawTime);
        if (!normTime) {
            parsed.push({
                lineNo,
                raw: line,
                macCode,
                empeno: null,
                empnam: null,
                date: rawDate,
                time: rawTime,
                status: 'error',
                message: `Invalid time "${rawTime}"`,
            });
            continue;
        }

        const emp = empByMapCode.get(macCode);
        if (!emp) {
            parsed.push({
                lineNo,
                raw: line,
                macCode,
                empeno: null,
                empnam: null,
                date: rawDate,
                time: normTime,
                status: 'error',
                message: `Employee Not Found: ${macCode}`,
            });
            continue;
        }

        const dedupKey = `${macCode}|${rawDate}|${normTime}`;
        if (seenInFile.has(dedupKey)) {
            parsed.push({
                lineNo,
                raw: line,
                macCode,
                empeno: emp.empeno,
                empnam: emp.empnam,
                date: rawDate,
                time: normTime,
                status: 'duplicate',
                message: 'Duplicate in file',
            });
            continue;
        }
        seenInFile.add(dedupKey);
        candidateDates.add(rawDate);

        parsed.push({
            lineNo,
            raw: line,
            macCode,
            empeno: emp.empeno,
            empnam: emp.empnam,
            date: rawDate,
            time: normTime,
            status: 'valid',
            message: 'Ready to upload',
        });
    }

    // Check existing punches in a_atttran (attcrdno stores empmapcode in this database)
    if (candidateDates.size > 0) {
        //------------------------ SQL: Fetch existing punches for candidate dates
        const dbRes = await pool.query(
            `SELECT attcrdno, to_char(attddt, 'YYYY-MM-DD') AS attddt, to_char(atttime, 'HH24:MI:SS') AS atttime
             FROM a_atttran
             WHERE attmacsno = '1'
               AND attddt = ANY($1::date[])`,
            [Array.from(candidateDates)]
        );
        const existingSet = new Set<string>();
        for (const r of dbRes.rows) {
            existingSet.add(`${Number(r.attcrdno)}|${String(r.attddt)}|${String(r.atttime)}`);
        }

        for (const row of parsed) {
            if (row.status !== 'valid' || row.macCode === null) {
                continue;
            }
            const key = `${row.macCode}|${row.date}|${row.time}`;
            if (existingSet.has(key)) {
                row.status = 'duplicate';
                row.message = 'Already exists in database';
            }
        }
    }

    let validCount = 0;
    let duplicateCount = 0;
    let errorCount = 0;
    for (const row of parsed) {
        if (row.status === 'valid') {
            validCount += 1;
        }
        else if (row.status === 'duplicate') {
            duplicateCount += 1;
        }
        else {
            errorCount += 1;
        }
    }

    return {
        totalLines: parsed.length,
        validCount,
        duplicateCount,
        errorCount,
        rows: parsed,
    };
}

function validateFilePayload(body: unknown): { fileName: string; content: string } {
    const b = (body ?? {}) as { fileName?: unknown; content?: unknown };
    const fileName = typeof b.fileName === 'string' ? b.fileName.trim() : '';
    const content = typeof b.content === 'string' ? b.content : '';

    if (!fileName) {
        fail('Attendance text file is required');
    }
    if (!fileName.toLowerCase().endsWith('.txt')) {
        fail('Only .txt attendance files are allowed');
    }
    if (!content.trim()) {
        fail('The uploaded file is empty');
    }
    if (Buffer.byteLength(content, 'utf8') > 8_000_000) {
        fail('File size exceeds the 8MB limit');
    }
    return { fileName, content };
}

export const AUploadattsController = {
    // Validate an attendance .txt file without inserting any rows
    async validate(req: Request, res: Response): Promise<void> {
        const { fileName, content } = validateFilePayload(req.body);
        const result = await parseAndValidate(content);

        res.status(200).json({
            fileName,
            ...result,
            rows: result.rows.slice(0, 500),
            truncated: result.rows.length > 500,
        });
    },

    // Validate and insert valid non-duplicate punches into a_atttran
    async upload(req: Request, res: Response): Promise<void> {
        const rights = res.locals.access?.a_uploadatts;
        if (!rights?.add && !rights?.amend) {
            res.status(403).json({ message: 'You do not have permission to upload attendance' });
            return;
        }

        const { fileName, content } = validateFilePayload(req.body);
        const result = await parseAndValidate(content);

        const validRows = result.rows.filter((r) => r.status === 'valid' && r.macCode !== null);
        const username = req.user!.usr;
        let insertedCount = 0;

        if (validRows.length > 0) {
            const client = await pool.connect();
            try {
                //------------------------ SQL: Start attendance upload transaction
                await client.query('BEGIN');

                for (const row of validRows) {
                    //------------------------ SQL: Insert attendance punch record
                    await client.query(
                        `INSERT INTO a_atttran (
                            attmacsno, attcrdno, attddt, atttime,
                            attucdnew, attentddt, attenttime
                         )
                         VALUES ('1', $1, $2, $3::interval, $4, CURRENT_DATE, LOCALTIME)`,
                        [row.macCode, row.date, row.time, username]
                    );
                    insertedCount += 1;
                }

                //------------------------ SQL: Commit attendance upload transaction
                await client.query('COMMIT');
            } catch (error) {
                //------------------------ SQL: Rollback attendance upload transaction
                await client.query('ROLLBACK');
                throw error;
            } finally {
                client.release();
            }
        }

        res.status(200).json({
            fileName,
            totalLines: result.totalLines,
            validCount: result.validCount,
            duplicateCount: result.duplicateCount,
            errorCount: result.errorCount,
            insertedCount,
            message: `Total: ${result.validCount + result.duplicateCount}, Inserted: ${insertedCount}`,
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
