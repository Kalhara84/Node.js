import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { request, can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import { useAlive } from './App.tsx';

type OptionsData = {
    te_frddt: string | null;
    te_year: string;
    te_mon: string;
    defaultYear: string;
    defaultMon: string;
};

type RunResponse = {
    completed: boolean;
    count: number;
    nextPeriod: string | null;
    warnings: string[];
    message: string;
};

const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    if (body) {
        return request<T>('/p_menenter' + path, {
            method,
            body: JSON.stringify(body),
        });
    } else {
        return request<T>('/p_menenter' + path, {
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

//------------------------ Month End Programme (p_menenter) page
export default function PMenenter() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [warnings, setWarnings] = useState<string[]>([]);

    // Form fields matching PHP variables
    const [hstyer, setHstyer] = useState('');
    const [hstmon, setHstmon] = useState('');

    const hstyerRef = useRef<HTMLInputElement | null>(null);
    const hstmonRef = useRef<HTMLInputElement | null>(null);
    const saveBtnRef = useRef<HTMLButtonElement | null>(null);

    async function loadOptions(): Promise<void> {
        try {
            const data = await call<OptionsData>('/options');
            if (!alive()) {
                return;
            }
            setOptions(data);
            setHstyer(data.defaultYear);
            setHstmon(data.defaultMon);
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
    }

    useEffect(() => {
        void loadOptions();
    }, [alive]);

    function handleYearKeyDown(e: KeyboardEvent<HTMLInputElement>): void {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (hstmonRef.current) {
                hstmonRef.current.focus();
            }
        }
    }

    function handleMonthKeyDown(e: KeyboardEvent<HTMLInputElement>): void {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (saveBtnRef.current) {
                saveBtnRef.current.focus();
            }
        }
    }

    function valdata(): boolean {
        const yearTrim = hstyer.trim();
        if (yearTrim === '') {
            setError('Year is required');
            if (hstyerRef.current) {
                hstyerRef.current.focus();
            }
            return false;
        }

        if (!/^\d+$/.test(yearTrim)) {
            setError('Year must be numeric');
            if (hstyerRef.current) {
                hstyerRef.current.select();
                hstyerRef.current.focus();
            }
            return false;
        }

        const yearNum = Number(yearTrim);
        if (yearNum < 1980 || yearNum > 3000) {
            setError('Year must be between 1980 and 3000');
            if (hstyerRef.current) {
                hstyerRef.current.select();
                hstyerRef.current.focus();
            }
            return false;
        }

        const monTrim = hstmon.trim();
        if (monTrim === '') {
            setError('Month is required');
            if (hstmonRef.current) {
                hstmonRef.current.focus();
            }
            return false;
        }

        if (!/^\d+$/.test(monTrim)) {
            setError('Month must be numeric');
            if (hstmonRef.current) {
                hstmonRef.current.select();
                hstmonRef.current.focus();
            }
            return false;
        }

        const monNum = Number(monTrim);
        if (monNum < 1 || monNum > 12) {
            setError('Month must be between 1 and 12');
            if (hstmonRef.current) {
                hstmonRef.current.select();
                hstmonRef.current.focus();
            }
            return false;
        }

        let teYear = '';
        let teMon = '';
        if (options) {
            teYear = options.te_year;
            teMon = options.te_mon;
        }

        if (teYear !== yearTrim || Number(teMon) !== monNum) {
            setError('Current Process Month is Not Found in sysmast 7,001');
            return false;
        }

        const confirmed = window.confirm('Have You Taken a Backup ..? ');
        if (!confirmed) {
            return false;
        }

        return true;
    }

    async function handleSubmit(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');
        setNotice('');
        setWarnings([]);

        if (!valdata()) {
            return;
        }

        setUpdating(true);
        try {
            const res = await call<RunResponse>('/run', 'POST', {
                hstyer: hstyer.trim(),
                hstmon: hstmon.trim(),
            });
            if (!alive()) {
                return;
            }

            if (res.warnings && res.warnings.length > 0) {
                setWarnings(res.warnings);
            }

            if (res.completed) {
                setNotice(res.message);
                await loadOptions();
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

    function handleReload(): void {
        setError('');
        setNotice('');
        setWarnings([]);
        if (options) {
            setHstyer(options.defaultYear);
            setHstmon(options.defaultMon);
        }
    }

    let canUpdate = false;
    if (can('p_menenter', 'add') || can('p_menenter', 'amend')) {
        canUpdate = true;
    }

    if (loadingOptions) {
        return <Loading />;
    }

    let processPeriodLabel = 'Not configured';
    if (options && options.te_frddt) {
        processPeriodLabel = `${options.te_frddt} (${formatPeriod(options.te_frddt)})`;
    }

    let errorAlert = null;
    if (error !== '') {
        errorAlert = <AlertBox message={error} />;
    }

    let noticeAlert = null;
    if (notice !== '') {
        noticeAlert = <div className="alert alert-success py-2">{notice}</div>;
    }

    let warningsAlert = null;
    if (warnings.length > 0) {
        warningsAlert = (
            <div className="alert alert-warning py-2">
                <div className="fw-semibold mb-1">Warnings</div>
                <ul className="mb-0 ps-3 small">
                    {warnings.map((w, i) => (
                        <li key={i}>{w}</li>
                    ))}
                </ul>
            </div>
        );
    }

    let updateBtnLabel = 'UPDATE';
    if (updating) {
        updateBtnLabel = 'Updating...';
    }

    let actionFooter = null;
    if (canUpdate) {
        actionFooter = (
            <div className="col-md-4 d-flex justify-content-md-end">
                <button
                    ref={saveBtnRef}
                    type="submit"
                    className="btn btn-primary"
                    disabled={updating}
                >
                    <i className="bi bi-calendar2-check me-1"></i>
                    {updateBtnLabel}
                </button>
            </div>
        );
    }

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">Month End Programme</h4>
                    <div className="text-muted small">
                        Archive current month transactions to history, update loans & COB, and advance payroll month
                    </div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {errorAlert}
            {noticeAlert}
            {warningsAlert}

            <form className="card-soft" onSubmit={(e) => void handleSubmit(e)}>
                <div className="card-head d-flex justify-content-between align-items-center">
                    <span>
                        <i className="bi bi-calendar2-check me-1"></i>
                        Process Period
                    </span>
                    <span className="badge text-bg-light border">
                        sysmast (7,001): {processPeriodLabel}
                    </span>
                </div>
                <div className="card-body-pad">
                    <div className="row g-3 align-items-end">
                        <div className="col-md-4">
                            <label className="form-label" htmlFor="hstyer">
                                Year *
                            </label>
                            <input
                                ref={hstyerRef}
                                id="hstyer"
                                type="text"
                                maxLength={4}
                                className="form-control"
                                value={hstyer}
                                onChange={(e) => setHstyer(e.target.value)}
                                onKeyDown={handleYearKeyDown}
                            />
                        </div>

                        <div className="col-md-4">
                            <label className="form-label" htmlFor="hstmon">
                                Month *
                            </label>
                            <input
                                ref={hstmonRef}
                                id="hstmon"
                                type="text"
                                maxLength={4}
                                className="form-control"
                                value={hstmon}
                                onChange={(e) => setHstmon(e.target.value)}
                                onKeyDown={handleMonthKeyDown}
                            />
                        </div>

                        {actionFooter}
                    </div>
                </div>
            </form>
        </div>
    );
}
