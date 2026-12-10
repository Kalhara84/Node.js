import type { Request, Response } from 'express';
import { fail } from './errors';
import { pool } from './db';

// Check IDs locally so this validator does not depend on a removed program file.
function integer(v: unknown, label: string, min = 1): number {
    if ((typeof v !== 'string' && typeof v !== 'number') || String(v).trim() === '') {
        fail(`${label} is required`);
    }
    const n = Number(v);
    if (!Number.isSafeInteger(n) || n < min || n > 2147483647) {
        fail(`${label} is invalid`);
    }
    return n;
}

const usrFlags = ['usryn', 'usraddyn', 'usrameyn', 'usrdelyn'] as const;
type UsrInput = Record<string, unknown>;
type UsrScope = {
    usrusdsno: number;
    modopt: 'A' | 'S';
    smodopt: 'A' | 'S';
    modsno: number | null;
    submodsno: number | null;
};

// Validate user + module/submodule selection (All / Select)
function usrScope(input: UsrInput): UsrScope {
    const { modopt, smodopt } = input;
    if ((modopt !== 'A' && modopt !== 'S') || (smodopt !== 'A' && smodopt !== 'S')) {
        fail('Choose All or Select for module and submodule');
    }
    return {
        usrusdsno: integer(input.usrusdsno, 'User'),
        modopt,
        smodopt,
        modsno: modopt === 'S' ? integer(input.modsno, 'Module') : null,
        submodsno: smodopt === 'S' ? integer(input.submodsno, 'Submodule') : null,
    };
}

// Validate the program list and the y/n flags posted from the screen
function usrRows(input: UsrInput): { prgsno: number; values: string[] }[] {
    if (!Array.isArray(input.prgsno) || input.prgsno.length > 10000) {
        fail('Invalid program list');
    }
    const ids = input.prgsno.map((value) => integer(value, 'Program'));
    if (new Set(ids).size !== ids.length) {
        fail('Duplicate programs');
    }
    if (input.hcount !== ids.length) {
        fail('Program count changed; CHECK again');
    }
    for (const flag of usrFlags) {
        const values = input[flag];
        if (!Array.isArray(values) || values.length !== ids.length || values.some((v) => v !== 'y' && v !== 'n')) {
            fail('Rights must be y or n for each program');
        }
    }
    return ids.map((prgsno, index) => ({
        prgsno,
        values: usrFlags.map((flag) => (input[flag] as string[])[index])
    }));
}

// SAVE or DELETE must be chosen (exactly one)
function usrAction(input: UsrInput): 'save' | 'delete' {
    if ((input.save === true) === (input.delete === true)) {
        fail('Choose SAVE or DELETE');
    }
    return input.delete === true ? 'delete' : 'save';
}

// Programs of the selected module/submodule together with the rights of one user
const programQuery = `SELECT p.*,m.sysdes AS module,s.sysdes AS submodule,
    CASE WHEN r.usrsno IS NULL AND u.usdadmin THEN 'y' ELSE COALESCE(r.usryn,'n') END AS usryn,
    CASE WHEN r.usrsno IS NULL AND u.usdadmin THEN 'y' ELSE COALESCE(r.usraddyn,'n') END AS usraddyn,
    CASE WHEN r.usrsno IS NULL AND u.usdadmin THEN 'y' ELSE COALESCE(r.usrameyn,'n') END AS usrameyn,
    CASE WHEN r.usrsno IS NULL AND u.usdadmin THEN 'y' ELSE COALESCE(r.usrdelyn,'n') END AS usrdelyn
    FROM prgmast p LEFT JOIN a_sysmast m ON m.syssno=p.prgmodsno LEFT JOIN a_sysmast s ON s.syssno=p.prgsmdsno
    LEFT JOIN usdmast u ON u.usdsno=$1
    LEFT JOIN usrmast r ON r.usrprgsno=p.prgsno AND r.usrusdsno=$1
    WHERE p.prgapp='payroll-web' AND ($2::int IS NULL OR p.prgmodsno=$2) AND ($3::int IS NULL OR p.prgsmdsno=$3)
    ORDER BY m.sysdes,s.sysdes,p.prgorder,p.prgsno`;

const UsrEnterModel = {
    async findUser(id: number) {
        //------------------------ SQL: Fetch user profile by ID
        const r = await pool.query('SELECT usdsno,usdusd,usdnam,usdadmin FROM usdmast WHERE usdsno=$1', [id]);
        return r.rows[0] ?? null;
    },

    async programs(scope: UsrScope) {
        //------------------------ SQL: Fetch programs and user rights for selected scope
        const r = await pool.query(programQuery, [scope.usrusdsno, scope.modsno, scope.submodsno]);
        return r.rows;
    },

    // SAVE or DELETE the rights of the selected programs in a single transaction
    async apply(scope: UsrScope, rows: { prgsno: number; values: string[] }[], action: 'save' | 'delete', by: string) {
        const client = await pool.connect();
        try {
            //------------------------ SQL: Begin transaction
            await client.query('BEGIN');
            //------------------------ SQL: Lock program master table in share mode
            await client.query('LOCK TABLE prgmast IN SHARE MODE');

            //------------------------ SQL: Lock and fetch target user admin flag
            const target = await client.query('SELECT usdadmin FROM usdmast WHERE usdsno=$1 FOR UPDATE', [scope.usrusdsno]);
            if (!target.rowCount) {
                fail('User not found');
            }

            // The program list on the screen must still match the database
            const programs = (await client.query(programQuery, [scope.usrusdsno, scope.modsno, scope.submodsno])).rows;
            const catalog = new Map<number, string>(programs.map((p) => [p.prgsno, p.prglvl]));
            if (catalog.size !== rows.length || rows.some((row) => !catalog.has(row.prgsno))) {
                fail('Program selection changed; CHECK again');
            }

            if (action === 'delete' && !target.rows[0].usdadmin) {
                //------------------------ SQL: Delete user program rights for selected scope
                await client.query(`DELETE FROM usrmast r WHERE r.usrusdsno=$1 AND EXISTS
                    (SELECT 1 FROM prgmast p WHERE p.prgsno=r.usrprgsno
                    AND p.prgapp='payroll-web' AND ($2::int IS NULL OR p.prgmodsno=$2) AND ($3::int IS NULL OR p.prgsmdsno=$3))`,
                    [scope.usrusdsno, scope.modsno, scope.submodsno]);
            } else {
                for (const row of rows) {
                    // Single programs use View only; Multi programs support all four ticks.
                    const level = catalog.get(row.prgsno);
                    // Removing admin access must save explicit No flags, not restore default full access.
                    const values = row.values.map((value, index) => action !== 'delete' && (level === 'M' || (level === 'S' && index === 0)) ? value : 'n');
                    //------------------------ SQL: Upsert user program rights
                    await client.query(`INSERT INTO usrmast(usrusdsno,usrprgsno,usryn,usraddyn,usrameyn,usrdelyn,usrucdnew,usrentddt,usrenttime)
                        VALUES($1,$2,$3,$4,$5,$6,$7,CURRENT_DATE,LOCALTIME)
                        ON CONFLICT(usrusdsno,usrprgsno) DO UPDATE SET usryn=$3,usraddyn=$4,usrameyn=$5,usrdelyn=$6,
                        usrucdame=$7,usrameddt=CURRENT_DATE,usrametime=LOCALTIME`,
                        [scope.usrusdsno, row.prgsno, ...values, by]);
                }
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
    },
};

export const UsrEnterController = {
    // The rights screen needs user choices, not access to full User Master profiles.
    async users(_req: Request, res: Response): Promise<void> {
        //------------------------ SQL: Fetch user list for selection
        const result = await pool.query(
            'SELECT usdsno,usdusd,usdnam FROM usdmast ORDER BY usdusd'
        );
        res.json(result.rows);
    },

    // CHECK: show the programs of the selected user / module / submodule with their rights
    async check(req: Request, res: Response): Promise<void> {
        const scope = usrScope(req.query);

        const user = await UsrEnterModel.findUser(scope.usrusdsno);
        if (!user) {
            fail('User not found');
        }

        const rows = await UsrEnterModel.programs(scope);
        res.json(
            { ...scope, usrusdsnoauto: user.usdusd, usdnam: user.usdnam, usdadmin: user.usdadmin, rows }
        );
    },

    // SAVE or DELETE: change the rights of the selected programs
    async apply(req: Request, res: Response): Promise<void> {
        const input: Record<string, unknown> = req.body ?? {};
        const scope = usrScope(input);
        const action = usrAction(input);
        const rows = usrRows(input);

        await UsrEnterModel.apply(scope, rows, action, req.user!.usr);
        res.json(
            { message: `${rows.length} program rights ${action === 'delete' ? 'deleted' : 'saved'}` }
        );
    },
};
