import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { request, can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

type OptionsData = {
    locations: Array<{ locsno: number; locnam: string | null }>;
    period: string | null;
    defaultYear: string;
    defaultMon: string;
};

type GridRow = {
    depsno: number;
    depdes: string;
    incworkdays: number | null;
};

const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    if (body) {
        return request<T>('/p_incworkday' + path, {
            method,
            body: JSON.stringify(body),
        });
    } else {
        return request<T>('/p_incworkday' + path, {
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

//------------------------ Department Wise Attendance Incentive Workingdays (p_incworkday) page
export default function PIncworkday() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [loadingGrid, setLoadingGrid] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    // Filter fields matching PHP variables
    const [incworyear, setIncworyear] = useState('');
    const [incwormon, setIncwormon] = useState('');
    const [lonlocsno, setLonlocsno] = useState('');

    // Grid state
    const [displayedKey, setDisplayedKey] = useState<{
        year: number;
        mon: string;
        loc: number;
    } | null>(null);
    const [rows, setRows] = useState<GridRow[] | null>(null);
    const [daysMap, setDaysMap] = useState<Record<number, string>>({});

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
                setIncworyear(data.defaultYear);
                setIncwormon(data.defaultMon);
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

    function hideGrid(): void {
        setRows(null);
        setDisplayedKey(null);
        setDaysMap({});
    }

    function valkey(): boolean {
        const yearTrim = incworyear.trim();
        if (yearTrim === '' || !/^\d+$/.test(yearTrim)) {
            setError('Year is required and must be numeric');
            return false;
        }
        const yearNum = Number(yearTrim);
        if (yearNum < 2012 || yearNum > 2100) {
            setError('Year must be between 2012 and 2100');
            return false;
        }

        const monTrim = incwormon.trim();
        if (monTrim === '' || !/^\d+$/.test(monTrim)) {
            setError('Month is required and must be numeric');
            return false;
        }
        const monNum = Number(monTrim);
        if (monNum < 1 || monNum > 12) {
            setError('Month must be between 1 and 12');
            return false;
        }

        if (!lonlocsno) {
            setError('Please select a Location');
            return false;
        }

        return true;
    }

    async function handleDisplay(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');
        setNotice('');

        if (!valkey()) {
            return;
        }

        setLoadingGrid(true);
        try {
            const params = new URLSearchParams();
            params.set('incworyear', incworyear.trim());
            params.set('incwormon', incwormon.trim());
            params.set('lonlocsno', lonlocsno);

            const data = await call<{
                incworyear: number;
                incwormon: string;
                lonlocsno: number;
                rows: GridRow[];
            }>(`/display?${params.toString()}`);

            if (!alive()) {
                return;
            }

            const initial: Record<number, string> = {};
            for (let i = 0; i < data.rows.length; i++) {
                const r = data.rows[i];
                if (r.incworkdays !== null && r.incworkdays !== undefined) {
                    initial[r.depsno] = String(r.incworkdays);
                } else {
                    initial[r.depsno] = '';
                }
            }

            setDisplayedKey({
                year: data.incworyear,
                mon: data.incwormon,
                loc: data.lonlocsno,
            });
            setRows(data.rows);
            setDaysMap(initial);

            setTimeout(() => {
                if (inputRefs.current[0]) {
                    inputRefs.current[0].focus();
                }
            }, 0);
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

    function handleDaysKeyDown(index: number, e: KeyboardEvent<HTMLInputElement>): void {
        if (e.key !== 'Enter') {
            return;
        }
        e.preventDefault();
        if (rows && index + 1 < rows.length) {
            const nextInput = inputRefs.current[index + 1];
            if (nextInput) {
                nextInput.focus();
            }
        } else {
            if (saveBtnRef.current) {
                saveBtnRef.current.focus();
            }
        }
    }

    async function handleSave(): Promise<void> {
        if (!rows || !displayedKey) {
            return;
        }
        setError('');
        setNotice('');

        for (let i = 0; i < rows.length; i++) {
            const r = rows[i];
            const raw = (daysMap[r.depsno] ?? '').trim();
            if (raw === '') {
                continue;
            }
            const num = Number(raw);
            if (!Number.isFinite(num) || num < 0 || num > 31) {
                setError(`Invalid working days for ${r.depdes}`);
                return;
            }
        }

        setSaving(true);
        try {
            const payloadRows: Array<{ depsno: number; incworkdays: string }> = [];
            for (let i = 0; i < rows.length; i++) {
                const r = rows[i];
                payloadRows.push({
                    depsno: r.depsno,
                    incworkdays: daysMap[r.depsno] ?? '',
                });
            }

            const res = await call<{ count: number; message: string }>('/save', 'POST', {
                incworyear: displayedKey.year,
                incwormon: displayedKey.mon,
                lonlocsno: displayedKey.loc,
                rows: payloadRows,
            });

            if (!alive()) {
                return;
            }

            setNotice(res.message);
            hideGrid();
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
        setError('');
        setNotice('');
        setLonlocsno('');
        hideGrid();
        if (options) {
            setIncworyear(options.defaultYear);
            setIncwormon(options.defaultMon);
        }
    }

    if (loadingOptions) {
        return <Loading />;
    }

    let canSave = false;
    if (can('p_incworkday', 'add') || can('p_incworkday', 'amend')) {
        canSave = true;
    }

    let periodLabel = '';
    if (options && options.period) {
        periodLabel = formatPeriod(options.period);
    }

    let titleText = 'Department Wise Attendance Incentive Workingdays';
    if (periodLabel !== '') {
        titleText = `Department Wise Attendance Incentive Workingdays - ${periodLabel}`;
    }

    const locList: Array<{ locsno: number; locnam: string | null }> = [];
    if (options && options.locations) {
        for (let i = 0; i < options.locations.length; i++) {
            locList.push(options.locations[i]);
        }
    }

    let displayBtnLabel = 'DISPLAY';
    if (loadingGrid) {
        displayBtnLabel = 'Loading...';
    }

    let saveBtnLabel = 'SAVE';
    if (saving) {
        saveBtnLabel = 'Saving...';
    }

    let errorAlert = null;
    if (error !== '') {
        errorAlert = <AlertBox message={error} />;
    }

    let noticeAlert = null;
    if (notice !== '') {
        noticeAlert = <div className="alert alert-success py-2">{notice}</div>;
    }

    let gridSection = null;
    if (rows !== null) {
        let tableBody = null;
        if (rows.length === 0) {
            tableBody = (
                <tr>
                    <td colSpan={3} className="text-center text-muted py-4">
                        No departments found
                    </td>
                </tr>
            );
        } else {
            tableBody = rows.map((r, idx) => (
                <tr key={r.depsno}>
                    <td className="text-end text-muted">{idx + 1}.</td>
                    <td>{r.depdes}</td>
                    <td className="text-end">
                        <input
                            ref={(el) => {
                                inputRefs.current[idx] = el;
                            }}
                            type="number"
                            step="0.5"
                            min="0"
                            max="31"
                            className="form-control form-control-sm text-end"
                            value={daysMap[r.depsno] ?? ''}
                            onChange={(e) => {
                                const val = e.target.value;
                                setDaysMap((prev) => ({ ...prev, [r.depsno]: val }));
                            }}
                            onKeyDown={(e) => handleDaysKeyDown(idx, e)}
                            readOnly={!canSave}
                        />
                    </td>
                </tr>
            ));
        }

        let saveFooter = null;
        if (canSave && rows.length > 0) {
            saveFooter = (
                <div className="card-body-pad d-flex justify-content-end border-top">
                    <button
                        ref={saveBtnRef}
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

        gridSection = (
            <div className="card-soft">
                <div className="card-head">
                    <i className="bi bi-calendar2-week me-1"></i>
                    Department Working Days ({rows.length})
                </div>
                <div className="table-responsive">
                    <table className="table table-sm table-hover align-middle mb-0">
                        <thead>
                            <tr>
                                <th style={{ width: '56px' }} className="text-end">#</th>
                                <th>Department</th>
                                <th style={{ width: '160px' }} className="text-end">Days</th>
                            </tr>
                        </thead>
                        <tbody>{tableBody}</tbody>
                    </table>
                </div>
                {saveFooter}
            </div>
        );
    }

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">{titleText}</h4>
                    <div className="text-muted small">
                        Manage department-wise attendance incentive working days (a_incwormast)
                    </div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {errorAlert}
            {noticeAlert}

            <form className="card-soft mb-4" onSubmit={(e) => void handleDisplay(e)}>
                <div className="card-head">
                    <i className="bi bi-sliders"></i> Period & Location Selection
                </div>
                <div className="card-body-pad">
                    <div className="row g-3 align-items-end">
                        <div className="col-md-3">
                            <label className="form-label" htmlFor="incworyear">
                                Year *
                            </label>
                            <input
                                id="incworyear"
                                type="text"
                                maxLength={4}
                                className="form-control"
                                value={incworyear}
                                onChange={(e) => {
                                    setIncworyear(e.target.value);
                                    hideGrid();
                                }}
                            />
                        </div>

                        <div className="col-md-3">
                            <label className="form-label" htmlFor="incwormon">
                                Month *
                            </label>
                            <input
                                id="incwormon"
                                type="text"
                                maxLength={2}
                                className="form-control"
                                value={incwormon}
                                onChange={(e) => {
                                    setIncwormon(e.target.value);
                                    hideGrid();
                                }}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label" htmlFor="lonlocsno">
                                Loc *
                            </label>
                            <Select
                                id="lonlocsno"
                                value={lonlocsno}
                                onChange={(e) => {
                                    setLonlocsno(e.target.value);
                                    hideGrid();
                                }}
                            >
                                <option value="">-- Select Location --</option>
                                {locList.map((l) => (
                                    <option key={l.locsno} value={l.locsno}>
                                        {l.locnam}
                                    </option>
                                ))}
                            </Select>
                        </div>

                        <div className="col-md-2 d-flex justify-content-md-end">
                            <button type="submit" className="btn btn-primary" disabled={loadingGrid || saving}>
                                <i className="bi bi-search me-1"></i>
                                {displayBtnLabel}
                            </button>
                        </div>
                    </div>
                </div>
            </form>

            {gridSection}
        </div>
    );
}
