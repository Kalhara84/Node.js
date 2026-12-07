const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../dist/db');
const { ATransfnigattController: controller } = require('../dist/a_transfnigatt.controller');

function setup(t, options = {}) {
    const calls = [];
    let released = false;
    const query = async (sql, values) => {
        calls.push({ sql, values });
        if (options.failInsert && sql.includes('INSERT INTO p_trnmast')) throw new Error('insert failed');
        if (sql.includes('SELECT sysdes FROM p_sysmast')) return { rows: [{ sysdes: options.period ?? '2026-02-01' }] };
        if (sql.includes('SUM(n.nigcoun)')) return { rows: options.rows ?? [{ empsno: 11, nigcoun: 7, amount: 1000 }] };
        return { rows: [] };
    };
    t.mock.method(pool, 'query', query);
    t.mock.method(pool, 'connect', async () => ({ query, release() { released = true; } }));
    const req = { query: {}, body: { period: '2026-02-01' }, user: { usr: 'tester' } };
    const res = { locals: { access: { a_transfnigatt: { view: true, add: true } } }, statusCode: 200,
        status(code) { this.statusCode = code; return this; }, json(data) { this.body = data; } };
    return { calls, req, res, released: () => released };
}

test('check uses database period, all four parameterized filters and excludes transferred records', async t => {
    const { calls, req, res } = setup(t);
    req.query = { locsno: '1', depsno: '2', secsno: '3', aresno: '4' };
    await controller.check(req, res);
    assert.deepEqual(calls[1].values, ['2026-02-01', 1, 2, 3, 4]);
    assert.match(calls[1].sql, /UPPER\(TRIM\(COALESCE/);
    assert.match(calls[1].sql, /INTERVAL '1 month'/);
    assert.equal(res.body.rows[0].amount, 1000);
});

test('invalid filters and invalid configured dates fail before transfer', async t => {
    const { calls, req, res } = setup(t, { period: '2026-02-30' });
    req.query = { locsno: '1 OR 1=1' };
    await assert.rejects(controller.check(req, res), /Invalid locsno/);
    assert.equal(calls.length, 0);
    req.query = {};
    await assert.rejects(controller.check(req, res), /valid payroll period/);
});

test('view-only user cannot save', async t => {
    const { calls, req, res } = setup(t);
    res.locals.access.a_transfnigatt = { view: true };
    await controller.save(req, res);
    assert.equal(res.statusCode, 403);
    assert.equal(calls.length, 0);
});

test('save derives amount and identity on server and commits transfer flags with payroll', async t => {
    const { calls, req, res, released } = setup(t);
    req.body.amount = 99999;
    req.body.username = 'forged';
    await controller.save(req, res);
    assert.equal(calls[0].sql, 'BEGIN');
    assert.match(calls[1].sql, /LOCK TABLE/);
    assert.deepEqual(calls.find(x => x.sql.includes('INSERT INTO')).values, [11, 1000, 'tester']);
    assert.deepEqual(calls.find(x => x.sql.includes('UPDATE a_nigtran')).values, [11, '2026-02-01']);
    assert.equal(calls.at(-1).sql, 'COMMIT');
    assert.equal(res.body.transferred, 1);
    assert.ok(released());
});

test('failed payroll write rolls back and releases connection', async t => {
    const { calls, req, res, released } = setup(t, { failInsert: true });
    await assert.rejects(controller.save(req, res), /insert failed/);
    assert.equal(calls.at(-1).sql, 'ROLLBACK');
    assert.ok(!calls.some(x => x.sql.includes('UPDATE a_nigtran')));
    assert.ok(released());
});

test('changed payroll period requires a fresh check', async t => {
    const { calls, req, res } = setup(t);
    req.body.period = '2026-01-01';
    await assert.rejects(controller.save(req, res), /Payroll period changed/);
    assert.equal(calls.at(-1).sql, 'ROLLBACK');
    assert.ok(!calls.some(x => x.sql.includes('DELETE')));
});

test('no pending attendance leaves payroll untouched', async t => {
    const { calls, req, res } = setup(t, { rows: [] });
    await controller.save(req, res);
    assert.equal(res.body.transferred, 0);
    assert.ok(!calls.some(x => /DELETE|INSERT|UPDATE/.test(x.sql)));
});
