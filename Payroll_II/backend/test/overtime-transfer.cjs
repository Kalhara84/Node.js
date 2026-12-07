const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { once } = require('node:events');
const router = require('./route-fixture.cjs')();
const { pool } = require('../dist/db');

async function setup(t, options = {}) {
    const calls = [];
    let released = false;
    async function query(sql, values) {
        calls.push({ sql, values });
        if (options.failInsert && sql.includes('INSERT INTO p_trnmast')) {
            throw new Error('Insert failed');
        }
        if (sql.includes('SELECT sysdes FROM p_sysmast')) {
            return { rows: [{ sysdes: options.period ?? '2026-02-01' }] };
        }
        if (sql.includes('SUM(a.denot1)')) {
            return { rows: options.rows ?? [{ empsno: 11, denot1: 90, denot2: 125 }] };
        }
        return { rows: [] };
    }
    t.mock.method(pool, 'query', query);
    t.mock.method(pool, 'connect', async () => {
        return {
            query,
            release() {
                released = true;
            },
        };
    });
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
        req.user = { sub: 1, usr: 'tester' };
        res.locals.access = {
            a_transferotpay: { view: true, add: true, amend: false, ...options.rights },
        };
        next();
    });
    app.use(router);
    app.use((err, req, res, next) => {
        res.status(500).json({ message: err.message });
    });
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => {
        return new Promise(resolve => {
            server.close(resolve);
        });
    });
    return {
        calls,
        released() {
            return released;
        },
        async send(path, body) {
            let method = 'GET';
            let content;
            if (body) {
                method = 'POST';
                content = JSON.stringify(body);
            }
            const response = await fetch(`http://127.0.0.1:${server.address().port}/a_transferotpay${path}`, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: content,
            });
            return { status: response.status, body: await response.json() };
        },
    };
}

test('OT endpoints enforce view and write permissions', async t => {
    const fixture = await setup(t, { rights: { view: false, add: false } });
    assert.equal((await fixture.send('/options')).status, 403);
    assert.equal((await fixture.send('/check')).status, 403);
    assert.equal((await fixture.send('/save', { period: '2026-02-01' })).status, 403);
    assert.equal(fixture.calls.length, 0);
});

test('view-only OT access allows CHECK but blocks SAVE', async t => {
    const fixture = await setup(t, { rights: { add: false } });
    assert.equal((await fixture.send('/check')).status, 200);
    fixture.calls.length = 0;
    assert.equal((await fixture.send('/save', { period: '2026-02-01' })).status, 403);
    assert.equal(fixture.calls.length, 0);
});

test('CHECK validates filters and uses database period and eligibility rules', async t => {
    const fixture = await setup(t);
    assert.equal((await fixture.send('/check?locsno=1%20OR%201=1')).status, 400);
    assert.equal(fixture.calls.length, 0);
    const response = await fixture.send('/check?locsno=1&depsno=2&secsno=3&aresno=4');
    assert.equal(response.status, 200);
    assert.deepEqual(fixture.calls[1].values, ['2026-02-01', 1, 2, 3, 4]);
    assert.match(fixture.calls[1].sql, /empotflg = 'Y'/);
    assert.match(fixture.calls[1].sql, /COALESCE\(a.dennoot/);
    assert.match(fixture.calls[1].sql, /COALESCE\(a.denpayottrf/);
});

test('SAVE stores database minutes in 110/111 and uses authenticated audit identity', async t => {
    const fixture = await setup(t);
    const response = await fixture.send('/save', { period: '2026-02-01', denot1: 99999, usr: 'forged' });
    assert.equal(response.status, 200);
    const writes = fixture.calls.filter(call => {
        return call.sql.includes('INSERT INTO p_trnmast');
    });
    assert.equal(writes.length, 2);
    assert.match(writes[0].sql, /'110'/);
    assert.match(writes[1].sql, /'111'/);
    assert.deepEqual(writes[0].values, [11, 90, 'tester']);
    assert.deepEqual(writes[1].values, [11, 125, 'tester']);
    const update = fixture.calls.find(call => {
        return call.sql.includes('UPDATE a_denmast');
    });
    assert.match(update.sql, /WHERE denempsno = \$1/);
    assert.deepEqual(update.values, [11, '2026-02-01']);
    assert.equal(fixture.calls.at(-1).sql, 'COMMIT');
    assert.equal(fixture.released(), true);
});

test('SAVE removes old OT types but inserts only positive totals', async t => {
    const fixture = await setup(t, { rows: [{ empsno: 12, denot1: 0, denot2: 60 }] });
    assert.equal((await fixture.send('/save', { period: '2026-02-01' })).status, 200);
    const writes = fixture.calls.filter(call => {
        return call.sql.includes('INSERT INTO p_trnmast');
    });
    assert.equal(writes.length, 1);
    assert.match(writes[0].sql, /'111'/);
});

test('failed payroll insert rolls back flags and releases connection', async t => {
    const fixture = await setup(t, { failInsert: true });
    assert.equal((await fixture.send('/save', { period: '2026-02-01' })).status, 500);
    assert.equal(fixture.calls.at(-1).sql, 'ROLLBACK');
    assert.equal(fixture.calls.some(call => {
        return call.sql.includes('UPDATE a_denmast');
    }), false);
    assert.equal(fixture.released(), true);
});

test('changed payroll period and invalid configured dates prevent writes', async t => {
    const fixture = await setup(t);
    assert.equal((await fixture.send('/save', { period: '2026-01-01' })).status, 400);
    assert.equal(fixture.calls.at(-1).sql, 'ROLLBACK');
    assert.equal(fixture.calls.some(call => {
        return call.sql.includes('DELETE');
    }), false);
});

test('invalid configured payroll date returns a validation error', async t => {
    const fixture = await setup(t, { period: '2026-02-30' });
    assert.equal((await fixture.send('/check')).status, 400);
});

test('empty pending rows leave payroll unchanged', async t => {
    const fixture = await setup(t, { rows: [] });
    const response = await fixture.send('/save', { period: '2026-02-01' });
    assert.equal(response.status, 200);
    assert.equal(response.body.transferred, 0);
    assert.equal(fixture.calls.some(call => {
        return /DELETE|INSERT|UPDATE/.test(call.sql);
    }), false);
});
