import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { request, can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading, confirmModal } from './ui.tsx';
import Select from './Select.tsx';
import DateInput from './DateInput.tsx';
import { useAlive } from './App.tsx';

type CompanyOption = { locsno: number; locnam: string };
type AreaOption = { syssno: number; sysrno: string; sysdes: string };
type DepartmentOption = { depsno: number; depdes: string };

type SummaryRow = {
    dlysno: number;
    dlyddt: string;
    dlycomsno: number;
    locnam: string | null;
    dlyaresno: number;
    sysdes: string | null;
    dlydepsno: number;
    depdes: string | null;
    dlysthh: number;
    dlystmm: number;
    dlyfnhh: number;
    dlyfnmm: number;
    dlyholsthh: number;
    dlyholstmm: number;
    dlyholfnhh: number;
    dlyholfnmm: number;
};

type OptionsData = {
    companies: CompanyOption[];
    areas: AreaOption[];
    departments: DepartmentOption[];
    rows: SummaryRow[];
    defaultDate: string;
};

const call = <T,>(path: string, method = 'GET', body?: unknown): Promise<T> => {
    if (body) {
        return request<T>('/a_dlym' + path, {
            method,
            body: JSON.stringify(body),
        });
    } else {
        return request<T>('/a_dlym' + path, {
            method,
        });
    }
};

function pad2(val: number | string): string {
    const n = Number(val) || 0;
    return String(n).padStart(2, '0');
}

//------------------------ Daily Shift / Working Hours Master (a_dlym) single-page CRUD
export default function ADlym() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [search, setSearch] = useState('');

    // Table filter select boxes
    const [filterDate, setFilterDate] = useState('');
    const [filterCom, setFilterCom] = useState('');
    const [filterArea, setFilterArea] = useState('');
    const [filterDep, setFilterDep] = useState('');

    // Form state (null activeRow = Add mode, non-null = Edit mode)
    const [editorOpen, setEditorOpen] = useState(false);
    const [activeRow, setActiveRow] = useState<SummaryRow | null>(null);

    const [dlyddt, setDlyddt] = useState('');
    const [dlycomsno, setDlycomsno] = useState('');
    const [dlyaresno, setDlyaresno] = useState('');
    const [dlydepsno, setDlydepsno] = useState('');

    const [dlysthh, setDlysthh] = useState('');
    const [dlystmm, setDlystmm] = useState('');
    const [dlyfnhh, setDlyfnhh] = useState('');
    const [dlyfnmm, setDlyfnmm] = useState('');
    const [dlyholsthh, setDlyholsthh] = useState('');
    const [dlyholstmm, setDlyholstmm] = useState('');
    const [dlyholfnhh, setDlyholfnhh] = useState('');
    const [dlyholfnmm, setDlyholfnmm] = useState('');

    const editorRef = useRef<HTMLDivElement | null>(null);
    const sthhRef = useRef<HTMLInputElement | null>(null);
    const stmmRef = useRef<HTMLInputElement | null>(null);
    const fnhhRef = useRef<HTMLInputElement | null>(null);
    const fnmmRef = useRef<HTMLInputElement | null>(null);
    const holsthhRef = useRef<HTMLInputElement | null>(null);
    const holstmmRef = useRef<HTMLInputElement | null>(null);
    const holfnhhRef = useRef<HTMLInputElement | null>(null);
    const holfnmmRef = useRef<HTMLInputElement | null>(null);
    const saveBtnRef = useRef<HTMLButtonElement | null>(null);

    async function loadOptions(): Promise<void> {
        try {
            const data = await call<OptionsData>('/options');
            if (!alive()) {
                return;
            }
            setOptions(data);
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

    function openAdd(): void {
        if (!can('a_dlym', 'add')) {
            return;
        }
        setError('');
        setNotice('');
        setActiveRow(null);
        if (options) {
            setDlyddt(options.defaultDate);
        } else {
            setDlyddt('');
        }
        setDlycomsno('');
        setDlyaresno('');
        setDlydepsno('');
        setDlysthh('');
        setDlystmm('');
        setDlyfnhh('');
        setDlyfnmm('');
        setDlyholsthh('');
        setDlyholstmm('');
        setDlyholfnhh('');
        setDlyholfnmm('');
        setEditorOpen(true);
        setTimeout(() => {
            if (editorRef.current) {
                editorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }, 0);
    }

    function openEdit(row: SummaryRow): void {
        if (!can('a_dlym', 'amend')) {
            return;
        }
        setError('');
        setNotice('');
        setActiveRow(row);
        setDlyddt(row.dlyddt);
        setDlycomsno(String(row.dlycomsno));
        setDlyaresno(String(row.dlyaresno));
        setDlydepsno(String(row.dlydepsno));
        setDlysthh(pad2(row.dlysthh));
        setDlystmm(pad2(row.dlystmm));
        setDlyfnhh(pad2(row.dlyfnhh));
        setDlyfnmm(pad2(row.dlyfnmm));
        setDlyholsthh(pad2(row.dlyholsthh));
        setDlyholstmm(pad2(row.dlyholstmm));
        setDlyholfnhh(pad2(row.dlyholfnhh));
        setDlyholfnmm(pad2(row.dlyholfnmm));
        setEditorOpen(true);
        setTimeout(() => {
            if (editorRef.current) {
                editorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            if (sthhRef.current) {
                sthhRef.current.focus();
            }
        }, 0);
    }

    function closeEditor(): void {
        setEditorOpen(false);
        setActiveRow(null);
        setError('');
    }

    function validateTimeRange(value: string, label: string, min: number, max: number): boolean {
        const trimmed = value.trim();
        if (trimmed === '' || !/^\d+$/.test(trimmed)) {
            setError(`${label} is required and must be numeric`);
            return false;
        }
        const n = Number(trimmed);
        if (n < min || n > max) {
            setError(`${label} must be between ${min} and ${max}`);
            return false;
        }
        return true;
    }

    async function handleSave(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');
        setNotice('');

        if (!activeRow) {
            if (!dlyddt) {
                setError('Please select Date');
                return;
            }
            if (!dlycomsno) {
                setError('Please select Com');
                return;
            }
            if (!dlyaresno) {
                setError('Please select Area');
                return;
            }
            if (!dlydepsno) {
                setError('Please select Dep');
                return;
            }
        }

        if (!validateTimeRange(dlysthh, 'Start HH', 0, 23)) {
            return;
        }
        if (!validateTimeRange(dlystmm, 'Start MM', 0, 59)) {
            return;
        }
        if (!validateTimeRange(dlyfnhh, 'Finish HH', 0, 23)) {
            return;
        }
        if (!validateTimeRange(dlyfnmm, 'Finish MM', 0, 59)) {
            return;
        }
        if (!validateTimeRange(dlyholsthh, 'Hol Start HH', 0, 23)) {
            return;
        }
        if (!validateTimeRange(dlyholstmm, 'Hol Start MM', 0, 59)) {
            return;
        }
        if (!validateTimeRange(dlyholfnhh, 'Hol Finish HH', 0, 23)) {
            return;
        }
        if (!validateTimeRange(dlyholfnmm, 'Hol Finish MM', 0, 59)) {
            return;
        }

        setSaving(true);
        try {
            const payload = {
                dlyddt,
                dlycomsno,
                dlyaresno,
                dlydepsno,
                dlysthh,
                dlystmm,
                dlyfnhh,
                dlyfnmm,
                dlyholsthh,
                dlyholstmm,
                dlyholfnhh,
                dlyholfnmm,
            };

            let res: { message: string };
            if (activeRow) {
                res = await call<{ message: string }>(`/${activeRow.dlysno}`, 'PUT', payload);
            } else {
                res = await call<{ message: string }>('', 'POST', payload);
            }

            if (!alive()) {
                return;
            }

            setNotice(res.message);
            setEditorOpen(false);
            setActiveRow(null);
            await loadOptions();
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

    async function handleDelete(row: SummaryRow): Promise<void> {
        if (!can('a_dlym', 'delete')) {
            return;
        }

        const ok = await confirmModal({
            title: 'Delete Daily Shift',
            message: `Delete daily shift for ${row.dlyddt} (${row.locnam ?? ''} / ${row.sysdes ?? ''} / ${row.depdes ?? ''})?`,
            confirmText: 'Delete',
        });
        if (!ok) {
            return;
        }

        setSaving(true);
        setError('');
        setNotice('');
        try {
            const res = await call<{ message: string }>(`/${row.dlysno}`, 'DELETE');
            if (!alive()) {
                return;
            }
            if (activeRow && activeRow.dlysno === row.dlysno) {
                setEditorOpen(false);
                setActiveRow(null);
            }
            setNotice(res.message);
            await loadOptions();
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

    function handleEnterNext(
        e: KeyboardEvent<HTMLInputElement>,
        nextEl: HTMLInputElement | HTMLButtonElement | null
    ): void {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (nextEl) {
                nextEl.focus();
            }
        }
    }

    if (loadingOptions) {
        return <Loading />;
    }

    const canAdd = can('a_dlym', 'add');
    const canAmend = can('a_dlym', 'amend');
    const canDelete = can('a_dlym', 'delete');

    const companyList: CompanyOption[] = [];
    const areaList: AreaOption[] = [];
    const departmentList: DepartmentOption[] = [];
    const allRows: SummaryRow[] = [];

    if (options) {
        for (let i = 0; i < options.companies.length; i++) {
            companyList.push(options.companies[i]);
        }
        for (let i = 0; i < options.areas.length; i++) {
            areaList.push(options.areas[i]);
        }
        for (let i = 0; i < options.departments.length; i++) {
            departmentList.push(options.departments[i]);
        }
        for (let i = 0; i < options.rows.length; i++) {
            allRows.push(options.rows[i]);
        }
    }

    const q = search.trim().toLowerCase();
    const filteredRows: SummaryRow[] = [];
    for (let i = 0; i < allRows.length; i++) {
        const r = allRows[i];
        if (filterDate !== '' && r.dlyddt !== filterDate) {
            continue;
        }
        if (filterCom !== '' && String(r.dlycomsno) !== filterCom) {
            continue;
        }
        if (filterArea !== '' && String(r.dlyaresno) !== filterArea) {
            continue;
        }
        if (filterDep !== '' && String(r.dlydepsno) !== filterDep) {
            continue;
        }
        if (q === '') {
            filteredRows.push(r);
        } else {
            const hay = `${r.dlyddt} ${r.locnam ?? ''} ${r.sysdes ?? ''} ${r.depdes ?? ''}`.toLowerCase();
            if (hay.includes(q)) {
                filteredRows.push(r);
            }
        }
    }

    const distinctDates: string[] = [];
    for (let i = 0; i < allRows.length; i++) {
        const dt = allRows[i].dlyddt;
        if (dt && !distinctDates.includes(dt)) {
            distinctDates.push(dt);
        }
    }
    distinctDates.sort();

    let addButton = null;
    if (canAdd) {
        addButton = (
            <button type="button" className="btn btn-primary" onClick={openAdd}>
                <i className="bi bi-plus-lg me-1"></i>Add Daily Shift
            </button>
        );
    }

    let errorAlert = null;
    if (error !== '') {
        errorAlert = <AlertBox message={error} />;
    }

    let noticeAlert = null;
    if (notice !== '') {
        noticeAlert = <div className="alert alert-success py-2">{notice}</div>;
    }

    let editorSection = null;
    if (editorOpen) {
        let editorTitle = 'Add Daily Shift';
        let submitLabel = 'Save';
        if (activeRow) {
            editorTitle = 'Edit Daily Shift';
            submitLabel = 'Update';
        }
        if (saving) {
            submitLabel = 'Saving...';
        }

        const isKeyLocked = activeRow !== null;

        editorSection = (
            <div className="card-soft mb-4" ref={editorRef}>
                <div className="card-head">
                    <i className="bi bi-clock"></i> {editorTitle}
                </div>
                <form className="card-body-pad" onSubmit={(e) => void handleSave(e)}>
                    <div className="row g-3 mb-3">
                        <div className="col-md-3">
                            <label className="form-label" htmlFor="dlyddt">
                                Date *
                            </label>
                            <DateInput
                                id="dlyddt"
                                value={dlyddt}
                                disabled={isKeyLocked}
                                onChange={(e) => setDlyddt(e.target.value)}
                            />
                        </div>

                        <div className="col-md-3">
                            <label className="form-label" htmlFor="dlycomsno">
                                Com *
                            </label>
                            <Select
                                id="dlycomsno"
                                value={dlycomsno}
                                disabled={isKeyLocked}
                                onChange={(e) => setDlycomsno(e.target.value)}
                            >
                                <option value="">-- Select Com --</option>
                                {companyList.map((c) => (
                                    <option key={c.locsno} value={c.locsno}>
                                        {c.locnam}
                                    </option>
                                ))}
                            </Select>
                        </div>

                        <div className="col-md-3">
                            <label className="form-label" htmlFor="dlyaresno">
                                Area *
                            </label>
                            <Select
                                id="dlyaresno"
                                value={dlyaresno}
                                disabled={isKeyLocked}
                                onChange={(e) => setDlyaresno(e.target.value)}
                            >
                                <option value="">-- Select Area --</option>
                                {areaList.map((a) => (
                                    <option key={a.syssno} value={a.syssno}>
                                        {a.sysdes}
                                    </option>
                                ))}
                            </Select>
                        </div>

                        <div className="col-md-3">
                            <label className="form-label" htmlFor="dlydepsno">
                                Dep *
                            </label>
                            <Select
                                id="dlydepsno"
                                value={dlydepsno}
                                disabled={isKeyLocked}
                                onChange={(e) => setDlydepsno(e.target.value)}
                            >
                                <option value="">-- Select Dep --</option>
                                {departmentList.map((d) => (
                                    <option key={d.depsno} value={d.depsno}>
                                        {d.depdes}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>

                    <div className="row g-3 mb-3">
                        <div className="col-md-3">
                            <label className="form-label">Start (HH : MM)</label>
                            <div className="d-flex align-items-center gap-2">
                                <input
                                    ref={sthhRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    placeholder="HH"
                                    value={dlysthh}
                                    onChange={(e) => setDlysthh(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, stmmRef.current)}
                                />
                                <span>:</span>
                                <input
                                    ref={stmmRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    placeholder="MM"
                                    value={dlystmm}
                                    onChange={(e) => setDlystmm(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, fnhhRef.current)}
                                />
                            </div>
                        </div>

                        <div className="col-md-3">
                            <label className="form-label">Finish (HH : MM)</label>
                            <div className="d-flex align-items-center gap-2">
                                <input
                                    ref={fnhhRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    placeholder="HH"
                                    value={dlyfnhh}
                                    onChange={(e) => setDlyfnhh(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, fnmmRef.current)}
                                />
                                <span>:</span>
                                <input
                                    ref={fnmmRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    placeholder="MM"
                                    value={dlyfnmm}
                                    onChange={(e) => setDlyfnmm(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, holsthhRef.current)}
                                />
                            </div>
                        </div>

                        <div className="col-md-3">
                            <label className="form-label">Hol Start (HH : MM)</label>
                            <div className="d-flex align-items-center gap-2">
                                <input
                                    ref={holsthhRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    placeholder="HH"
                                    value={dlyholsthh}
                                    onChange={(e) => setDlyholsthh(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, holstmmRef.current)}
                                />
                                <span>:</span>
                                <input
                                    ref={holstmmRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    placeholder="MM"
                                    value={dlyholstmm}
                                    onChange={(e) => setDlyholstmm(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, holfnhhRef.current)}
                                />
                            </div>
                        </div>

                        <div className="col-md-3">
                            <label className="form-label">Hol Finish (HH : MM)</label>
                            <div className="d-flex align-items-center gap-2">
                                <input
                                    ref={holfnhhRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    placeholder="HH"
                                    value={dlyholfnhh}
                                    onChange={(e) => setDlyholfnhh(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, holfnmmRef.current)}
                                />
                                <span>:</span>
                                <input
                                    ref={holfnmmRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    placeholder="MM"
                                    value={dlyholfnmm}
                                    onChange={(e) => setDlyholfnmm(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, saveBtnRef.current)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="d-flex justify-content-end gap-2">
                        <button type="button" className="btn btn-light" onClick={closeEditor} disabled={saving}>
                            Cancel
                        </button>
                        <button ref={saveBtnRef} type="submit" className="btn btn-primary" disabled={saving}>
                            <i className="bi bi-save me-1"></i>
                            {submitLabel}
                        </button>
                    </div>
                </form>
            </div>
        );
    }

    let tableBody = null;
    if (filteredRows.length === 0) {
        tableBody = (
            <tr>
                <td colSpan={10} className="text-center text-muted py-4">
                    No daily shift records found
                </td>
            </tr>
        );
    } else {
        tableBody = filteredRows.map((r, idx) => {
            let editBtn = null;
            if (canAmend) {
                editBtn = (
                    <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        title="Update"
                        onClick={() => openEdit(r)}
                    >
                        <i className="bi bi-pencil"></i>
                    </button>
                );
            }

            let deleteBtn = null;
            if (canDelete) {
                deleteBtn = (
                    <button
                        type="button"
                        className="btn btn-sm btn-outline-danger"
                        title="Delete"
                        onClick={() => void handleDelete(r)}
                    >
                        <i className="bi bi-trash"></i>
                    </button>
                );
            }

            return (
                <tr key={r.dlysno}>
                    <td className="text-end text-muted">{idx + 1}</td>
                    <td>{r.dlyddt}</td>
                    <td>{r.locnam}</td>
                    <td>{r.sysdes}</td>
                    <td>{r.depdes}</td>
                    <td>
                        {pad2(r.dlysthh)} : {pad2(r.dlystmm)}
                    </td>
                    <td>
                        {pad2(r.dlyfnhh)} : {pad2(r.dlyfnmm)}
                    </td>
                    <td>
                        {pad2(r.dlyholsthh)} : {pad2(r.dlyholstmm)}
                    </td>
                    <td>
                        {pad2(r.dlyholfnhh)} : {pad2(r.dlyholfnmm)}
                    </td>
                    <td className="text-end">
                        <div className="d-inline-flex gap-1">
                            {editBtn}
                            {deleteBtn}
                        </div>
                    </td>
                </tr>
            );
        });
    }

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
                <div>
                    <h4 className="page-title">Daily Shift</h4>
                    <div className="page-sub">Manage daily shift working hours (a_dlymast)</div>
                </div>
                <div className="d-flex gap-2">{addButton}</div>
            </div>

            {errorAlert}
            {noticeAlert}
            {editorSection}

            <div className="card-soft">
                <div className="card-head d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <span>
                        <i className="bi bi-table me-2"></i>Daily Shift Records ({filteredRows.length})
                    </span>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                        <input
                            type="search"
                            className="form-control form-control-sm"
                            style={{ width: '200px' }}
                            placeholder="Search..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                        <button
                            type="button"
                            className="btn btn-outline-secondary btn-sm"
                            onClick={() => {
                                setFilterDate('');
                                setFilterCom('');
                                setFilterArea('');
                                setFilterDep('');
                                setSearch('');
                            }}
                        >
                            Clear
                        </button>
                    </div>
                </div>
                <div className="card-body-pad border-bottom bg-light-subtle">
                    <div className="row g-2">
                        <div className="col-md-3">
                            <label className="form-label small mb-1" htmlFor="filterDate">Date</label>
                            <Select
                                id="filterDate"
                                value={filterDate}
                                onChange={(e) => setFilterDate(e.target.value)}
                            >
                                <option value="">-- All Dates --</option>
                                {distinctDates.map((dt) => (
                                    <option key={dt} value={dt}>
                                        {dt}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div className="col-md-3">
                            <label className="form-label small mb-1" htmlFor="filterCom">Com</label>
                            <Select
                                id="filterCom"
                                value={filterCom}
                                onChange={(e) => setFilterCom(e.target.value)}
                            >
                                <option value="">-- All Com --</option>
                                {companyList.map((c) => (
                                    <option key={c.locsno} value={c.locsno}>
                                        {c.locnam}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div className="col-md-3">
                            <label className="form-label small mb-1" htmlFor="filterArea">Area</label>
                            <Select
                                id="filterArea"
                                value={filterArea}
                                onChange={(e) => setFilterArea(e.target.value)}
                            >
                                <option value="">-- All Areas --</option>
                                {areaList.map((a) => (
                                    <option key={a.syssno} value={a.syssno}>
                                        {a.sysdes}
                                    </option>
                                ))}
                            </Select>
                        </div>
                        <div className="col-md-3">
                            <label className="form-label small mb-1" htmlFor="filterDep">Dep</label>
                            <Select
                                id="filterDep"
                                value={filterDep}
                                onChange={(e) => setFilterDep(e.target.value)}
                            >
                                <option value="">-- All Departments --</option>
                                {departmentList.map((d) => (
                                    <option key={d.depsno} value={d.depsno}>
                                        {d.depdes}
                                    </option>
                                ))}
                            </Select>
                        </div>
                    </div>
                </div>
                <div className="table-responsive" style={{ maxHeight: '500px', overflowY: 'auto' }}>
                    <table className="table table-sm table-hover align-middle mb-0">
                        <thead className="sticky-top bg-white">
                            <tr>
                                <th className="text-end" style={{ width: '50px' }}>#</th>
                                <th>DATE</th>
                                <th>COM</th>
                                <th>Area</th>
                                <th>DEP</th>
                                <th>START</th>
                                <th>FINISH</th>
                                <th>HOL START</th>
                                <th>HOL FINISH</th>
                                <th className="text-end" style={{ width: '110px' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>{tableBody}</tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
