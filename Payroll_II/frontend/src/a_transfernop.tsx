import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { request, can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

type OptionsData = {
    locations: Array<{ locsno: number; locnam: string | null }>;
    departments: Array<{ depsno: number; depdes: string | null }>;
    sections: Array<{ syssno: number; sysdes: string }>;
    areas: Array<{ syssno: number; sysdes: string }>;
    period: string | null;
};

type NopayRow = {
    empsno: number;
    empepfno: number | null;
    empnam: string;
    locnam: string | null;
    depdes: string | null;
    leavenp: number;
};

const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    if (body) {
        return request<T>('/a_transfernop' + path, {
            method,
            body: JSON.stringify(body),
        });
    } else {
        return request<T>('/a_transfernop' + path, {
            method,
        });
    }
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

//------------------------ Transfer Nopay Days Payroll (a_transfernop) page
export default function ATransfernop() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [checking, setChecking] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    // Filter states matching PHP variables
    const [locselect, setLocselect] = useState<'all' | 'select'>('all');
    const [lonlocsno, setLonlocsno] = useState('');
    const [depselect, setDepselect] = useState<'all' | 'select'>('all');
    const [depsno, setDepsno] = useState('');
    const [secselect, setSecselect] = useState<'all' | 'select'>('all');
    const [secsno, setSecsno] = useState('');
    const [areselect, setAreselect] = useState<'all' | 'select'>('all');
    const [aresno, setAresno] = useState('');

    // Checked table rows
    const [rows, setRows] = useState<NopayRow[] | null>(null);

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

    function validateFilters(): boolean {
        if (locselect === 'select' && !lonlocsno) {
            setError('Please select a Location');
            return false;
        }
        if (depselect === 'select' && !depsno) {
            setError('Please select a Department');
            return false;
        }
        if (secselect === 'select' && !secsno) {
            setError('Please select a Section');
            return false;
        }
        if (areselect === 'select' && !aresno) {
            setError('Please select an Area');
            return false;
        }
        return true;
    }

    async function handleCheck(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');
        setNotice('');

        if (!validateFilters()) {
            return;
        }

        setChecking(true);
        try {
            const params = new URLSearchParams();
            if (locselect === 'select' && lonlocsno) {
                params.set('lonlocsno', lonlocsno);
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

            const qs = params.toString();
            let path = '/check';
            if (qs !== '') {
                path = `/check?${qs}`;
            }

            const res = await call<{ rows: NopayRow[] }>(path);
            if (!alive()) {
                return;
            }
            setRows(res.rows);
            if (res.rows.length === 0) {
                setError('Records Not Found');
            }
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

    async function handleSave(): Promise<void> {
        setError('');
        setNotice('');

        if (!validateFilters()) {
            return;
        }

        setSaving(true);
        try {
            const payload = {
                lonlocsno: locselect === 'select' ? lonlocsno : '',
                depsno: depselect === 'select' ? depsno : '',
                secsno: secselect === 'select' ? secsno : '',
                aresno: areselect === 'select' ? aresno : '',
            };

            const res = await call<{ count: number; message: string }>('/save', 'POST', payload);
            if (!alive()) {
                return;
            }
            setNotice(`${res.message} (${res.count} employee(s))`);
            setRows(null);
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

    function handleReload(): void {
        setLocselect('all');
        setLonlocsno('');
        setDepselect('all');
        setDepsno('');
        setSecselect('all');
        setSecsno('');
        setAreselect('all');
        setAresno('');
        setRows(null);
        setError('');
        setNotice('');
    }

    let canSave = false;
    if (can('a_transfernop', 'add') || can('a_transfernop', 'amend')) {
        canSave = true;
    }

    let periodLabel = '';
    if (options && options.period) {
        periodLabel = formatPeriod(options.period);
    }

    if (loadingOptions) {
        return <Loading />;
    }

    let titleText = 'Transfer Nopay Days Payroll';
    if (periodLabel !== '') {
        titleText = `Transfer Nopay Days Payroll ${periodLabel}`;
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
                <option value="">-- Select Location --</option>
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

    let checkBtnLabel = 'CHECK';
    if (checking) {
        checkBtnLabel = 'Checking...';
    }

    let saveBtnLabel = 'SAVE';
    if (saving) {
        saveBtnLabel = 'Saving...';
    }

    let resultsSection = null;
    if (rows !== null && rows.length > 0) {
        let saveFooter = null;
        if (canSave) {
            saveFooter = (
                <div className="card-body-pad d-flex justify-content-end border-top">
                    <button
                        type="button"
                        className="btn btn-primary"
                        disabled={saving}
                        onClick={() => void handleSave()}
                    >
                        <i className="bi bi-save me-1"></i>
                        {saveBtnLabel}
                    </button>
                </div>
            );
        }

        resultsSection = (
            <div className="card-soft">
                <div className="card-head d-flex justify-content-between align-items-center">
                    <span>
                        <i className="bi bi-calendar-x me-1"></i>
                        Pending Nopay Days ({rows.length})
                    </span>
                </div>
                <div className="table-responsive">
                    <table className="table table-sm table-hover align-middle mb-0">
                        <thead>
                            <tr>
                                <th style={{ width: '56px' }} className="text-end">#</th>
                                <th>EPF#</th>
                                <th>Employee</th>
                                <th>Loc</th>
                                <th>Dep</th>
                                <th className="text-end">Days</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r, idx) => (
                                <tr key={r.empsno}>
                                    <td className="text-end text-muted">{idx + 1}.</td>
                                    <td>{r.empepfno}</td>
                                    <td>{r.empnam}</td>
                                    <td>{r.locnam}</td>
                                    <td>{r.depdes}</td>
                                    <td className="text-end fw-semibold">{r.leavenp}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {saveFooter}
            </div>
        );
    }

    let errorAlert = null;
    if (error !== '') {
        errorAlert = <AlertBox message={error} />;
    }

    let noticeAlert = null;
    if (notice !== '') {
        noticeAlert = <div className="alert alert-success py-2">{notice}</div>;
    }

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">{titleText}</h4>
                    <div className="text-muted small">
                        Transfer approved no-pay leave days from attendance (a_levtran) to payroll (p_trnmast)
                    </div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {errorAlert}
            {noticeAlert}

            <form className="card-soft mb-4" onSubmit={(e) => void handleCheck(e)}>
                <div className="card-head">
                    <i className="bi bi-sliders"></i> Filter Options
                </div>
                <div className="card-body-pad">
                    <div className="row g-3 mb-3">
                        <div className="col-md-6 col-lg-3">
                            <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <span className="form-label mb-0">Loc</span>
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
                        <button type="submit" className="btn btn-primary" disabled={checking || saving}>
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
