import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { request, can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

type EmployeeOption = {
    empeno: number;
    empepfno: number | null;
    empnam: string;
    locnam?: string | null;
};

type OptionsData = {
    locations: Array<{ locsno: number; locnam: string | null }>;
    departments: Array<{ depsno: number; depdes: string | null }>;
    sections: Array<{ syssno: number; sysdes: string }>;
    employees: EmployeeOption[];
    defaultEmpFrom: string;
    defaultEmpTo: string;
    period: string | null;
};

const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    return request<T>('/p_pclcmn' + path, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
};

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

//------------------------ Pay Calculation (p_pclcmn) page
export default function PPclcmn() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [employees, setEmployees] = useState<EmployeeOption[]>([]);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [updating, setUpdating] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [warnings, setWarnings] = useState<string[]>([]);

    // Filter states
    const [locMode, setLocMode] = useState<'all' | 'select'>('all');
    const [locsno, setLocsno] = useState('');
    const [depMode, setDepMode] = useState<'all' | 'select'>('all');
    const [depsno, setDepsno] = useState('');
    const [secMode, setSecMode] = useState<'all' | 'select'>('all');
    const [secsno, setSecsno] = useState('');
    const [empsno1, setEmpsno1] = useState('');
    const [empsno2, setEmpsno2] = useState('');

    useEffect(() => {
        void (async () => {
            try {
                const data = await call<OptionsData>('/options');
                if (!alive()) {
                    return;
                }
                setOptions(data);
                setEmployees(data.employees);
                setEmpsno1(data.defaultEmpFrom);
                setEmpsno2(data.defaultEmpTo);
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
        let cancelled = false;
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
                if (cancelled || !alive()) {
                    return;
                }
                setEmployees(res.employees);
                setEmpsno1(res.employees[0]?.empeno ? String(res.employees[0].empeno) : '');
                setEmpsno2(
                    res.employees.length > 0 ? String(res.employees[res.employees.length - 1].empeno) : ''
                );
            } catch (e) {
                if (cancelled || !alive()) {
                    return;
                }
                setError(errMsg(e));
            } finally {
                if (!cancelled && alive()) {
                    setLoadingEmployees(false);
                }
            }
        })();
        return () => { cancelled = true; };
    }, [alive, options, locMode, locsno, depMode, depsno, secMode, secsno]);

    async function handleCalculate(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');
        setNotice('');
        setWarnings([]);

        if (updating || loadingEmployees) {
            return;
        }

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
        if (!empsno1) {
            setError('Please select From EMP #');
            return;
        }
        if (!empsno2) {
            setError('Please select To EMP #');
            return;
        }
        if (Number(empsno1) > Number(empsno2)) {
            setError('From EMP # must not be greater than To EMP #');
            return;
        }

        setUpdating(true);
        try {
            const res = await call<{ count: number; warnings: string[]; message: string }>('/calculate', 'POST', {
                locsno: locMode === 'select' ? locsno : '',
                depsno: depMode === 'select' ? depsno : '',
                secsno: secMode === 'select' ? secsno : '',
                empsno1,
                empsno2,
            });
            if (!alive()) {
                return;
            }
            setNotice(res.message);
            setWarnings(res.warnings ?? []);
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

    function handleReload(): void {
        setLocMode('all');
        setLocsno('');
        setDepMode('all');
        setDepsno('');
        setSecMode('all');
        setSecsno('');
        setError('');
        setNotice('');
        setWarnings([]);
        if (options) {
            setEmployees(options.employees);
            setEmpsno1(options.defaultEmpFrom);
            setEmpsno2(options.defaultEmpTo);
        }
    }

    const canCalculate = can('p_pclcmn', 'add') || can('p_pclcmn', 'amend');
    const periodLabel = formatPeriod(options?.period ?? null);

    if (loadingOptions) {
        return <Loading />;
    }

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">
                        Pay Calculation{periodLabel ? ` - ${periodLabel}` : ''}
                    </h4>
                    <div className="text-muted small">Calculate monthly basic, OT, no-pay, tax, EPF/ETF and net pay</div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {error ? <AlertBox message={error} /> : null}
            {notice ? <div className="alert alert-success py-2">{notice}</div> : null}
            {warnings.length > 0 ? (
                <div className="alert alert-warning py-2">
                    <div className="fw-semibold mb-1">Warnings</div>
                    <ul className="mb-0 ps-3 small">
                        {warnings.map((w, i) => (
                            <li key={i}>{w}</li>
                        ))}
                    </ul>
                </div>
            ) : null}

            <form className="card-soft" onSubmit={(e) => void handleCalculate(e)}>
                <div className="card-head">
                    <i className="bi bi-calculator"></i> Calculation Scope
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
                            <label className="form-label" htmlFor="empsno1">
                                From EMP # * {loadingEmployees ? <span className="text-muted small">(loading...)</span> : null}
                            </label>
                            <Select id="empsno1" value={empsno1} onChange={(e) => setEmpsno1(e.target.value)}>
                                <option value="">-- Select From Employee --</option>
                                {employees.map((emp) => (
                                    <option key={emp.empeno} value={String(emp.empeno)}>
                                        {emp.empepfno ?? emp.empeno} - {emp.empnam}{emp.locnam ? ` - ${emp.locnam}` : ''}
                                    </option>
                                ))}
                            </Select>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label" htmlFor="empsno2">To EMP # *</label>
                            <Select id="empsno2" value={empsno2} onChange={(e) => setEmpsno2(e.target.value)}>
                                <option value="">-- Select To Employee --</option>
                                {employees.map((emp) => (
                                    <option key={emp.empeno} value={String(emp.empeno)}>
                                        {emp.empepfno ?? emp.empeno} - {emp.empnam}{emp.locnam ? ` - ${emp.locnam}` : ''}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    {canCalculate ? (
                        <div className="d-flex justify-content-end mt-4">
                            <button type="submit" className="btn btn-primary" disabled={updating || loadingEmployees}>
                                <i className="bi bi-calculator me-1"></i>
                                {updating ? 'Calculating...' : 'UPDATE'}
                            </button>
                        </div>
                    ) : null}
                </div>
            </form>
        </div>
    );
}
