import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { request, can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

//------------------------ Types and interfaces
type DepartmentOption = {
    depsno: number;
    depdes: string | null;
};

type EmployeeOption = {
    empsno: number;
    empeno: number;
    empnam: string;
    empdepsno: number | null;
};

type OptionsData = {
    departments: DepartmentOption[];
    employees: EmployeeOption[];
    period: string | null;
    companyName: string;
};

type PaySlipItem = {
    trntyp: string;
    sysdes: string;
    trnamt: number;
};

type PaySlipSection = {
    category: 'EARNINGS' | 'DEDUCTIONS' | 'OTHERS';
    items: PaySlipItem[];
    total: number | null;
};

type PaySlipData = {
    companyName: string;
    period: string | null;
    employee: {
        empsno: number;
        empeno: number;
        empnam: string;
        label: string;
    } | null;
    sections: PaySlipSection[];
    user: string;
    generatedAt: string;
};

//------------------------ Display payslip API helper
const call = <T,>(path: string): Promise<T> => request<T>('/p_disppayslp' + path);

//------------------------ Formatting helpers
// Format YYYY-MM-DD as MMM-YYYY (matching PHP substr($te_frddtf, -8))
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

// Format number with 2 decimals and thousands separator
function formatAmount(value: number): string {
    return value.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
}

//------------------------ Generate payslip PDF
// Use the same grouped amounts for the preview and paginated A4 PDF.
function printPaySlipPdf(data: PaySlipData): void {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const body = data.sections.flatMap(section => [
        [{ content: section.category, colSpan: 3, styles: { fontStyle: 'bold' as const, fillColor: [238, 236, 248] as [number, number, number] } }],
        ...section.items.map((item, i) => [String(i + 1), item.sysdes, formatAmount(item.trnamt)]),
        ...(section.total === null ? [] : [[{ content: 'TOTAL', colSpan: 2, styles: { fontStyle: 'bold' as const } }, formatAmount(section.total)]]),
    ]);
    const width = doc.internal.pageSize.getWidth();
    const nameLines: string[] = doc.splitTextToSize(`Name: ${data.employee?.label ?? ''}`, width - 48);
    const companyLines: string[] = doc.splitTextToSize(data.companyName, width - 48);
    const startY = 70 + (companyLines.length + nameLines.length) * 12;
    autoTable(doc, {
        head: [['#', 'Type', 'Amount']], body, startY, theme: 'grid', rowPageBreak: 'avoid',
        margin: { top: startY, bottom: 40, left: 24, right: 24 },
        styles: { fontSize: 10, cellPadding: 5 }, headStyles: { fillColor: [79, 70, 145] },
        columnStyles: { 0: { cellWidth: 30 }, 2: { halign: 'right', cellWidth: 110 } },
        didDrawPage: () => {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(14);
            doc.text('PAY SLIP', width / 2, 28, { align: 'center' });
            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            let y = 48;
            doc.text(companyLines, 24, y);
            y += companyLines.length * 12;
            doc.text(nameLines, 24, y);
            y += nameLines.length * 12;
            doc.text(`Month: ${formatPeriod(data.period)}`, 24, y);
        },
    });
    const pages = doc.getNumberOfPages();
    for (let page = 1; page <= pages; page++) {
        doc.setPage(page);
        doc.setFontSize(8);
        const y = doc.internal.pageSize.getHeight() - 16;
        doc.text(`USER: ${data.user}  ${new Date(data.generatedAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' })}`, 24, y);
        doc.text(`Page ${page} of ${pages}`, width - 24, y, { align: 'right' });
    }
    doc.save(`Pay_Slip_${data.employee?.empeno ?? ''}_${data.period?.slice(0, 7) ?? ''}.pdf`);
}

//------------------------ Display Pay Slip page component
// Render Display Pay Slip page
export default function PDisppayslp() {
    const alive = useAlive();
    const employeeRequest = useRef(0);
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [employees, setEmployees] = useState<EmployeeOption[]>([]);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [loadingSlip, setLoadingSlip] = useState(false);
    const [printing, setPrinting] = useState(false);
    const [error, setError] = useState('');

    // Filter states
    const [depMode, setDepMode] = useState<'all' | 'select'>('all');
    const [depsno, setDepsno] = useState('');
    const [empsno, setEmpsno] = useState('');

    // Displayed pay slip data
    const [paySlip, setPaySlip] = useState<PaySlipData | null>(null);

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

    //------------------------ Reload employees for selected department
    async function reloadEmployees(selectedDepsno: string): Promise<void> {
        const revision = ++employeeRequest.current;
        setEmployees([]);
        setLoadingEmployees(true);
        try {
            const qs = selectedDepsno ? `?depsno=${encodeURIComponent(selectedDepsno)}` : '';
            //------------------------ Fetch filtered employees
            const data = await call<{ employees: EmployeeOption[] }>(`/employees${qs}`);
            if (!alive() || revision !== employeeRequest.current) {
                return;
            }
            setEmployees(data.employees);
        } catch (e) {
            if (!alive() || revision !== employeeRequest.current) {
                return;
            }
            setError(errMsg(e));
        } finally {
            if (alive() && revision === employeeRequest.current) {
                setLoadingEmployees(false);
            }
        }
    }

    //------------------------ Validate filter selection
    function validate(): boolean {
        if (!can('p_disppayslp')) {
            setError('You do not have permission to view this pay slip');
            return false;
        }
        if (depMode === 'select' && !depsno) {
            setError('Please select a department');
            return false;
        }
        if (!empsno) {
            setError('Please select an employee');
            return false;
        }
        return true;
    }

    //------------------------ Fetch employee payslip data
    async function fetchPaySlip(print = false): Promise<PaySlipData | null> {
        if (!validate()) {
            return null;
        }
        const params = new URLSearchParams({ empsno });
        if (depMode === 'select' && depsno) {
            params.set('depsno', depsno);
        }
        return call<PaySlipData>(`/${print ? 'print' : 'display'}?${params.toString()}`);
    }

    //------------------------ Handle display payslip submission
    async function handleDisplay(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');
        if (!validate()) {
            return;
        }

        setPaySlip(null);
        setLoadingSlip(true);
        try {
            const data = await fetchPaySlip();
            if (!alive() || !data) {
                return;
            }
            setPaySlip(data);
        } catch (err) {
            if (!alive()) {
                return;
            }
            setError(errMsg(err));
        } finally {
            if (alive()) {
                setLoadingSlip(false);
            }
        }
    }

    //------------------------ Handle print payslip action
    async function handlePrint(): Promise<void> {
        setError('');
        if (!validate()) {
            return;
        }

        setPaySlip(null);
        setPrinting(true);
        try {
            const data = await fetchPaySlip(true);
            if (!alive() || !data) {
                return;
            }
            setPaySlip(data);
            if (data.sections.length === 0) {
                setError('No Records');
                return;
            }
            printPaySlipPdf(data);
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
        employeeRequest.current++;
        setLoadingEmployees(false);
        setDepMode('all');
        setDepsno('');
        setEmpsno('');
        setPaySlip(null);
        setError('');
        if (options) {
            setEmployees(options.employees);
        }
    }

    //------------------------ Render loading and page view
    if (loadingOptions) {
        return <Loading />;
    }

    const periodLabel = formatPeriod(options?.period ?? null);

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">
                        Employee Pay Slip{periodLabel ? ` - ${periodLabel}` : ''}
                    </h4>
                </div>
                <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={handleReload}
                    disabled={loadingSlip || printing || loadingEmployees}
                >
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {error ? <AlertBox message={error} /> : null}

            <form className="card-soft mb-4" onSubmit={(e) => void handleDisplay(e)}>
                <div className="card-head">
                    <i className="bi bi-sliders"></i> Pay Slip Filters
                </div>
                <div className="card-body-pad">
                    <div className="row g-3">
                        <div className="col-md-6">
                            <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                <div className="d-flex justify-content-between align-items-center mb-2">
                                    <span className="form-label mb-0">Department</span>
                                    <div className="d-flex gap-2 small">
                                        <label className="form-check-label">
                                            <input
                                                disabled={loadingSlip || printing}
                                                type="radio"
                                                className="form-check-input me-1"
                                                name="depMode"
                                                checked={depMode === 'all'}
                                                onChange={() => {
                                                    setDepMode('all');
                                                    setDepsno('');
                                                    setEmpsno('');
                                                    setPaySlip(null);
                                                    void reloadEmployees('');
                                                }}
                                            />
                                            All
                                        </label>
                                        <label className="form-check-label">
                                            <input
                                                disabled={loadingSlip || printing}
                                                type="radio"
                                                className="form-check-input me-1"
                                                name="depMode"
                                                checked={depMode === 'select'}
                                                onChange={() => {
                                                    setDepMode('select');
                                                    setEmpsno('');
                                                    setPaySlip(null);
                                                }}
                                            />
                                            Select
                                        </label>
                                    </div>
                                </div>
                                {depMode === 'select' ? (
                                    <Select
                                        disabled={loadingSlip || printing}
                                        id="depsno"
                                        value={depsno}
                                        onChange={(e) => {
                                            const nextDep = e.target.value;
                                            setDepsno(nextDep);
                                            setEmpsno('');
                                            setPaySlip(null);
                                            void reloadEmployees(nextDep);
                                        }}
                                    >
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

                        <div className="col-md-6">
                            <div className="p-3 rounded-3 border h-100" style={{ background: '#fbfaff' }}>
                                <label className="form-label" htmlFor="empsno">
                                    EMP # * {loadingEmployees ? <span className="text-muted small">(loading...)</span> : null}
                                </label>
                                <Select
                                    disabled={loadingSlip || printing || loadingEmployees}
                                    id="empsno"
                                    value={empsno}
                                    onChange={(e) => {
                                        setEmpsno(e.target.value);
                                        setPaySlip(null);
                                    }}
                                >
                                    <option value="">-- Select Employee --</option>
                                    {employees.map((emp) => (
                                        <option key={emp.empsno} value={emp.empsno}>
                                            {emp.empeno} - {emp.empnam}
                                        </option>
                                    ))}
                                </Select>
                            </div>
                        </div>
                    </div>

                    <div className="d-flex justify-content-end gap-2 mt-3">
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loadingSlip || printing || loadingEmployees}
                        >
                            <i className="bi bi-search me-1"></i>
                            {loadingSlip ? 'Loading...' : 'DISPLAY'}
                        </button>
                        <button
                            type="button"
                            className="btn btn-outline-primary"
                            disabled={loadingSlip || printing || loadingEmployees}
                            onClick={() => void handlePrint()}
                        >
                            <i className="bi bi-printer me-1"></i>
                            {printing ? 'Generating...' : 'PRINT'}
                        </button>
                    </div>
                </div>
            </form>

            {paySlip ? (
                paySlip.sections.length === 0 ? (
                    <div className="card-soft">
                        <div className="card-body-pad text-center text-danger py-4">
                            No Records
                        </div>
                    </div>
                ) : (
                    <div className="card-soft">
                        <div className="card-head d-flex flex-wrap justify-content-between align-items-center gap-2">
                            <span>
                                <i className="bi bi-receipt me-1"></i>
                                {paySlip.employee?.label ?? 'Pay Slip'}
                            </span>
                            <span className="small text-muted">
                                {paySlip.companyName}
                                {formatPeriod(paySlip.period) ? ` | ${formatPeriod(paySlip.period)}` : ''}
                            </span>
                        </div>
                        <div className="table-responsive">
                            <table className="table table-sm table-hover align-middle mb-0">
                                <thead>
                                    <tr>
                                        <th style={{ width: '56px' }} className="text-end">#</th>
                                        <th>Type</th>
                                        <th style={{ width: '160px' }} className="text-end">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {paySlip.sections.map((section) => (
                                        <SectionRows key={section.category} section={section} />
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )
            ) : null}
        </div>
    );
}

//------------------------ Payslip section rows component
function SectionRows({ section }: { section: PaySlipSection }) {
    return (
        <>
            <tr style={{ background: '#4bbbba', color: '#ffffff' }}>
                <td colSpan={3} className="fw-semibold text-center py-1">
                    {section.category}
                </td>
            </tr>
            {section.items.map((item, idx) => (
                <tr key={`${section.category}-${item.trntyp}-${idx}`}>
                    <td className="text-end text-muted">{idx + 1}.</td>
                    <td>{item.sysdes}</td>
                    <td className="text-end">{formatAmount(item.trnamt)}</td>
                </tr>
            ))}
            {section.total !== null ? (
                <tr className="table-light fw-semibold">
                    <td colSpan={2} className="text-end">Total :</td>
                    <td className="text-end">{formatAmount(section.total)}</td>
                </tr>
            ) : null}
        </>
    );
}
