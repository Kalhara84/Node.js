import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { jsPDF } from 'jspdf';
import { request, can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

//------------------------ Types and interfaces
type EmployeeOption = {
    empeno: number;
    empepfno: number | null;
    empnam: string;
};

type OptionsData = {
    locations: Array<{ locsno: number; locnam: string | null }>;
    departments: Array<{ depsno: number; depdes: string | null }>;
    sections: Array<{ syssno: number; sysdes: string }>;
    areas: Array<{ syssno: number; sysdes: string }>;
    employees: EmployeeOption[]; defaultFrom: string; defaultTo: string; period: string | null;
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

//------------------------ New payslip API helper
const call = <T,>(path: string): Promise<T> => request<T>('/new_payslip' + path);

//------------------------ Formatting helpers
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

function fmtAmt(value: number): string {
    return Number(value ?? 0).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

//------------------------ Generate payslips PDF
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
                const inline = ['001', '002'].includes(item.trntyp);
                row(inline ? `${item.sysdes}: ${fmtAmt(item.trnamt)}` : item.sysdes,
                    inline || item.hideAmount ? '' : fmtAmt(item.trnamt), ['092', 'totalbasic'].includes(item.trntyp));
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
    doc.save(`New_Pay_Slip_${data.period?.slice(0, 7) ?? ''}.pdf`);
}

//------------------------ New Payslip page component
// Current payroll slips with Basic, B.R.A and Total Basic details.
export default function NewPayslip() {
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
    const [areaMode, setAreaMode] = useState<'all' | 'select'>('all');
    const [aresno, setAresno] = useState('');

    //------------------------ Load initial options
    useEffect(() => {
        void (async () => {
            try {
                //------------------------ Fetch payslip options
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

    //------------------------ Reload employees on filter change
    useEffect(() => {
        if (!options) {
            return;
        }
        let cancelled = false;
        void (async () => {
            setLoadingEmployees(true);
            try {
                const params = new URLSearchParams();
                if (areaMode === 'select' && aresno) {
                    params.set('aresno', aresno);
                }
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
                //------------------------ Fetch filtered employees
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
    }, [alive, options, areaMode, aresno, locMode, locsno, depMode, depsno, secMode, secsno]);

    //------------------------ Handle payslip print submission
    async function handlePrint(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');

        if (!can('new_payslip')) {
            setError('You do not have permission to view new pay slips');
            return;
        }
        if (areaMode === 'select' && !aresno) {
            setError('Please select an Area');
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
                empsno1,
                empsno2,
                noslp: String(nSlips),
            });
            if (areaMode === 'select' && aresno) {
                params.set('aresno', aresno);
            }
            if (locMode === 'select' && locsno) {
                params.set('locsno', locsno);
            }
            if (depMode === 'select' && depsno) {
                params.set('depsno', depsno);
            }
            if (secMode === 'select' && secsno) {
                params.set('secsno', secsno);
            }

            //------------------------ Fetch payslip print data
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

    //------------------------ Handle filter reset
    function handleReload(): void {
        setLocMode('all');
        setLocsno('');
        setDepMode('all');
        setDepsno('');
        setSecMode('all');
        setSecsno('');
        setNoslp('1');
        setAreaMode('all');
        setAresno('');
        setError('');
        if (options) {
            setEmployees(options.employees);
            setEmpsno1(options.defaultFrom);
            setEmpsno2(options.defaultTo);
        }
    }

    //------------------------ Render loading and page view
    if (loadingOptions) {
        return <Loading />;
    }

    const periodLabel = formatPeriod(options?.period ?? null);
    const ready = !loadingEmployees && employees.length > 0;

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">
                        New Pay Slip{periodLabel ? ` - ${periodLabel}` : ''}
                    </h4>
                    <div className="text-muted small">Print current payroll slips with Basic, B.R.A and Total Basic details</div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload} disabled={printing}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {error ? <AlertBox message={error} /> : null}
            {!loadingEmployees && employees.length === 0 ? <div className="alert alert-info">No active employees match these filters.</div> : null}

            <form className="card-soft" onSubmit={(e) => void handlePrint(e)}>
                <fieldset disabled={printing}>
                <div className="card-head">
                    <i className="bi bi-printer"></i> New Pay Slip Options
                </div>
                <div className="card-body-pad">
                    <div className="row g-3 mb-3"><div className="col-md-4">
                        <div className="p-3 rounded-3 border" style={{ background: '#fbfaff' }}>
                            <div className="d-flex justify-content-between mb-2"><span className="form-label mb-0">Area</span><div className="d-flex gap-2 small">
                                {(['all', 'select'] as const).map(mode => <label key={mode}><input type="radio" name="areaMode" className="form-check-input me-1"
                                        checked={areaMode === mode} onChange={() => {
                                            setAreaMode(mode);
                                            setAresno('');
                                        }} />{mode === 'all' ? 'All' : 'Select'}</label>)}
                            </div></div>
                            {areaMode === 'select' ? <Select id="aresno" value={aresno} disabled={printing} onChange={e => setAresno(e.target.value)}>
                                <option value="">-- Select Area --</option>{options?.areas.map(area => <option key={area.syssno} value={area.syssno}>{area.sysdes}</option>)}
                            </Select> : <div className="small text-muted">All areas included</div>}
                        </div>
                    </div></div>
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
                                        <Select disabled={printing} id="locsno" value={locsno} onChange={(e) => setLocsno(e.target.value)}>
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
                                        <Select disabled={printing} id="depsno" value={depsno} onChange={(e) => setDepsno(e.target.value)}>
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
                                        <Select disabled={printing} id="secsno" value={secsno} onChange={(e) => setSecsno(e.target.value)}>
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
                            <Select id="empsno1" value={empsno1} disabled={printing || loadingEmployees} onChange={(e) => setEmpsno1(e.target.value)}>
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
                            <Select id="empsno2" value={empsno2} disabled={printing || loadingEmployees} onChange={(e) => setEmpsno2(e.target.value)}>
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
                        <button type="submit" className="btn btn-primary" disabled={printing || !ready || !can('new_payslip')}>
                            <i className="bi bi-printer me-1"></i>
                            {printing ? 'Generating PDF...' : 'PRINT'}
                        </button>
                    </div>
                </div>
                </fieldset>
            </form>
        </div>
    );
}
