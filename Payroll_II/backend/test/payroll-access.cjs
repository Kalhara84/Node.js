const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { once } = require('node:events');
const { pool } = require('../dist/db');
const depm = require('./route-fixture.cjs')();

async function setup(t, rights, existing = []) {
    const queries = [];
    const query = async (sql, values) => {
        queries.push({ sql, values });
        return { rows: sql.startsWith('SELECT trnempsno') ? existing : [], rowCount: 0 };
    };
    t.mock.method(pool, 'query', query);
    t.mock.method(pool, 'connect', async () => ({ query, release() {} }));
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
        req.user = { sub: 7, usr: 'tester' };
        res.locals.access = { admin: true, depm: rights, noptrn: rights, hstnew_payslip: rights };
        next();
    });
    app.use(depm);
    app.use((err, req, res, next) => res.status(500).json({ message: err.message }));
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    return { queries, async send(path, method = 'GET', body) {
        return fetch(`http://127.0.0.1:${server.address().port}${path}`, {
            method, headers: { 'Content-Type': 'application/json' },
            ...(body ? { body: JSON.stringify(body) } : {}),
        });
    } };
}
const none = { view: false, add: false, amend: false, delete: false };
const body = { sysrno: '007', rows: [{ empsno: 1, trnamt: 25 }] };

test('denied programs block direct URLs and writes even for administrators', async t => {
    const { send, queries } = await setup(t, none);
    for (const [path, method] of [
        ['/depm', 'GET'], ['/depm', 'POST'], ['/depm/1', 'PUT'], ['/depm/1', 'DELETE'],
        ['/noptrn/options', 'GET'], ['/noptrn/display', 'GET'], ['/noptrn/save', 'POST'],
    ]) assert.equal((await send(path, method, method === 'GET' ? undefined : body)).status, 403);
    assert.equal(queries.length, 0);
});

test('view-only users can read departments but cannot mutate either program', async t => {
    const { send, queries } = await setup(t, { ...none, view: true });
    assert.equal((await send('/depm')).status, 200);
    queries.length = 0;
    for (const [path, method] of [['/depm', 'POST'], ['/depm/1', 'PUT'], ['/depm/1', 'DELETE'], ['/noptrn/save', 'POST']]) {
        assert.equal((await send(path, method, body)).status, 403);
    }
    assert.equal(queries.length, 0);
});

for (const action of ['add', 'amend']) {
    test(`direct transactions enforce ${action} against stored rows`, async t => {
        const existing = action === 'amend' ? [{ trnempsno: 1, trntyp: '007' }] : [];
        const { send, queries } = await setup(t, { ...none, view: true, [action]: true }, existing);
        assert.equal((await send('/noptrn/save', 'POST', body)).status, 200);
        assert(queries.some(q => q.sql === 'COMMIT'));
        assert(queries.findIndex(q => q.sql.startsWith('LOCK TABLE')) < queries.findIndex(q => q.sql.startsWith('DELETE')));
    });
}

test('Add cannot overwrite existing transactions; the entire mixed batch rolls back', async t => {
    const { send, queries } = await setup(t, { ...none, view: true, add: true }, [{ trnempsno: 2, trntyp: '007' }]);
    assert.equal((await send('/noptrn/save', 'POST', { ...body, rows: [...body.rows, { empsno: 2, trnamt: 30 }] })).status, 403);
    assert(queries.some(q => q.sql === 'ROLLBACK'));
    assert(!queries.some(q => /^(DELETE|INSERT)/.test(q.sql)));
});

test('Amend cannot insert a missing transaction', async t => {
    const { send, queries } = await setup(t, { ...none, view: true, amend: true });
    assert.equal((await send('/noptrn/save', 'POST', body)).status, 403);
    assert(!queries.some(q => /^(DELETE|INSERT)/.test(q.sql)));
});

test('generated type 045 also requires Amend when already present', async t => {
    const { send, queries } = await setup(t, { ...none, view: true, add: true }, [{ trnempsno: 1, trntyp: '045' }]);
    assert.equal((await send('/noptrn/save', 'POST', { ...body, sysrno: '444' })).status, 403);
    assert(!queries.some(q => /^(DELETE|INSERT)/.test(q.sql)));
});

test('duplicate employee rows cannot turn an Add batch into repeated overwrites', async t => {
    const { send, queries } = await setup(t, { ...none, view: true, add: true });
    assert.equal((await send('/noptrn/save', 'POST', { ...body, rows: [body.rows[0], body.rows[0]] })).status, 400);
    assert.equal(queries.length, 0);
});

// Historical reports require their own View permission, even for a restricted administrator.
test('history pay slips deny every endpoint without View and allow view-only reports', async t => {
    const denied = await setup(t, none);
    for (const path of ['/options', '/employees?year=2025&month=1', '/print?year=2025&month=1&empsno1=1&empsno2=2']) {
        assert.equal((await denied.send('/hstnew_payslip' + path)).status, 403);
    }
    assert.equal(denied.queries.length, 0);
});

test('view-only historical reports validate input before issuing SQL', async t => {
    const { send, queries } = await setup(t, { ...none, view: true });
    for (const query of ['year=2025&month=13&empsno1=1&empsno2=2', 'year=2025&month=1&empsno1=3&empsno2=2',
        'year=2025&month=1&empsno1=1&empsno2=2&status=invalid', 'year=2025&month=1&empsno1=1&empsno2=2&noslp=0']) {
        assert.equal((await send('/hstnew_payslip/print?' + query)).status, 400);
    }
    assert.equal(queries.length, 0);
    const response = await send('/hstnew_payslip/print?year=2025&month=1&empsno1=1&empsno2=2&status=inactive&locsno=5');
    assert.equal(response.status, 200);
    assert.deepEqual(queries[0].values, [2025, 1, 1, 2, 'N', 5]);
    assert.match(queries[0].sql, /h.hstyer = \$1 AND h.hstmon = \$2/);
    assert.doesNotMatch(queries[0].sql, /p_trnmast|p_ptrmast/);
});

test('history calculations retain PHP earnings splits and contribution values', async t => {
    const { HstnewPayslipController } = require('../dist/hstnew_payslip.controller');
    const employee = { empsno: 7, empeno: 42, empnam: 'Employee', empdepsno: 29, workdays: 25,
        empepfno: 9007, empbnkcode: '7056', empbnkacno: '123' };
    const transactions = { '001': 20000, '002': 1000, '016': 500, '018': 100, '045': 200,
        '051': 1600, '093': 600, '094': 2400, '110': 90, '112': 2, '301': 800, '444': 10 };
    t.mock.method(pool, 'query', async () => ({ rows: Object.entries(transactions).map(([trntyp, trnamt]) =>
        ({ ...employee, trntyp, trnamt, sysdes: trntyp })) }));
    let data;
    await HstnewPayslipController.printData({ query: { year: '2025', month: '1', empsno1: '42', empsno2: '42' } }, { json(value) { data = value; } });
    const slip = data.slips[0];
    assert.equal(data.period, '2025-01-01');
    assert.equal(slip.empepfno, 7);
    assert.equal(slip.bank, 'Commercial Bank PLC');
    assert.equal(slip.epfGross, 20000);
    assert.equal(slip.companyEtf, 600);
    const earnings = slip.sections.find(section => section.category === 'EARNINGS');
    assert.equal(earnings.items.find(item => item.trntyp === '001').trnamt, 20280);
    assert.equal(earnings.items.find(item => item.trntyp === 'budget').trnamt, 920);
    assert.equal(earnings.total, 22200);
    assert.equal(earnings.items.find(item => item.trntyp === '045').hideAmount, true);
    assert.equal(earnings.items.some(item => ['016', '018'].includes(item.trntyp)), false);
});
