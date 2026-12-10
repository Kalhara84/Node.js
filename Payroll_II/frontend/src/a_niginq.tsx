import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { request } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import DateInput from './DateInput.tsx';
import { useAlive } from './App.tsx';

type AreaOption = {
    syssno: number;
    sysdes: string;
};

type EmployeeOption = {
    empsno: number;
    empeno: number;
    empmapcode: number;
    empnam: string;
};

type OptionsData = {
    areas: AreaOption[];
    employees: EmployeeOption[];
    defaultFrddt: string;
    defaultToddt: string;
};

type NightRow = {
    nigsno: number;
    nigempsno: number;
    empeno: number;
    empepfno: number | null;
    empmapcode: number;
    nigddt: string;
    nigcoun: number;
    nigtrfpay: string;
};

const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    if (body) {
        return request<T>('/a_niginq' + path, {
            method,
            body: JSON.stringify(body),
        });
    } else {
        return request<T>('/a_niginq' + path, {
            method,
        });
    }
};

//------------------------ Inquire Night Data (a_niginq) page
export default function ANiginq() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState('');

    // Filter states matching PHP variables
    const [frddt, setFrddt] = useState('');
    const [toddt, setToddt] = useState('');
    const [areselect, setAreselect] = useState<'all' | 'select'>('all');
    const [aresno, setAresno] = useState('');
    const [empsno, setEmpsno] = useState('');

    const [rows, setRows] = useState<NightRow[] | null>(null);

    useEffect(() => {
        void (async () => {
            try {
                const data = await call<OptionsData>('/options');
                if (!alive()) {
                    return;
                }
                setOptions(data);
                setFrddt(data.defaultFrddt);
                setToddt(data.defaultToddt);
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

    async function handleCheck(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');

        if (!frddt) {
            setError('Please select From Date');
            return;
        }

        if (!toddt) {
            setError('Please select To Date');
            return;
        }

        if (frddt > toddt) {
            setError('Date.. invalid range ..!');
            return;
        }

        if (areselect === 'select' && !aresno) {
            setError('Please select Area');
            return;
        }

        setChecking(true);
        try {
            const params = new URLSearchParams();
            params.set('frddt', frddt);
            params.set('toddt', toddt);

            if (areselect === 'select' && aresno) {
                params.set('aresno', aresno);
            }
            if (empsno) {
                params.set('empsno', empsno);
            }

            const res = await call<{ rows: NightRow[] }>(`/check?${params.toString()}`);
            if (!alive()) {
                return;
            }
            setRows(res.rows);
        } catch (err) {
            if (!alive()) {
                return;
            }
            setError(errMsg(err));
        } finally {
            if (alive()) {
                setChecking(false);
            }
        }
    }

    function handleReload(): void {
        setError('');
        setRows(null);
        setAreselect('all');
        setAresno('');
        setEmpsno('');
        if (options) {
            setFrddt(options.defaultFrddt);
            setToddt(options.defaultToddt);
        }
    }

    if (loadingOptions) {
        return <Loading />;
    }

    let areaDropdownContent = <div className="small text-muted pt-1">All areas included</div>;
    if (areselect === 'select') {
        const areaList: AreaOption[] = [];
        if (options && options.areas) {
            for (let i = 0; i < options.areas.length; i++) {
                areaList.push(options.areas[i]);
            }
        }
        areaDropdownContent = (
            <Select
                id="aresno"
                value={aresno}
                onChange={(e) => {
                    setAresno(e.target.value);
                    setRows(null);
                }}
            >
                <option value="">-- Select Area --</option>
                {areaList.map((a) => (
                    <option key={a.syssno} value={a.syssno}>
                        {a.sysdes}
                    </option>
                ))}
            </Select>
        );
    }

    const empList: EmployeeOption[] = [];
    if (options && options.employees) {
        for (let i = 0; i < options.employees.length; i++) {
            empList.push(options.employees[i]);
        }
    }

    let checkBtnLabel = 'CHECK';
    if (checking) {
        checkBtnLabel = 'Checking...';
    }

    let errorAlert = null;
    if (error !== '') {
        errorAlert = <AlertBox message={error} />;
    }

    let resultsSection = null;
    if (rows !== null) {
        let tableBody = null;
        if (rows.length === 0) {
            tableBody = (
                <tr>
                    <td colSpan={7} className="text-center text-muted py-4">
                        No night records found
                    </td>
                </tr>
            );
        } else {
            tableBody = rows.map((r) => (
                <tr key={r.nigsno}>
                    <td>{r.empepfno}</td>
                    <td>{r.empeno}</td>
                    <td>{r.empmapcode}</td>
                    <td>{r.nigddt}</td>
                    <td className="text-end">{r.nigcoun}</td>
                    <td>{r.nigtrfpay}</td>
                    <td className="text-end">{r.nigsno}</td>
                </tr>
            ));
        }

        resultsSection = (
            <div className="card-soft">
                <div className="card-head d-flex justify-content-between align-items-center">
                    <span>
                        <i className="bi bi-moon-stars me-1"></i>
                        Night Records ({rows.length})
                    </span>
                </div>
                <div className="table-responsive" style={{ maxHeight: '520px', overflowY: 'auto' }}>
                    <table className="table table-sm table-hover align-middle mb-0">
                        <thead className="sticky-top bg-white">
                            <tr>
                                <th>EmpEpfno</th>
                                <th>empeno</th>
                                <th>empmapcode</th>
                                <th>Date</th>
                                <th className="text-end">Count</th>
                                <th>NigTrfpay</th>
                                <th className="text-end">Nigsno</th>
                            </tr>
                        </thead>
                        <tbody>{tableBody}</tbody>
                    </table>
                </div>
            </div>
        );
    }

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">Inquire Night Data</h4>
                    <div className="text-muted small">View night shift attendance records (a_nigtran)</div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {errorAlert}

            <form className="card-soft mb-4" onSubmit={(e) => void handleCheck(e)}>
                <div className="card-head">
                    <i className="bi bi-sliders"></i> Filter Criteria
                </div>
                <div className="card-body-pad">
                    <div className="row g-3 align-items-end">
                        <div className="col-md-3">
                            <label className="form-label" htmlFor="frddt">
                                From Date *
                            </label>
                            <DateInput
                                id="frddt"
                                value={frddt}
                                onChange={(e) => {
                                    setFrddt(e.target.value);
                                    setRows(null);
                                }}
                            />
                        </div>

                        <div className="col-md-3">
                            <label className="form-label" htmlFor="toddt">
                                To Date *
                            </label>
                            <DateInput
                                id="toddt"
                                value={toddt}
                                onChange={(e) => {
                                    setToddt(e.target.value);
                                    setRows(null);
                                }}
                            />
                        </div>

                        <div className="col-md-3">
                            <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <span className="form-label mb-0">Area</span>
                                    <div className="d-flex gap-2 small">
                                        <label className="form-check-label">
                                            <input
                                                type="radio"
                                                className="form-check-input me-1"
                                                checked={areselect === 'all'}
                                                onChange={() => {
                                                    setAreselect('all');
                                                    setAresno('');
                                                    setRows(null);
                                                }}
                                            />
                                            All
                                        </label>
                                        <label className="form-check-label">
                                            <input
                                                type="radio"
                                                className="form-check-input me-1"
                                                checked={areselect === 'select'}
                                                onChange={() => {
                                                    setAreselect('select');
                                                    setRows(null);
                                                }}
                                            />
                                            Select
                                        </label>
                                    </div>
                                </div>
                                {areaDropdownContent}
                            </div>
                        </div>

                        <div className="col-md-3">
                            <label className="form-label" htmlFor="empsno">
                                Employee (Blank For All)
                            </label>
                            <Select
                                id="empsno"
                                value={empsno}
                                onChange={(e) => {
                                    setEmpsno(e.target.value);
                                    setRows(null);
                                }}
                            >
                                <option value="">-- All Employees --</option>
                                {empList.map((emp) => (
                                    <option key={emp.empsno} value={String(emp.empsno)}>
                                        {emp.empeno}-{emp.empnam}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div className="d-flex justify-content-end mt-3">
                        <button type="submit" className="btn btn-primary" disabled={checking}>
                            <i className="bi bi-search me-1"></i>
                            {checkBtnLabel}
                        </button>
                    </div>
                </div>
            </form>

            {resultsSection}
        </div>
    );
}
