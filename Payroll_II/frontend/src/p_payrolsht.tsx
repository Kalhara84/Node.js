import { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { request, can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

type EmployeeOption = {
    empeno: number;
    empepfno: number | null;
    empnam: string;
};

type OptionsData = {
    locations: Array<{ locsno: number; locnam: string | null }>;
    departments: Array<{ depsno: number; depdes: string | null }>;
    sections: Array<{ syssno: number; sysdes: string }>;
    employees: EmployeeOption[];
    defaultFrom: string;
    defaultTo: string;
    period: string | null;
};

type Column = { sysrno: string; sysdes: string };
type Amounts = {
    earnings: Record<string, number>; deductions: Record<string, number>;
    totalEarnings: number; totalDeductions: number; netPay: number;
    nonCash: number; etf: number; epf: number;
};
type PayrollRow = Amounts & { empsno: number; empeno: number; empepfno: number | null; empnam: string };
type PayrollReport = {
    earnings: Column[]; deductions: Column[]; rows: PayrollRow[]; total: Amounts;
    period: string | null; company: string; username: string; generatedAt: string;
};

//------------------------ API call helper
const call = <T,>(path: string): Promise<T> => request<T>('/p_payrolsht' + path);

//------------------------ Period formatting helper
function formatPeriod(period: string | null): string {
    if (!period) {
        return '';
    }
    const d = new Date(`${period}T00:00:00`);
    if (Number.isNaN(d.getTime())) {
        return period;
    }
    return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

//------------------------ Currency formatting helper
function fmtAmt(value: number): string {
    return Number(value ?? 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

// Earnings and deductions occupy two aligned rows per employee, as in the PHP report.
//------------------------ Generate payroll sheet PDF
function generatePayrollPdf(data: PayrollReport, filters: string): void {
    const count = Math.max(data.earnings.length, data.deductions.length);
    const width = Math.max(1190, 410 + count * 70);
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: [width, 842] });
    const head = [
        [{ content: '#', rowSpan: 2 }, { content: 'EPF #', rowSpan: 2 }, 'Name',
        ...Array.from({ length: count }, (_, i) => data.earnings[i]?.sysdes ?? ''), 'Tot Earnings',
        { content: 'Non Cash', rowSpan: 2 }, { content: 'ETF 3%', rowSpan: 2 }, { content: 'EPF 12%', rowSpan: 2 }],
        ['Net Pay', ...Array.from({ length: count }, (_, i) => data.deductions[i]?.sysdes ?? ''), 'Tot Deductions'],
    ];
    const values = (amounts: Record<string, number>, columns: Column[]) => Array.from({ length: count }, (_, i) =>
        columns[i] ? amounts[columns[i].sysrno] ? fmtAmt(amounts[columns[i].sysrno]) : 'Nil' : '');
    const body = data.rows.flatMap((row, index) => [
        [{ content: String(index + 1), rowSpan: 2 }, { content: String(row.empepfno ?? ''), rowSpan: 2 }, row.empnam,
        ...values(row.earnings, data.earnings), fmtAmt(row.totalEarnings),
        { content: fmtAmt(row.nonCash), rowSpan: 2 }, { content: fmtAmt(row.etf), rowSpan: 2 }, { content: fmtAmt(row.epf), rowSpan: 2 }],
        [fmtAmt(row.netPay), ...values(row.deductions, data.deductions), fmtAmt(row.totalDeductions)],
    ]);
    const foot = [
        [{ content: 'GRAND TOTAL', colSpan: 2, rowSpan: 2 }, 'Earnings', ...values(data.total.earnings, data.earnings), fmtAmt(data.total.totalEarnings),
        { content: fmtAmt(data.total.nonCash), rowSpan: 2 }, { content: fmtAmt(data.total.etf), rowSpan: 2 }, { content: fmtAmt(data.total.epf), rowSpan: 2 }],
        [fmtAmt(data.total.netPay), ...values(data.total.deductions, data.deductions), fmtAmt(data.total.totalDeductions)],
    ];
    autoTable(doc, {
        head, body, foot, showFoot: 'lastPage', startY: 85,
        margin: { top: 85, bottom: 35, left: 15, right: 15 }, theme: 'grid', rowPageBreak: 'avoid',
        styles: { font: 'helvetica', fontSize: 8, cellPadding: 4, halign: 'right', valign: 'middle' },
        headStyles: { fillColor: [79, 70, 145], halign: 'center' },
        footStyles: { fillColor: [238, 236, 248], textColor: [30, 30, 30] },
        columnStyles: { 0: { cellWidth: 25 }, 1: { cellWidth: 45 }, 2: { cellWidth: 160, halign: 'left' } },
        didDrawPage: () => {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(13);
            doc.text(data.company, 15, 22);
            doc.text('PAYROLL SHEET', width / 2, 22, { align: 'center' });
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.text(`Month: ${formatPeriod(data.period)}`, 15, 40);
            doc.text(doc.splitTextToSize(filters, width - 30), 15, 56);
        },
    });
    const lastY = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
    let y = lastY + 28;
    if (y > doc.internal.pageSize.getHeight() - 80) {
        doc.addPage();
        y = 35;
    }
    doc.setFontSize(9);
    doc.text('Prepared by: ................................', 20, y);
    doc.text('Checked by: ................................', width / 3, y);
    doc.text('Authorised by: ................................', width * 2 / 3, y);
    const pages = doc.getNumberOfPages();
    for (let page = 1; page <= pages; page++) {
        doc.setPage(page);
        doc.setFontSize(8);
        doc.text(`USER: ${data.username}  DATE: ${new Date(data.generatedAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' })}`, 15, doc.internal.pageSize.getHeight() - 14);
        doc.text(`Page ${page} of ${pages}`, width - 15, doc.internal.pageSize.getHeight() - 14, { align: 'right' });
    }
    doc.save(`Payroll_Sheet_${data.period?.slice(0, 7) ?? ''}.pdf`);
}

// Current-month payroll sheet with a shared display and print calculation.
//------------------------ Payroll Sheet (p_payrolsht) page
export default function PPayrolsht() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [employees, setEmployees] = useState<EmployeeOption[]>([]);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [printing, setPrinting] = useState(false);
    const [error, setError] = useState('');

    // Filter states
    const [locMode, setLocMode] = useState<'all' | 'select'>('all');
    const [locsno, setLocsno] = useState('');
    const [depMode, setDepMode] = useState<'all' | 'select'>('all');
    const [depsno, setDepsno] = useState('');
    const [secMode, setSecMode] = useState<'all' | 'select'>('all');
    const [secsno, setSecsno] = useState('');
    const [empsno1, setEmpsno1] = useState('');
    const [empsno2, setEmpsno2] = useState('');
    const [report, setReport] = useState<PayrollReport | null>(null);
    const [reportFilters, setReportFilters] = useState('');

    //------------------------ Load initial filter options
    useEffect(() => {
        void (async () => {
            try {
                const data = await call<OptionsData>('/options');
                if (!alive()) {
                    return;
                }
                setOptions(data);
                setEmployees(data.employees);
                setEmpsno1(data.defaultFrom);
                setEmpsno2(data.defaultTo);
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

    //------------------------ Load employees for active filters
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
        return () => {
            cancelled = true;
        };
    }, [alive, options, locMode, locsno, depMode, depsno, secMode, secsno]);

    //------------------------ Clear report when filters change
    useEffect(() => {
        setReport(null);
    }, [locMode, locsno, depMode, depsno, secMode, secsno, empsno1, empsno2]);

    //------------------------ Display or print payroll sheet handler
    async function handleReport(print: boolean): Promise<void> {
        setError('');

        if (!can('p_payrolsht')) {
            setError('You do not have permission to view the payroll sheet');
            return;
        }
        if (locMode === 'select' && !locsno) {
            setError('Please select a Location');
            return;
        }
        if (secMode === 'select' && !secsno) {
            setError('Please select a Section');
            return;
        }
        if (Number(empsno1) > Number(empsno2)) {
            setError('From EMP # must not exceed To EMP #');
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
        setReport(null);
        setPrinting(true);
        try {
            const params = new URLSearchParams({
                empsno1,
                empsno2,
            });
            if (locMode === 'select' && locsno) {
                params.set('locsno', locsno);
            }
            if (depMode === 'select' && depsno) {
                params.set('depsno', depsno);
            }
            if (secMode === 'select' && secsno) {
                params.set('secsno', secsno);
            }

            const data = await call<PayrollReport>(`/${print ? 'print' : 'display'}?${params.toString()}`);
            if (!alive()) {
                return;
            }
            if (data.rows.length === 0) {
                setError('No payroll transactions found for the selected employees.');
                return;
            }
            const summary = `Location: ${locMode === 'all' ? 'All' : options?.locations.find(l => String(l.locsno) === locsno)?.locnam ?? locsno} | Department: ${depMode === 'all' ? 'All' : options?.departments.find(d => String(d.depsno) === depsno)?.depdes ?? depsno} | Section: ${secMode === 'all' ? 'All' : options?.sections.find(s => String(s.syssno) === secsno)?.sysdes ?? secsno} | EMP #: ${empsno1} - ${empsno2}`;
            setReport(data);
            setReportFilters(summary);
            if (print) {
                generatePayrollPdf(data, summary);
            }
        } catch (err) {
            if (!alive()) {
                return;
            }
            setError(errMsg(err));
        } finally {
            if (alive()) {
                setPrinting(false);
            }
        }
    }

    //------------------------ Reset filters handler
    function handleReload(): void {
        setLocMode('all');
        setLocsno('');
        setDepMode('all');
        setDepsno('');
        setSecMode('all');
        setSecsno('');
        setReport(null);
        setError('');
        if (options) {
            setEmployees(options.employees);
            setEmpsno1(options.defaultFrom);
            setEmpsno2(options.defaultTo);
        }
    }

    if (loadingOptions) {
        return <Loading />;
    }

    const periodLabel = formatPeriod(options?.period ?? null);

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">
                        Payroll Sheet{periodLabel ? ` - ${periodLabel}` : ''}
                    </h4>
                    <div className="text-muted small">Display and print current-month earnings, deductions and employer contributions</div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload} disabled={printing}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {error ? <AlertBox message={error} /> : null}

            <form className="card-soft" onSubmit={e => {
                e.preventDefault();
                void handleReport(false);
            }}>
                <fieldset disabled={printing}>
                <div className="card-head">
                    <i className="bi bi-printer"></i> Payroll Sheet Filters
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
                                        <Select disabled={printing || loadingEmployees} id="locsno" value={locsno} onChange={(e) => setLocsno(e.target.value)}>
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
                                        <Select disabled={printing || loadingEmployees} id="depsno" value={depsno} onChange={(e) => setDepsno(e.target.value)}>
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
                                        <Select disabled={printing || loadingEmployees} id="secsno" value={secsno} onChange={(e) => setSecsno(e.target.value)}>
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

                    <div className="row g-3 align-items-end">
                        <div className="col-md-5">
                            <label className="form-label" htmlFor="empsno1">
                                From EMP # * {loadingEmployees ? <span className="text-muted small">(loading...)</span> : null}
                            </label>
                            <Select disabled={printing || loadingEmployees} id="empsno1" value={empsno1} onChange={(e) => setEmpsno1(e.target.value)}>
                                <option value="">-- Select From Employee --</option>
                                {employees.map((emp) => (
                                        <option key={emp.empeno} value={String(emp.empeno)}>
                                        {emp.empepfno ?? emp.empeno} - {emp.empnam}
                                    </option>
                                    ))}
                            </Select>
                        </div>

                        <div className="col-md-5">
                            <label className="form-label" htmlFor="empsno2">To EMP # *</label>
                            <Select disabled={printing || loadingEmployees} id="empsno2" value={empsno2} onChange={(e) => setEmpsno2(e.target.value)}>
                                <option value="">-- Select To Employee --</option>
                                {employees.map((emp) => (
                                        <option key={emp.empeno} value={String(emp.empeno)}>
                                        {emp.empepfno ?? emp.empeno} - {emp.empnam}
                                    </option>
                                    ))}
                            </Select>
                        </div>

                    </div>

                    <div className="d-flex justify-content-end gap-2 mt-4">
                        <button type="submit" className="btn btn-outline-primary" disabled={printing || loadingEmployees || !employees.length}>
                            <i className="bi bi-table me-1"></i>{printing ? 'Loading...' : 'DISPLAY'}</button>
                        <button type="button" className="btn btn-primary" disabled={printing || loadingEmployees || !employees.length} onClick={() => void handleReport(true)}>
                            <i className="bi bi-printer me-1"></i>PRINT PDF</button>
                    </div>
                </div>
                </fieldset>
            </form>
            {!loadingEmployees && employees.length === 0 ? <div className="alert alert-info mt-3">No active employees match the filters.</div> : null}
            {report ? <PayrollTable data={report} filters={reportFilters} /> : null}
        </div>
    );
}

// Match the paired earnings/deductions rows, padding either side when counts differ.
//------------------------ Payroll sheet preview table
function PayrollTable({ data, filters }: { data: PayrollReport; filters: string }) {
    const count = Math.max(data.earnings.length, data.deductions.length);
    const values = (amounts: Record<string, number>, columns: Column[]) => Array.from({ length: count }, (_, i) =>
        <td key={i} className="text-end text-nowrap">{columns[i] ? amounts[columns[i].sysrno] ? fmtAmt(amounts[columns[i].sysrno]) : <span className="text-muted small">Nil</span> : ''}</td>);
    return <div className="card-soft mt-3">
        <div className="card-head"><i className="bi bi-table"></i> Payroll Sheet <span className="badge bg-light text-dark ms-auto">{data.rows.length} employees</span></div>
        <div className="card-body-pad"><div className="small text-muted mb-3">{filters}</div>
            <div className="table-responsive" style={{ maxHeight: '70vh' }}><table className="table table-sm table-bordered align-middle mb-0">
                <thead className="table-light" style={{ position: 'sticky', top: 0, zIndex: 1 }}>
                    <tr><th rowSpan={2}>#</th><th rowSpan={2}>EPF #</th><th style={{ minWidth: 230 }}>Name</th>
                        {Array.from({ length: count }, (_, i) => <th key={i} className="text-end" style={{ minWidth: 110 }}>{data.earnings[i]?.sysdes ?? ''}</th>)}
                        <th className="text-end">Tot Earnings</th><th rowSpan={2}>Non Cash</th><th rowSpan={2}>ETF 3%</th><th rowSpan={2}>EPF 12%</th></tr>
                    <tr><th>Net Pay</th>{Array.from({ length: count }, (_, i) => <th key={i} className="text-end">{data.deductions[i]?.sysdes ?? ''}</th>)}<th className="text-end">Tot Deductions</th></tr>
                </thead>
                {data.rows.map((row, index) => <tbody key={row.empsno} style={{ background: index % 2 ? '#faf9fd' : undefined }}>
                    <tr><td rowSpan={2}>{index + 1}</td><td rowSpan={2}>{row.empepfno ?? ''}</td><td className="fw-medium">{row.empnam}</td>
                        {values(row.earnings, data.earnings)}<td className="text-end fw-semibold">{fmtAmt(row.totalEarnings)}</td>
                        <td rowSpan={2} className="text-end">{fmtAmt(row.nonCash)}</td><td rowSpan={2} className="text-end">{fmtAmt(row.etf)}</td><td rowSpan={2} className="text-end">{fmtAmt(row.epf)}</td></tr>
                    <tr><td className="fw-semibold text-end">{fmtAmt(row.netPay)}</td>{values(row.deductions, data.deductions)}<td className="text-end fw-semibold">{fmtAmt(row.totalDeductions)}</td></tr>
                </tbody>)}
                <tfoot className="table-light fw-semibold"><tr><td colSpan={2} rowSpan={2}>GRAND TOTAL</td><td>Earnings</td>
                    {values(data.total.earnings, data.earnings)}<td className="text-end">{fmtAmt(data.total.totalEarnings)}</td>
                    <td rowSpan={2} className="text-end">{fmtAmt(data.total.nonCash)}</td><td rowSpan={2} className="text-end">{fmtAmt(data.total.etf)}</td><td rowSpan={2} className="text-end">{fmtAmt(data.total.epf)}</td></tr>
                    <tr><td className="text-end">{fmtAmt(data.total.netPay)}</td>{values(data.total.deductions, data.deductions)}<td className="text-end">{fmtAmt(data.total.totalDeductions)}</td></tr></tfoot>
            </table></div>
        </div>
    </div>;
}
