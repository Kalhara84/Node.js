import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { request } from './auth.ts';
import { can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading, confirmModal } from './ui.tsx';
import Select from './Select.tsx';
import DateInput from './DateInput.tsx';
import { useAlive } from './App.tsx';

//------------------------ Attendance correction data types
type EmployeeOption = {
    empsno: number;
    empeno: number;
    empmapcode: number;
    empnam: string;
    empinital: string;
    empepfno: number | null;
};

type OptionsData = {
    dates: string[];
    employees: EmployeeOption[];
};

type PunchPair = {
    attmacsno: string;
    inHH: string;
    inMM: string;
    outHH: string;
    outMM: string;
};

type DisplayData = {
    attddt: string;
    empmapcode: number;
    employee: {
        empsno: number;
        empeno: number;
        empmapcode: number;
        name: string;
    } | null;
    oldAttsnos: number[];
    pairs: PunchPair[];
    defaultMacNo: string;
};

type EntryRow = {
    attmacsno: string;
    attinhh: string;
    attinmm: string;
    attouthh: string;
    attoutmm: string;
};

//------------------------ Correct Capture In/Out API helper
const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    return request<T>('/a_correctatt' + path, {
        method,
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
};

//------------------------ Build blank correction entry rows
function makeEmptyEntries(macNo: string): EntryRow[] {
    return [0, 1, 2].map(() => ({
        attmacsno: macNo,
        attinhh: '',
        attinmm: '',
        attouthh: '',
        attoutmm: '',
    }));
}

//------------------------ Correct Capture In/Out (a_correctatt) page
// Render Correct Capture In/Out (a_correctatt) page
export default function ACorrectatt() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [loadingData, setLoadingData] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    // Filter state
    const [attddt, setAttddt] = useState('');
    const [empmapcode, setEmpmapcode] = useState('');

    // Displayed punch data & 3 correction entry rows
    const [displayData, setDisplayData] = useState<DisplayData | null>(null);
    const [entries, setEntries] = useState<EntryRow[]>(makeEmptyEntries(''));

    //------------------------ Load initial filter options
    useEffect(() => {
        void (async () => {
            try {
                const data = await call<OptionsData>('/options');
                if (!alive()) {
                    return;
                }
                setOptions(data);
                if (data.dates.length > 0) {
                    setAttddt(data.dates[0]);
                }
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

    //------------------------ Handle attendance lookup submit
    async function handleCheck(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');
        setNotice('');

        if (!attddt.trim()) {
            setError('Please select a Date');
            return;
        }
        if (!empmapcode.trim()) {
            setError('Please select an Emp MapCode');
            return;
        }

        setLoadingData(true);
        try {
            //------------------------ Fetch employee punch display data
            const data = await call<DisplayData>(
                `/display?attddt=${encodeURIComponent(attddt)}&empmapcode=${encodeURIComponent(empmapcode)}`
            );
            if (!alive()) {
                return;
            }
            setDisplayData(data);
            setEntries(makeEmptyEntries(data.defaultMacNo || '1'));
        } catch (err) {
            if (!alive()) {
                return;
            }
            setError(errMsg(err));
        } finally {
            if (alive()) {
                setLoadingData(false);
            }
        }
    }

    //------------------------ Update correction row field value
    function updateEntry(index: number, field: keyof EntryRow, value: string): void {
        const digitsOnly = value.replace(/\D/g, '');
        setEntries((prev) => {
            const next = [...prev];
            next[index] = { ...next[index], [field]: digitsOnly };
            return next;
        });
    }

    //------------------------ Handle attendance correction save
    async function handleSave(): Promise<void> {
        if (!displayData || !displayData.employee) {
            return;
        }
        setError('');
        setNotice('');

        const first = entries[0];
        if (!first.attmacsno || !first.attinhh || !first.attinmm || !first.attouthh || !first.attoutmm) {
            setError('Please complete Mac No, In HH/MM, and Out HH/MM on the first correction row.');
            return;
        }

        const ok = await confirmModal({
            title: 'Save Attendance Correction',
            message: 'SAVE RECORD ..?',
            confirmText: 'Save',
        });
        if (!ok) {
            return;
        }

        setSaving(true);
        try {
            //------------------------ Save corrected punch entries
            const res = await call<{ inserted: number; message: string }>('/save', 'POST', {
                attddt: displayData.attddt,
                empmapcode: displayData.empmapcode,
                oldAttsnos: displayData.oldAttsnos,
                entries,
            });
            if (!alive()) {
                return;
            }
            setNotice(`Date: ${displayData.attddt} — ${res.message}`);
            //------------------------ Reload refreshed punch display data
            const refreshed = await call<DisplayData>(
                `/display?attddt=${encodeURIComponent(displayData.attddt)}&empmapcode=${encodeURIComponent(String(displayData.empmapcode))}`
            );
            if (!alive()) {
                return;
            }
            setDisplayData(refreshed);
            setEntries(makeEmptyEntries(refreshed.defaultMacNo || '1'));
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

    //------------------------ Handle page filter and state reset
    function handleReload(): void {
        setAttddt(options?.dates[0] ?? '');
        setEmpmapcode('');
        setDisplayData(null);
        setEntries(makeEmptyEntries(''));
        setError('');
        setNotice('');
    }

    const canSave = can('a_correctatt', 'amend') || can('a_correctatt', 'add');

    if (loadingOptions) {
        return <Loading />;
    }

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">Correct Capture In/Out</h4>
                    <div className="text-muted small">View and replace raw attendance punches (a_atttran)</div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {error ? <AlertBox message={error} /> : null}
            {notice ? <div className="alert alert-success py-2">{notice}</div> : null}

            <form className="card-soft mb-4" onSubmit={(e) => void handleCheck(e)}>
                <div className="card-head">
                    <i className="bi bi-clock-history"></i> Search Attendance
                </div>
                <div className="card-body-pad">
                    <div className="row g-3 align-items-end">
                        <div className="col-md-4 col-lg-3">
                            <label className="form-label" htmlFor="attddt">Date *</label>
                            <DateInput
                                id="attddt"
                                value={attddt}
                                onChange={(e) => {
                                    setAttddt(e.target.value);
                                    setDisplayData(null);
                                }}
                            />
                        </div>
                        <div className="col-md-5 col-lg-6">
                            <label className="form-label" htmlFor="empmapcode">Emp MapCode *</label>
                            <Select
                                id="empmapcode"
                                value={empmapcode}
                                onChange={(e) => {
                                    setEmpmapcode(e.target.value);
                                    setDisplayData(null);
                                }}
                            >
                                <option value="">-- Select Emp MapCode --</option>
                                {(options?.employees ?? []).map((emp) => (
                                    <option key={emp.empsno} value={String(emp.empmapcode)}>
                                        {emp.empmapcode} - {emp.empnam} - {emp.empepfno ?? emp.empeno}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div className="col-md-3 d-flex justify-content-md-end">
                            <button type="submit" className="btn btn-primary" disabled={loadingData || saving}>
                                <i className="bi bi-search me-1"></i>
                                {loadingData ? 'Checking...' : 'CHECK'}
                            </button>
                        </div>
                    </div>
                </div>
            </form>

            {displayData ? (
                !displayData.employee ? (
                    <div className="card-soft">
                        <div className="card-body-pad text-center text-muted py-4">
                            No active employee found for MapCode {displayData.empmapcode}.
                        </div>
                    </div>
                ) : (
                    <div className="card-soft">
                        <div className="card-head d-flex flex-wrap justify-content-between align-items-center gap-2">
                            <span>
                                <i className="bi bi-person-badge me-1"></i>
                                {displayData.employee.empmapcode} — {displayData.employee.name}
                            </span>
                            <span className="small text-muted">
                                Date: {displayData.attddt} ({displayData.pairs.length} punch pair{displayData.pairs.length === 1 ? '' : 's'})
                            </span>
                        </div>
                        <div className="table-responsive">
                            <table className="table table-sm align-middle mb-0">
                                <thead>
                                    <tr>
                                        <th style={{ width: '48px' }} className="text-end">#</th>
                                        <th>MapCode</th>
                                        <th>Name</th>
                                        <th style={{ width: '96px' }} className="text-center">Mac No</th>
                                        <th style={{ width: '190px' }} className="text-center">Act In (HH : MM)</th>
                                        <th style={{ width: '190px' }} className="text-center">Act Out (HH : MM)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {displayData.pairs.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="text-center text-muted py-3">
                                                No existing punches for this date. Enter new In/Out times below.
                                            </td>
                                        </tr>
                                    ) : (
                                        displayData.pairs.map((p, idx) => (
                                            <tr key={idx} className={idx > 0 ? 'table-info' : undefined}>
                                                <td className="text-end text-muted">{idx + 1}.</td>
                                                <td>{displayData.employee?.empmapcode}</td>
                                                <td>{displayData.employee?.name}</td>
                                                <td className="text-center">{p.attmacsno}</td>
                                                <td className="text-center font-monospace">
                                                    {p.inHH || '--'}:{p.inMM || '--'}
                                                </td>
                                                <td className="text-center font-monospace">
                                                    {p.outHH || '--'}:{p.outMM || '--'}
                                                </td>
                                            </tr>
                                        ))
                                    )}

                                    {canSave ? (
                                        <>
                                            <tr className="table-light">
                                                <td colSpan={6} className="fw-semibold small text-muted py-2">
                                                    New / Corrected In-Out Entries (replaces existing punches above on Save)
                                                </td>
                                            </tr>
                                            {entries.map((entry, idx) => (
                                                <tr key={`entry-${idx}`}>
                                                    <td className="text-end text-muted">{idx + 1}</td>
                                                    <td colSpan={2} className="small text-muted">
                                                        {idx === 0 ? 'Primary Shift *' : `Additional Shift ${idx + 1} (optional)`}
                                                    </td>
                                                    <td>
                                                        <input
                                                            type="text"
                                                            inputMode="numeric"
                                                            maxLength={2}
                                                            className="form-control form-control-sm text-center"
                                                            value={entry.attmacsno}
                                                            onChange={(e) => updateEntry(idx, 'attmacsno', e.target.value)}
                                                        />
                                                    </td>
                                                    <td>
                                                        <div className="d-flex align-items-center justify-content-center gap-1">
                                                            <input
                                                                type="text"
                                                                inputMode="numeric"
                                                                maxLength={2}
                                                                placeholder="HH"
                                                                className="form-control form-control-sm text-end"
                                                                style={{ width: '58px' }}
                                                                value={entry.attinhh}
                                                                onChange={(e) => updateEntry(idx, 'attinhh', e.target.value)}
                                                            />
                                                            <span>:</span>
                                                            <input
                                                                type="text"
                                                                inputMode="numeric"
                                                                maxLength={2}
                                                                placeholder="MM"
                                                                className="form-control form-control-sm text-end"
                                                                style={{ width: '58px' }}
                                                                value={entry.attinmm}
                                                                onChange={(e) => updateEntry(idx, 'attinmm', e.target.value)}
                                                            />
                                                        </div>
                                                    </td>
                                                    <td>
                                                        <div className="d-flex align-items-center justify-content-center gap-1">
                                                            <input
                                                                type="text"
                                                                inputMode="numeric"
                                                                maxLength={2}
                                                                placeholder="HH"
                                                                className="form-control form-control-sm text-end"
                                                                style={{ width: '58px' }}
                                                                value={entry.attouthh}
                                                                onChange={(e) => updateEntry(idx, 'attouthh', e.target.value)}
                                                            />
                                                            <span>:</span>
                                                            <input
                                                                type="text"
                                                                inputMode="numeric"
                                                                maxLength={2}
                                                                placeholder="MM"
                                                                className="form-control form-control-sm text-end"
                                                                style={{ width: '58px' }}
                                                                value={entry.attoutmm}
                                                                onChange={(e) => updateEntry(idx, 'attoutmm', e.target.value)}
                                                            />
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </>
                                    ) : null}
                                </tbody>
                            </table>
                        </div>
                        {canSave ? (
                            <div className="card-body-pad d-flex justify-content-end border-top">
                                <button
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
                )
            ) : null}
        </div>
    );
}
