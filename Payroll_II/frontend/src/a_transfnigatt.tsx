import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { can, request } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
import Select from './Select.tsx';
import { useAlive } from './App.tsx';

type OptionsData = {
    period: string;
    locations: Array<{ locsno: number; locnam: string }>;
    departments: Array<{ depsno: number; depdes: string }>;
    sections: Array<{ syssno: number; sysdes: string }>;
    areas: Array<{ syssno: number; sysdes: string }>;
};

type AttendanceRow = {
    empsno: number;
    empepfno: string;
    empnam: string;
    locnam: string;
    depdes: string;
    nigcoun: number;
    amount: number;
};

type PreviewData = {
    period: string;
    rows: AttendanceRow[];
};

type FilterKey = 'locsno' | 'depsno' | 'secsno' | 'aresno';
type FilterValues = Record<FilterKey, string>;
type FilterOption = { id: number; name: string };

const filterKeys: FilterKey[] = ['locsno', 'depsno', 'secsno', 'aresno'];
const filterLabels = ['Location', 'Department', 'Section', 'Area'];
const emptyFilters: FilterValues = { locsno: '', depsno: '', secsno: '', aresno: '' };

//------------------------ Transfer Night Attendance INC Payroll (a_transfnigatt) page
export default function ATransfnigatt() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [selected, setSelected] = useState<FilterValues>(emptyFilters);
    const [modes, setModes] = useState<FilterValues>(emptyFilters);
    const [preview, setPreview] = useState<PreviewData | null>(null);
    const [busy, setBusy] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [reload, setReload] = useState(0);

    //------------------------ Load filter options on mount or reload
    useEffect(() => {
        let cancelled = false;

        async function loadOptions(): Promise<void> {
            setLoading(true);
            try {
                //------------------------ Request night attendance filter options
                const data = await request<OptionsData>('/a_transfnigatt/options');
                if (!cancelled) {
                    setOptions(data);
                }
            }
            catch (err) {
                if (!cancelled) {
                    setError(errMsg(err));
                }
            }
            finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        void loadOptions();
        return () => {
            cancelled = true;
        };
    }, [reload]);

    //------------------------ Collect and validate selected filters
    function getFilters(): FilterValues {
        const params = { ...emptyFilters };
        for (let index = 0; index < filterKeys.length; index += 1) {
            const key = filterKeys[index];
            if (modes[key] === 'select') {
                if (!selected[key]) {
                    throw new Error(`Please select ${filterLabels[index]}`);
                }
                params[key] = selected[key];
            }
        }
        return params;
    }

    //------------------------ Check night attendance records matching selected filters
    async function handleCheck(event: FormEvent): Promise<void> {
        event.preventDefault();
        setError('');
        setNotice('');
        setPreview(null);
        setBusy(true);
        try {
            const params = new URLSearchParams(getFilters());
            //------------------------ Request night attendance preview rows
            const result = await request<PreviewData>(`/a_transfnigatt/check?${params}`);
            if (alive()) {
                setPreview(result);
            }
        }
        catch (err) {
            if (alive()) {
                setError(errMsg(err));
            }
        }
        finally {
            if (alive()) {
                setBusy(false);
            }
        }
    }

    //------------------------ Save night attendance payroll transfer
    async function handleSave(): Promise<void> {
        if (!preview || preview.rows.length === 0 || busy) {
            return;
        }

        setError('');
        setNotice('');
        setBusy(true);
        try {
            const params = getFilters();
            //------------------------ Submit night attendance payroll transfer
            const result = await request<{ message: string }>('/a_transfnigatt/save', {
                method: 'POST',
                body: JSON.stringify({ ...params, period: preview.period }),
            });
            if (alive()) {
                setNotice(result.message);
                setPreview(null);
            }
        }
        catch (err) {
            if (alive()) {
                setError(errMsg(err));
            }
        }
        finally {
            if (alive()) {
                setBusy(false);
            }
        }
    }

    //------------------------ Reset filters and reload page data
    function handleReload(): void {
        setSelected(emptyFilters);
        setModes(emptyFilters);
        setPreview(null);
        setOptions(null);
        setError('');
        setNotice('');
        setReload(reload + 1);
    }

    //------------------------ Toggle filter mode between all and select
    function changeMode(key: FilterKey, mode: string): void {
        setModes({ ...modes, [key]: mode });
        setSelected({ ...selected, [key]: '' });
        setPreview(null);
        setNotice('');
    }

    //------------------------ Update selected filter value
    function changeSelection(key: FilterKey, value: string): void {
        setSelected({ ...selected, [key]: value });
        setPreview(null);
        setNotice('');
    }

    //------------------------ Build dropdown options for a filter key
    function getOptions(key: FilterKey): FilterOption[] {
        const items: FilterOption[] = [];
        if (!options) {
            return items;
        }

        if (key === 'locsno') {
            for (let index = 0; index < options.locations.length; index += 1) {
                const item = options.locations[index];
                items.push({ id: item.locsno, name: item.locnam });
            }
        }
        else if (key === 'depsno') {
            for (let index = 0; index < options.departments.length; index += 1) {
                const item = options.departments[index];
                items.push({ id: item.depsno, name: item.depdes });
            }
        }
        else if (key === 'secsno') {
            for (let index = 0; index < options.sections.length; index += 1) {
                const item = options.sections[index];
                items.push({ id: item.syssno, name: item.sysdes });
            }
        }
        else {
            for (let index = 0; index < options.areas.length; index += 1) {
                const item = options.areas[index];
                items.push({ id: item.syssno, name: item.sysdes });
            }
        }
        return items;
    }

    //------------------------ Render single filter row
    function renderFilter(key: FilterKey, label: string): ReactNode {
        let dropdown: ReactNode = null;
        if (modes[key] === 'select') {
            const items = getOptions(key);
            const optionElements: ReactNode[] = [];
            for (let index = 0; index < items.length; index += 1) {
                const item = items[index];
                optionElements.push(<option key={item.id} value={item.id}>{item.name}</option>);
            }
            dropdown = (
                <Select id={key} value={selected[key]} disabled={busy} onChange={(event) => {
                    changeSelection(key, event.target.value);
                }}>
                    <option value="">Select {label}</option>
                    {optionElements}
                </Select>
            );
        }

        return (
            <div className="row g-2 align-items-center mb-3" key={key}>
                <label className="col-md-2 col-form-label" htmlFor={key}>{label}</label>
                <div className="col-md-3">
                    <label className="form-check form-check-inline">
                        <input className="form-check-input" type="radio" name={`${key}-mode`}
                            checked={modes[key] !== 'select'} onChange={() => {
                                changeMode(key, 'all');
                            }} />
                        <span className="form-check-label">All</span>
                    </label>
                    <label className="form-check form-check-inline">
                        <input className="form-check-input" type="radio" name={`${key}-mode`}
                            checked={modes[key] === 'select'} onChange={() => {
                                changeMode(key, 'select');
                            }} />
                        <span className="form-check-label">Select</span>
                    </label>
                </div>
                <div className="col-md-5">{dropdown}</div>
            </div>
        );
    }

    //------------------------ Render night attendance preview table
    function renderPreview(): ReactNode {
        if (!preview) {
            return null;
        }

        const rows: ReactNode[] = [];
        if (preview.rows.length === 0) {
            rows.push(
                <tr key="empty"><td colSpan={7} className="text-center text-muted py-4">Records Not Found</td></tr>
            );
        }
        else {
            for (let index = 0; index < preview.rows.length; index += 1) {
                const row = preview.rows[index];
                rows.push(
                    <tr key={row.empsno}>
                        <td>{index + 1}</td>
                        <td>{row.empepfno}</td>
                        <td>{row.empnam}</td>
                        <td>{row.locnam}</td>
                        <td>{row.depdes}</td>
                        <td className="text-end">{row.nigcoun}</td>
                        <td className="text-end">{Number(row.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}</td>
                    </tr>
                );
            }
        }

        let saveButton: ReactNode = null;
        let saveLabel = 'SAVE';
        if (busy) {
            saveLabel = 'Saving...';
        }
        if (preview.rows.length > 0 && (can('a_transfnigatt', 'add') || can('a_transfnigatt', 'amend'))) {
            saveButton = (
                <button type="button" className="btn btn-success btn-sm" disabled={busy} onClick={() => {
                    void handleSave();
                }}>{saveLabel}</button>
            );
        }

        return (
            <div className="card-soft">
                <div className="card-head d-flex justify-content-between align-items-center">
                    <span>Night Attendance ({preview.rows.length})</span>
                    {saveButton}
                </div>
                <div className="table-responsive">
                    <table className="table table-sm table-hover align-middle mb-0">
                        <thead>
                            <tr>
                                <th>#</th><th>EPF #</th><th>Employee</th><th>Location</th><th>Department</th>
                                <th className="text-end">Night Days</th><th className="text-end">Amount</th>
                            </tr>
                        </thead>
                        <tbody>{rows}</tbody>
                    </table>
                </div>
            </div>
        );
    }

    let period = '-';
    if (preview) {
        period = preview.period;
    }
    else if (options) {
        period = options.period;
    }

    let errorBox: ReactNode = null;
    if (error) {
        errorBox = <AlertBox message={error} />;
    }
    let noticeBox: ReactNode = null;
    if (notice) {
        noticeBox = <div className="alert alert-success py-2">{notice}</div>;
    }

    let content: ReactNode = null;
    if (loading) {
        content = <Loading />;
    }
    else if (options) {
        const filters: ReactNode[] = [];
        for (let index = 0; index < filterKeys.length; index += 1) {
            filters.push(renderFilter(filterKeys[index], filterLabels[index]));
        }

        let checkLabel = 'CHECK';
        if (busy) {
            checkLabel = 'Processing...';
        }
        content = (
            <>
                <form className="card-soft mb-4" onSubmit={(event) => {
                    void handleCheck(event);
                }}>
                    <div className="card-head"><i className="bi bi-moon-stars"></i> Night Attendance Filters</div>
                    <fieldset className="card-body-pad" disabled={busy}>
                        {filters}
                        <button className="btn btn-primary" type="submit">{checkLabel}</button>
                    </fieldset>
                </form>
                {renderPreview()}
            </>
        );
    }

    //------------------------ Render Transfer Night Attendance page
    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">Transfer Night Attendance INC Payroll</h4>
                    <div className="text-muted small">Payroll period: {period}</div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" disabled={busy || loading} onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>
            {errorBox}
            {noticeBox}
            {content}
        </div>
    );
}
