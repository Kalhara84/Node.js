import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { jsPDF } from 'jspdf';
import { request } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

//------------------------ Data types for Pay Slip report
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

type SlipSection = {
    category: 'EARNINGS' | 'DEDUCTIONS' | 'OTHERS';
    items: Array<{ trntyp: string; sysdes: string; trnamt: number }>;
    total: number | null;
};

type PaySlipRecord = {
    slipNo: number;
    empsno: number;
    empeno: number;
    empnam: string;
    locnam: string;
    depdes: string;
    empepfno: number | null;
    empidno: string;
    workdays: number | string;
    nopdays: number;
    otText: string;
    latemin: number;
    gratuity: number | null;
    basicLine: string;
    isTempDept: boolean;
    persal: number;
    sections: SlipSection[];
};

type PrintResponse = {
    period: string | null;
    noslp: number;
    slips: PaySlipRecord[];
};

//------------------------ API call helper for Pay Slip
const call = <T,>(path: string): Promise<T> => request<T>('/p_payslipnew' + path);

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

//------------------------ Generate multi-column Landscape A4 Pay Slip PDF
// Generate multi-column Landscape A4 Pay Slip PDF matching p_payslipnew.php
function generateSlipsPdf(data: PrintResponse): void {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const px = 842;
    const py = 595;
    const ch = 12;
    const colWidth = 210;
    const noCol = data.noslp;
    const periodLabel = formatPeriod(data.period);

    let pg = 0;
    let colIdx = 1;
    let spx = 8;

    const drawPageHeading = () => {
        if (pg > 0) {
            doc.addPage();
        }
        pg += 1;

        doc.setFont('courier', 'normal');
        doc.setFontSize(10);
        doc.text(`- ${pg} -`, px / 2, py - 12, { align: 'center' });

        // Vertical column separators (210, 420, 630)
        doc.setLineWidth(0.5);
        doc.line(210, 10, 210, py - 24);
        doc.line(420, 10, 420, py - 24);
        doc.line(630, 10, 630, py - 24);
    };

    drawPageHeading();

    for (const slip of data.slips) {
        if (colIdx > noCol) {
            drawPageHeading();
            spx = 8;
            colIdx = 1;
        }

        const rightX = spx + colWidth - 18;
        let ly = 24;

        doc.setFont('courier', 'bold');
        doc.setFontSize(9);
        doc.text('******* PAY SLIP *******', spx + (colWidth - 16) / 2, ly, { align: 'center' });

        ly += ch * 2;
        doc.setFontSize(8);
        doc.text(slip.locnam, spx, ly);
        ly += ch;
        doc.text('PAY SLIP', spx, ly);
        doc.text(periodLabel, rightX, ly, { align: 'right' });
        ly += ch;
        doc.text('SLIP NO', spx, ly);
        doc.text(String(slip.slipNo), rightX, ly, { align: 'right' });
        ly += ch;
        doc.text(slip.empnam.slice(0, 32), spx, ly);
        ly += ch;
        doc.text('E.P.F NO', spx, ly);
        doc.text(String(slip.empepfno ?? ''), rightX, ly, { align: 'right' });
        ly += ch;
        doc.text('DEPT', spx, ly);
        doc.text(slip.depdes.slice(0, 22), rightX, ly, { align: 'right' });
        ly += ch;
        doc.text('NIC', spx, ly);
        doc.text(slip.empidno, rightX, ly, { align: 'right' });
        ly += ch;
        doc.text('WORKING DAYS(MON)', spx, ly);
        doc.text(String(slip.workdays ?? ''), rightX, ly, { align: 'right' });
        ly += ch;
        doc.text('DAYS NOPAY', spx, ly);
        doc.text(String(slip.nopdays), rightX, ly, { align: 'right' });
        ly += ch;
        doc.text('OT HRS*RATE', spx, ly);
        doc.text(`${slip.otText}*1.5`, rightX, ly, { align: 'right' });
        ly += ch;
        doc.text('LATE MIN', spx, ly);
        doc.text(String(slip.latemin), rightX, ly, { align: 'right' });
        ly += ch;
        doc.text('GRATUITY AMT', spx, ly);
        doc.text(slip.gratuity !== null ? String(slip.gratuity) : '', rightX, ly, { align: 'right' });
        ly += ch;
        if (slip.basicLine) {
            doc.text(slip.basicLine, spx, ly);
        }
        ly += 6;
        doc.line(spx, ly, rightX, ly);
        ly += ch;

        for (const section of slip.sections) {
            doc.setFont('courier', 'bold');
            doc.setFontSize(8);
            doc.text(section.category, spx, ly);
            doc.line(spx, ly + 1.5, spx + doc.getTextWidth(section.category), ly + 1.5);
            ly += ch;

            for (const item of section.items) {
                doc.setFont('courier', item.trntyp === '092' ? 'bold' : 'normal');
                doc.setFontSize(8);
                doc.text(item.sysdes.slice(0, 22), spx, ly);
                doc.text(fmtAmt(item.trnamt), rightX, ly, { align: 'right' });
                ly += item.trntyp === '092' ? ch * 1.5 : ch;
            }

            if (section.total !== null) {
                doc.setFont('courier', 'bold');
                doc.text('TOTAL :', spx, ly);
                const totalStr = fmtAmt(section.total);
                doc.text(totalStr, rightX, ly, { align: 'right' });
                doc.line(rightX - doc.getTextWidth(totalStr), ly + 1.5, rightX, ly + 1.5);
                ly += 1.5 * ch;
            }
        }

        if (slip.isTempDept) {
            ly += ch;
            doc.setFont('courier', 'normal');
            doc.text('PERDAY RATE', spx, ly);
            doc.text(String(slip.persal), rightX, ly, { align: 'right' });
        }

        spx += colWidth;
        colIdx += 1;
    }

    const blobUrl = doc.output('bloburl');
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
}

// Render Pay Slip (p_payslipnew) multi-column report page
//------------------------ Pay Slip (p_payslipnew) page
export default function PPayslipnew() {
    //------------------------ Component and filter states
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
    const [noslp, setNoslp] = useState('4');

    //------------------------ Load initial options and employees
    useEffect(() => {
        void (async () => {
            try {
                //------------------------ Fetch initial pay slip options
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

    //------------------------ Reload employee list when filters change
    useEffect(() => {
        if (!options) {
            return;
        }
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
                //------------------------ Fetch filtered employees
                const res = await call<{ employees: EmployeeOption[] }>(`/employees${qs ? `?${qs}` : ''}`);
                if (!alive()) {
                    return;
                }
                setEmployees(res.employees);
                setEmpsno1(res.employees[0]?.empeno ? String(res.employees[0].empeno) : '');
                setEmpsno2(
                    res.employees.length > 0 ? String(res.employees[res.employees.length - 1].empeno) : ''
                );
            } catch (e) {
                if (!alive()) {
                    return;
                }
                setError(errMsg(e));
            } finally {
                if (alive()) {
                    setLoadingEmployees(false);
                }
            }
        })();
    }, [alive, options, locMode, locsno, depMode, depsno, secMode, secsno]);

    //------------------------ Handle pay slip print submission
    async function handlePrint(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');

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
            if (locMode === 'select' && locsno) {
                params.set('locsno', locsno);
            }
            if (depMode === 'select' && depsno) {
                params.set('depsno', depsno);
            }
            if (secMode === 'select' && secsno) {
                params.set('secsno', secsno);
            }

            //------------------------ Fetch pay slip print data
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

    //------------------------ Handle filter reset and reload
    function handleReload(): void {
        setLocMode('all');
        setLocsno('');
        setDepMode('all');
        setDepsno('');
        setSecMode('all');
        setSecsno('');
        setNoslp('4');
        setError('');
        if (options) {
            setEmployees(options.employees);
            setEmpsno1(options.defaultFrom);
            setEmpsno2(options.defaultTo);
        }
    }

    //------------------------ Render loading state and Pay Slip form
    if (loadingOptions) {
        return <Loading />;
    }

    const periodLabel = formatPeriod(options?.period ?? null);

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">
                        Pay Slip{periodLabel ? ` - ${periodLabel}` : ''}
                    </h4>
                    <div className="text-muted small">Print multi-column employee pay slips</div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {error ? <AlertBox message={error} /> : null}

            <form className="card-soft" onSubmit={(e) => void handlePrint(e)}>
                <div className="card-head">
                    <i className="bi bi-printer"></i> Pay Slip Print Options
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
                            <Select id="empsno1" value={empsno1} onChange={(e) => setEmpsno1(e.target.value)}>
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
                            <Select id="empsno2" value={empsno2} onChange={(e) => setEmpsno2(e.target.value)}>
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
                        <button type="submit" className="btn btn-primary" disabled={printing}>
                            <i className="bi bi-printer me-1"></i>
                            {printing ? 'Generating PDF...' : 'PRINT'}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}
