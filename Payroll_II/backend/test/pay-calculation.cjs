const test = require('node:test');
const assert = require('node:assert/strict');
const { pool } = require('../dist/db');
const { PPclcmnController } = require('../dist/p_pclcmn.controller');

async function calculate(t, config = {}) {
    const transactions = new Map(Object.entries(config.transactions || {}));
    const queries = [];
    const employee = { empsno: 1, empsal: 25000, empdepsno: 1, emplocsno: 1,
        empepfyn: 'Y', empbasisno: 1, empbnkacno: 'bank', emptno: 1, ...config.employee };
    const equations = { 11: ['+001', '-054'], 13: ['+001', '+016'],
        16: ['+001', '+016', '+C0', '/C8', '*C1.5', '/C60'],
        17: ['+001', '+016', '+C0'], 18: ['+001'], 19: ['+001'],
        20: ['+001', '+016', '+C0', '/C8', '*C2', '/C60'], 21: ['+001'] };
    const rows = data => ({ rows: data, rowCount: data.length });
    const query = async (sql, params = []) => {
        queries.push({ sql, params });
        if (sql.includes('FROM p_sysmast')) {
            if (sql.includes('sysrtp = 7')) return rows([{ sysdes: config.period || '2026-12-01' }]);
            if (sql.includes('sysrtp = 10')) return rows([{ sysdes: config.ramt ?? '1' }]);
            if (sql.includes('sysrtp = 26')) return rows([{ sysdes: config.method || 'N' }]);
            if (sql.includes('sysrtp = 6')) return rows(['12', '8', '3'].map((sysdes, i) => ({ sysdes, sysrno: `00${i + 1}` })));
            if (sql.includes('sysrtp = 41')) return rows([{ sysdes: '25000', sysdes1: '25' }]);
            return rows(equations[params[0]].map(sysdes => ({ sysdes })));
        }
        if (sql.includes('FROM p_empmast')) return rows([employee]);
        if (sql.includes('FROM a_wormast')) return rows([{ workdays: config.workdays ?? 25 }]);
        if (sql.includes('FROM p_hstmast')) return rows([{ grsamt: 100000, taxamt: 500 }]);
        if (sql.includes('FROM p_taxmast')) return rows([{ taxamt: 2000 }]);
        if (sql.startsWith('SELECT trnamt')) return rows(transactions.has(params[1]) ? [{ trnamt: transactions.get(params[1]) }] : []);
        if (sql.includes('SELECT trntyp, trnamt')) return rows([...transactions].filter(([typ]) => typ >= '001' && typ <= '089' && typ !== '045').map(([trntyp, trnamt]) => ({ trntyp, trnamt })));
        if (sql.startsWith('DELETE FROM p_trnmast')) transactions.delete(params[1]);
        if (sql.includes('INSERT INTO p_trnmast')) transactions.set(params[1], params[2]);
        return rows([]);
    };
    t.mock.method(pool, 'connect', async () => ({ query, release() {} }));
    const res = { locals: { access: { p_pclcmn: { add: true } } }, status() { return this; }, json(data) { this.data = data; } };
    let error;
    try {
        await PPclcmnController.calculate({ user: { usr: 'tester' }, body: { empsno1: 1, empsno2: 1, ...config.body } }, res);
    } catch (e) { error = e; }
    return { transactions, queries, error, data: res.data };
}

test('monthly salary, both OT rates, no-pay, late deduction, EPF and ETF match PHP', async t => {
    const r = await calculate(t, { transactions: { '110': 60, '111': 60, '112': 2, '115': 16, '045': 9999 } });
    assert.ifError(r.error);
    for (const [typ, amount] of Object.entries({ '001': 25000, '005': 187.5, '006': 250, '054': 2000, '063': 33.33, '051': 1840, '094': 2760, '101': 23000, '093': 690, '092': 21564.17 })) {
        assert(Math.abs(r.transactions.get(typ) - amount) < 0.00001, typ);
    }
    assert(!r.transactions.has('053')); // PHP p_stamp call is disabled.
    assert(!r.transactions.has('070')); // PHP p_payel call is disabled.
});

for (const department of [29, 3777]) {
    test(`daily-pay department ${department} includes increment once and exempts basis 660 from ETF`, async t => {
        const r = await calculate(t, { employee: { empdepsno: department, empsal: 1000, empbasisno: 660 }, transactions: { '016': 2500, '112': 2, '110': 60 } });
        assert.ifError(r.error);
        assert.equal(r.transactions.get('301'), 1100);
        assert.equal(r.transactions.get('001'), 25300);
        assert.equal(r.transactions.get('005'), 206.25);
        assert(!r.transactions.has('054'));
        assert(!r.transactions.has('093'));
        assert.equal(r.transactions.get('092'), 23482.25);
    });
}

test('negative half-cent values round away from zero like PHP', async t => {
    const r = await calculate(t, { employee: { empsal: -1.005 } });
    assert.ifError(r.error);
    assert.equal(r.transactions.get('101'), -1.01);
    assert(r.data.warnings.some(w => w.includes('Negative Pay')));
});

for (const [salary, tax] of [[150000, 0], [233333, 5000], [275000, 12500], [316667, 22500], [358333, 35000], [400000, 50000]]) {
    test(`PHP regular tax boundary ${salary}`, async t => {
        const r = await calculate(t, { employee: { empsal: salary } });
        assert.ifError(r.error);
        assert.equal(r.transactions.get('061') || 0, tax);
    });
}

for (const [period, start, end] of [['2026-03-01', 202504, 202603], ['2026-04-01', 202604, 202604]]) {
    test(`table 5 uses April tax-year history for ${period}`, async t => {
        const r = await calculate(t, { period, employee: { emptno: 5 } });
        assert.ifError(r.error);
        assert.deepEqual(r.queries.find(q => q.sql.includes('FROM p_hstmast')).params, [1, start, end]);
        assert.equal(r.transactions.get('061'), 1500);
    });
}

for (const [method, expected] of [['M', 105], ['H', 105], ['L', 100], ['N', 103]]) {
    test(`cash rounding ${method} matches PHP`, async t => {
        const r = await calculate(t, { method, ramt: 5, employee: { empsal: 103, empepfyn: 'N', empbnkacno: '' } });
        assert.ifError(r.error);
        assert.equal(r.transactions.get('092'), expected);
    });
}

test('invalid range is rejected before connecting; invalid rounding and tax relief roll back', async t => {
    const range = await calculate(t, { body: { empsno1: 2 } });
    assert.equal(range.error.status, 400);
    assert.equal(range.queries.length, 0);
    for (const config of [{ method: 'M', ramt: 0 }, { employee: { empprl: 1, emptno: 5 } }]) {
        const r = await calculate(t, config);
        assert.equal(r.error.status, 400);
        assert(r.queries.some(q => q.sql === 'ROLLBACK'));
        assert(!r.queries.some(q => q.sql === 'COMMIT'));
    }
});
