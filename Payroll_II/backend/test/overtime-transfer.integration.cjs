// Run explicitly with RUN_DB_TESTS=1 and node --env-file=.env --test test/overtime-transfer.integration.cjs.
// All writes use temporary tables on a dedicated connection, never actual payroll records.
const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../dist/db');
const { ATransferotpayController: controller } = require('../dist/a_transferotpay.controller');

test('PostgreSQL OT transfer: filters, minute totals, flags, repeat save and rollback', {
    skip: process.env.RUN_DB_TESTS !== '1',
}, async t => {
    const client = await pool.connect();
    let failInsert = false;
    async function query(sql, values) {
        if (failInsert && sql.includes('INSERT INTO p_trnmast')) {
            throw new Error('Test write failure');
        }
        return client.query(sql, values);
    }
    t.mock.method(pool, 'query', query);
    t.mock.method(pool, 'connect', async () => {
        return {
            query,
            release() {
                // The dedicated test connection is released in finally.
            },
        };
    });

    try {
        await client.query(`
            SET search_path TO pg_temp, pg_catalog;
            CREATE TEMP TABLE p_sysmast (sysrtp int, sysrno text, sysdes text);
            INSERT INTO p_sysmast VALUES (7, '001', '2026-02-01');
            CREATE TEMP TABLE p_empmast (
                empsno int, empepfno text, empnam text, emplocsno int, empdepsno int,
                empsecsno int, emparesno int, empactflg text, empotflg text
            );
            INSERT INTO p_empmast SELECT n, n::text, 'Employee', 1, 2, 3, 4, 'Y', 'Y'
                FROM generate_series(1, 9) n;
            UPDATE p_empmast SET empactflg='N' WHERE empsno=4;
            UPDATE p_empmast SET empotflg='N' WHERE empsno=5;
            CREATE TEMP TABLE s_locmast (locsno int, locnam text);
            CREATE TEMP TABLE p_depmast (depsno int, depdes text);
            CREATE TEMP TABLE a_denmast (
                denempsno int, denempmapcode text, denddt date, denot1 float8,
                denot2 float8, dennoot text, denpayottrf text
            );
            INSERT INTO a_denmast VALUES
                (1,'shared','2026-02-01',60,30,'',''),
                (1,'shared','2026-02-28',30,95,'',''),
                (1,'shared','2026-03-01',999,999,'',''),
                (2,'2','2026-02-10',0,45,'',''),
                (3,'3','2026-02-10',15,0,'',''),
                (4,'shared','2026-02-10',60,60,'',''),
                (5,'5','2026-02-10',60,60,'',''),
                (6,'6','2026-02-10',60,60,'y',''),
                (7,'7','2026-02-10',60,60,'','y'),
                (8,'8','2026-02-10',60,60,'Y',''),
                (9,'9','2026-01-31',60,60,'','');
            CREATE TEMP TABLE p_trnmast (
                trnempsno int, trntyp text, trnamt float8, trnucdnew text,
                trnentddt date, trnenttime time, PRIMARY KEY (trnempsno, trntyp)
            );
            INSERT INTO p_trnmast(trnempsno, trntyp, trnamt) VALUES
                (1,'110',999),(1,'111',999),(1,'010',1500),(2,'110',999);
        `);
        const response = {
            locals: { access: { a_transferotpay: { add: true } } },
            json(data) {
                this.data = data;
            },
        };
        await controller.check({ query: {} }, response);
        assert.deepEqual(response.data.rows.map(row => {
            return [row.empsno, row.denot1, row.denot2];
        }), [[1, 90, 125], [2, 0, 45], [3, 15, 0]]);

        const keys = ['locsno', 'depsno', 'secsno', 'aresno'];
        for (let index = 0; index < keys.length; index += 1) {
            await controller.check({ query: { [keys[index]]: '99' } }, response);
            assert.equal(response.data.rows.length, 0);
        }

        const request = { body: { period: '2026-02-01' }, user: { usr: 'test-user' } };
        await controller.save(request, response);
        assert.equal(response.data.transferred, 3);
        const payroll = await client.query('SELECT trnempsno,trntyp,trnamt FROM p_trnmast ORDER BY trnempsno,trntyp');
        assert.deepEqual(payroll.rows.map(row => {
            return [row.trnempsno, row.trntyp, row.trnamt];
        }), [[1, '010', 1500], [1, '110', 90], [1, '111', 125], [2, '111', 45], [3, '110', 15]]);
        const flags = await client.query("SELECT denpayottrf FROM a_denmast WHERE denempsno=4 OR denddt='2026-03-01'");
        assert.deepEqual(flags.rows, [{ denpayottrf: '' }, { denpayottrf: '' }]);
        await controller.save(request, response);
        assert.equal(response.data.transferred, 0);
        const repeated = await client.query('SELECT trnempsno,trntyp,trnamt FROM p_trnmast ORDER BY trnempsno,trntyp');
        assert.deepEqual(repeated.rows, payroll.rows);

        await client.query("UPDATE a_denmast SET denpayottrf='' WHERE denempsno=1 AND denddt<'2026-03-01'");
        failInsert = true;
        await assert.rejects(controller.save(request, response), /Test write failure/);
        const rolledBack = await client.query('SELECT trnempsno,trntyp,trnamt FROM p_trnmast ORDER BY trnempsno,trntyp');
        assert.deepEqual(rolledBack.rows, payroll.rows);
        const pending = await client.query("SELECT count(*)::int AS count FROM a_denmast WHERE denempsno=1 AND denpayottrf=''");
        assert.equal(pending.rows[0].count, 3);
    }
    finally {
        await client.query('ROLLBACK');
        await client.query('DISCARD TEMP');
        await client.query('RESET search_path');
        client.release();
        await pool.end();
    }
});
