import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { request } from './auth.ts';
import { can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

//------------------------ Data types for Transfer Permanent Transactions
type EmployeeOption = {
    empeno: number;
    empepfno: number | null;
    empnam: string;
    locnam?: string | null;
};

type PtrTypeOption = {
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
    ptrTypes: PtrTypeOption[];
    defaultTypFrom: string;
    defaultTypTo: string;
    period: string | null;
};

//------------------------ API call helper for Transfer Permanent Transactions
const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    return request<T>('/p_ptrenter1' + path, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
};

//------------------------ Format payroll period label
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

// Render Transfer Permanent Transactions (p_ptrenter1) page
//------------------------ Transfer Permanent Transactions (p_ptrenter1) page
export default function PPtrenter1() {
    //------------------------ Component and filter states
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
    const [ptrempsno1, setPtrempsno1] = useState('');
    const [ptrempsno2, setPtrempsno2] = useState('');
    const [ptrtyp1, setPtrtyp1] = useState('');
    const [ptrtyp2, setPtrtyp2] = useState('');

    //------------------------ Load initial options and employees
    useEffect(() => {
        void (async () => {
            try {
                //------------------------ Fetch initial transfer options
                const data = await call<OptionsData>('/options');
                if (!alive()) {
                    return;
                }
                setOptions(data);
                setEmployees(data.employees);
                setPtrempsno1(data.defaultEmpFrom);
                setPtrempsno2(data.defaultEmpTo);
                setPtrtyp1(data.defaultTypFrom);
                setPtrtyp2(data.defaultTypTo);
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

    //------------------------ Reload employee list when filters change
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
                //------------------------ Fetch filtered employees
                const res = await call<{ employees: EmployeeOption[] }>(`/employees${qs ? `?${qs}` : ''}`);
                if (!alive()) {
                    return;
                }
                setEmployees(res.employees);
                setPtrempsno1(res.employees[0]?.empeno ? String(res.employees[0].empeno) : '');
                setPtrempsno2(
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

    //------------------------ Handle permanent transaction transfer submission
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
        if (secMode === 'select' && !secsno) {
            setError('Please select a Section');
            return;
        }
        if (!ptrempsno1) {
            setError('Please select From EMP #');
            return;
        }
        if (!ptrempsno2) {
            setError('Please select To EMP #');
            return;
        }
        if (!ptrtyp1) {
            setError('Please select From Trn.Typ.');
            return;
        }
        if (!ptrtyp2) {
            setError('Please select To Trn.Typ.');
            return;
        }

        setUpdating(true);
        try {
            //------------------------ Submit permanent transaction transfer request
            const res = await call<{ count: number; found: boolean; message: string }>('/transfer', 'POST', {
                ptrempsno1,
                ptrempsno2,
                ptrtyp1,
                ptrtyp2,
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

    //------------------------ Handle filter reset and reload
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
            setPtrempsno1(options.defaultEmpFrom);
            setPtrempsno2(options.defaultEmpTo);
            setPtrtyp1(options.defaultTypFrom);
            setPtrtyp2(options.defaultTypTo);
        }
    }

    const canTransfer = can('p_ptrenter1', 'add') || can('p_ptrenter1', 'amend');

    //------------------------ Render Transfer Permanent Transactions page
    if (loadingOptions) {
        return <Loading />;
    }

    const periodLabel = formatPeriod(options?.period ?? null);

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">
                        Transfer Permanent Transactions{periodLabel ? ` - ${periodLabel}` : ''}
                    </h4>
                    <div className="text-muted small">Transfer permanent allowances &amp; deductions into monthly payroll</div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {error ? <AlertBox message={error} /> : null}
            {notice ? <div className="alert alert-success py-2">{notice}</div> : null}

            <form className="card-soft" onSubmit={(e) => void handleTransfer(e)}>
                <div className="card-head">
                    <i className="bi bi-arrow-repeat"></i> Transfer Permanent Transaction Filters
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
                            <label className="form-label" htmlFor="ptrempsno1">
                                From EMP # * {loadingEmployees ? <span className="text-muted small">(loading...)</span> : null}
                            </label>
                            <Select id="ptrempsno1" value={ptrempsno1} onChange={(e) => setPtrempsno1(e.target.value)}>
                                <option value="">-- Select From Employee --</option>
                                {employees.map((emp) => (
                                    <option key={emp.empeno} value={String(emp.empeno)}>
                                        {emp.empepfno ?? emp.empeno} - {emp.empnam}{emp.locnam ? ` - ${emp.locnam}` : ''}
                                    </option>
                                ))}
                            </Select>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label" htmlFor="ptrempsno2">To EMP # *</label>
                            <Select id="ptrempsno2" value={ptrempsno2} onChange={(e) => setPtrempsno2(e.target.value)}>
                                <option value="">-- Select To Employee --</option>
                                {employees.map((emp) => (
                                    <option key={emp.empeno} value={String(emp.empeno)}>
                                        {emp.empepfno ?? emp.empeno} - {emp.empnam}{emp.locnam ? ` - ${emp.locnam}` : ''}
                                    </option>
                                ))}
                            </Select>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label" htmlFor="ptrtyp1">From Trn.Typ. *</label>
                            <Select id="ptrtyp1" value={ptrtyp1} onChange={(e) => setPtrtyp1(e.target.value)}>
                                <option value="">-- Select From Type --</option>
                                {(options?.ptrTypes ?? []).map((t) => (
                                    <option key={t.sysrno} value={t.sysrno}>
                                        {t.sysdes} ({t.sysrno})
                                    </option>
                                ))}
                            </Select>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label" htmlFor="ptrtyp2">To Trn.Typ. *</label>
                            <Select id="ptrtyp2" value={ptrtyp2} onChange={(e) => setPtrtyp2(e.target.value)}>
                                <option value="">-- Select To Type --</option>
                                {(options?.ptrTypes ?? []).map((t) => (
                                    <option key={t.sysrno} value={t.sysrno}>
                                        {t.sysdes} ({t.sysrno})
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
