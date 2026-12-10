import { useEffect, useRef, useState } from 'react';
import { request, can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

type Employee = { empeno: number; empnam: string };
type Options = { departments: Array<{ depsno: number; depdes: string }>; employees: Employee[]; period: string | null };
type Item = { trntyp: string; sysdes: string; syssin: string; systam: string; trnamt: number };
type Slip = {
    empsno: number; empeno: number; empnam: string; designation: string; gender: string;
    department: string; company: string; bankAccount: string; bank: string; branch: string;
    sections: Array<{ category: string; items: Item[]; total: number | null }>;
    earnings: number; deductions: number; netPay: number;
};
type Report = { period: string | null; slips: Slip[] };
const screen = 'p_disppayslp_alllangempall';

//------------------------ API call helper
const call = <T,>(path: string) => request<T>('/p_disppayslpAllLangEmpAll' + path);
const money = (value: number) => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Native printing preserves complex-script shaping and searchable Unicode text.
const printCss = `
@page { size: A4 portrait; margin: 5mm 7mm; }
.ml-output { color:#000; background:#fff; font-family:Arial,'Nirmala UI',sans-serif; }
.ml-sheet { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr); gap:12pt; padding:0; margin:0 0 14pt; }
.ml-slip { min-width:0; font-size:6pt; line-height:1.12; }
.ml-slip table { width:100%; border-collapse:collapse; table-layout:fixed; }
.ml-slip th,.ml-slip td { padding:0.5pt 0; border:0; vertical-align:top; font-size:inherit; color:#000; background:transparent; overflow-wrap:anywhere; text-align:left; }
.ml-slip th { font-weight:700; }
.ml-slip .ml-amount { width:20%; text-align:right; white-space:nowrap; padding-left:4pt; }
.ml-slip .ml-details th { width:58%; padding-right:4pt; }
.ml-title { font-size:8pt; font-weight:700; margin:0 0 1pt; line-height:1.15; }
.ml-details { margin-top:1.5pt; margin-bottom:3pt; }
.ml-details .ml-emp th,.ml-details .ml-emp td { font-size:7pt; font-weight:700; }
.ml-category td { font-size:7pt; font-weight:700; padding-top:2pt; }
.ml-total th { padding-top:1pt; }
.ml-net td { border-top:1px solid #000; font-size:7pt; font-weight:700; padding-top:1.5pt; }
.ml-bank { font-size:6.5pt; font-weight:700; margin-top:1pt; line-height:1.15; }
.ml-si { font-family:'Iskoola Pota','Nirmala UI',sans-serif; }
.ml-ta { font-family:Latha,'Nirmala UI',sans-serif; }
@media print {
    .ml-output { width:196mm; }
    .ml-sheet { width:196mm; grid-template-columns:repeat(2,minmax(0,1fr)); align-items:start; gap:6mm; break-inside:avoid; page-break-inside:avoid; break-after:page; page-break-after:always; margin:0; }
    .ml-sheet:last-child { break-after:auto; page-break-after:auto; }
    .ml-slip { break-inside:avoid; page-break-inside:avoid; }
    .ml-slip tr { break-inside:avoid; page-break-inside:avoid; }
}
@media screen and (max-width:700px) { .ml-sheet { grid-template-columns:1fr; } .ml-slip { font-size:9px; } }
`;

//------------------------ Single pay slip card view
function SlipView({ slip, period }: { slip: Slip; period: string | null }) {
    const year = period?.slice(0, 4) ?? '';
    const month = period && /^\d{4}-\d{2}/.test(period) ? new Date(Number(year), Number(period.slice(5, 7)) - 1, 1).toLocaleDateString('en-US', { month: 'short' }) : '';
    return <article className="ml-slip">
        <h2 className="ml-title">{slip.company}</h2>
        <h2 className="ml-title ml-si" lang="si">වැටුප් වාර්තාව</h2>
        <h2 className="ml-title ml-ta" lang="ta">சம்பளச் சீட்டு</h2>
        <table className="ml-details"><tbody>
            <tr><th>Year වර්ෂය ஆண்டு</th><td>{year}</td></tr>
            <tr><th>Month මාසය மாதம்</th><td>{month}</td></tr>
            <tr className="ml-emp"><th>Emp No සේවා අංකය தொழில் இலக்கம்</th><td>{slip.empeno}</td></tr>
            <tr><th>Full Name සම්පූර්ණ නම பெயர்</th><td>{slip.empnam}</td></tr>
            <tr><th>Designation තනතුර பதவி</th><td>{slip.designation}</td></tr>
            <tr><th>Gender ස්ත්‍රී පුරුෂ භාවය பாலினம்</th><td>{slip.gender}</td></tr>
            <tr><th>Department අංශය பிரிவு</th><td>{slip.department}</td></tr>
        </tbody></table>
        <table><colgroup><col style={{ width: '79%' }} /><col style={{ width: '21%' }} /></colgroup><tbody>{slip.sections.map(section => <Section key={section.category} section={section} />)}
            <tr className="ml-net"><td>NET PAY <span className="ml-si" lang="si">ශුද්ධ වැටුප</span> <span className="ml-ta" lang="ta">நிகர சம்பளம்</span> :</td><td className="ml-amount">{money(slip.netPay)}</td></tr>
        </tbody></table>
        <div className="ml-bank">Bank Pay: {slip.bankAccount}</div>
        <div className="ml-bank">Bank: {slip.bank} &nbsp; Branch: {slip.branch}</div>
    </article>;
}

//------------------------ Pay slip category section rows
function Section({ section }: { section: Slip['sections'][number] }) {
    return <>
        <tr className="ml-category"><td colSpan={2}>{section.category}</td></tr>
        {section.items.map(item => <tr key={item.trntyp}><td>{item.sysdes}{' '}
            <span className="ml-si" lang="si">{item.syssin}</span>{' '}
            <span className="ml-ta" lang="ta">{item.systam}</span>
        </td><td className="ml-amount">{item.trnamt.toFixed(2)}</td></tr>)}
        {section.total !== null && <tr className="ml-total"><th>Total :</th><th className="ml-amount">{money(section.total)}</th></tr>}
    </>;
}

//------------------------ Multilingual Pay Slips (p_disppayslp_alllangempall) page
export default function PDisppayslpAllLangEmpAll() {
    const alive = useAlive();
    const [options, setOptions] = useState<Options | null>(null);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [selected, setSelected] = useState(false);
    const [department, setDepartment] = useState('');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [loadingEmployees, setLoadingEmployees] = useState(false);
    const [loading, setLoading] = useState(false);
    const [report, setReport] = useState<Report | null>(null);
    const [error, setError] = useState('');
    const output = useRef<HTMLDivElement>(null);

    //------------------------ Load initial filter options
    useEffect(() => {
        call<Options>('/options').then(data => {
            if (alive()) {
                setOptions(data);
            }
        }, e => {
            if (alive()) {
                setError(errMsg(e));
            }
        });
    }, [alive]);
    //------------------------ Load employees for selected department
    useEffect(() => {
        if (!options) {
            return;
        }
        let cancelled = false;
        setReport(null);
        setEmployees([]);
        setFrom('');
        setTo('');
        if (selected && !department) {
            setLoadingEmployees(false);
            return;
        }
        setLoadingEmployees(true);
        call<{ employees: Employee[] }>('/employees' + (selected ? '?depsno=' + encodeURIComponent(department) : '')).then(data => {
            if (cancelled || !alive()) {
                return;
            }
            setEmployees(data.employees);
            setFrom(String(data.employees[0]?.empeno ?? ''));
            setTo(String(data.employees.at(-1)?.empeno ?? ''));
        }, e => {
            if (!cancelled && alive()) {
                setError(errMsg(e));
            }
        }).finally(() => {
            if (!cancelled && alive()) {
                setLoadingEmployees(false);
            }
        });
        return () => {
            cancelled = true;
        };
    }, [alive, options, selected, department]);

    //------------------------ Display pay slips handler
    async function display() {
        setError('');
        setReport(null);
        if (!can(screen)) {
            setError('You do not have permission to view multilingual pay slips');
            return;
        }
        if ((selected && !department) || !from || !to) {
            setError('Please select the department and employee range');
            return;
        }
        if (Number(from) > Number(to)) {
            setError('From EMP # must not exceed To EMP #');
            return;
        }
        setLoading(true);
        try {
            const params = new URLSearchParams({ empsno1: from, empsno2: to });
            if (selected) {
                params.set('depsno', department);
            }
            //------------------------ Request multilingual pay slips
            const data = await call<Report>('/display?' + params);
            if (alive()) {
                setReport(data);
            }
        } catch (e) {
            if (alive()) {
                setError(errMsg(e));
            }
        }
        finally {
            if (alive()) {
                setLoading(false);
            }
        }
    }

    //------------------------ Print pay slips handler
    async function printSlips() {
        if (!output.current || !report?.slips.length || !can(screen)) {
            return;
        }
        const popup = window.open('', '_blank');
        if (!popup) {
            setError('Please allow the print window to open, then try again.');
            return;
        }
        const doc = popup.document;
        doc.title = 'Print Slip';
        doc.documentElement.lang = 'en';
        const charset = doc.createElement('meta');
        charset.setAttribute('charset', 'UTF-8');
        doc.head.append(charset);
        const style = doc.createElement('style');
        style.textContent = printCss + 'body{margin:0}';
        doc.head.append(style);
        const content = doc.importNode(output.current, true);
        doc.body.append(content);
        // Force font discovery before waiting for Sinhala/Tamil font shaping.
        void doc.body.offsetHeight;
        await doc.fonts.ready;
        if (!popup.closed) {
            popup.focus();
            popup.print();
        }
    }

    if (!options && !error) {
        return <Loading />;
    }
    return <div className="fade-in">
        <div className="d-flex justify-content-between align-items-center mb-3"><div>
            <h4 className="mb-0 fw-semibold">Multilingual Pay Slips</h4><div className="small text-muted">English, Sinhala and Tamil · Two slips per A4 page</div>
        </div><button className="btn btn-outline-secondary btn-sm" disabled={loading} onClick={() => {
            setSelected(false);
            setDepartment('');
            setReport(null);
            setError('');
            setFrom(String(employees[0]?.empeno ?? ''));
            setTo(String(employees.at(-1)?.empeno ?? ''));
        }}>Reload</button></div>
        {error && <AlertBox message={error} />}
        <form className="card-soft mb-3" onSubmit={e => {
            e.preventDefault();
            void display();
        }}><div className="card-head"><i className="bi bi-funnel"></i> Pay Slip Filters</div>
            <div className="card-body-pad"><div className="row g-3">
                <div className="col-md-4"><div className="d-flex gap-3 mb-2"><span className="form-label mb-0">Department</span>
                    {[false, true].map(value => <label key={String(value)}><input type="radio" name="departmentMode" className="form-check-input me-1" checked={selected === value} disabled={loading} onChange={() => {
                        setSelected(value);
                        setDepartment('');
                    }} />{value ? 'Select' : 'All'}</label>)}</div>
                    {selected ? <Select aria-label="Department" value={department} disabled={loading} onChange={e => setDepartment(e.target.value)}><option value="">-- Select Department --</option>{options?.departments.map(d => <option key={d.depsno} value={d.depsno}>{d.depdes}</option>)}</Select> : <div className="small text-muted">All departments included</div>}
                </div>
                {(['From', 'To'] as const).map(label => <div className="col-md-4" key={label}><label className="form-label" htmlFor={'ml' + label}>{label} EMP # *</label>
                    <Select id={'ml' + label} value={label === 'From' ? from : to} disabled={loading || loadingEmployees} onChange={e => {
                        (label === 'From' ? setFrom : setTo)(e.target.value);
                        setReport(null);
                    }}>
                        <option value="">-- Select Employee --</option>{employees.map(employee => <option key={employee.empeno} value={employee.empeno}>{employee.empeno} - {employee.empnam}</option>)}
                    </Select></div>)}
            </div><div className="d-flex justify-content-end gap-2 mt-3"><button className="btn btn-primary" disabled={loading || loadingEmployees || !employees.length}>{loading ? 'Loading...' : 'DISPLAY'}</button>
                <button type="button" className="btn btn-outline-primary" disabled={!report?.slips.length || loading} onClick={() => void printSlips()}><i className="bi bi-printer me-1"></i>Print Slips / Save PDF</button></div></div>
        </form>
        {report?.slips.length === 0 && <div className="alert alert-info">No payroll records found for the selected employees.</div>}
        {report && report.slips.length > 0 && <div className="card-soft"><div className="card-body-pad">
            <style>{printCss}</style><div ref={output} className="ml-output">
                {Array.from({ length: Math.ceil(report.slips.length / 2) }, (_, index) => <div className="ml-sheet" key={index}>{report.slips.slice(index * 2, index * 2 + 2).map(slip => <SlipView key={slip.empsno} slip={slip} period={report.period} />)}</div>)}
            </div>
        </div></div>}
    </div>;
}
