import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { request, can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

type OptionsData = {
    locations: Array<{ locsno: number; locnam: string | null }>;
    departments: Array<{ depsno: number; depdes: string | null }>;
    sections: Array<{ syssno: number; sysdes: string }>;
    period: string | null;
};

type EmployeeOption = {
    empsno: number;
    empeno: number;
    empepfno: number | null;
    empnam: string;
    locnam: string | null;
};

type GridRow = {
    sysrno: string;
    sysdes: string;
    trnamt: number | null;
};

const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    return request<T>('/p_trnenter' + path, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
};

// Format YYYY-MM-DD as MMM-YYYY (matching PHP substr($te_frddtf, -8))
function formatPeriod(period: string | null): string {
    if (!period) {
        return '';
    }
    const d = new Date(`${period}T00:00:00`);
    if (Number.isNaN(d.getTime())) {
        return period;
    }
    return `${d.toLocaleDateString('en-US', { month: 'short' })}-${d.getFullYear()}`;
}

//------------------------ Monthly Transactions (p_trnmast) page
export default function PTrnenter() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [employees, setEmployees] = useState<EmployeeOption[]>([]);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [loadingGrid, setLoadingGrid] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    // Filter states
    const [locMode, setLocMode] = useState<'all' | 'select'>('all');
    const [locsno, setLocsno] = useState('');
    const [depMode, setDepMode] = useState<'all' | 'select'>('all');
    const [depsno, setDepsno] = useState('');
    const [secMode, setSecMode] = useState<'all' | 'select'>('all');
    const [secsno, setSecsno] = useState('');
    const [trnempsno, setTrnempsno] = useState('');

    // Grid state
    const [displayedEmp, setDisplayedEmp] = useState<number | null>(null);
    const [rows, setRows] = useState<GridRow[] | null>(null);
    const [amounts, setAmounts] = useState<Record<string, string>>({});
    const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
    const saveBtnRef = useRef<HTMLButtonElement | null>(null);

    useEffect(() => {
        void (async () => {
            try {
                const data = await call<OptionsData>('/options');
                if (!alive()) {
                    return;
                }
                setOptions(data);
            } catch (e) {
                if (!alive()) {
                    return;
                }
                setError(errMsg(e));
            } finally {
                if (alive()) {
                    setLoadingOptions(false);
                }
            }
        })();
    }, [alive]);

    useEffect(() => {
        if (!options) {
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
                setError(errMsg(e));
            } finally {
                if (alive()) {
                    setLoadingEmployees(false);
                }
            }
        })();
    }, [alive, options, locMode, locsno, depMode, depsno, secMode, secsno]);

    function clearGrid(): void {
        setRows(null);
        setDisplayedEmp(null);
        setAmounts({});
    }

    async function handleCheck(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');
        setNotice('');

        if (locMode === 'select' && !locsno) {
            setError('Please select a location');
            return;
        }
        if (depMode === 'select' && !depsno) {
            setError('Please select a department');
            return;
        }
        if (secMode === 'select' && !secsno) {
            setError('Please select a section');
            return;
        }
        if (!trnempsno) {
            setError('Please select an employee');
            return;
        }

        setLoadingGrid(true);
        try {
            const data = await call<{ trnempsno: number; rows: GridRow[] }>(
                `/display?trnempsno=${encodeURIComponent(trnempsno)}`
            );
            if (!alive()) {
                return;
            }
            const initial: Record<string, string> = {};
            for (const r of data.rows) {
                initial[r.sysrno] = r.trnamt !== null && r.trnamt !== undefined ? String(r.trnamt) : '';
            }
            setDisplayedEmp(data.trnempsno);
            setRows(data.rows);
            setAmounts(initial);
            setTimeout(() => inputRefs.current[0]?.focus(), 0);
        } catch (err) {
            if (!alive()) {
                return;
            }
            setError(errMsg(err));
        } finally {
            if (alive()) {
                setLoadingGrid(false);
            }
        }
    }

    function handleAmountKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>): void {
        if (e.key !== 'Enter') {
            return;
        }
        e.preventDefault();
        if (rows && index + 1 < rows.length) {
            inputRefs.current[index + 1]?.focus();
        } else {
            saveBtnRef.current?.focus();
        }
    }

    async function handleSave(): Promise<void> {
        if (!rows || displayedEmp === null) {
            return;
        }
        setError('');
        setNotice('');

        for (const r of rows) {
            const raw = (amounts[r.sysrno] ?? '').trim();
            if (!raw) {
                continue;
            }
            const num = Number(raw);
            if (!Number.isFinite(num) || num < 0 || num > 9999999999.99) {
                setError(`Invalid amount for ${r.sysdes}`);
                return;
            }
        }

        setSaving(true);
        try {
            const res = await call<{ count: number; message: string }>('/save', 'POST', {
                trnempsno: displayedEmp,
                rows: rows.map((r) => ({
                    trntyp: r.sysrno,
                    trnamt: amounts[r.sysrno] ?? '',
                })),
            });
            if (!alive()) {
                return;
            }
            const empObj = employees.find((e) => e.empsno === displayedEmp);
            const empLabel = empObj ? `${empObj.empepfno ?? empObj.empeno} - ${empObj.empnam}` : String(displayedEmp);
            setNotice(`Employee ${empLabel}: ${res.message}`);
            clearGrid();
        } catch (err) {
            if (!alive()) {
                return;
            }
            setError(errMsg(err));
        } finally {
            if (alive()) {
                setSaving(false);
            }
        }
    }

    function handleReset(): void {
        if (!rows) {
            return;
        }
        const resetMap: Record<string, string> = {};
        for (const r of rows) {
            resetMap[r.sysrno] = r.trnamt !== null && r.trnamt !== undefined ? String(r.trnamt) : '';
        }
        setAmounts(resetMap);
    }

    function handleReload(): void {
        setLocMode('all');
        setLocsno('');
        setDepMode('all');
        setDepsno('');
        setSecMode('all');
        setSecsno('');
        setTrnempsno('');
        setError('');
        setNotice('');
        clearGrid();
    }

    const canSave = can('p_trnenter', 'add') || can('p_trnenter', 'amend') || can('p_trnenter', 'delete');
    const periodLabel = formatPeriod(options?.period ?? null);

    if (loadingOptions) {
        return <Loading />;
    }

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">
                        Monthly Transactions{periodLabel ? ` - ${periodLabel}` : ''}
                    </h4>
                    <div className="text-muted small">Manage employee monthly allowances & deductions (p_trnmast)</div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {error ? <AlertBox message={error} /> : null}
            {notice ? <div className="alert alert-success py-2">{notice}</div> : null}

            <form className="card-soft mb-4" onSubmit={(e) => void handleCheck(e)}>
                <div className="card-head">
                    <i className="bi bi-sliders"></i> Employee Selection
                </div>
                <div className="card-body-pad">
                    <div className="row g-3 mb-3">
                        <div className="col-md-4">
                            <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <span className="form-label mb-0">Location</span>
                                    <div className="d-flex gap-2 small">
                                        <label className="form-check-label">
                                            <input
                                                type="radio"
                                                className="form-check-input me-1"
                                                checked={locMode === 'all'}
                                                onChange={() => {
                                                    setLocMode('all');
                                                    setLocsno('');
                                                    setTrnempsno('');
                                                    clearGrid();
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
                                                    setTrnempsno('');
                                                    clearGrid();
                                                }}
                                            />
                                            Select
                                        </label>
                                    </div>
                                </div>
                                {locMode === 'select' ? (
                                    <Select
                                        id="locsno"
                                        value={locsno}
                                        onChange={(e) => {
                                            setLocsno(e.target.value);
                                            setTrnempsno('');
                                            clearGrid();
                                        }}
                                    >
                                        <option value="">-- Select Location --</option>
                                        {(options?.locations ?? []).map((l) => (
                                            <option key={l.locsno} value={l.locsno}>
                                                {l.locnam}
                                            </option>
                                        ))}
                                    </Select>
                                ) : (
                                    <div className="small text-muted pt-1">All locations included</div>
                                )}
                            </div>
                        </div>

                        <div className="col-md-4">
                            <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <span className="form-label mb-0">Department</span>
                                    <div className="d-flex gap-2 small">
                                        <label className="form-check-label">
                                            <input
                                                type="radio"
                                                className="form-check-input me-1"
                                                checked={depMode === 'all'}
                                                onChange={() => {
                                                    setDepMode('all');
                                                    setDepsno('');
                                                    setTrnempsno('');
                                                    clearGrid();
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
                                                    setTrnempsno('');
                                                    clearGrid();
                                                }}
                                            />
                                            Select
                                        </label>
                                    </div>
                                </div>
                                {depMode === 'select' ? (
                                    <Select
                                        id="depsno"
                                        value={depsno}
                                        onChange={(e) => {
                                            setDepsno(e.target.value);
                                            setTrnempsno('');
                                            clearGrid();
                                        }}
                                    >
                                        <option value="">-- Select Department --</option>
                                        {(options?.departments ?? []).map((d) => (
                                            <option key={d.depsno} value={d.depsno}>
                                                {d.depdes}
                                            </option>
                                        ))}
                                    </Select>
                                ) : (
                                    <div className="small text-muted pt-1">All departments included</div>
                                )}
                            </div>
                        </div>

                        <div className="col-md-4">
                            <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <span className="form-label mb-0">Section</span>
                                    <div className="d-flex gap-2 small">
                                        <label className="form-check-label">
                                            <input
                                                type="radio"
                                                className="form-check-input me-1"
                                                checked={secMode === 'all'}
                                                onChange={() => {
                                                    setSecMode('all');
                                                    setSecsno('');
                                                    setTrnempsno('');
                                                    clearGrid();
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
                                                    setTrnempsno('');
                                                    clearGrid();
                                                }}
                                            />
                                            Select
                                        </label>
                                    </div>
                                </div>
                                {secMode === 'select' ? (
                                    <Select
                                        id="secsno"
                                        value={secsno}
                                        onChange={(e) => {
                                            setSecsno(e.target.value);
                                            setTrnempsno('');
                                            clearGrid();
                                        }}
                                    >
                                        <option value="">-- Select Section --</option>
                                        {(options?.sections ?? []).map((s) => (
                                            <option key={s.syssno} value={s.syssno}>
                                                {s.sysdes}
                                            </option>
                                        ))}
                                    </Select>
                                ) : (
                                    <div className="small text-muted pt-1">All sections included</div>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="row g-3 align-items-end">
                        <div className="col-md-8 col-lg-6">
                            <label className="form-label" htmlFor="trnempsno">
                                Employee Number * {loadingEmployees ? <span className="text-muted small">(loading...)</span> : null}
                            </label>
                            <Select
                                id="trnempsno"
                                value={trnempsno}
                                onChange={(e) => {
                                    setTrnempsno(e.target.value);
                                    clearGrid();
                                }}
                            >
                                <option value="">-- Select Employee --</option>
                                {employees.map((emp) => (
                                    <option key={emp.empsno} value={emp.empsno}>
                                        {emp.empepfno ?? emp.empeno} - {emp.empnam}{emp.locnam ? ` - ${emp.locnam}` : ''}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div className="col-md-4 col-lg-6 d-flex justify-content-md-end">
                            <button type="submit" className="btn btn-primary" disabled={loadingGrid || saving}>
                                <i className="bi bi-search me-1"></i>
                                {loadingGrid ? 'Checking...' : 'CHECK'}
                            </button>
                        </div>
                    </div>
                </div>
            </form>

            {rows !== null ? (
                <div className="card-soft">
                    <div className="card-head d-flex justify-content-between align-items-center">
                        <span>
                            <i className="bi bi-journal-text me-1"></i>
                            Monthly Transactions ({rows.length})
                        </span>
                    </div>
                    <div className="table-responsive">
                        <table className="table table-sm table-hover align-middle mb-0">
                            <thead>
                                <tr>
                                    <th style={{ width: '56px' }} className="text-end">#</th>
                                    <th>Transaction Type</th>
                                    <th style={{ width: '200px' }} className="text-end">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="text-center text-muted py-4">
                                            No monthly transaction types configured (sysrtp=50)
                                        </td>
                                    </tr>
                                ) : (
                                    rows.map((r, idx) => (
                                        <tr key={r.sysrno}>
                                            <td className="text-end text-muted">{idx + 1}.</td>
                                            <td>{r.sysdes}</td>
                                            <td className="text-end">
                                                <input
                                                    ref={(el) => {
                                                        inputRefs.current[idx] = el;
                                                    }}
                                                    type="number"
                                                    step="0.01"
                                                    min="0"
                                                    className="form-control form-control-sm text-end"
                                                    value={amounts[r.sysrno] ?? ''}
                                                    onChange={(e) =>
                                                        setAmounts((prev) => ({ ...prev, [r.sysrno]: e.target.value }))
                                                    }
                                                    onKeyDown={(e) => handleAmountKeyDown(idx, e)}
                                                    readOnly={!canSave}
                                                />
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {canSave && rows.length > 0 ? (
                        <div className="card-body-pad d-flex justify-content-end gap-2 border-top">
                            <button type="button" className="btn btn-light" onClick={handleReset} disabled={saving}>
                                RESET
                            </button>
                            <button
                                ref={saveBtnRef}
                                type="button"
                                className="btn btn-primary"
                                disabled={saving}
                                onClick={() => void handleSave()}
                            >
                                <i className="bi bi-save me-1"></i>
                                {saving ? 'Saving...' : 'SAVE'}
                            </button>
                        </div>
                    ) : null}
                </div>
            ) : null}
        </div>
    );
}
