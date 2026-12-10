import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { request } from './auth.ts';
import { can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

//------------------------ Data types for Bulk System Parameters
type GridRow = {
    key: string;
    syssno: number | null;
    sysflg: 'N' | 'Y';
    sysrno: string;
    sysdes: string;
    sysdes1: string;
    sysdes2: string;
    sysdes3: string;
    syssin: string;
    systam: string;
};

type DisplayResponse = {
    sysrtp: number;
    rows: Array<{
        syssno: number;
        sysrno: string;
        sysdes: string;
        sysdes1: string | null;
        sysdes2: string | null;
        sysdes3: string | null;
        syssin: string | null;
        systam: string | null;
    }>;
};

// Render All Parameters (p_sysenterall) page
//------------------------ All Parameters (p_sysenterall) page
export default function PSysenterall({ apiPrefix = '/p_sysenterall', permissionScreen = 'p_sysenterall' }: { apiPrefix?: string; permissionScreen?: string; params?: string[] } = {}) {
    //------------------------ API call helper for All Parameters
    const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
        return request<T>(apiPrefix + path, {
            method,
            ...(body ? { body: JSON.stringify(body) } : {}),
        });
    };

    //------------------------ Component, filter, and grid states
    const alive = useAlive();
    const [types, setTypes] = useState<number[]>([]);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [loadingGrid, setLoadingGrid] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    // Filter state
    const [sysrtp, setSysrtp] = useState('');
    const [extraLines, setExtraLines] = useState('0');

    // Displayed grid state
    const [displayedType, setDisplayedType] = useState<number | null>(null);
    const [rows, setRows] = useState<GridRow[] | null>(null);

    //------------------------ Load parameter record types
    async function loadOptions(): Promise<void> {
        try {
            //------------------------ Fetch available parameter types
            const data = await call<{ types: number[] }>('/options');
            if (!alive()) {
                return;
            }
            setTypes(data.types);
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

    //------------------------ Load parameter types on mount
    useEffect(() => {
        void loadOptions();
    }, [alive]);

    //------------------------ Load parameter grid rows for selected type
    async function loadGrid(targetType: string, linesCount: number): Promise<void> {
        setLoadingGrid(true);
        setError('');
        try {
            //------------------------ Fetch parameter rows for selected type
            const data = await call<DisplayResponse>(`/display?sysrtp=${encodeURIComponent(targetType)}`);
            if (!alive()) {
                return;
            }

            const existing: GridRow[] = data.rows.map((r, idx) => ({
                key: `existing-${r.syssno}-${idx}`,
                syssno: r.syssno,
                sysflg: 'N',
                sysrno: r.sysrno ?? '',
                sysdes: r.sysdes ?? '',
                sysdes1: r.sysdes1 ?? '',
                sysdes2: r.sysdes2 ?? '',
                sysdes3: r.sysdes3 ?? '',
                syssin: r.syssin ?? '',
                systam: r.systam ?? '',
            }));

            const extras: GridRow[] = Array.from({ length: linesCount }, (_, idx) => ({
                key: `extra-${Date.now()}-${idx}`,
                syssno: null,
                sysflg: 'Y',
                sysrno: '',
                sysdes: '',
                sysdes1: '',
                sysdes2: '',
                sysdes3: '',
                syssin: '',
                systam: '',
            }));

            setDisplayedType(data.sysrtp);
            setRows([...existing, ...extras]);
        } catch (e) {
            if (!alive()) {
                return;
            }
            setError(errMsg(e));
        } finally {
            if (alive()) {
                setLoadingGrid(false);
            }
        }
    }

    //------------------------ Handle filter form submission to display grid
    async function handleDisplay(e: FormEvent): Promise<void> {
        e.preventDefault();
        setNotice('');
        if (!sysrtp) {
            setError('Please select a TYPE');
            return;
        }
        const parsedExtra = Math.max(0, Math.min(100, Number.parseInt(extraLines || '0', 10) || 0));
        setExtraLines(String(parsedExtra));
        await loadGrid(sysrtp, parsedExtra);
    }

    //------------------------ Update grid cell field value
    function updateField(index: number, field: keyof Pick<GridRow, 'sysrno' | 'sysdes' | 'sysdes1' | 'sysdes2' | 'sysdes3' | 'syssin' | 'systam'>, value: string): void {
        setRows((prev) => {
            if (!prev) {
                return prev;
            }
            const next = [...prev];
            next[index] = { ...next[index], [field]: value };
            return next;
        });
    }

    //------------------------ Handle bulk parameter save
    async function handleSave(): Promise<void> {
        if (!rows || displayedType === null) {
            return;
        }
        setError('');
        setNotice('');
        setSaving(true);
        try {
            //------------------------ Submit bulk parameter changes
            const res = await call<{ message: string }>('/save', 'POST', {
                sysrtp: displayedType,
                rows: rows.map((r) => ({
                    syssno: r.syssno,
                    sysflg: r.sysflg,
                    sysrno: r.sysrno,
                    sysdes: r.sysdes,
                    sysdes1: r.sysdes1,
                    sysdes2: r.sysdes2,
                    sysdes3: r.sysdes3,
                    syssin: r.syssin,
                    systam: r.systam,
                })),
            });
            if (!alive()) {
                return;
            }
            setNotice(res.message);
            await Promise.all([
                loadOptions(),
                loadGrid(String(displayedType), 0),
            ]);
            setExtraLines('0');
        } catch (e) {
            if (!alive()) {
                return;
            }
            setError(errMsg(e));
        } finally {
            if (alive()) {
                setSaving(false);
            }
        }
    }

    //------------------------ Handle filter and grid reset
    function handleReload(): void {
        setSysrtp('');
        setExtraLines('0');
        setDisplayedType(null);
        setRows(null);
        setError('');
        setNotice('');
    }

    //------------------------ Permissions and render
    const canSave = can(permissionScreen, 'add')
        || can(permissionScreen, 'amend')
        || can(permissionScreen, 'delete');

    if (loadingOptions) {
        return <Loading />;
    }

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">All Parameters</h4>
                    <div className="text-muted small">Bulk edit system parameters (p_sysmast)</div>
                </div>
                <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={handleReload}
                >
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {error ? <AlertBox message={error} /> : null}
            {notice ? <div className="alert alert-success py-2">{notice}</div> : null}

            <form className="card-soft mb-4" onSubmit={(e) => void handleDisplay(e)}>
                <div className="card-head">
                    <i className="bi bi-sliders"></i> Parameter Filters
                </div>
                <div className="card-body-pad">
                    <div className="row g-3 align-items-end">
                        <div className="col-md-4">
                            <label className="form-label" htmlFor="sysrtp">TYPE *</label>
                            <Select
                                id="sysrtp"
                                value={sysrtp}
                                onChange={(e) => {
                                    setSysrtp(e.target.value);
                                    setRows(null);
                                    setDisplayedType(null);
                                }}
                            >
                                <option value="">-- Select Type --</option>
                                {types.map((t) => (
                                    <option key={t} value={String(t)}>
                                        {t}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div className="col-md-3">
                            <label className="form-label" htmlFor="syslne">Extra Lines</label>
                            <input
                                id="syslne"
                                type="number"
                                min={0}
                                max={100}
                                className="form-control"
                                value={extraLines}
                                onChange={(e) => setExtraLines(e.target.value)}
                            />
                        </div>
                        <div className="col-md-5 d-flex justify-content-md-end">
                            <button type="submit" className="btn btn-primary" disabled={loadingGrid || saving}>
                                <i className="bi bi-search me-1"></i>
                                {loadingGrid ? 'Loading...' : 'DISPLAY'}
                            </button>
                        </div>
                    </div>
                </div>
            </form>

            {rows !== null ? (
                rows.length === 0 ? (
                    <div className="card-soft">
                        <div className="card-body-pad text-center text-muted py-4">
                            No records found for this type.
                        </div>
                    </div>
                ) : (
                    <div className="card-soft">
                        <div className="card-head d-flex flex-wrap justify-content-between align-items-center gap-2">
                            <span>
                                <i className="bi bi-table me-1"></i>
                                Type {displayedType} ({rows.length} rows)
                            </span>
                            <span className="small text-muted">
                                Clear Record No on an existing row to delete it on Save
                            </span>
                        </div>
                        <div className="table-responsive">
                            <table className="table table-sm align-middle mb-0">
                                <thead>
                                    <tr>
                                        <th style={{ width: '48px' }} className="text-end">#</th>
                                        <th style={{ width: '120px' }}>Record No</th>
                                        <th>Des</th>
                                        <th>Des1</th>
                                        <th>Des2</th>
                                        <th>Des3</th>
                                        <th>Sinhala Description</th>
                                        <th>Tamil Description</th>
                                        <th style={{ width: '72px' }} className="text-end">Sno</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((r, idx) => (
                                        <tr key={r.key}>
                                            <td className="text-end text-muted">{idx + 1}</td>
                                            <td>
                                                <input
                                                    type="text"
                                                    maxLength={10}
                                                    className="form-control form-control-sm"
                                                    value={r.sysrno}
                                                    onChange={(e) => updateField(idx, 'sysrno', e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    type="text"
                                                    maxLength={40}
                                                    className="form-control form-control-sm"
                                                    value={r.sysdes}
                                                    onChange={(e) => updateField(idx, 'sysdes', e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    type="text"
                                                    maxLength={40}
                                                    className="form-control form-control-sm"
                                                    value={r.sysdes1}
                                                    onChange={(e) => updateField(idx, 'sysdes1', e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    type="text"
                                                    maxLength={30}
                                                    className="form-control form-control-sm"
                                                    value={r.sysdes2}
                                                    onChange={(e) => updateField(idx, 'sysdes2', e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input
                                                    type="text"
                                                    maxLength={50}
                                                    className="form-control form-control-sm"
                                                    value={r.sysdes3}
                                                    onChange={(e) => updateField(idx, 'sysdes3', e.target.value)}
                                                />
                                            </td>
                                            <td>
                                                <input type="text" lang="si" maxLength={50} className="form-control form-control-sm" value={r.syssin} onChange={(e) => updateField(idx, 'syssin', e.target.value)} />
                                            </td>
                                            <td>
                                                <input type="text" lang="ta" maxLength={50} className="form-control form-control-sm" value={r.systam} onChange={(e) => updateField(idx, 'systam', e.target.value)} />
                                            </td>
                                            <td className="text-end text-muted">{r.syssno ?? ''}</td>
                                        </tr>
                                    ))}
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
