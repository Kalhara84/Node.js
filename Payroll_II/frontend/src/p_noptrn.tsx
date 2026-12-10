import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { can, request } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading, confirmModal } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

type Options = {
    types: Array<{ sysrno: string; sysdes: string }>;
    locations: Array<{ locsno: number; locnam: string | null }>;
    departments: Array<{ depsno: number; depdes: string | null }>;
    sections: Array<{ syssno: number; sysdes: string }>;
    areas: Array<{ syssno: number; sysdes: string }>;
    period: string | null;
};

type EmployeeRow = {
    empsno: number;
    empeno: number;
    empepfno: string | number | null;
    empnam: string;
    trnamt: string | number | null;
    existing: boolean;
    ero_existing: boolean;
};

type Filters = {
    locsno: string;
    depsno: string;
    secsno: string;
    aresno: string;
};

const emptyFilters: Filters = { locsno: '', depsno: '', secsno: '', aresno: '' };
const allModes = { locsno: false, depsno: false, secsno: false, aresno: false };

//------------------------ Amount column label helper
function amountLabel(type: string): string {
    if (type === '112') {
        return 'Days';
    } else if (type === '110' || type === '111') {
        return 'MIN';
    } else if (type === '444') {
        return 'ERO Hours';
    } else {
        return 'Amount';
    }
}

//------------------------ Period formatting helper
function formatPeriod(period: string | null): string {
    if (!period) {
        return '';
    }
    const date = new Date(`${period}T00:00:00`);
    if (Number.isNaN(date.getTime())) {
        return period;
    }
    return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

//------------------------ API call helper
const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    return request<T>('/p_noptrn' + path, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
};

//------------------------ Enter Direct Transaction - All Employees (p_noptrn) page
export default function PNoptrn() {
    const alive = useAlive();
    const [options, setOptions] = useState<Options | null>(null);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [type, setType] = useState('');
    const [filters, setFilters] = useState<Filters>(emptyFilters);
    const [modes, setModes] = useState(allModes);
    const [rows, setRows] = useState<EmployeeRow[] | null>(null);
    const [amounts, setAmounts] = useState<Record<number, string>>({});
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const revision = useRef(0);
    const inputs = useRef<Array<HTMLInputElement | null>>([]);
    const saveButton = useRef<HTMLButtonElement | null>(null);

    //------------------------ Load initial filter options
    useEffect(() => {
        void (async () => {
            try {
                const data = await call<Options>('/options');
                if (alive()) {
                    setOptions(data);
                }
            } catch (problem) {
                if (alive()) {
                    setError(errMsg(problem));
                }
            } finally {
                if (alive()) {
                    setLoadingOptions(false);
                }
            }
        })();
    }, [alive]);

    //------------------------ Reset displayed transaction rows
    function invalidate(): void {
        revision.current++;
        setRows(null);
        setAmounts({});
        setLoading(false);
        setError('');
        setNotice('');
    }

    //------------------------ Row edit permission check
    function canEdit(row: EmployeeRow): boolean {
        const primary = can('p_noptrn', row.existing ? 'amend' : 'add');
        if (type === '444') {
            return primary && can('p_noptrn', row.ero_existing ? 'amend' : 'add');
        }
        return primary;
    }

    //------------------------ Fetch and display employee transactions
    async function display(event?: FormEvent): Promise<void> {
        event?.preventDefault();
        if (!type) {
            setError('Please select a transaction type.');
            return;
        }
        for (const key of Object.keys(modes) as Array<keyof Filters>) {
            if (modes[key] && !filters[key]) {
                setError('Please choose a value for each selected filter.');
                return;
            }
        }
        const current = ++revision.current;
        setLoading(true);
        setError('');
        setNotice('');
        setRows(null);
        try {
            const data = await call<EmployeeRow[]>('/display?' + new URLSearchParams({ sysrno: type, ...filters }));
            if (!alive() || current !== revision.current) {
                return;
            }
            setRows(data);
            const values: Record<number, string> = {};
            for (const row of data) {
                values[row.empsno] = String(row.trnamt ?? '');
            }
            setAmounts(values);
        } catch (problem) {
            if (alive() && current === revision.current) {
                setError(errMsg(problem));
            }
        } finally {
            if (alive() && current === revision.current) {
                setLoading(false);
            }
        }
    }

    //------------------------ Validate and save direct transactions
    async function save(): Promise<void> {
        if (saving || !rows) {
            return;
        }
        const editable = rows.filter(canEdit);
        if (!editable.length) {
            return;
        }
        setError('');
        for (const row of editable) {
            const raw = (amounts[row.empsno] ?? '').replace(/,/g, '').trim();
            if (raw !== '' && (!/^\d+(?:\.\d{1,2})?$/.test(raw) || Number(raw) > 9999999999.99)) {
                setError(`Please enter a valid ${amountLabel(type)} for ${row.empnam}.`);
                return;
            }
        }
        const confirmed = await confirmModal({
            title: 'Save Direct Transactions',
            message: `Save ${amountLabel(type).toLowerCase()} for ${editable.length} employees? Blank values are saved as zero.`,
            confirmText: 'Save',
        });
        if (!confirmed) {
            return;
        }
        setSaving(true);
        setNotice('');
        try {
            const result = await call<{ count: number; message: string }>('/save', 'POST', {
                sysrno: type,
                ...filters,
                rows: editable.map(row => ({ empsno: row.empsno, trnamt: amounts[row.empsno] ?? '' })),
            });
            if (!alive()) {
                return;
            }
            await display();
            if (alive()) {
                setNotice(result.message);
            }
        } catch (problem) {
            if (alive()) {
                setError(errMsg(problem));
            }
        } finally {
            if (alive()) {
                setSaving(false);
            }
        }
    }

    //------------------------ Keyboard Enter navigation handler
    function enter(event: KeyboardEvent<HTMLInputElement>, index: number): void {
        if (event.key !== 'Enter') {
            return;
        }
        event.preventDefault();
        for (let next = index + 1; next < (rows?.length ?? 0); next++) {
            const input = inputs.current[next];
            if (input && !input.disabled) {
                input.focus();
                input.select();
                return;
            }
        }
        saveButton.current?.focus();
    }

    if (loadingOptions) {
        return <Loading />;
    }

    const filterFields = [
        { key: 'locsno' as const, label: 'Location', values: (options?.locations ?? []).map(row => ({ id: row.locsno, label: row.locnam })) },
        { key: 'depsno' as const, label: 'Department', values: (options?.departments ?? []).map(row => ({ id: row.depsno, label: row.depdes })) },
        { key: 'secsno' as const, label: 'Section', values: (options?.sections ?? []).map(row => ({ id: row.syssno, label: row.sysdes })) },
        { key: 'aresno' as const, label: 'Area', values: (options?.areas ?? []).map(row => ({ id: row.syssno, label: row.sysdes })) },
    ];
    const editableCount = rows?.filter(canEdit).length ?? 0;

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">Enter Direct Transaction - All Employees</h4>
                    <div className="small text-muted">{formatPeriod(options?.period ?? null)} · Enter employee amounts, days, minutes and ERO hours</div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" disabled={saving} onClick={() => {
                    invalidate();
                    setType('');
                    setFilters(emptyFilters);
                    setModes(allModes);
                }}>Reload</button>
            </div>
            {error ? <AlertBox message={error} /> : null}
            {notice ? <div className="alert alert-success">{notice}</div> : null}
            <form className="card-soft mb-3" onSubmit={(event) => void display(event)}>
                <div className="card-head"><i className="bi bi-funnel me-1"></i> Employee Filters</div>
                <fieldset className="card-body-pad" disabled={saving}>
                    <div className="row g-3">
                        <div className="col-md-6 col-lg-4">
                            <label className="form-label" htmlFor="direct-transaction-type">Transaction Type *</label>
                            <Select id="direct-transaction-type" value={type} onChange={(event) => {
                                invalidate();
                                setType(event.target.value);
                            }}>
                                <option value="">-- Select Transaction Type --</option>
                                {(options?.types ?? []).map(option => <option key={option.sysrno} value={option.sysrno}>{option.sysrno} - {option.sysdes}</option>)}
                            </Select>
                        </div>
                    </div>
                    <div className="row g-3 mt-1">
                        {filterFields.map(field => (
                            <div className="col-md-6 col-xl-3" key={field.key}>
                                <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                    <div className="d-flex justify-content-between gap-2 mb-2">
                                        <span className="form-label mb-0">{field.label}</span>
                                        <div className="d-flex gap-2 small">
                                            {[false, true].map(selected => (
                                                <label key={String(selected)} className="text-nowrap">
                                                    <input type="radio" className="form-check-input me-1" name={`direct-${field.key}`} checked={modes[field.key] === selected} onChange={() => {
                                                        invalidate();
                                                        setModes(previous => ({ ...previous, [field.key]: selected }));
                                                        setFilters(previous => ({ ...previous, [field.key]: '' }));
                                                    }} />{selected ? 'Select' : 'All'}
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                    {modes[field.key] ? (
                                        <Select aria-label={field.label} value={filters[field.key]} onChange={(event) => {
                                            invalidate();
                                            setFilters(previous => ({ ...previous, [field.key]: event.target.value }));
                                        }}>
                                            <option value="">-- Select {field.label} --</option>
                                            {field.values.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
                                        </Select>
                                    ) : <div className="small text-muted">All {field.label.toLowerCase()}s included</div>}
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="d-flex justify-content-end mt-3">
                        <button className="btn btn-primary" type="submit" disabled={loading || !options}>
                            <i className="bi bi-search me-1"></i>{loading ? 'Loading...' : 'DISPLAY'}
                        </button>
                    </div>
                </fieldset>
            </form>
            {loading ? <Loading /> : null}
            {rows ? (
                <div className="card-soft">
                    <div className="card-head">
                        <span>{options?.types.find(option => option.sysrno === type)?.sysdes} · {rows.length} employees</span>
                    </div>
                    {type === '444' ? <div className="card-body-pad small text-muted">ERO amount (045) = (Salary + permanent 016 + permanent 002) ÷ 25 ÷ 8 × hours.</div> : null}
                    <div className="table-responsive" style={{ maxHeight: '65vh' }}>
                        <table className="table table-sm table-hover align-middle mb-0">
                            <thead className="table-light sticky-top">
                                <tr><th>#</th><th>EPF #</th><th>Employee</th><th className="text-end">{amountLabel(type)}</th></tr>
                            </thead>
                            <tbody>
                                {rows.map((row, index) => (
                                    <tr key={row.empsno}>
                                        <td>{index + 1}</td>
                                        <td>{row.empepfno ?? row.empeno}</td>
                                        <td>{row.empnam}</td>
                                        <td style={{ width: 190 }}>
                                            <input ref={(element) => {
                                                inputs.current[index] = element;
                                            }} type="text" inputMode="decimal" className="form-control form-control-sm text-end"
                                                aria-label={`${row.empnam} ${amountLabel(type)}`} value={amounts[row.empsno] ?? ''} disabled={saving || !canEdit(row)}
                                                onKeyDown={(event) => enter(event, index)} onChange={(event) => {
                                                    setAmounts(previous => ({ ...previous, [row.empsno]: event.target.value }));
                                                    setNotice('');
                                                }} />
                                        </td>
                                    </tr>
                                ))}
                                {!rows.length ? <tr><td colSpan={4} className="text-center text-muted py-4">No active employees match these filters.</td></tr> : null}
                            </tbody>
                        </table>
                    </div>
                    <div className="card-body-pad d-flex flex-wrap justify-content-between align-items-center gap-2 border-top">
                        <span className="small text-muted">Press Enter to move to the next employee. {editableCount} editable employees.</span>
                        {editableCount > 0 ? <button ref={saveButton} type="button" className="btn btn-primary" disabled={saving || loading} onClick={() => void save()}>{saving ? 'Saving...' : 'SAVE'}</button> : null}
                    </div>
                </div>
            ) : null}
        </div>
    );
}
