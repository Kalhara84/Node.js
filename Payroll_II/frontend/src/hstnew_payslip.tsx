import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { jsPDF } from 'jspdf';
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
    periods: Array<{ year: number; month: number }>;
};

type SlipSection = {
    category: 'EARNINGS' | 'DEDUCTIONS' | 'OTHERS';
    items: Array<{ trntyp: string; sysdes: string; trnamt: number; hideAmount?: boolean }>;
    total: number | null;
};

type PaySlipRecord = {
    slipNo: number; empeno: number; empnam: string; locnam: string; depdes: string;
    empdesig: string; empepfno: number; empidno: string; bank: string; account: string;
    epfGross: number; companyEtf: number; companyEpf: number; isTempDept: boolean;
    persal: number; sections: SlipSection[];
};

type PrintResponse = {
    period: string | null;
    noslp: number;
    slips: PaySlipRecord[];
};

//------------------------ Historical payslip API call helper
const call = <T,>(path: string): Promise<T> => request<T>('/hstnew_payslip' + path);

//------------------------ Format payroll period label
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

//------------------------ Format currency amount
function fmtAmt(value: number): string {
    return Number(value ?? 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

//------------------------ Generate historical pay slips PDF
// Paginate long slips without clipping transaction rows or employee details.
function generateSlipsPdf(data: PrintResponse): void {
    const columns = data.noslp;
    const doc = new jsPDF(columns === 1
        ? { orientation: 'portrait', unit: 'pt', format: [215, 555] }
        : { orientation: 'landscape', unit: 'pt', format: 'a4' });
    const width = doc.internal.pageSize.getWidth();
    const height = doc.internal.pageSize.getHeight();
    const columnWidth = width / columns;
    let column = 0;
    let y = 0;
    let left = 0;
    let right = 0;
    const heading = (slip: PaySlipRecord, continued = false) => {
        left = column * columnWidth + 10;
        right = (column + 1) * columnWidth - 10;
        y = 20;
        doc.setFont('courier', 'bold');
        doc.setFontSize(9);
        for (const text of doc.splitTextToSize(slip.locnam, columnWidth - 20)) {
            doc.text(text, (left + right) / 2, y, { align: 'center' });
            y += 11;
        }
        doc.setFontSize(8);
        doc.text(`Payslip for ${formatPeriod(data.period)}`, (left + right) / 2, y, { align: 'center' });
        y += 16;
        for (const text of doc.splitTextToSize(slip.empnam + (continued ? ' (continued)' : ''), columnWidth - 20)) {
            doc.text(text, left, y);
            y += 10;
        }
        doc.setFont('courier', 'normal');
    };
    const advance = () => {
        column += 1;
        if (column >= columns) {
            doc.addPage();
            column = 0;
        }
    };
    data.slips.forEach((slip, index) => {
        if (index) {
            advance();
        }
        heading(slip);
        const row = (label: string, value = '', bold = false) => {
            doc.setFont('courier', bold ? 'bold' : 'normal');
            const valueWidth = value ? Math.min((right - left) * 0.55, Math.max(52, doc.getTextWidth(value))) : 0;
            const labels: string[] = doc.splitTextToSize(label, right - left - valueWidth - (value ? 6 : 0));
            const values: string[] = value ? doc.splitTextToSize(value, valueWidth) : [];
            const lines = Math.max(labels.length, values.length);
            if (y + lines * 10 > height - 24) {
                advance();
                heading(slip, true);
                doc.setFont('courier', bold ? 'bold' : 'normal');
            }
            labels.forEach((line, i) => doc.text(line, left, y + i * 10));
            values.forEach((line, i) => doc.text(line, right, y + i * 10, { align: 'right' }));
            y += lines * 10 + 3;
        };
        row('E.P.F NO', String(slip.empepfno));
        if (slip.empdesig) {
            row('Designation', slip.empdesig);
        }
        row('DEPT', slip.depdes);
        row('NIC', slip.empidno);
        row('Bank', slip.bank);
        row('Account No', slip.account);
        row('Total for EPF', fmtAmt(slip.epfGross));
        row('Com ETF - 3%', fmtAmt(slip.companyEtf));
        row('Com EPF - 12%', fmtAmt(slip.companyEpf));
        for (const section of slip.sections) {
            row(section.category, '', true);
            for (const item of section.items) {
                row(item.sysdes, item.hideAmount ? '' : fmtAmt(item.trnamt), item.trntyp === '092');
            }
            if (section.total !== null) {
                row('TOTAL', fmtAmt(section.total), true);
            }
        }
        if (slip.isTempDept) {
            row('PERDAY RATE', fmtAmt(slip.persal));
        }
    });
    const pages = doc.getNumberOfPages();
    for (let page = 1; page <= pages; page++) {
        doc.setPage(page);
        doc.setFontSize(7);
        doc.text(`- ${page} -`, width / 2, height - 10, { align: 'center' });
    }
    doc.save(`Historical_Pay_Slip_${data.period?.slice(0, 7) ?? ''}.pdf`);
}

//------------------------ Historical Pay Slip page
// Historical pay slips use the same filters and card layout as current pay slips.
export default function HstnewPayslip() {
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
    const [noslp, setNoslp] = useState('1');
    const [year, setYear] = useState('');
    const [month, setMonth] = useState('');
    const [status, setStatus] = useState('active');

    //------------------------ Load filter options and periods
    useEffect(() => {
        void (async () => {
            try {
                //------------------------ Fetch payslip options
                const data = await call<OptionsData>('/options');
                if (!alive()) {
                    return;
                }
                setOptions(data);
                setYear(String(data.periods[0]?.year ?? ''));
                setMonth(String(data.periods[0]?.month ?? ''));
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

    //------------------------ Load employees for selected period and filters
    useEffect(() => {
        if (!options || !year || !month) {
            setEmployees([]);
            setEmpsno1('');
            setEmpsno2('');
            return;
        }
        let cancelled = false;
        void (async () => {
            setLoadingEmployees(true);
            try {
                const params = new URLSearchParams({ year, month, status });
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
                //------------------------ Fetch filtered employees list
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
    }, [alive, options, year, month, status, locMode, locsno, depMode, depsno, secMode, secsno]);

    //------------------------ Print pay slips handler
    async function handlePrint(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');

        if (!can('hstnew_payslip')) {
            setError('You do not have permission to view historical pay slips');
            return;
        }
        if (!year || !month) {
            setError('Please select a payroll year and month');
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
        const nSlips = Number(noslp);
        if (!Number.isInteger(nSlips) || nSlips < 1 || nSlips > 4) {
            setError('Slips Per Page must be between 1 and 4');
            return;
        }

        setPrinting(true);
        try {
            const params = new URLSearchParams({
                year, month, status,
                empsno1,
                empsno2,
                noslp: String(nSlips),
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

            //------------------------ Fetch payslip data for printing
            const data = await call<PrintResponse>(`/print?${params.toString()}`);
            if (!alive()) {
                return;
            }
            if (data.slips.length === 0) {
                setError('No employee pay slips found for the selected range.');
                return;
            }
            generateSlipsPdf(data);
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

    //------------------------ Reload filters handler
    function handleReload(): void {
        setLocMode('all');
        setLocsno('');
        setDepMode('all');
        setDepsno('');
        setSecMode('all');
        setSecsno('');
        setNoslp('1');
        setStatus('active');
        setError('');
        if (options) {
            setYear(String(options.periods[0]?.year ?? ''));
            setMonth(String(options.periods[0]?.month ?? ''));
        }
    }

    if (loadingOptions) {
        return <Loading />;
    }

    //------------------------ Derive period labels and readiness
    const periodLabel = year && month ? formatPeriod(`${year}-${month.padStart(2, '0')}-01`) : '';
    const years = [...new Set((options?.periods ?? []).map(p => p.year))];
    const months = (options?.periods ?? []).filter(p => String(p.year) === year).map(p => p.month);
    const ready = !!year && !!month && !loadingEmployees && employees.length > 0;

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">
                        Historical Pay Slip{periodLabel ? ` - ${periodLabel}` : ''}
                    </h4>
                    <div className="text-muted small">Print employee pay slips from a previous payroll period</div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {error ? <AlertBox message={error} /> : null}
            {year && month && !loadingEmployees && employees.length === 0 ? <div className="alert alert-info">No employees have payroll history for these filters.</div> : null}

            <form className="card-soft" onSubmit={(e) => void handlePrint(e)}>
                <div className="card-head">
                    <i className="bi bi-printer"></i> Historical Pay Slip Options
                </div>
                <div className="card-body-pad">
                    <div className="row g-3 mb-3">
                        <div className="col-md-3">
                            <label className="form-label" htmlFor="hstyear">Year *</label>
                            <Select id="hstyear" value={year} onChange={e => {
                                const value = e.target.value;
                                setYear(value);
                                setMonth(String(options?.periods.find(p => String(p.year) === value)?.month ?? ''));
                            }}>
                                <option value="">-- Select Year --</option>
                                {years.map(value => <option key={value} value={value}>{value}</option>)}
                            </Select>
                        </div>
                        <div className="col-md-3">
                            <label className="form-label" htmlFor="hstmonth">Month *</label>
                            <Select id="hstmonth" value={month} onChange={e => setMonth(e.target.value)} disabled={!year}>
                                <option value="">-- Select Month --</option>
                                {months.map(value => <option key={value} value={value}>{new Date(2000, value - 1, 1).toLocaleDateString('en-US', { month: 'long' })}</option>)}
                            </Select>
                        </div>
                        <div className="col-md-6">
                            <label className="form-label" htmlFor="hststatus">Employee Status</label>
                            <Select id="hststatus" value={status} onChange={e => setStatus(e.target.value)}>
                                <option value="active">Active</option><option value="inactive">Inactive</option><option value="all">All</option>
                            </Select>
                            <div className="form-text">Status and employee details reflect the current employee master.</div>
                        </div>
                    </div>
                    {!options?.periods.length ? <div className="alert alert-info">No historical payroll periods are available.</div> : null}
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

                    <div className="row g-3 align-items-end">
                        <div className="col-md-5">
                            <label className="form-label" htmlFor="empsno1">
                                From EMP # * {loadingEmployees ? <span className="text-muted small">(loading...)</span> : null}
                            </label>
                            <Select id="empsno1" value={empsno1} disabled={loadingEmployees} onChange={(e) => setEmpsno1(e.target.value)}>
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
                            <Select id="empsno2" value={empsno2} disabled={loadingEmployees} onChange={(e) => setEmpsno2(e.target.value)}>
                                <option value="">-- Select To Employee --</option>
                                {employees.map((emp) => (
                                    <option key={emp.empeno} value={String(emp.empeno)}>
                                        {emp.empepfno ?? emp.empeno} - {emp.empnam}
                                    </option>
                                ))}
                            </Select>
                        </div>

                        <div className="col-md-2">
                            <label className="form-label" htmlFor="noslp">Slips Per Page *</label>
                            <input
                                id="noslp"
                                type="number"
                                min={1}
                                max={4}
                                className="form-control"
                                value={noslp}
                                onChange={(e) => setNoslp(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="d-flex justify-content-end mt-4">
                        <button type="submit" className="btn btn-primary" disabled={printing || !ready || !can('hstnew_payslip')}>
                            <i className="bi bi-printer me-1"></i>
                            {printing ? 'Generating PDF...' : 'PRINT'}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}
