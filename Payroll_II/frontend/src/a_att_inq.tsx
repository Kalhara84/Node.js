import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { request } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import DateInput from './DateInput.tsx';
import { useAlive } from './App.tsx';

type EmployeeOption = {
    empeno: number;
    empepfno: number | null;
    empnam: string;
    locnam: string | null;
};

type OptionsData = {
    locations: Array<{ locsno: number; locnam: string | null }>;
    departments: Array<{ depsno: number; depdes: string | null }>;
    sections: Array<{ syssno: number; sysdes: string }>;
    areas: Array<{ syssno: number; sysdes: string }>;
    employees: EmployeeOption[];
    defaultFrddt: string;
    defaultToddt: string;
};

type AttendanceRow = {
    epfno: number | null;
    attcrdno: number;
    empnam: string;
    attddt: string;
    attmacsno: string;
    atttime: string;
    atttrfflg: string;
    attsno: number;
};

const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    if (body) {
        return request<T>('/a_att_inq' + path, {
            method,
            body: JSON.stringify(body),
        });
    } else {
        return request<T>('/a_att_inq' + path, {
            method,
        });
    }
};

//------------------------ Attendance Inquiry (a_att_inq) page
export default function AAttInq() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [checking, setChecking] = useState(false);
    const [error, setError] = useState('');

    // Filter states matching PHP variables
    const [frddt, setFrddt] = useState('');
    const [toddt, setToddt] = useState('');
    const [locselect, setLocselect] = useState<'all' | 'select'>('all');
    const [lonlocsno, setLonlocsno] = useState('');
    const [depselect, setDepselect] = useState<'all' | 'select'>('all');
    const [depsno, setDepsno] = useState('');
    const [secselect, setSecselect] = useState<'all' | 'select'>('all');
    const [secsno, setSecsno] = useState('');
    const [areselect, setAreselect] = useState<'all' | 'select'>('all');
    const [aresno, setAresno] = useState('');
    const [empeno, setEmpeno] = useState('');

    const [rows, setRows] = useState<AttendanceRow[] | null>(null);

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
            setError('Please select Fr Date');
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

        if (locselect === 'select' && !lonlocsno) {
            setError('Please select Com');
            return;
        }

        if (depselect === 'select' && !depsno) {
            setError('Please select Department');
            return;
        }

        if (secselect === 'select' && !secsno) {
            setError('Please select Section');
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

            if (locselect === 'select' && lonlocsno) {
                params.set('locsno', lonlocsno);
            }
            if (depselect === 'select' && depsno) {
                params.set('depsno', depsno);
            }
            if (secselect === 'select' && secsno) {
                params.set('secsno', secsno);
            }
            if (areselect === 'select' && aresno) {
                params.set('aresno', aresno);
            }
            if (empeno) {
                params.set('empeno', empeno);
            }

            const res = await call<{ rows: AttendanceRow[] }>(`/check?${params.toString()}`);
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
        setLocselect('all');
        setLonlocsno('');
        setDepselect('all');
        setDepsno('');
        setSecselect('all');
        setSecsno('');
        setAreselect('all');
        setAresno('');
        setEmpeno('');
        if (options) {
            setFrddt(options.defaultFrddt);
            setToddt(options.defaultToddt);
        }
    }

    if (loadingOptions) {
        return <Loading />;
    }

    let locDropdownContent = <div className="small text-muted pt-1">All locations included</div>;
    if (locselect === 'select') {
        const locItems: Array<{ locsno: number; locnam: string | null }> = [];
        if (options && options.locations) {
            for (let i = 0; i < options.locations.length; i++) {
                locItems.push(options.locations[i]);
            }
        }
        locDropdownContent = (
            <Select
                id="lonlocsno"
                value={lonlocsno}
                onChange={(e) => {
                    setLonlocsno(e.target.value);
                    setRows(null);
                }}
            >
                <option value="">-- Select Com --</option>
                {locItems.map((l) => (
                    <option key={l.locsno} value={l.locsno}>
                        {l.locnam}
                    </option>
                ))}
            </Select>
        );
    }

    let depDropdownContent = <div className="small text-muted pt-1">All departments included</div>;
    if (depselect === 'select') {
        const depItems: Array<{ depsno: number; depdes: string | null }> = [];
        if (options && options.departments) {
            for (let i = 0; i < options.departments.length; i++) {
                depItems.push(options.departments[i]);
            }
        }
        depDropdownContent = (
            <Select
                id="depsno"
                value={depsno}
                onChange={(e) => {
                    setDepsno(e.target.value);
                    setRows(null);
                }}
            >
                <option value="">-- Select Department --</option>
                {depItems.map((d) => (
                    <option key={d.depsno} value={d.depsno}>
                        {d.depdes}
                    </option>
                ))}
            </Select>
        );
    }

    let secDropdownContent = <div className="small text-muted pt-1">All sections included</div>;
    if (secselect === 'select') {
        const secItems: Array<{ syssno: number; sysdes: string }> = [];
        if (options && options.sections) {
            for (let i = 0; i < options.sections.length; i++) {
                secItems.push(options.sections[i]);
            }
        }
        secDropdownContent = (
            <Select
                id="secsno"
                value={secsno}
                onChange={(e) => {
                    setSecsno(e.target.value);
                    setRows(null);
                }}
            >
                <option value="">-- Select Section --</option>
                {secItems.map((s) => (
                    <option key={s.syssno} value={s.syssno}>
                        {s.sysdes}
                    </option>
                ))}
            </Select>
        );
    }

    let areDropdownContent = <div className="small text-muted pt-1">All areas included</div>;
    if (areselect === 'select') {
        const areItems: Array<{ syssno: number; sysdes: string }> = [];
        if (options && options.areas) {
            for (let i = 0; i < options.areas.length; i++) {
                areItems.push(options.areas[i]);
            }
        }
        areDropdownContent = (
            <Select
                id="aresno"
                value={aresno}
                onChange={(e) => {
                    setAresno(e.target.value);
                    setRows(null);
                }}
            >
                <option value="">-- Select Area --</option>
                {areItems.map((a) => (
                    <option key={a.syssno} value={a.syssno}>
                        {a.sysdes}
                    </option>
                ))}
            </Select>
        );
    }

    const empItems: EmployeeOption[] = [];
    if (options && options.employees) {
        for (let i = 0; i < options.employees.length; i++) {
            empItems.push(options.employees[i]);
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
                    <td colSpan={8} className="text-center text-muted py-4">
                        No attendance records found for the selected criteria
                    </td>
                </tr>
            );
        } else {
            tableBody = rows.map((r) => (
                <tr key={r.attsno}>
                    <td>{r.epfno}</td>
                    <td>{r.attcrdno}</td>
                    <td>{r.empnam}</td>
                    <td>{r.attddt}</td>
                    <td>{r.attmacsno}</td>
                    <td>{r.atttime}</td>
                    <td>{r.atttrfflg}</td>
                    <td className="text-end">{r.attsno}</td>
                </tr>
            ));
        }

        resultsSection = (
            <div className="card-soft">
                <div className="card-head d-flex justify-content-between align-items-center">
                    <span>
                        <i className="bi bi-clock-history me-1"></i>
                        Attendance Records ({rows.length})
                    </span>
                </div>
                <div className="table-responsive" style={{ maxHeight: '540px', overflowY: 'auto' }}>
                    <table className="table table-sm table-hover align-middle mb-0">
                        <thead className="sticky-top bg-white">
                            <tr>
                                <th>EPF No</th>
                                <th>Crd No</th>
                                <th>Name</th>
                                <th>Date</th>
                                <th>Machine No</th>
                                <th>Time</th>
                                <th>Trf Flg</th>
                                <th className="text-end">sno</th>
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
                    <h4 className="mb-0 fw-semibold">Attendance Inquiry</h4>
                    <div className="text-muted small">
                        Inspect raw machine attendance punches (a_atttran) by date range and filters
                    </div>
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
                    <div className="row g-3 mb-3">
                        <div className="col-md-3">
                            <label className="form-label" htmlFor="frddt">
                                Fr Date *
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

                        <div className="col-md-6">
                            <label className="form-label" htmlFor="empeno">
                                Employee (Blank For All)
                            </label>
                            <Select
                                id="empeno"
                                value={empeno}
                                onChange={(e) => {
                                    setEmpeno(e.target.value);
                                    setRows(null);
                                }}
                            >
                                <option value="">-- All Employees --</option>
                                {empItems.map((emp) => {
                                    let locPart = '';
                                    if (emp.locnam) {
                                        locPart = ` - ${emp.locnam}`;
                                    }
                                    return (
                                        <option key={emp.empeno} value={String(emp.empeno)}>
                                            {emp.empeno} - {emp.empnam}
                                            {locPart}
                                        </option>
                                    );
                                })}
                            </Select>
                        </div>
                    </div>

                    <div className="row g-3 mb-3">
                        <div className="col-md-6 col-lg-3">
                            <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <span className="form-label mb-0">Com</span>
                                    <div className="d-flex gap-2 small">
                                        <label className="form-check-label">
                                            <input
                                                type="radio"
                                                className="form-check-input me-1"
                                                checked={locselect === 'all'}
                                                onChange={() => {
                                                    setLocselect('all');
                                                    setLonlocsno('');
                                                    setRows(null);
                                                }}
                                            />
                                            All
                                        </label>
                                        <label className="form-check-label">
                                            <input
                                                type="radio"
                                                className="form-check-input me-1"
                                                checked={locselect === 'select'}
                                                onChange={() => {
                                                    setLocselect('select');
                                                    setRows(null);
                                                }}
                                            />
                                            Select
                                        </label>
                                    </div>
                                </div>
                                {locDropdownContent}
                            </div>
                        </div>

                        <div className="col-md-6 col-lg-3">
                            <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <span className="form-label mb-0">Department</span>
                                    <div className="d-flex gap-2 small">
                                        <label className="form-check-label">
                                            <input
                                                type="radio"
                                                className="form-check-input me-1"
                                                checked={depselect === 'all'}
                                                onChange={() => {
                                                    setDepselect('all');
                                                    setDepsno('');
                                                    setRows(null);
                                                }}
                                            />
                                            All
                                        </label>
                                        <label className="form-check-label">
                                            <input
                                                type="radio"
                                                className="form-check-input me-1"
                                                checked={depselect === 'select'}
                                                onChange={() => {
                                                    setDepselect('select');
                                                    setRows(null);
                                                }}
                                            />
                                            Select
                                        </label>
                                    </div>
                                </div>
                                {depDropdownContent}
                            </div>
                        </div>

                        <div className="col-md-6 col-lg-3">
                            <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <span className="form-label mb-0">Section</span>
                                    <div className="d-flex gap-2 small">
                                        <label className="form-check-label">
                                            <input
                                                type="radio"
                                                className="form-check-input me-1"
                                                checked={secselect === 'all'}
                                                onChange={() => {
                                                    setSecselect('all');
                                                    setSecsno('');
                                                    setRows(null);
                                                }}
                                            />
                                            All
                                        </label>
                                        <label className="form-check-label">
                                            <input
                                                type="radio"
                                                className="form-check-input me-1"
                                                checked={secselect === 'select'}
                                                onChange={() => {
                                                    setSecselect('select');
                                                    setRows(null);
                                                }}
                                            />
                                            Select
                                        </label>
                                    </div>
                                </div>
                                {secDropdownContent}
                            </div>
                        </div>

                        <div className="col-md-6 col-lg-3">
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
                                {areDropdownContent}
                            </div>
                        </div>
                    </div>

                    <div className="d-flex justify-content-end">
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
