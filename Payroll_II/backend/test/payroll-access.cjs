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
    t.mock.method(pool, 'connect', async () => ({ query, release() { } }));
    const app = express();
    app.use(express.json());
    app.use((req, res, next) => {
        req.user = { sub: 7, usr: 'tester' };
        res.locals.access = { admin: true, p_sysm: rights, depm: rights, noptrn: rights, hstnew_payslip: rights, p_ptrenterall: rights, p_payrolsht: rights, p_disppayslp: rights, new_payslip: rights, p_disppayslp_alllangempall: rights };
        next();
    });
    app.use(depm);
    app.use((err, req, res, next) => res.status(500).json({ message: err.message }));
    const server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    return {
        queries, async send(path, method = 'GET', body) {
            return fetch(`http://127.0.0.1:${server.address().port}${path}`, {
                method, headers: { 'Content-Type': 'application/json' },
                ...(body ? { body: JSON.stringify(body) } : {}),
            });
        }
    };
}
const none = { view: false, add: false, amend: false, delete: false };
const body = { sysrno: '007', rows: [{ empsno: 1, trnamt: 25 }] };

test('denied programs block direct URLs and writes even for administrators', async t => {
    const { send, queries } = await setup(t, none);
    for (const [path, method] of [
        ['/depm', 'GET'], ['/depm', 'POST'], ['/depm/1', 'PUT'], ['/depm/1', 'DELETE'],
        ['/noptrn/options', 'GET'], ['/noptrn/display', 'GET'], ['/noptrn/save', 'POST'],
    ]) {
        assert.equal((await send(path, method, method === 'GET' ? undefined : body)).status, 403);
    }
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
    const employee = {
        empsno: 7, empeno: 42, empnam: 'Employee', empdepsno: 29, workdays: 25,
        empepfno: 9007, empbnkcode: '7056', empbnkacno: '123'
    };
    const transactions = {
        '001': 20000, '002': 1000, '016': 500, '018': 100, '045': 200,
        '051': 1600, '093': 600, '094': 2400, '110': 90, '112': 2, '301': 800, '444': 10
    };
    t.mock.method(pool, 'query', async () => ({
        rows: Object.entries(transactions).map(([trntyp, trnamt]) =>
            ({ ...employee, trntyp, trnamt, sysdes: trntyp }))
    }));
    let data;
    await HstnewPayslipController.printData({ query: { year: '2025', month: '1', empsno1: '42', empsno2: '42' } }, {
        json(value) {
            data = value;
        }
    });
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

// Bulk permanent transactions must enforce rights for each operation in a mixed batch.
function bulkFixture(t, rights, existing = []) {
    const calls = [];
    let released = false;
    t.mock.method(pool, 'connect', async () => ({
        async query(sql, values) {
            calls.push({ sql, values });
            if (sql.includes('MIN(typ51.sysrno)')) {
                return { rows: [{ sysrno: '001', sysdes: 'Basic' }] };
            }
            if (sql.startsWith('SELECT e.empsno')) {
                return { rows: [{ empsno: 1 }, { empsno: 2 }] };
            }
            if (sql.startsWith('SELECT ptrempsno')) {
                return { rows: existing };
            }
            return { rows: [], rowCount: 1 };
        },
        release() {
            released = true;
        },
    }));
    return {
        calls, released: () => released,
        res: {
            locals: { access: { p_ptrenterall: rights, p_payrolsht: rights, p_disppayslp: rights, new_payslip: rights, p_disppayslp_alllangempall: rights } }, json(value) {
                this.data = value;
            }
        }
    };
}
const bulkRequest = cells => ({ body: { cells }, user: { usr: 'EDITOR' } });
const cell = (ptramt, original = null, empsno = 1, ptrtyp = '001') => ({ empsno, ptrtyp, ptramt, original });

test('bulk permanent screen requires its own View permission on all endpoints', async t => {
    const { send, queries } = await setup(t, none);
    for (const [path, method] of [['options', 'GET'], ['display', 'GET'], ['save', 'POST']]) {
        assert.equal((await send('/p_ptrenterall/' + path, method, method === 'POST' ? { cells: [cell('20')] } : undefined)).status, 403);
    }
    assert.equal(queries.length, 0);
});

test('view-only users can CHECK the bulk permanent grid', async t => {
    const { send } = await setup(t, { ...none, view: true });
    const response = await send('/p_ptrenterall/display');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { types: [], employees: [], values: [] });
});

for (const action of ['add', 'amend', 'delete']) {
    test(`bulk permanent ${action} requires its own permission before writes`, async t => {
        const { PPtrenterallController: controller } = require('../dist/p_ptrenterall.controller');
        const existing = action === 'add' ? [] : [{ ptrempsno: 1, ptrtyp: '001', ptramt: 10 }];
        const fixture = bulkFixture(t, { ...none, view: true }, existing);
        const input = cell(action === 'delete' ? '' : '20', action === 'add' ? null : 10);
        await assert.rejects(controller.save(bulkRequest([input]), fixture.res), error => error.status === 403);
        assert.equal(fixture.calls.some(q => /^(INSERT|UPDATE|DELETE)/.test(q.sql)), false);
        assert.equal(fixture.calls.at(-1).sql, 'ROLLBACK');
        assert.equal(fixture.released(), true);
    });
    test(`bulk permanent ${action} succeeds with the matching operation right`, async t => {
        const { PPtrenterallController: controller } = require('../dist/p_ptrenterall.controller');
        const existing = action === 'add' ? [] : [{ ptrempsno: 1, ptrtyp: '001', ptramt: 10 }];
        const fixture = bulkFixture(t, { ...none, view: true, [action]: true }, existing);
        await controller.save(bulkRequest([cell(action === 'delete' ? '0' : '20', action === 'add' ? null : 10)]), fixture.res);
        assert.equal(fixture.calls.at(-1).sql, 'COMMIT');
        const write = fixture.calls.find(q => /^(INSERT|UPDATE|DELETE)/.test(q.sql));
        assert(write);
        if (action !== 'delete') {
            assert(write.values.includes('EDITOR'));
        }
        assert.equal(fixture.res.data[{ add: 'inserted', amend: 'updated', delete: 'deleted' }[action]], 1);
    });
}

test('bulk stale amounts and invalid scope or type abort before any write', async t => {
    const { PPtrenterallController: controller } = require('../dist/p_ptrenterall.controller');
    const fixture = bulkFixture(t, { view: true, add: true, amend: true, delete: true }, [{ ptrempsno: 1, ptrtyp: '001', ptramt: 10 }]);
    for (const [input, status] of [[cell('20', 9), 409], [cell('20', null, 999), 400], [cell('20', null, 1, '999'), 400]]) {
        await assert.rejects(controller.save(bulkRequest([input]), fixture.res), error => error.status === status);
    }
    assert.equal(fixture.calls.some(q => /^(INSERT|UPDATE|DELETE)/.test(q.sql)), false);
});

test('bulk mixed changes are checked completely before the first write', async t => {
    const { PPtrenterallController: controller } = require('../dist/p_ptrenterall.controller');
    const fixture = bulkFixture(t, { ...none, view: true, add: true }, [{ ptrempsno: 2, ptrtyp: '001', ptramt: 10 }]);
    await assert.rejects(controller.save(bulkRequest([cell('20'), cell('30', 10, 2)]), fixture.res), error => error.status === 403);
    assert.equal(fixture.calls.some(q => /^(INSERT|UPDATE|DELETE)/.test(q.sql)), false);
});

test('bulk duplicate cells and invalid amounts fail before connecting', async t => {
    const { PPtrenterallController: controller } = require('../dist/p_ptrenterall.controller');
    t.mock.method(pool, 'connect', () => assert.fail('Must validate before connecting'));
    for (const cells of [[cell('1'), cell('2')], [cell('-1')], [cell('NaN')], [cell('1.234')], [cell('10000000000')]]) {
        await assert.rejects(controller.save(bulkRequest(cells), {}), error => error.status === 400);
    }
});

// Payroll Sheet has independent View rights; report endpoints must not inherit payslip access.
test('payroll sheet denies direct options, employees, display and print URLs without View', async t => {
    const { send, queries } = await setup(t, none);
    for (const path of ['options', 'employees', 'display?empsno1=1&empsno2=2', 'print?empsno1=1&empsno2=2']) {
        assert.equal((await send('/p_payrolsht/' + path)).status, 403);
    }
    assert.equal(queries.length, 0);
});

test('payroll sheet validates employee ranges and filters before querying', async t => {
    const { send, queries } = await setup(t, { ...none, view: true });
    for (const query of ['empsno1=3&empsno2=2', 'empsno1=bad&empsno2=2', 'empsno1=1&empsno2=2&locsno=-1']) {
        assert.equal((await send('/p_payrolsht/display?' + query)).status, 400);
    }
    assert.equal(queries.length, 0);
    for (const path of ['display', 'print']) {
        const response = await send('/p_payrolsht/' + path + '?empsno1=1&empsno2=2&locsno=3&depsno=4&secsno=5');
        assert.equal(response.status, 200);
        assert.deepEqual((await response.json()).rows, []);
    }
    const query = queries.find(q => q.sql.includes('SUM(t.trnamt::numeric)'));
    assert.deepEqual(query.values, [1, 2, 3, 4, 5]);
    assert.match(query.sql, /empactflg = 'Y'/);
    assert.match(query.sql, /GROUP BY e.empsno/);
    assert.equal(queries.some(q => /^(INSERT|UPDATE|DELETE)/.test(q.sql)), false);
});

test('payroll sheet retains configured columns, temporary-department rule and stored net pay', async t => {
    const { PPayrolshtController: controller } = require('../dist/p_payrolsht.controller');
    const types = [{ sysrno: '001', sysdes: 'Basic' }, { sysrno: '016', sysdes: 'Increment' }, { sysrno: '051', sysdes: 'EPF' }];
    const transactions = [
        ...Object.entries({ '001': 1000, '016': 100, '002': 50, '051': 80, '092': 900, '093': 30, '094': 120, '114': 10 }).map(([trntyp, trnamt]) =>
            ({ empsno: 1, empeno: 1, empnam: 'One', empdepsno: 29, trntyp, trnamt })),
        ...Object.entries({ '001': 2000, '016': 200, '051': 160 }).map(([trntyp, trnamt]) =>
            ({ empsno: 2, empeno: 2, empnam: 'Two', empdepsno: 1, trntyp, trnamt })),
        ...Object.entries({ '001': 3000, '016': 300 }).map(([trntyp, trnamt]) =>
            ({ empsno: 3, empeno: 3, empnam: 'Three', empdepsno: 37, trntyp, trnamt })),
    ];
    t.mock.method(pool, 'query', async sql => ({
        rows: sql.includes('sysrtp = 9') ? types
            : sql.includes('SUM(t.trnamt::numeric)') ? transactions
                : sql.includes('sysrtp = 7') ? [{ sysdes: '2026-07-01' }] : [{ locnam: 'Company' }]
    }));
    let report;
    await controller.display({ query: { empsno1: '1', empsno2: '3' }, user: { usr: 'VIEWER' } }, {
        json(value) {
            report = value;
        }
    });
    assert.equal(report.rows.length, 3);
    assert.equal(report.rows[0].totalEarnings, 1000);
    assert.equal(report.rows[0].earnings['002'], undefined);
    assert.equal(report.rows[1].totalEarnings, 2200);
    assert.equal(report.rows[2].totalEarnings, 3000);
    assert.equal(report.rows[0].netPay, 900);
    assert.equal(report.rows[1].netPay, 0);
    assert.equal(report.total.totalEarnings, 6200);
    assert.equal(report.total.totalDeductions, 240);
    assert.equal(report.total.netPay, 900);
    assert.equal(report.total.nonCash, 10);
    assert.equal(report.total.etf, 30);
    assert.equal(report.total.epf, 120);
    assert.equal(report.username, 'VIEWER');
});

test('individual employee payslip requires its own View permission on every endpoint', async t => {
    const { send, queries } = await setup(t, none);
    for (const path of ['options', 'employees', 'display?empsno=1', 'print?empsno=1']) {
        assert.equal((await send('/p_disppayslp/' + path)).status, 403);
    }
    assert.equal(queries.length, 0);
});

test('individual payslip validates IDs and restricts employee metadata to the selected department', async t => {
    const { send, queries } = await setup(t, { ...none, view: true });
    for (const query of ['', 'empsno=-1', 'empsno=1&depsno=bad']) {
        assert.equal((await send('/p_disppayslp/display?' + query)).status, 400);
    }
    assert.equal(queries.length, 0);
    for (const path of ['display', 'print']) {
        assert.equal((await send('/p_disppayslp/' + path + '?empsno=1&depsno=2')).status, 404);
    }
    const metadata = queries.find(q => q.sql.includes('e.empsno = $1'));
    assert.deepEqual(metadata.values, [1, 2]);
    assert.match(metadata.sql, /e.empactflg = 'Y'/);
    assert.match(metadata.sql, /e.empdepsno = \$2/);
});

test('individual payslip retains zero and negative amounts, category totals and only types 001-092', async t => {
    const { PDisppayslpController: controller } = require('../dist/p_disppayslp.controller');
    t.mock.method(pool, 'query', async sql => ({
        rows: sql.includes('SELECT t.trntyp')
            ? [['001', 1000], ['016', 0], ['050', -0.1], ['051', 80], ['089', 0.2], ['090', 999], ['091', 80], ['092', 920], ['093', 30], ['112', 2]].map(([trntyp, trnamt]) => ({ trntyp, trnamt, sysdes: trntyp }))
            : sql.includes('FROM p_empmast e') ? [{ empsno: 1, empeno: 42, empnam: 'Employee' }]
                : sql.includes('sysrtp = 7') ? [{ sysdes: '2026-08-01' }] : [{ locnam: 'Company' }]
    }));
    let data;
    await controller.display({ query: { empsno: '1' }, user: { usr: 'VIEWER' } }, {
        json(value) {
            data = value;
        }
    });
    assert.equal(data.employee.label, '42 - Employee');
    assert.equal(data.sections.length, 3);
    assert.equal(data.sections[0].total, 999.9);
    assert.equal(data.sections[0].items.find(item => item.trntyp === '016').trnamt, 0);
    assert.equal(data.sections[1].total, 80.2);
    assert.equal(data.sections[2].total, null);
    assert.deepEqual(data.sections[2].items.map(item => item.trntyp), ['090', '091', '092']);
});

test('new payslip requires its own View permission for options, employees and print', async t => {
    const { send, queries } = await setup(t, none);
    for (const path of ['options', 'employees', 'print?empsno1=1&empsno2=2']) {
        assert.equal((await send('/new_payslip/' + path)).status, 403);
    }
    assert.equal(queries.length, 0);
});

test('new payslip rejects reversed ranges and invalid area IDs before querying', async t => {
    const { send, queries } = await setup(t, { ...none, view: true });
    for (const query of ['empsno1=2&empsno2=1', 'empsno1=1&empsno2=2&aresno=-1', 'empsno1=1&empsno2=2&noslp=0']) {
        assert.equal((await send('/new_payslip/print?' + query)).status, 400);
    }
    assert.equal(queries.length, 0);
});

test('new payslip keeps BRA and Total Basic without double-counting the presentation subtotal', async t => {
    const { NewPayslipController: controller } = require('../dist/new_payslip.controller');
    let reportQuery;
    const employee = { empsno: 1, empeno: 42, empnam: 'Employee', empdepsno: 1, empepfno: 9001, empbnkcode: 7056 };
    t.mock.method(pool, 'query', async (sql, values) => {
        if (sql.includes('sysrtp = 7')) {
            return { rows: [{ sysdes: '2026-08-01' }] };
        }
        reportQuery = { sql, values };
        return { rows: Object.entries({ '001': 20000, '002': 1000, '005': 500, '016': 500, '018': 100, '045': 30, '051': 1600, '092': 20500, '093': 600, '094': 2400, '110': 90, '444': 10 }).map(([trntyp, trnamt]) => ({ ...employee, trntyp, trnamt, sysdes: trntyp })) };
    });
    let data;
    await controller.printData({ query: { empsno1: '42', empsno2: '42', aresno: '3' } }, {
        json(value) {
            data = value;
        }
    });
    assert.deepEqual(reportQuery.values, [2026, 8, 42, 42, 3]);
    assert.match(reportQuery.sql, /e.emparesno = \$5/);
    assert.match(reportQuery.sql, /FROM p_trnmast/);
    assert.doesNotMatch(reportQuery.sql, /p_hstmast/);
    const slip = data.slips[0], earnings = slip.sections[0];
    assert.equal(slip.empepfno, 1);
    assert.equal(slip.epfGross, 20000);
    assert.equal(earnings.items.find(item => item.trntyp === '002').sysdes, 'B.R.A');
    assert.equal(earnings.items.find(item => item.trntyp === '001').trnamt, 20500);
    assert.equal(earnings.items.find(item => item.trntyp === 'totalbasic').trnamt, 21500);
    assert.equal(earnings.items.some(item => item.trntyp === '016'), false);
    assert.equal(earnings.items.find(item => item.trntyp === '018').trnamt, 100);
    assert.match(earnings.items.find(item => item.trntyp === '005').sysdes, /1.30 hrs/);
    assert.equal(earnings.total, 22100);
});

test('new payslip preserves department-29 budgetary split and temp-department 018 suppression', async t => {
    const { NewPayslipController: controller } = require('../dist/new_payslip.controller');
    t.mock.method(pool, 'query', async sql => ({
        rows: sql.includes('sysrtp = 7') ? [{ sysdes: '2026-08-01' }]
            : Object.entries({ '001': 20000, '016': 500, '018': 100, '112': 2 }).map(([trntyp, trnamt]) =>
                ({ empsno: 1, empeno: 42, empdepsno: 29, workdays: 25, trntyp, trnamt, sysdes: trntyp }))
    }));
    let data;
    await controller.printData({ query: { empsno1: '42', empsno2: '42' } }, {
        json(value) {
            data = value;
        }
    });
    const earnings = data.slips[0].sections[0];
    assert.equal(earnings.items.find(item => item.trntyp === '001').trnamt, 20080);
    assert.equal(earnings.items.find(item => item.trntyp === 'budget').trnamt, 920);
    assert.equal(earnings.items.some(item => item.trntyp === '018'), false);
    assert.equal(earnings.total, 21000);
});

test('multilingual payslip endpoints require their own View permission', async t => {
    const { send, queries } = await setup(t, none);
    for (const path of ['options', 'employees', 'display?empsno1=1&empsno2=2']) {
        assert.equal((await send('/p_disppayslpAllLangEmpAll/' + path)).status, 403);
    }
    assert.equal(queries.length, 0);
});

test('multilingual payslip validates ranges and filters before accessing payroll', async t => {
    const { send, queries } = await setup(t, { ...none, view: true });
    for (const query of ['empsno1=2&empsno2=1', 'empsno1=1&empsno2=2&depsno=-1', 'empsno1=bad&empsno2=2']) {
        assert.equal((await send('/p_disppayslpAllLangEmpAll/display?' + query)).status, 400);
    }
    assert.equal(queries.length, 0);
    const response = await send('/p_disppayslpAllLangEmpAll/display?empsno1=1&empsno2=2&depsno=3');
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).slips, []);
    const sql = queries.find(q => q.sql.includes('SUM(t.trnamt::numeric)'));
    assert.deepEqual(sql.values, [1, 2, 3]);
    assert.match(sql.sql, /e.empactflg = 'Y'/);
    assert.match(sql.sql, /e.empdepsno = \$3/);
    assert.match(sql.sql, /s.syssin, s.systam/);
});

test('multilingual slips preserve stored translations, zero values and compute net pay independently of OTHERS', async t => {
    const { PDisppayslpAllLangEmpAllController: controller } = require('../dist/p_disppayslpAllLangEmpAll.controller');
    t.mock.method(pool, 'query', async sql => ({
        rows: sql.includes('SUM(t.trnamt::numeric)')
            ? Object.entries({ '001': 1000, '007': 0, '051': 80, '063': 0.1, '092': 99999, '093': 30, '301': 100 }).map(([trntyp, trnamt]) =>
                ({ empsno: 1, empeno: 42, empnam: 'Employee', empmof: 'F', trntyp, trnamt, sysdes: trntyp, syssin: 'Stored Sinhala', systam: 'Stored Tamil' }))
            : sql.includes('sysrtp = 7') ? [{ sysdes: '2026-11-01' }] : [{ locnam: 'Company' }]
    }));
    let data;
    await controller.display({ query: { empsno1: '42', empsno2: '42' } }, {
        json(value) {
            data = value;
        }
    });
    const slip = data.slips[0];
    assert.equal(slip.netPay, 919.9);
    assert.equal(slip.sections.find(section => section.category === 'OTHERS').total, null);
    assert.equal(slip.sections.find(section => section.category === 'EARNINGS').items[0].syssin, 'Stored Sinhala');
    assert.equal(slip.sections.find(section => section.category === 'EARNINGS').items[0].systam, 'Stored Tamil');
    assert.equal(slip.sections.find(section => section.category === 'EARNINGS').items.find(item => item.trntyp === '007').trnamt, 0);
    assert.equal(slip.sections.find(section => section.category === 'OTHERS').items.find(item => item.trntyp === '301').trnamt, 100);
});

test('parameter maintenance requires its own permission on every tab endpoint', async t => {
    const { send, queries } = await setup(t, none);
    for (const [path, method] of [['/p_sysm', 'GET'], ['/p_sysm', 'POST'], ['/p_sysm/1', 'PUT'], ['/p_sysm/1', 'DELETE'],
    ['/p_sysm/all/options', 'GET'], ['/p_sysm/all/display?sysrtp=4', 'GET'], ['/p_sysm/all/save', 'POST']]) {
        assert.equal((await send(path, method, method === 'GET' ? undefined : {})).status, 403);
    }
    assert.equal(queries.length, 0);
});

test('parameter maintenance View permits reading but no Add, Amend, Delete or bulk writes', async t => {
    const { send, queries } = await setup(t, { ...none, view: true });
    assert.equal((await send('/p_sysm')).status, 200);
    assert.equal((await send('/p_sysm/all/options')).status, 200);
    assert.equal((await send('/p_sysm/all/display?sysrtp=4')).status, 200);
    for (const method of ['POST', 'PUT', 'DELETE']) {
        assert.equal((await send('/p_sysm' + (method === 'POST' ? '' : '/1'), method, {})).status, 403);
    }
    for (const row of [{ sysflg: 'Y', sysrno: '001' }, { sysflg: 'N', syssno: 1, sysrno: '001' }, { sysflg: 'N', syssno: 1, sysrno: '' }]) {
        assert.equal((await send('/p_sysm/all/save', 'POST', { sysrtp: 4, rows: [row] })).status, 403);
    }
    assert.equal(queries.some(q => /^(INSERT|UPDATE|DELETE)/.test(q.sql)), false);
});

test('parameter maintenance bulk ADD uses p_sysm rights independently of the old editor permission', async t => {
    const { send, queries } = await setup(t, { ...none, view: true, add: true });
    const response = await send('/p_sysm/all/save', 'POST', { sysrtp: 4, rows: [{ sysflg: 'Y', sysrno: 'TEST', sysdes: 'Test' }] });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).inserted, 1);
    const insert = queries.find(q => q.sql.startsWith('INSERT INTO p_sysmast'));
    assert(insert.values.includes('tester'));
    assert.equal(queries.at(-1).sql, 'COMMIT');
});
