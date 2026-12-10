import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { request } from './auth.ts';
import { can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

//------------------------ Data types for Transfer Fixed Amount
type EmployeeOption = {
    empeno: number;
    empnam: string;
};

type TrnTypeOption = {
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
    trnTypes: TrnTypeOption[];
    period: string | null;
};

//------------------------ API call helper for Transfer Fixed Amount
const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    return request<T>('/p_trfenter' + path, {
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

// Render Transfer Fixed Amount (p_trfenter) page
//------------------------ Transfer Fixed Amount (p_trfenter) page
export default function PTrfenter() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [employees, setEmployees] = useState<EmployeeOption[]>([]);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [updating, setUpdating] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    // Filter & transfer states
    const [locMode, setLocMode] = useState<'all' | 'select'>('all');
    const [locsno, setLocsno] = useState('');
    const [depMode, setDepMode] = useState<'all' | 'select'>('all');
    const [depsno, setDepsno] = useState('');
    const [secMode, setSecMode] = useState<'all' | 'select'>('all');
    const [secsno, setSecsno] = useState('');
    const [empsno1, setEmpsno1] = useState('');
    const [empsno2, setEmpsno2] = useState('');
    const [systyp, setSystyp] = useState('');
    const [trfselect, setTrfselect] = useState<'add' | 'ded' | 'nml'>('nml');
    const [sysamt, setSysamt] = useState('');

    //------------------------ Load initial options and employees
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
                const res = await call<{ employees: EmployeeOption[] }>(`/employees${qs ? `?${qs}` : ''}`);
                if (!alive()) {
                    return;
                }
                setEmployees(res.employees);
                setEmpsno1(res.employees[0]?.empeno ? String(res.employees[0].empeno) : '');
                setEmpsno2(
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

    //------------------------ Handle fixed amount transfer form submission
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
        if (!empsno1) {
            setError('Please select From EMP #');
            return;
        }
        if (!empsno2) {
            setError('Please select To EMP #');
            return;
        }
        if (!systyp) {
            setError('Please select a Transaction Type');
            return;
        }
        const amtNum = Number(sysamt);
        if (!sysamt.trim() || !Number.isFinite(amtNum) || amtNum < 0) {
            setError('Please enter a valid Amount');
            return;
        }

        setUpdating(true);
        try {
            //------------------------ Submit fixed amount transfer request
            const res = await call<{ count: number; found: boolean; message: string }>('/transfer', 'POST', {
                empsno1,
                empsno2,
                systyp,
                sysamt: amtNum,
                trfselect,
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

    //------------------------ Handle form reset and reload
    function handleReload(): void {
        setLocMode('all');
        setLocsno('');
        setDepMode('all');
        setDepsno('');
        setSecMode('all');
        setSecsno('');
        setSystyp('');
        setTrfselect('nml');
        setSysamt('');
        setError('');
        setNotice('');
        if (options) {
            setEmployees(options.employees);
            setEmpsno1(options.defaultEmpFrom);
            setEmpsno2(options.defaultEmpTo);
        }
    }

    const canTransfer = can('p_trfenter', 'add') || can('p_trfenter', 'amend');

    if (loadingOptions) {
        return <Loading />;
    }

    const periodLabel = formatPeriod(options?.period ?? null);

    //------------------------ Render Transfer Fixed Amount page and form
    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">
                        Transfer Fixed Amount{periodLabel ? ` - ${periodLabel}` : ''}
                    </h4>
                    <div className="text-muted small">Apply, add, or deduct fixed amounts in monthly payroll</div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {error ? <AlertBox message={error} /> : null}
            {notice ? <div className="alert alert-success py-2">{notice}</div> : null}

            <form className="card-soft" onSubmit={(e) => void handleTransfer(e)}>
                <div className="card-head">
                    <i className="bi bi-currency-exchange"></i> Fixed Amount Options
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

                    <div className="row g-3 mb-3">
                        <div className="col-md-6">
                            <label className="form-label" htmlFor="empsno1">
                                From EMP # * {loadingEmployees ? <span className="text-muted small">(loading...)</span> : null}
                            </label>
                            <Select id="empsno1" value={empsno1} onChange={(e) => setEmpsno1(e.target.value)}>
                                <option value="">-- Select From Employee --</option>
                                {employees.map((emp) => (
                                    <option key={emp.empeno} value={String(emp.empeno)}>
                                        {emp.empeno} - {emp.empnam}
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
                                        {emp.empeno} - {emp.empnam}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div className="row g-3 align-items-start">
                        <div className="col-md-6">
                            <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                <span className="form-label d-block mb-2">Transfer Option (Amt)</span>
                                <div className="d-flex flex-column gap-2 small">
                                    <label className="form-check-label">
                                        <input
                                            type="radio"
                                            className="form-check-input me-2"
                                            checked={trfselect === 'add'}
                                            onChange={() => setTrfselect('add')}
                                        />
                                        Add To Existing Amount
                                    </label>
                                    <label className="form-check-label">
                                        <input
                                            type="radio"
                                            className="form-check-input me-2"
                                            checked={trfselect === 'ded'}
                                            onChange={() => setTrfselect('ded')}
                                        />
                                        Deduct from Existing Amount
                                    </label>
                                    <label className="form-check-label">
                                        <input
                                            type="radio"
                                            className="form-check-input me-2"
                                            checked={trfselect === 'nml'}
                                            onChange={() => setTrfselect('nml')}
                                        />
                                        Fixed Amount
                                    </label>
                                </div>
                            </div>
                        </div>

                        <div className="col-md-6">
                            <div className="mb-3">
                                <label className="form-label" htmlFor="systyp">Transaction Type *</label>
                                <Select id="systyp" value={systyp} onChange={(e) => setSystyp(e.target.value)}>
                                    <option value="">-- Select Transaction Type --</option>
                                    {(options?.trnTypes ?? []).map((t) => (
                                        <option key={t.sysrno} value={t.sysrno}>
                                            {t.sysrno} - {t.sysdes}
                                        </option>
                                    ))}
                                </Select>
                            </div>
                            <div>
                                <label className="form-label" htmlFor="sysamt">Amount *</label>
                                <input
                                    id="sysamt"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    className="form-control text-end"
                                    value={sysamt}
                                    onChange={(e) => setSysamt(e.target.value)}
                                />
                            </div>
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
