import { useEffect, useState } from 'react';
import { can, request } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

type Options = {
    period: string;
    locations: Array<{ locsno: number; locnam: string }>;
    departments: Array<{ depsno: number; depdes: string }>;
    sections: Array<{ syssno: number; sysdes: string }>;
    areas: Array<{ syssno: number; sysdes: string }>;
};
type Row = { empsno: number; empepfno: string; empnam: string; locnam: string; depdes: string; nigcoun: number; amount: number };
type Preview = { period: string; rows: Row[] };
const fields = ['locsno', 'depsno', 'secsno', 'aresno'] as const;
const labels = ['Location', 'Department', 'Section', 'Area'];
const empty = { locsno: '', depsno: '', secsno: '', aresno: '' };

export default function ATransfnigatt() {
    const alive = useAlive();
    const [options, setOptions] = useState<Options | null>(null);
    const [selected, setSelected] = useState(empty);
    const [modes, setModes] = useState(empty);
    const [preview, setPreview] = useState<Preview | null>(null);
    const [busy, setBusy] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [reload, setReload] = useState(0);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        request<Options>('/a_transfnigatt/options').then(data => {
            if (!cancelled) setOptions(data);
        }).catch(e => { if (!cancelled) setError(errMsg(e)); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [reload]);

    async function run(save: boolean) {
        setError(''); setNotice(''); setBusy(true);
        try {
            const params = { ...empty };
            for (const key of fields) {
                if (modes[key] === 'select') {
                    if (!selected[key]) throw new Error(`Please select ${labels[fields.indexOf(key)]}`);
                    params[key] = selected[key];
                }
            }
            if (save) {
                const result = await request<{ message: string }>('/a_transfnigatt/save', {
                    method: 'POST', body: JSON.stringify({ ...params, period: preview?.period }),
                });
                if (alive()) { setNotice(result.message); setPreview(null); }
            } else {
                setPreview(null);
                const result = await request<Preview>(`/a_transfnigatt/check?${new URLSearchParams(params)}`);
                if (alive()) setPreview(result);
            }
        } catch (e) { if (alive()) setError(errMsg(e)); }
        finally { if (alive()) setBusy(false); }
    }

    const lists = options ? [
        options.locations.map(x => ({ id: x.locsno, name: x.locnam })),
        options.departments.map(x => ({ id: x.depsno, name: x.depdes })),
        options.sections.map(x => ({ id: x.syssno, name: x.sysdes })),
        options.areas.map(x => ({ id: x.syssno, name: x.sysdes })),
    ] : [];
    const period = preview?.period ?? options?.period;
    return <div className="fade-in">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div><h4 className="mb-0 fw-semibold">Transfer Night Attendance INC Payroll</h4>
                <div className="text-muted small">Payroll period: {period || '—'}</div></div>
            <button className="btn btn-outline-secondary btn-sm" disabled={busy || loading} onClick={() => {
                setSelected(empty); setModes(empty); setPreview(null); setOptions(null); setError(''); setNotice(''); setReload(x => x + 1);
            }}><i className="bi bi-arrow-clockwise me-1"></i>Reload</button>
        </div>
        {error && <AlertBox message={error} />}
        {notice && <div className="alert alert-success py-2">{notice}</div>}
        {loading ? <Loading /> : options && <>
            <form className="card-soft mb-4" onSubmit={e => { e.preventDefault(); void run(false); }}>
                <div className="card-head"><i className="bi bi-moon-stars"></i> Night Attendance Filters</div>
                <fieldset className="card-body-pad" disabled={busy}>
                    {fields.map((key, i) => <div className="row g-2 align-items-center mb-3" key={key}>
                        <label className="col-md-2 col-form-label" htmlFor={key}>{labels[i]}</label>
                        <div className="col-md-3">{['all', 'select'].map(mode => <label className="form-check form-check-inline" key={mode}>
                            <input className="form-check-input" type="radio" name={`${key}-mode`} checked={(modes[key] || 'all') === mode}
                                onChange={() => { setModes({ ...modes, [key]: mode }); setSelected({ ...selected, [key]: '' }); setPreview(null); setNotice(''); }} />
                            <span className="form-check-label">{mode === 'all' ? 'All' : 'Select'}</span>
                        </label>)}</div>
                        <div className="col-md-5">{modes[key] === 'select' && <Select id={key} value={selected[key]} disabled={busy}
                            onChange={e => { setSelected({ ...selected, [key]: e.target.value }); setPreview(null); setNotice(''); }}>
                            <option value="">Select {labels[i]}</option>
                            {lists[i].map(x => <option key={x.id} value={x.id}>{x.name}</option>)}
                        </Select>}</div>
                    </div>)}
                    <button className="btn btn-primary" type="submit">{busy ? 'Processing...' : 'CHECK'}</button>
                </fieldset>
            </form>
            {preview && <div className="card-soft">
                <div className="card-head d-flex justify-content-between align-items-center">
                    <span>Night Attendance ({preview.rows.length})</span>
                    {preview.rows.length > 0 && (can('a_transfnigatt', 'add') || can('a_transfnigatt', 'amend')) &&
                        <button className="btn btn-success btn-sm" disabled={busy} onClick={() => void run(true)}>{busy ? 'Saving...' : 'SAVE'}</button>}
                </div>
                <div className="table-responsive"><table className="table table-sm table-hover align-middle mb-0">
                    <thead><tr>{['#', 'EPF #', 'Employee', 'Location', 'Department', 'Night Days', 'Amount'].map(label => <th key={label}>{label}</th>)}</tr></thead>
                    <tbody>{preview.rows.length ? preview.rows.map((row, i) => <tr key={row.empsno}>
                        <td>{i + 1}</td><td>{row.empepfno}</td><td>{row.empnam}</td><td>{row.locnam}</td><td>{row.depdes}</td>
                        <td className="text-end">{row.nigcoun}</td><td className="text-end">{Number(row.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    </tr>) : <tr><td colSpan={7} className="text-center text-muted py-4">Records Not Found</td></tr>}</tbody>
                </table></div>
            </div>}
        </>}
    </div>;
}
