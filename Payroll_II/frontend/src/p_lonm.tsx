import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { FormEvent } from 'react';
import { request } from './auth.ts';
import { can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading, confirmModal } from './ui.tsx';
import Select from './Select.tsx';
import DateInput from './DateInput.tsx';
import { useAlive } from './App.tsx';

type OptionsData = {
    locations: Array<{ locsno: number; locnam: string | null }>;
    departments: Array<{ depsno: number; depdes: string | null }>;
    sections: Array<{ syssno: number; sysdes: string }>;
    loanTypes: Array<{ sysrno: string; sysdes: string }>;
};

type EmployeeOption = {
    empsno: number;
    empeno: number;
    empepfno: number | null;
    empnam: string;
    locnam: string | null;
};

type LoanRow = {
    lonsno: number;
    lonempsno: number;
    lontyp: string;
    lonamt: number;
    lonins: number;
    lonout: number;
    londedamt: number;
    londdt: string | null;
    lontotinstol: number;
    londidinstol: number;
    depdes: string | null;
    empeno: number | null;
    empepfno: number | null;
    empnam: string | null;
    loan_type_name: string | null;
};

//------------------------ API call helper
const call = <T,>(path = '', method = 'GET', body?: unknown): Promise<T> => {
    return request<T>('/p_lonm' + path, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
};

//------------------------ Currency formatting helper
function fmtAmt(value: number): string {
    return Number(value ?? 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

//------------------------ Current ISO date helper
function todayIso(): string {
    return new Date().toISOString().slice(0, 10);
}

//------------------------ Loan add/edit/view form component
function Editor({
    row,
    view,
    options,
    rows,
    busy,
    onSubmit,
    onCancel,
}: {
    row: LoanRow | null;
    view: boolean;
    options: OptionsData;
    rows: LoanRow[];
    busy: boolean;
    onSubmit: (body: Record<string, unknown>, formError: (m: string) => void) => void;
    onCancel: () => void;
}) {
    const alive = useAlive();
    const cardRef = useRef<HTMLDivElement>(null);
    const [formError, setFormError] = useState('');

    // Location, Department, Section filters for Employee dropdown in Add mode
    const [locMode, setLocMode] = useState<'all' | 'select'>('all');
    const [locsno, setLocsno] = useState('');
    const [depMode, setDepMode] = useState<'all' | 'select'>('all');
    const [depsno, setDepsno] = useState('');
    const [secMode, setSecMode] = useState<'all' | 'select'>('all');
    const [secsno, setSecsno] = useState('');

    const [employees, setEmployees] = useState<EmployeeOption[]>([]);
    const [loadingEmployees, setLoadingEmployees] = useState(false);

    const [lonempsno, setLonempsno] = useState(row ? String(row.lonempsno) : '');
    const [lontyp, setLontyp] = useState(row?.lontyp ?? '');
    const [lonamt, setLonamt] = useState(row ? String(row.lonamt) : '');
    const [lonins, setLonins] = useState(row ? String(row.lonins) : '');
    const [lonout, setLonout] = useState(row ? String(row.lonout) : '0');
    const [londedamt, setLondedamt] = useState(row ? String(row.londedamt) : '0');
    const [londdt, setLonddt] = useState(row?.londdt ?? todayIso());
    const [lontotinstol, setLontotinstol] = useState(row ? String(row.lontotinstol) : '0');
    const [londidinstol, setLondidinstol] = useState(row ? String(row.londidinstol) : '0');

    //------------------------ Scroll editor card into view
    useEffect(() => {
        cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, []);

    //------------------------ Load employees for add-mode filters
    useEffect(() => {
        if (row) {
            return;
        }
        void (async () => {
            setLoadingEmployees(true);
            try {
                const params = new URLSearchParams();
                if (locMode === 'select' && locsno) {
                    params.set('locsno', locsno);
                }
                if (depMode === 'select' && depsno) {
                    params.set('depsno', depsno);
                }
                if (secMode === 'select' && secsno) {
                    params.set('secsno', secsno);
                }
                const qs = params.toString();
                const res = await call<{ employees: EmployeeOption[] }>(`/employees${qs ? `?${qs}` : ''}`);
                if (!alive()) {
                    return;
                }
                setEmployees(res.employees);
            } catch (e) {
                if (!alive()) {
                    return;
                }
                setFormError(errMsg(e));
            } finally {
                if (alive()) {
                    setLoadingEmployees(false);
                }
            }
        })();
    }, [alive, row, locMode, locsno, depMode, depsno, secMode, secsno]);

    //------------------------ Validate and submit loan form
    function submit(event: FormEvent<HTMLFormElement>): void {
        event.preventDefault();
        if (view || busy) {
            return;
        }

        if (!row) {
            if (!lonempsno) {
                setFormError('Please select an employee.');
                return;
            }
            if (!lontyp) {
                setFormError('Please select a loan type.');
                return;
            }
            if (rows.some((r) => r.lonempsno === Number(lonempsno) && r.lontyp === lontyp)) {
                setFormError('Record already exists.');
                return;
            }
        }
        if (!lonamt.trim() || Number.isNaN(Number(lonamt)) || Number(lonamt) < 0) {
            setFormError('Please enter a valid Amount.');
            return;
        }
        if (!lonins.trim() || Number.isNaN(Number(lonins)) || Number(lonins) < 0) {
            setFormError('Please enter a valid Instalment Amount.');
            return;
        }
        if (!londdt.trim()) {
            setFormError('Please enter Loan Given Date.');
            return;
        }

        setFormError('');
        onSubmit(
            {
                lonempsno: Number(lonempsno),
                lontyp,
                lonamt: Number(lonamt),
                lonins: Number(lonins),
                lonout: Number(lonout || 0),
                londedamt: Number(londedamt || 0),
                londdt,
                lontotinstol: Number(lontotinstol || 0),
                londidinstol: Number(londidinstol || 0),
            },
            setFormError
        );
    }

    return (
        <div className="card-soft p-4 mb-4" ref={cardRef}>
            <h5>{view ? 'View Loan' : row ? 'Edit Loan' : 'Add Loan'}</h5>
            <form onSubmit={submit}>
                <fieldset disabled={view}>
                    {!row ? (
                        <div className="row g-3 mb-3">
                            <div className="col-md-4">
                                <div className="p-2 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <span className="form-label mb-0 small">Location</span>
                                        <div className="d-flex gap-2 small">
                                            <label className="form-check-label">
                                                <input
                                                    type="radio"
                                                    className="form-check-input me-1"
                                                    checked={locMode === 'all'}
                                                    onChange={() => {
                                                        setLocMode('all');
                                                        setLocsno('');
                                                        setLonempsno('');
                                                    }}
                                                />
                                                All
                                            </label>
                                            <label className="form-check-label">
                                                <input
                                                    type="radio"
                                                    className="form-check-input me-1"
                                                    checked={locMode === 'select'}
                                                    onChange={() => {
                                                        setLocMode('select');
                                                        setLonempsno('');
                                                    }}
                                                />
                                                Select
                                            </label>
                                        </div>
                                    </div>
                                    {locMode === 'select' ? (
                                        <Select
                                            id="lonlocsno"
                                            value={locsno}
                                            onChange={(e) => {
                                                setLocsno(e.target.value);
                                                setLonempsno('');
                                            }}
                                        >
                                            <option value="">-- Select Location --</option>
                                            {options.locations.map((l) => (
                                                <option key={l.locsno} value={l.locsno}>
                                                    {l.locnam}
                                                </option>
                                            ))}
                                        </Select>
                                    ) : (
                                        <div className="small text-muted">All locations</div>
                                    )}
                                </div>
                            </div>

                            <div className="col-md-4">
                                <div className="p-2 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <span className="form-label mb-0 small">Department</span>
                                        <div className="d-flex gap-2 small">
                                            <label className="form-check-label">
                                                <input
                                                    type="radio"
                                                    className="form-check-input me-1"
                                                    checked={depMode === 'all'}
                                                    onChange={() => {
                                                        setDepMode('all');
                                                        setDepsno('');
                                                        setLonempsno('');
                                                    }}
                                                />
                                                All
                                            </label>
                                            <label className="form-check-label">
                                                <input
                                                    type="radio"
                                                    className="form-check-input me-1"
                                                    checked={depMode === 'select'}
                                                    onChange={() => {
                                                        setDepMode('select');
                                                        setLonempsno('');
                                                    }}
                                                />
                                                Select
                                            </label>
                                        </div>
                                    </div>
                                    {depMode === 'select' ? (
                                        <Select
                                            id="londepsno"
                                            value={depsno}
                                            onChange={(e) => {
                                                setDepsno(e.target.value);
                                                setLonempsno('');
                                            }}
                                        >
                                            <option value="">-- Select Department --</option>
                                            {options.departments.map((d) => (
                                                <option key={d.depsno} value={d.depsno}>
                                                    {d.depdes}
                                                </option>
                                            ))}
                                        </Select>
                                    ) : (
                                        <div className="small text-muted">All departments</div>
                                    )}
                                </div>
                            </div>

                            <div className="col-md-4">
                                <div className="p-2 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                    <div className="d-flex justify-content-between align-items-center mb-1">
                                        <span className="form-label mb-0 small">Section</span>
                                        <div className="d-flex gap-2 small">
                                            <label className="form-check-label">
                                                <input
                                                    type="radio"
                                                    className="form-check-input me-1"
                                                    checked={secMode === 'all'}
                                                    onChange={() => {
                                                        setSecMode('all');
                                                        setSecsno('');
                                                        setLonempsno('');
                                                    }}
                                                />
                                                All
                                            </label>
                                            <label className="form-check-label">
                                                <input
                                                    type="radio"
                                                    className="form-check-input me-1"
                                                    checked={secMode === 'select'}
                                                    onChange={() => {
                                                        setSecMode('select');
                                                        setLonempsno('');
                                                    }}
                                                />
                                                Select
                                            </label>
                                        </div>
                                    </div>
                                    {secMode === 'select' ? (
                                        <Select
                                            id="lonsecsno"
                                            value={secsno}
                                            onChange={(e) => {
                                                setSecsno(e.target.value);
                                                setLonempsno('');
                                            }}
                                        >
                                            <option value="">-- Select Section --</option>
                                            {options.sections.map((s) => (
                                                <option key={s.syssno} value={s.syssno}>
                                                    {s.sysdes}
                                                </option>
                                            ))}
                                        </Select>
                                    ) : (
                                        <div className="small text-muted">All sections</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    ) : null}

                    <div className="row g-3">
                        <div className="col-md-6">
                            <label className="form-label" htmlFor="lonempsno">
                                Employee No * {loadingEmployees ? <span className="text-muted small">(loading...)</span> : null}
                            </label>
                            {row ? (
                                <input
                                    className="form-control"
                                    value={`${row.empepfno ?? row.empeno ?? ''} - ${row.empnam ?? ''}`}
                                    readOnly
                                />
                            ) : (
                                <Select
                                    id="lonempsno"
                                    value={lonempsno}
                                    onChange={(e) => setLonempsno(e.target.value)}
                                >
                                    <option value="">-- Select Employee --</option>
                                    {employees.map((e) => (
                                        <option key={e.empsno} value={e.empsno}>
                                            {e.empepfno ?? e.empeno} - {e.empnam}{e.locnam ? ` - ${e.locnam}` : ''}
                                        </option>
                                    ))}
                                </Select>
                            )}
                        </div>

                        <div className="col-md-6">
                            <label className="form-label" htmlFor="lontyp">Loan Type *</label>
                            {row ? (
                                <input
                                    className="form-control"
                                    value={row.loan_type_name ? `${row.loan_type_name} (${row.lontyp})` : row.lontyp}
                                    readOnly
                                />
                            ) : (
                                <Select
                                    id="lontyp"
                                    value={lontyp}
                                    onChange={(e) => setLontyp(e.target.value)}
                                >
                                    <option value="">-- Select Loan Type --</option>
                                    {options.loanTypes.map((t) => (
                                        <option key={t.sysrno} value={t.sysrno}>
                                            {t.sysdes} ({t.sysrno})
                                        </option>
                                    ))}
                                </Select>
                            )}
                        </div>

                        <div className="col-md-3">
                            <label className="form-label" htmlFor="lonamt">Amount *</label>
                            <input
                                id="lonamt"
                                type="number"
                                step="0.01"
                                min="0"
                                className="form-control"
                                value={lonamt}
                                onChange={(e) => setLonamt(e.target.value)}
                                required
                            />
                        </div>

                        <div className="col-md-3">
                            <label className="form-label" htmlFor="lonins">Instalment Amount *</label>
                            <input
                                id="lonins"
                                type="number"
                                step="0.01"
                                min="0"
                                className="form-control"
                                value={lonins}
                                onChange={(e) => setLonins(e.target.value)}
                                required
                            />
                        </div>

                        <div className="col-md-3">
                            <label className="form-label" htmlFor="lonout">Outstanding</label>
                            <input
                                id="lonout"
                                type="number"
                                step="0.01"
                                min="0"
                                className="form-control"
                                value={lonout}
                                onChange={(e) => setLonout(e.target.value)}
                            />
                        </div>

                        <div className="col-md-3">
                            <label className="form-label" htmlFor="londedamt">Loan Deduction</label>
                            <input
                                id="londedamt"
                                type="number"
                                step="0.01"
                                min="0"
                                className="form-control"
                                value={londedamt}
                                onChange={(e) => setLondedamt(e.target.value)}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label" htmlFor="londdt">Loan Given Date *</label>
                            <DateInput
                                id="londdt"
                                value={londdt}
                                onChange={(e) => setLonddt(e.target.value)}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label" htmlFor="lontotinstol">Total Instalment (mon)</label>
                            <input
                                id="lontotinstol"
                                type="number"
                                min="0"
                                max="99"
                                className="form-control"
                                value={lontotinstol}
                                onChange={(e) => setLontotinstol(e.target.value)}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label" htmlFor="londidinstol">Deduct Instalment (mon)</label>
                            <input
                                id="londidinstol"
                                type="number"
                                min="0"
                                max="99"
                                className="form-control"
                                value={londidinstol}
                                onChange={(e) => setLondidinstol(e.target.value)}
                            />
                        </div>
                    </div>
                </fieldset>

                {formError ? (
                    <div className="mt-3">
                        <AlertBox message={formError} />
                    </div>
                ) : null}

                <div className="d-flex justify-content-end gap-2 mt-4">
                    <button type="button" className="btn btn-light" onClick={onCancel}>
                        {view ? 'Close' : 'Cancel'}
                    </button>
                    {!view ? (
                        <button type="submit" className="btn btn-primary" disabled={busy}>
                            {busy ? 'Saving...' : row ? 'Update' : 'Save'}
                        </button>
                    ) : null}
                </div>
            </form>
        </div>
    );
}

// Render Loan Master Maintenance (p_lonmast) page
//------------------------ Loan Master Maintenance (p_lonm) page
export default function PLonm() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [rows, setRows] = useState<LoanRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [search, setSearch] = useState('');
    const [mode, setMode] = useState<'add' | 'edit' | 'view' | null>(null);
    const [activeRow, setActiveRow] = useState<LoanRow | null>(null);
    const [busy, setBusy] = useState(false);

    //------------------------ Load loan options and records
    async function load(): Promise<void> {
        setLoading(true);
        setError('');
        try {
            const [opts, list] = await Promise.all([
                options ? Promise.resolve(options) : call<OptionsData>('/options'),
                call<LoanRow[]>(),
            ]);
            if (!alive()) {
                return;
            }
            setOptions(opts);
            setRows(list);
        } catch (e) {
            if (!alive()) {
                return;
            }
            setError(errMsg(e));
        } finally {
            if (alive()) {
                setLoading(false);
            }
        }
    }

    //------------------------ Initial data load
    useEffect(() => {
        void load();
    }, []);

    //------------------------ Open add loan form
    function openAdd(): void {
        if (!can('p_lonm', 'add')) {
            return;
        }
        setNotice('');
        setError('');
        setActiveRow(null);
        setMode('add');
    }

    //------------------------ Open edit or view loan form
    function openRow(row: LoanRow, nextMode: 'edit' | 'view'): void {
        if (!can('p_lonm', nextMode === 'edit' ? 'amend' : 'view')) {
            return;
        }
        setNotice('');
        setError('');
        setActiveRow(row);
        setMode(nextMode);
    }

    //------------------------ Save loan record handler
    async function handleSave(body: Record<string, unknown>, setFormError: (m: string) => void): Promise<void> {
        if (!can('p_lonm', activeRow ? 'amend' : 'add')) {
            return;
        }
        setBusy(true);
        setNotice('');
        try {
            if (activeRow) {
                await call(`/${activeRow.lonsno}`, 'PUT', body);
                if (!alive()) {
                    return;
                }
                setNotice('Loan record updated.');
            } else {
                await call('', 'POST', body);
                if (!alive()) {
                    return;
                }
                setNotice('Loan record inserted.');
            }
            setMode(null);
            setActiveRow(null);
            await load();
        } catch (e) {
            if (!alive()) {
                return;
            }
            setFormError(errMsg(e));
        } finally {
            if (alive()) {
                setBusy(false);
            }
        }
    }

    //------------------------ Delete loan record handler
    async function handleDelete(row: LoanRow): Promise<void> {
        if (!can('p_lonm', 'delete')) {
            return;
        }
        const ok = await confirmModal({
            title: 'Delete Loan Record',
            message: `Delete loan ${row.loan_type_name ?? row.lontyp} for ${row.empnam ?? row.empepfno ?? row.lonempsno}?`,
            confirmText: 'Delete',
        });
        if (!ok) {
            return;
        }

        setBusy(true);
        setNotice('');
        setError('');
        try {
            await call(`/${row.lonsno}`, 'DELETE');
            if (!alive()) {
                return;
            }
            if (activeRow?.lonsno === row.lonsno) {
                setMode(null);
                setActiveRow(null);
            }
            setNotice('Loan record deleted.');
            await load();
        } catch (e) {
            if (!alive()) {
                return;
            }
            setError(errMsg(e));
        } finally {
            if (alive()) {
                setBusy(false);
            }
        }
    }

    //------------------------ Filter loan records
    const q = search.trim().toLowerCase();
    const filtered = q
        ? rows.filter((r) =>
            (r.depdes ?? '').toLowerCase().includes(q) ||
            String(r.empepfno ?? '').includes(q) ||
            (r.empnam ?? '').toLowerCase().includes(q) ||
            (r.loan_type_name ?? r.lontyp).toLowerCase().includes(q)
        )
        : rows;

    const canAdd = can('p_lonm', 'add');
    const canAmend = can('p_lonm', 'amend');
    const canDelete = can('p_lonm', 'delete');

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">Loan Master Maintenance</h4>
                    <div className="text-muted small">Manage employee loans and instalments (p_lonmast)</div>
                </div>
                {can('p_lonm_all', 'view') ? <Link to="/p_lonm_all" className="btn btn-outline-primary">Update All Loans</Link> : null}
                {canAdd ? (
                    <button type="button" className="btn btn-primary" onClick={openAdd} disabled={busy || !options}>
                        <i className="bi bi-plus-lg me-1"></i>Add Loan
                    </button>
                ) : null}
            </div>

            {error ? <AlertBox message={error} /> : null}
            {notice ? <div className="alert alert-success py-2">{notice}</div> : null}

            {mode && options ? (
                <Editor
                    key={activeRow ? `${mode}-${activeRow.lonsno}` : 'add'}
                    row={activeRow}
                    view={mode === 'view'}
                    options={options}
                    rows={rows}
                    busy={busy}
                    onSubmit={(body, formErr) => void handleSave(body, formErr)}
                    onCancel={() => {
                        setMode(null);
                        setActiveRow(null);
                    }}
                />
            ) : null}

            <div className="card-soft">
                <div className="card-head d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <span>
                        <i className="bi bi-bank me-1"></i>Loan Records ({filtered.length})
                    </span>
                    <input
                        type="search"
                        className="form-control form-control-sm"
                        style={{ width: '240px' }}
                        placeholder="Search department, EPF, name, type..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                {loading ? (
                    <Loading />
                ) : (
                    <div className="table-responsive">
                        <table className="table table-sm table-hover align-middle mb-0">
                            <thead>
                                <tr>
                                    <th style={{ width: '48px' }} className="text-end">#</th>
                                    <th>Department</th>
                                    <th>EPF No</th>
                                    <th>Employee</th>
                                    <th>Type</th>
                                    <th className="text-end">Amount</th>
                                    <th className="text-center">Date</th>
                                    <th className="text-end">Inst. Amt</th>
                                    <th className="text-end">Loan Ded.</th>
                                    <th className="text-end">Outstanding</th>
                                    <th className="text-end">Tot. Ins.</th>
                                    <th className="text-end">Ded. Ins.</th>
                                    <th style={{ width: '120px' }} className="text-end">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.length === 0 ? (
                                    <tr>
                                        <td colSpan={13} className="text-center text-muted py-4">
                                            No records found
                                        </td>
                                    </tr>
                                ) : (
                                    filtered.map((r, idx) => (
                                        <tr key={r.lonsno}>
                                            <td className="text-end text-muted">{idx + 1}.</td>
                                            <td>{r.depdes ?? ''}</td>
                                            <td>{r.empepfno ?? ''}</td>
                                            <td>{r.empnam ?? ''}</td>
                                            <td>{r.loan_type_name ?? r.lontyp}</td>
                                            <td className="text-end">{fmtAmt(r.lonamt)}</td>
                                            <td className="text-center">{r.londdt ?? ''}</td>
                                            <td className="text-end">{fmtAmt(r.lonins)}</td>
                                            <td className="text-end">{fmtAmt(r.londedamt)}</td>
                                            <td className="text-end">{fmtAmt(r.lonout)}</td>
                                            <td className="text-end">{r.lontotinstol}</td>
                                            <td className="text-end">{r.londidinstol}</td>
                                            <td className="text-end">
                                                <div className="btn-group btn-group-sm">
                                                    <button
                                                        type="button"
                                                        className="btn btn-outline-secondary"
                                                        title="View"
                                                        onClick={() => openRow(r, 'view')}
                                                    >
                                                        <i className="bi bi-eye"></i>
                                                    </button>
                                                    {canAmend ? (
                                                        <button
                                                            type="button"
                                                            className="btn btn-outline-primary"
                                                            title="Edit"
                                                            onClick={() => openRow(r, 'edit')}
                                                        >
                                                            <i className="bi bi-pencil"></i>
                                                        </button>
                                                    ) : null}
                                                    {canDelete ? (
                                                        <button
                                                            type="button"
                                                            className="btn btn-outline-danger"
                                                            title="Delete"
                                                            disabled={busy}
                                                            onClick={() => void handleDelete(r)}
                                                        >
                                                            <i className="bi bi-trash"></i>
                                                        </button>
                                                    ) : null}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
