import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { can, request } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading, confirmModal } from './ui.tsx';
import { useAlive } from './App.tsx';

//------------------------ Editable loan columns
const columns = [
    ['lonamt', 'Amount'], ['londdt', 'Date'], ['lonins', 'Instalment Amount'],
    ['londedamt', 'Loan Deduction'], ['lonout', 'Outstanding'],
    ['lontotinstol', 'Total Instalments'], ['londidinstol', 'Deduct Instalments'],
] as const;
type Field = typeof columns[number][0];
type Loan = Record<Field, string | number | null> & {
    lonsno: number; empnam: string | null; empepfno: number | null;
    depdes: string | null; lontyp: string; loan_type_name: string | null;
};
type Draft = Record<Field, string>;
//------------------------ Draft row builder
const draftOf = (row: Loan): Draft => Object.fromEntries(columns.map(([key]) =>
    [key, String(row[key] ?? (key === 'londdt' ? '' : 0))])) as Draft;

//------------------------ Bulk Loan Master Update (p_lonm_all) page
export default function PLonmAll() {
    const alive = useAlive();
    const [rows, setRows] = useState<Loan[]>([]);
    const [drafts, setDrafts] = useState<Record<number, Draft>>({});
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [search, setSearch] = useState('');
    const [type, setType] = useState('');
    const amend = can('p_lonm_all', 'amend');
    //------------------------ Load all loan records
    useEffect(() => {
        void request<Loan[]>('/p_lonm_all').then(data => {
            if (alive()) {
                setRows(data);
            }
        }).catch(e => {
            if (alive()) {
                setError(errMsg(e));
            }
        })
            .finally(() => {
                if (alive()) {
                    setLoading(false);
                }
            });
    }, [alive]);

    //------------------------ Update row draft handler
    function edit(row: Loan, field: Field, value: string) {
        setNotice('');
        setDrafts(previous => {
            const next = { ...previous, [row.lonsno]: { ...(previous[row.lonsno] ?? draftOf(row)), [field]: value } };
            if (columns.every(([key]) => key === 'londdt'
                ? next[row.lonsno][key] === String(row[key] ?? '')
                : next[row.lonsno][key] !== '' && Number(next[row.lonsno][key]) === Number(row[key] ?? 0))) {
                delete next[row.lonsno];
            }
            return next;
        });
    }
    //------------------------ Validate and save all loan changes
    async function save(event: FormEvent) {
        event.preventDefault();
        if (!amend || busy || !Object.keys(drafts).length) {
            return;
        }
        setError('');
        for (const draft of Object.values(drafts)) {
            for (const [key, label] of columns) {
                const value = draft[key];
                const count = key === 'lontotinstol' || key === 'londidinstol';
                const valid = key === 'londdt'
                    ? /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value
                    : (count ? /^\d+$/ : /^\d+(\.\d{1,2})?$/).test(value) && Number(value) <= (count ? 99 : 999999999.99);
                if (!valid) {
                    setError(`Please enter a valid ${label} in every changed row.`);
                    return;
                }
            }
        }
        if (!await confirmModal({ title: 'Update Loan Records', message: `Save changes to ${Object.keys(drafts).length} loan records, including changes hidden by filters?`, confirmText: 'Save All Changes' })) {
            return;
        }
        setBusy(true);
        setNotice('');
        try {
            const changes = rows.filter(row => drafts[row.lonsno]).map(row => ({ lonsno: row.lonsno, ...drafts[row.lonsno], original: draftOf(row) }));
            //------------------------ Submit bulk loan updates
            const result = await request<{ updated: number }>('/p_lonm_all', { method: 'PUT', body: JSON.stringify({ rows: changes }) });
            if (!alive()) {
                return;
            }
            setRows(previous => previous.map(row => drafts[row.lonsno] ? { ...row, ...drafts[row.lonsno] } : row));
            setDrafts({});
            setNotice(`${result.updated} loan records updated.`);
        } catch (e) {
            if (alive()) {
                setError(errMsg(e));
            }
        }
        finally {
            if (alive()) {
                setBusy(false);
            }
        }
    }
    //------------------------ Filter loan records
    const q = search.trim().toLowerCase();
    const filtered = rows.filter(row => (!type || row.lontyp === type) &&
        [row.depdes, row.empnam, row.empepfno, row.loan_type_name ?? row.lontyp].some(value => String(value ?? '').toLowerCase().includes(q)));
    const changed = Object.keys(drafts).length;
    return <div className="fade-in">
        <div className="d-flex justify-content-between align-items-center mb-3">
            <div><h4>Loan Master — Update All</h4><div className="text-muted small">Edit employee loans below, then save all changes together.</div></div>
            {can('p_lonm', 'view') && <Link className="btn btn-light" to="/p_lonm">Loan Master</Link>}
        </div>
        {error && <AlertBox message={error} />}
        {notice && <div className="alert alert-success">{notice}</div>}
        <form onSubmit={event => void save(event)}>
            <div className="card-soft">
                <div className="card-head d-flex flex-wrap align-items-center gap-2">
                    <span className="me-auto">Loan Records ({filtered.length}) · {changed} changed</span>
                    <input aria-label="Search loans" type="search" className="form-control form-control-sm" style={{ width: 240 }} placeholder="Department, EPF, name, type..." value={search} onChange={e => setSearch(e.target.value)} />
                    <select aria-label="Loan type" className="form-select form-select-sm" style={{ width: 190 }} value={type} onChange={e => setType(e.target.value)}>
                        <option value="">All Loan Types</option>
                        {Array.from(new Map(rows.map(row => [row.lontyp, row.loan_type_name ?? row.lontyp]))).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                </div>
                {loading ? <Loading /> : <div className="table-responsive" style={{ maxHeight: '65vh' }}>
                    <table className="table table-sm table-bordered align-middle mb-0">
                        <thead className="sticky-top"><tr><th>#</th><th>Department</th><th>EPF No</th><th>Employee</th><th>Type</th>{columns.map(([key, label]) => <th key={key}>{label}</th>)}</tr></thead>
                        <tbody>{filtered.map((row, index) => <tr key={row.lonsno} className={drafts[row.lonsno] ? 'table-warning' : ''}>
                            <td>{index + 1}</td><td>{row.depdes}</td><td>{row.empepfno}</td><td style={{ minWidth: 170 }}>{row.empnam}</td><td>{row.loan_type_name ?? row.lontyp}</td>
                            {columns.map(([key, label]) => <td key={key}><input
                                aria-label={`${row.empnam ?? row.empepfno} ${label}`}
                                type={key === 'londdt' ? 'date' : 'number'}
                                min={key === 'londdt' ? undefined : 0}
                                max={key === 'londdt' ? undefined : key.endsWith('instol') ? 99 : 999999999.99}
                                step={key === 'londdt' ? undefined : key.endsWith('instol') ? 1 : '0.01'}
                                className="form-control form-control-sm" style={{ minWidth: key === 'londdt' ? 140 : 115 }}
                                value={drafts[row.lonsno]?.[key] ?? String(row[key] ?? (key === 'londdt' ? '' : 0))}
                                disabled={!amend || busy} onChange={e => edit(row, key, e.target.value)}
                            /></td>)}
                        </tr>)}{!filtered.length && <tr><td colSpan={12} className="text-center text-muted py-4">No loan records found.</td></tr>}</tbody>
                    </table>
                </div>}
            </div>
            <div className="d-flex justify-content-end gap-2 mt-3">
                <button className="btn btn-light" type="button" disabled={busy || !changed} onClick={async () => {
                    if (await confirmModal({ title: 'Discard Changes', message: `Discard changes to ${changed} loan records?`, confirmText: 'Discard' })) {
                        setDrafts({});
                        setError('');
                    }
                }}>Discard Changes</button>
                {amend && <button className="btn btn-primary" type="submit" disabled={busy || loading || !changed}>{busy ? 'Saving...' : `Save All Changes (${changed})`}</button>}
            </div>
        </form>
    </div>;
}
