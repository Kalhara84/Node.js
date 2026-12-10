import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { request } from './auth.ts';
import { can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

type EmployeeOption = {
    empeno: number;
    empepfno: number | null;
    empnam: string;
};

type LoanTypeOption = {
    sysrno: string;
    sysdes: string;
};

type OptionsData = {
    locations: Array<{ locsno: number; locnam: string | null }>;
    departments: Array<{ depsno: number; depdes: string | null }>;
    sections: Array<{ syssno: number; sysdes: string }>;
    employees: EmployeeOption[];
    defaultEmpFrom: string;
    defaultEmpTo: string;
    loanTypes: LoanTypeOption[];
    defaultTypFrom: string;
    defaultTypTo: string;
    period: string | null;
};

//------------------------ API call helper
const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    return request<T>('/p_lonenter' + path, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
};

//------------------------ Period formatting helper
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

// Render Transfer Loan (p_lonenter1) page
//------------------------ Transfer Loan (p_lonenter) page
export default function PLonenter() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [employees, setEmployees] = useState<EmployeeOption[]>([]);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [updating, setUpdating] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    // Filter states
    const [locMode, setLocMode] = useState<'all' | 'select'>('all');
    const [locsno, setLocsno] = useState('');
    const [depMode, setDepMode] = useState<'all' | 'select'>('all');
    const [depsno, setDepsno] = useState('');
    const [secMode, setSecMode] = useState<'all' | 'select'>('all');
    const [secsno, setSecsno] = useState('');
    const [lonempsno1, setLonempsno1] = useState('');
    const [lonempsno2, setLonempsno2] = useState('');
    const [lontyp1, setLontyp1] = useState('');
    const [lontyp2, setLontyp2] = useState('');

    //------------------------ Load initial filter options
    useEffect(() => {
        void (async () => {
            try {
                const data = await call<OptionsData>('/options');
                if (!alive()) {
                    return;
                }
                setOptions(data);
                setEmployees(data.employees);
                setLonempsno1(data.defaultEmpFrom);
                setLonempsno2(data.defaultEmpTo);
                setLontyp1(data.defaultTypFrom);
                setLontyp2(data.defaultTypTo);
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

    //------------------------ Load employees for active filters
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
                setLonempsno1(res.employees[0]?.empeno ? String(res.employees[0].empeno) : '');
                setLonempsno2(
                    res.employees.length > 0 ? String(res.employees[res.employees.length - 1].empeno) : ''
                );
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

    //------------------------ Transfer loan handler
    async function handleTransfer(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');
        setNotice('');

        if (locMode === 'select' && !locsno) {
            setError('Please select a Location');
            return;
        }
        if (depMode === 'select' && !depsno) {
            setError('Please select a Department');
            return;
        }
        if (!lonempsno1) {
            setError('Please select From EMP #');
            return;
        }
        if (!lonempsno2) {
            setError('Please select To EMP #');
            return;
        }
        if (!lontyp1) {
            setError('Please select From Trn.Typ.');
            return;
        }
        if (!lontyp2) {
            setError('Please select To Trn.Typ.');
            return;
        }

        setUpdating(true);
        try {
            //------------------------ Submit loan transfer request
            const res = await call<{ count: number; found: boolean; message: string }>('/transfer', 'POST', {
                lonempsno1,
                lonempsno2,
                lontyp1,
                lontyp2,
                ...(locMode === 'select' && locsno ? { locsno } : {}),
                ...(depMode === 'select' && depsno ? { depsno } : {}),
                ...(secMode === 'select' && secsno ? { secsno } : {}),
            });
            if (!alive()) {
                return;
            }
            if (res.found) {
                setNotice(res.message);
            } else {
                setError(res.message);
            }
        } catch (err) {
            if (!alive()) {
                return;
            }
            setError(errMsg(err));
        } finally {
            if (alive()) {
                setUpdating(false);
            }
        }
    }

    //------------------------ Reset filters handler
    function handleReload(): void {
        setLocMode('all');
        setLocsno('');
        setDepMode('all');
        setDepsno('');
        setSecMode('all');
        setSecsno('');
        setError('');
        setNotice('');
        if (options) {
            setEmployees(options.employees);
            setLonempsno1(options.defaultEmpFrom);
            setLonempsno2(options.defaultEmpTo);
            setLontyp1(options.defaultTypFrom);
            setLontyp2(options.defaultTypTo);
        }
    }

    const canTransfer = can('p_lonenter', 'add') || can('p_lonenter', 'amend');

    if (loadingOptions) {
        return <Loading />;
    }

    const periodLabel = formatPeriod(options?.period ?? null);

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">
                        Transfer Loan{periodLabel ? ` - ${periodLabel}` : ''}
                    </h4>
                    <div className="text-muted small">Transfer loan instalments into monthly payroll transactions</div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {error ? <AlertBox message={error} /> : null}
            {notice ? <div className="alert alert-success py-2">{notice}</div> : null}

            <form className="card-soft" onSubmit={(e) => void handleTransfer(e)}>
                <div className="card-head">
                    <i className="bi bi-arrow-left-right"></i> Transfer Loan Filters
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
                                                }}
                                            />
                                            All
                                        </label>
                                        <label className="form-check-label">
                                            <input
                                                type="radio"
                                                className="form-check-input me-1"
                                                checked={locMode === 'select'}
                                                onChange={() => setLocMode('select')}
                                            />
                                            Select
                                        </label>
                                    </div>
                                </div>
                                {locMode === 'select' ? (
                                    <Select id="locsno" value={locsno} onChange={(e) => setLocsno(e.target.value)}>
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
                                                }}
                                            />
                                            All
                                        </label>
                                        <label className="form-check-label">
                                            <input
                                                type="radio"
                                                className="form-check-input me-1"
                                                checked={depMode === 'select'}
                                                onChange={() => setDepMode('select')}
                                            />
                                            Select
                                        </label>
                                    </div>
                                </div>
                                {depMode === 'select' ? (
                                    <Select id="depsno" value={depsno} onChange={(e) => setDepsno(e.target.value)}>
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
                                                }}
                                            />
                                            All
                                        </label>
                                        <label className="form-check-label">
                                            <input
                                                type="radio"
                                                className="form-check-input me-1"
                                                checked={secMode === 'select'}
                                                onChange={() => setSecMode('select')}
                                            />
                                            Select
                                        </label>
                                    </div>
                                </div>
                                {secMode === 'select' ? (
                                    <Select id="secsno" value={secsno} onChange={(e) => setSecsno(e.target.value)}>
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

                    <div className="row g-3">
                        <div className="col-md-6">
                            <label className="form-label" htmlFor="lonempsno1">
                                From EMP # * {loadingEmployees ? <span className="text-muted small">(loading...)</span> : null}
                            </label>
                            <Select id="lonempsno1" value={lonempsno1} onChange={(e) => setLonempsno1(e.target.value)}>
                                <option value="">-- Select From Employee --</option>
                                {employees.map((emp) => (
                                    <option key={emp.empeno} value={String(emp.empeno)}>
                                        {emp.empepfno ?? emp.empeno} - {emp.empnam}
                                    </option>
                                ))}
                            </Select>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label" htmlFor="lonempsno2">To EMP # *</label>
                            <Select id="lonempsno2" value={lonempsno2} onChange={(e) => setLonempsno2(e.target.value)}>
                                <option value="">-- Select To Employee --</option>
                                {employees.map((emp) => (
                                    <option key={emp.empeno} value={String(emp.empeno)}>
                                        {emp.empepfno ?? emp.empeno} - {emp.empnam}
                                    </option>
                                ))}
                            </Select>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label" htmlFor="lontyp1">From Trn.Typ. *</label>
                            <Select id="lontyp1" value={lontyp1} onChange={(e) => setLontyp1(e.target.value)}>
                                <option value="">-- Select From Type --</option>
                                {(options?.loanTypes ?? []).map((t) => (
                                    <option key={t.sysrno} value={t.sysrno}>
                                        {t.sysrno} - {t.sysdes}
                                    </option>
                                ))}
                            </Select>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label" htmlFor="lontyp2">To Trn.Typ. *</label>
                            <Select id="lontyp2" value={lontyp2} onChange={(e) => setLontyp2(e.target.value)}>
                                <option value="">-- Select To Type --</option>
                                {(options?.loanTypes ?? []).map((t) => (
                                    <option key={t.sysrno} value={t.sysrno}>
                                        {t.sysrno} - {t.sysdes}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    {canTransfer ? (
                        <div className="d-flex justify-content-end mt-4">
                            <button type="submit" className="btn btn-primary" disabled={updating}>
                                <i className="bi bi-arrow-repeat me-1"></i>
                                {updating ? 'Updating...' : 'UPDATE'}
                            </button>
                        </div>
                    ) : null}
                </div>
            </form>
        </div>
    );
}
