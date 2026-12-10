import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import * as XLSX from 'xlsx';
import { request } from './auth.ts';
import { can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading, confirmModal } from './ui.tsx';
import { useAlive } from './App.tsx';

//------------------------ Data types for Excel transaction upload
type TypeOption = {
    sysrno: string;
    sysdes: string;
};

type CheckedRow = {
    empeno: string;
    empsno: number | null;
    empnam: string;
    found: boolean;
    trnamt: number;
    selected: boolean;
};

type CheckResponse = {
    sysrno: string;
    sysdes: string;
    totalAmount: number;
    warning?: string | null;
    rows: CheckedRow[];
};

//------------------------ API call helper for Excel transaction upload
const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    return request<T>('/updtrn_excel' + path, {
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

//------------------------ Format numeric amount with two decimal places
function fmtAmt(value: number): string {
    return Number(value ?? 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

// Render Upload Transactions Given Type (updtrn_excel) page
//------------------------ Upload Transactions Given Type (updtrn_excel) page
export default function UpdtrnExcel() {
    const alive = useAlive();
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const fileRevision = useRef(0);
    const [types, setTypes] = useState<TypeOption[]>([]);
    const [period, setPeriod] = useState<string | null>(null);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [checking, setChecking] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [warning, setWarning] = useState('');
    const [notice, setNotice] = useState('');

    // Form inputs
    const [sysrno, setSysrno] = useState('');
    const [headerType, setHeaderType] = useState('');
    const [parsedRows, setParsedRows] = useState<Array<{ empeno: string; trnamt: string }> | null>(null);

    // Checked preview state
    const [checkedSysrno, setCheckedSysrno] = useState('');
    const [checkedSysdes, setCheckedSysdes] = useState('');
    const [rows, setRows] = useState<CheckedRow[] | null>(null);

    //------------------------ Load transaction types and payroll period
    useEffect(() => {
        void (async () => {
            try {
                const data = await call<{ types: TypeOption[]; period: string | null }>('/options');
                if (!alive()) {
                    return;
                }
                setTypes(data.types);
                setPeriod(data.period);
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

    //------------------------ Handle Excel file selection and parsing
    async function handleFileChange(e: ChangeEvent<HTMLInputElement>): Promise<void> {
        const revision = ++fileRevision.current;
        setError('');
        setWarning('');
        setNotice('');
        setRows(null);
        setParsedRows(null);
        setHeaderType('');
        setSysrno('');
        setCheckedSysrno('');

        const file = e.target.files?.[0];
        if (!file) {
            return;
        }

        try {
            const buffer = await file.arrayBuffer();
            if (!alive() || revision !== fileRevision.current) {
                return;
            }
            const wb = XLSX.read(buffer, { type: 'array' });
            const firstSheet = wb.SheetNames[0];
            if (!firstSheet) {
                setError('The Excel file has no sheets.');
                return;
            }
            const ws = wb.Sheets[firstSheet];
            const sheetRows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' });

            const b1 = String((sheetRows[0] as unknown[] | undefined)?.[1] ?? '').trim();
            const value = b1.toLowerCase();
            const matches = types.filter(type => type.sysrno.trim().toLowerCase() === value ||
                type.sysdes.trim().toLowerCase() === value ||
                (/^\d+$/.test(value) && /^\d+$/.test(type.sysrno.trim()) && Number(type.sysrno) === Number(value)));
            if (!b1 || matches.length !== 1) {
                setError('Excel cell B1 must match exactly one configured transaction type code or name. Upload blocked.');
                return;
            }
            const extracted: Array<{ empeno: string; trnamt: string }> = [];
            for (let i = 1; i < sheetRows.length; i += 1) {
                const r = sheetRows[i] as unknown[];
                const empeno = String(r?.[0] ?? '').trim();
                const trnamt = String(r?.[1] ?? '').trim();
                if (empeno || trnamt) {
                    extracted.push({ empeno, trnamt });
                }
            }

            if (extracted.length === 0) {
                setError('No employee rows found in the Excel file.');
                return;
            }

            setHeaderType(b1);
            setSysrno(matches[0].sysrno);
            setParsedRows(extracted);
        } catch (err) {
            if (alive() && revision === fileRevision.current) {
                setError(errMsg(err));
            }
        }
    }

    //------------------------ Handle Excel rows validation check
    async function handleCheck(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');
        setWarning('');
        setNotice('');
        setRows(null);

        if (!parsedRows) {
            setError('Please select a valid Excel file.');
            return;
        }
        if (!sysrno) {
            setError('Please select a Transaction Type.');
            return;
        }

        setChecking(true);
        try {
            //------------------------ Request server-side Excel row check
            const res = await call<CheckResponse>('/check', 'POST', {
                sysrno,
                headerType,
                rows: parsedRows,
            });
            if (!alive()) {
                return;
            }
            setCheckedSysrno(res.sysrno);
            setCheckedSysdes(res.sysdes);
            setWarning(res.warning ?? '');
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

    //------------------------ Update single checked row state
    function updateRow(index: number, patch: Partial<CheckedRow>): void {
        setRows((prev) => {
            if (!prev) {
                return prev;
            }
            const next = [...prev];
            next[index] = { ...next[index], ...patch };
            return next;
        });
    }

    //------------------------ Toggle selection across all checked rows
    function toggleAll(selected: boolean): void {
        setRows((prev) => (prev ? prev.map((r) => ({ ...r, selected })) : prev));
    }

    //------------------------ Handle saving selected transactions
    async function handleSave(): Promise<void> {
        if (!rows || !checkedSysrno) {
            return;
        }
        const selectedRows = rows.filter((r) => r.selected);
        if (selectedRows.length === 0) {
            setError('No selection made');
            return;
        }

        const ok = await confirmModal({
            title: 'Save Transactions',
            message: `SAVE ${selectedRows.length} selected transaction(s) for ${checkedSysdes}?`,
            confirmText: 'Save',
        });
        if (!ok) {
            return;
        }

        setError('');
        setNotice('');
        setSaving(true);
        try {
            //------------------------ Submit selected transactions to server
            const res = await call<{ updatedCount: number; message: string }>('/save', 'POST', {
                sysrno: checkedSysrno,
                headerType,
                rows: selectedRows.map((r) => ({
                    empeno: r.empeno,
                    trnamt: r.trnamt,
                })),
            });
            if (!alive()) {
                return;
            }
            setNotice(res.message);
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

    //------------------------ Handle form and preview reset
    function handleReload(): void {
        fileRevision.current++;
        setSysrno('');
        setHeaderType('');
        setParsedRows(null);
        setRows(null);
        setCheckedSysrno('');
        setCheckedSysdes('');
        setError('');
        setWarning('');
        setNotice('');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    }

    const canSave = can('updtrn_excel', 'add') || can('updtrn_excel', 'amend');
    const totalAmount = (rows ?? []).reduce((sum, r) => sum + (Number(r.trnamt) || 0), 0);

    if (loadingOptions) {
        return <Loading />;
    }

    //------------------------ Render Excel upload form and preview table
    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">Upload Transactions Given Type{period ? ` - ${formatPeriod(period)}` : ''}</h4>
                    <div className="text-muted small">
                        Import Excel (Column A: EMP #, Column B: Header Type in B1 &amp; Amounts)
                    </div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" disabled={checking || saving} onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {error ? <AlertBox message={error} /> : null}
            {warning ? <div className="alert alert-warning py-2">{warning}</div> : null}
            {notice ? <div className="alert alert-success py-2">{notice}</div> : null}

            <form className="card-soft mb-4" onSubmit={(e) => void handleCheck(e)}>
                <div className="card-head">
                    <i className="bi bi-file-earmark-excel"></i> Excel File &amp; Transaction Type
                </div>
                <div className="card-body-pad">
                    <div className="row g-3">
                        <div className="col-lg-6">
                            <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                            <label className="form-label" htmlFor="userfile">EXCEL File (.xlsx / .xls / .csv) *</label>
                            <input
                                ref={fileInputRef}
                                id="userfile"
                                type="file"
                                accept=".xlsx,.xls,.csv"
                                className="form-control"
                                onChange={(e) => void handleFileChange(e)}
                                disabled={checking || saving}
                            />
                            <div className="small text-muted mt-2">Column A: Employee number · Column B: Amount</div>
                            </div>
                        </div>
                        <div className="col-lg-6">
                            <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                            <label className="form-label" htmlFor="sysrno">Transaction Type *</label>
                            <input
                                id="sysrno"
                                type="text"
                                className="form-control"
                                value={sysrno ? `${sysrno} - ${types.find((type) => type.sysrno === sysrno)?.sysdes ?? ''}` : ''}
                                placeholder="Choose an Excel file to detect its type"
                                readOnly
                                aria-describedby="transaction-type-help"
                            />
                            <div id="transaction-type-help" className={`small mt-2 ${sysrno ? 'text-success' : 'text-muted'}`} role="status">
                                <i className={`bi ${sysrno ? 'bi-check-circle' : 'bi-info-circle'} me-1`} aria-hidden="true"></i>
                                {sysrno ? 'Transaction type detected from cell B1.' : 'Cell B1 must contain a valid transaction type code or name.'}
                            </div>
                            </div>
                        </div>
                    </div>
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-3 border-top">
                        <span className="small text-muted" role="status">
                            {parsedRows ? `${parsedRows.length} employee rows ready to validate` : 'Choose a file to begin.'}
                        </span>
                        <button type="submit" className="btn btn-primary" disabled={checking || saving || !parsedRows || !sysrno}>
                            <i className={`bi ${checking ? 'bi-hourglass-split' : 'bi-search'} me-1`} aria-hidden="true"></i>
                            {checking ? 'Checking...' : 'CHECK'}
                        </button>
                    </div>
                </div>
            </form>

            {rows !== null ? (
                <div className="card-soft">
                    <div className="card-head d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <span>
                            <i className="bi bi-table me-1"></i>
                            {checkedSysdes} ({checkedSysrno}) â€” {rows.length} row(s)
                        </span>
                        <div className="d-flex gap-3 small">
                            <button type="button" className="btn btn-link btn-sm p-0" onClick={() => toggleAll(true)}>
                                Check All
                            </button>
                            <button type="button" className="btn btn-link btn-sm p-0" onClick={() => toggleAll(false)}>
                                Clear All
                            </button>
                        </div>
                    </div>

                    <div className="table-responsive">
                        <table className="table table-sm table-hover align-middle mb-0">
                            <thead>
                                <tr>
                                    <th style={{ width: '56px' }} className="text-end">#</th>
                                    <th style={{ width: '120px' }}>EMP #</th>
                                    <th>Name</th>
                                    <th style={{ width: '160px' }} className="text-end">Amount</th>
                                    <th style={{ width: '90px' }} className="text-center">Select</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((r, idx) => (
                                    <tr key={idx}>
                                        <td className="text-end text-muted">{idx + 1}</td>
                                        <td>
                                            <input
                                                type="text"
                                                maxLength={10}
                                                className="form-control form-control-sm"
                                                value={r.empeno}
                                                readOnly
                                            />
                                        </td>
                                        <td className={r.found ? undefined : 'text-danger fw-semibold'}>
                                            {r.empnam}
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                step="0.01"
                                                min="0"
                                                className="form-control form-control-sm text-end"
                                                value={String(r.trnamt)}
                                                disabled={saving}
                                                onChange={(e) =>
                                                    updateRow(idx, { trnamt: Number(e.target.value) || 0 })
                                                }
                                            />
                                        </td>
                                        <td className="text-center">
                                            <input
                                                type="checkbox"
                                                className="form-check-input"
                                                checked={r.selected}
                                                disabled={saving}
                                                onChange={(e) => updateRow(idx, { selected: e.target.checked })}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="table-light fw-semibold">
                                    <td colSpan={3} className="text-end">Total</td>
                                    <td className="text-end">{fmtAmt(totalAmount)}</td>
                                    <td></td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    {canSave && rows.length > 0 ? (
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
            ) : null}
        </div>
    );
}
