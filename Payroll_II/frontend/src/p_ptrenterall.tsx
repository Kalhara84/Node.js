import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { request, can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

//------------------------ Data types and constants for Bulk Permanent Transactions
type Options = {
    locations: Array<{ locsno: number; locnam: string }>;
    departments: Array<{ depsno: number; depdes: string }>;
    sections: Array<{ syssno: number; sysdes: string }>;
    types: Array<{ sysrno: string; sysdes: string }>;
};
type Grid = {
    types: Array<{ sysrno: string; sysdes: string }>;
    employees: Array<{ empsno: number; empeno: number; empepfno: number | null; empnam: string }>;
    values: Array<{ ptrempsno: number; ptrtyp: string; ptramt: number }>;
};
type Filters = { locsno: string; depsno: string; secsno: string };
const emptyFilters: Filters = { locsno: '', depsno: '', secsno: '' };
const key = (employee: number, type: string) => `${employee}:${type}`;
//------------------------ API call helper for Bulk Permanent Transactions
const call = <T,>(path: string, body?: unknown) => request<T>('/p_ptrenterall' + path,
    body ? { method: 'POST', body: JSON.stringify(body) } : {});

// Edit all active employees against the configured permanent transaction columns.
//------------------------ Bulk Permanent Transactions (p_ptrenterall) page
export default function PPtrenterall() {
    //------------------------ Component state and refs
    const alive = useAlive();
    const [options, setOptions] = useState<Options | null>(null);
    const [filters, setFilters] = useState<Filters>(emptyFilters);
    const [modes, setModes] = useState({ locsno: false, depsno: false, secsno: false });
    const [grid, setGrid] = useState<Grid | null>(null);
    const [selectedType, setSelectedType] = useState('');
    const [typeMode, setTypeMode] = useState(false);
    const [amounts, setAmounts] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const revision = useRef(0);
    const table = useRef<HTMLDivElement>(null);
    const saveButton = useRef<HTMLButtonElement>(null);
    const editable = can('p_ptrenterall', 'add') || can('p_ptrenterall', 'amend') || can('p_ptrenterall', 'delete');

    //------------------------ Load initial filter and transaction type options
    useEffect(() => {
        //------------------------ Fetch initial options
        call<Options>('/options').then(data => {
            if (alive()) {
                setOptions(data);
            }
        }, e => {
            if (alive()) {
                setError(errMsg(e));
            }
        });
    }, [alive]);

    //------------------------ Invalidate stale grid data on filter change
    function invalidate() {
        revision.current++;
        setGrid(null);
        setAmounts({});
        setLoading(false);
        setError('');
        setNotice('');
    }
    //------------------------ Handle filter check and load grid
    async function check(): Promise<void> {
        if (typeMode && !selectedType) {
            setError('Please select a permanent transaction type');
            return;
        }
        if (Object.entries(modes).some(([name, selected]) => selected && !filters[name as keyof Filters])) {
            setError('Please select a value for each selected filter');
            return;
        }
        const current = ++revision.current;
        setLoading(true);
        setError('');
        setGrid(null);
        setNotice('');
        try {
            //------------------------ Fetch employee and transaction matrix
            const data = await call<Grid>('/display?' + new URLSearchParams(filters));
            if (!alive() || current !== revision.current) {
                return;
            }
            setGrid(data);
            setAmounts(Object.fromEntries(data.values.map(row => [key(row.ptrempsno, row.ptrtyp), String(row.ptramt)])));
        } catch (e) {
            if (alive() && current === revision.current) {
                setError(errMsg(e));
            }
        } finally {
            if (alive() && current === revision.current) {
                setLoading(false);
            }
        }
    }

    //------------------------ Compute original values and pending cell changes
    const originals = new Map((grid?.values ?? []).map(row => [key(row.ptrempsno, row.ptrtyp), Number(row.ptramt)]));
    const visibleTypes = (grid?.types ?? []).filter(type => !selectedType || type.sysrno === selectedType);
    const cells = (grid?.employees ?? []).flatMap(employee => (grid?.types ?? []).flatMap(type => {
        const cellKey = key(employee.empsno, type.sysrno);
        const raw = (amounts[cellKey] ?? '').trim();
        const value = raw === '' ? 0 : Number(raw);
        const original = originals.get(cellKey) ?? null;
        const changed = raw === '' ? original !== null : value !== (original ?? 0);
        return changed ? [{ empsno: employee.empsno, ptrtyp: type.sysrno, ptramt: raw, original }] : [];
    }));

    //------------------------ Handle bulk permanent transaction save
    async function save(): Promise<void> {
        setError('');
        setNotice('');
        if (!cells.length) {
            return;
        }
        if (cells.length > 10000) {
            setError('Save at most 10000 changed amounts at a time');
            return;
        }
        for (const cell of cells) {
            if (cell.ptramt !== '' && (!/^\d+(?:\.\d{1,2})?$/.test(cell.ptramt) || Number(cell.ptramt) > 9999999999.99)) {
                setError('Amounts must be between 0 and 9999999999.99 with at most two decimal places');
                return;
            }
            const action = Number(cell.ptramt) === 0 ? 'delete' : cell.original === null ? 'add' : 'amend';
            if (!can('p_ptrenterall', action)) {
                setError(`You do not have permission to ${action} permanent transactions`);
                return;
            }
        }
        setSaving(true);
        try {
            //------------------------ Submit changed permanent transaction cells
            const result = await call<{ message: string }>('/save', { ...filters, cells });
            if (!alive()) {
                return;
            }
            await check();
            if (alive()) {
                setNotice(result.message);
            }
        } catch (e) {
            if (alive()) {
                setError(errMsg(e));
            }
        } finally {
            if (alive()) {
                setSaving(false);
            }
        }
    }

    //------------------------ Handle Enter key navigation across grid inputs
    function enter(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key !== 'Enter') {
            return;
        }
        event.preventDefault();
        const inputs = Array.from(table.current?.querySelectorAll<HTMLInputElement>('input[data-amount]:not(:disabled)') ?? []);
        const next = inputs[inputs.indexOf(event.currentTarget) + 1];
        (next ?? saveButton.current)?.focus();
        next?.select();
    }

    //------------------------ Render Bulk Permanent Transactions page
    if (!options && !error) {
        return <Loading />;
    }
    const filterFields = [
        { name: 'locsno' as const, label: 'Location', values: (options?.locations ?? []).map(r => ({ id: r.locsno, label: r.locnam })) },
        { name: 'depsno' as const, label: 'Department', values: (options?.departments ?? []).map(r => ({ id: r.depsno, label: r.depdes })) },
        { name: 'secsno' as const, label: 'Section', values: (options?.sections ?? []).map(r => ({ id: r.syssno, label: r.sysdes })) },
    ];
    return <div className="fade-in">
        <div className="d-flex justify-content-between align-items-center mb-3">
            <div><h4 className="mb-0 fw-semibold">Permanent Transactions - All Employees</h4>
                <div className="text-muted small">Check active employees and edit permanent transaction amounts together</div></div>
            <button className="btn btn-outline-secondary btn-sm" disabled={saving} onClick={() => {
                invalidate();
                setSelectedType('');
                setTypeMode(false);
                setFilters(emptyFilters);
                setModes({ locsno: false, depsno: false, secsno: false });
            }}><i className="bi bi-arrow-clockwise me-1"></i>Reload</button>
        </div>
        {error && <AlertBox message={error} />}
        {notice && <div className="alert alert-success">{notice}</div>}
        <form className="card-soft mb-3" onSubmit={e => {
            e.preventDefault();
            void check();
        }}>
            <div className="card-head"><i className="bi bi-funnel"></i> Employee Filters</div>
            <div className="card-body-pad"><div className="row g-3">
                {filterFields.map(field => <div className="col-md-6 col-xl-3" key={field.name}>
                    <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                        <div className="d-flex justify-content-between mb-2"><span className="form-label mb-0">{field.label}</span>
                            <div className="d-flex gap-2 small">{[false, true].map(selected => <label key={String(selected)}>
                                <input type="radio" className="form-check-input me-1" name={field.name + 'mode'}
                                    checked={modes[field.name] === selected} disabled={saving} onChange={() => {
                                        invalidate();
                                        setModes(previous => ({ ...previous, [field.name]: selected }));
                                        setFilters(previous => ({ ...previous, [field.name]: '' }));
                                    }} />{selected ? 'Select' : 'All'}
                            </label>)}</div>
                        </div>
                        {modes[field.name] ? <Select aria-label={field.label} value={filters[field.name]} disabled={saving} onChange={e => {
                            invalidate();
                            setFilters(previous => ({ ...previous, [field.name]: e.target.value }));
                        }}><option value="">-- Select {field.label} --</option>{field.values.map(value => <option key={value.id} value={value.id}>{value.label}</option>)}</Select>
                            : <div className="small text-muted">All {field.label.toLowerCase()}s included</div>}
                    </div>
                </div>)}
                <div className="col-md-6 col-xl-3">
                    <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                        <div className="d-flex justify-content-between gap-2 mb-2">
                            <span className="form-label mb-0">Permanent Transaction Type</span>
                            <div className="d-flex gap-2 small">{[false, true].map(selected => <label key={String(selected)} className="text-nowrap">
                                <input type="radio" className="form-check-input me-1" name="transaction-type-mode"
                                    checked={typeMode === selected} disabled={saving || loading} onChange={() => {
                                        setTypeMode(selected);
                                        setSelectedType('');
                                        setError('');
                                    }} />{selected ? 'Select' : 'All'}
                            </label>)}</div>
                        </div>
                        {typeMode ? <Select aria-label="Permanent Transaction Type" id="permanent-transaction-type" value={selectedType} disabled={saving || loading} onChange={e => setSelectedType(e.target.value)}>
                            <option value="">-- Select Transaction Type --</option>
                            {(options?.types ?? []).map(type => <option key={type.sysrno} value={type.sysrno}>{type.sysrno} - {type.sysdes}</option>)}
                        </Select> : <div className="small text-muted">All transaction types included</div>}
                    </div>
                </div>
            </div><div className="d-flex justify-content-end mt-3"><button className="btn btn-primary" disabled={loading || saving || !options}>
                <i className="bi bi-search me-1"></i>{loading ? 'Loading...' : 'CHECK'}</button></div></div>
        </form>
        {loading && <Loading />}
        {grid && <div className="card-soft">
            <div className="card-head"><i className="bi bi-table"></i> Permanent Transactions <span className="badge bg-light text-dark ms-auto">{grid.employees.length} employees</span></div>
            <div className="card-body-pad">
                <p className="text-muted small">Blank or zero removes an existing amount. Add, Amend and Delete permissions apply separately. Press Enter to move to the next amount.</p>
                {!grid.types.length ? <div className="alert alert-info">No permanent transaction types are configured.</div>
                    : !grid.employees.length ? <div className="alert alert-info">No active employees match these filters.</div>
                        : <div ref={table} className="table-responsive" style={{ maxHeight: '65vh' }}>
                        <table className="table table-sm table-striped table-hover align-middle mb-0">
                            <thead className="table-light" style={{ position: 'sticky', top: 0, zIndex: 2 }}><tr><th>#</th><th style={{ minWidth: 220 }}>Employee</th>
                                {visibleTypes.map(type => <th key={type.sysrno} className="text-end" style={{ minWidth: 145 }}>{type.sysdes}<div className="small text-muted">{type.sysrno}</div></th>)}
                            </tr></thead>
                            <tbody>{grid.employees.map((employee, index) => <tr key={employee.empsno}>
                                <td>{index + 1}</td><td><span className="fw-medium">{employee.empepfno ?? employee.empeno} - {employee.empnam}</span><div className="small text-muted">EMP #{employee.empeno}</div></td>
                                {visibleTypes.map(type => {
                                        const cellKey = key(employee.empsno, type.sysrno);
                                        const existing = originals.has(cellKey);
                                        const allowed = existing ? can('p_ptrenterall', 'amend') || can('p_ptrenterall', 'delete') : can('p_ptrenterall', 'add');
                                        return <td key={type.sysrno}><input data-amount className="form-control form-control-sm text-end"
                                            aria-label={`${employee.empnam} - ${type.sysdes}`} inputMode="decimal" value={amounts[cellKey] ?? ''}
                                            disabled={saving || !allowed} onKeyDown={enter} onChange={e => {
                                                setAmounts(previous => ({ ...previous, [cellKey]: e.target.value }));
                                                setNotice('');
                                            }} /></td>;
                                    })}
                            </tr>)}</tbody>
                        </table>
                    </div>}
                {grid.employees.length > 0 && grid.types.length > 0 && <div className="d-flex justify-content-between align-items-center mt-3">
                    <span className="text-muted small">{cells.length} changed amounts across all types{!editable ? ' - View only' : ''}. SAVE includes changes hidden by the type filter.</span>
                    <div className="d-flex gap-2"><button className="btn btn-outline-secondary" disabled={saving || !cells.length} onClick={() => {
                        setAmounts(Object.fromEntries(grid.values.map(row => [key(row.ptrempsno, row.ptrtyp), String(row.ptramt)])));
                        setError('');
                        setNotice('');
                    }}>RESET</button><button ref={saveButton} className="btn btn-primary" disabled={saving || !editable || !cells.length} onClick={() => void save()}>
                        <i className="bi bi-save me-1"></i>{saving ? 'Saving...' : 'SAVE'}</button></div>
                </div>}
            </div>
        </div>}
    </div>;
}
