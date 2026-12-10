import { useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent } from 'react';
import { request, can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox, Loading } from './ui.tsx';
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
    dates: string[];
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

// Render Daily Shift / Working Hours Master (a_dlym) page with ADD / AMEND / DELETE tabs
export default function ADlym() {
    const alive = useAlive();
    const [options, setOptions] = useState<OptionsData | null>(null);
    const [loadingOptions, setLoadingOptions] = useState(true);
    const [checking, setChecking] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');

    // Determine initial permitted tab
    let initialTab: 'add' | 'ame' | 'del' = 'add';
    if (!can('a_dlym', 'add')) {
        if (can('a_dlym', 'amend')) {
            initialTab = 'ame';
        } else if (can('a_dlym', 'delete')) {
            initialTab = 'del';
        }
    }
    const [cmdopt, setCmdopt] = useState<'add' | 'ame' | 'del'>(initialTab);

    // Key fields
    const [dlyddt, setDlyddt] = useState('');
    const [dlycomsno, setDlycomsno] = useState('');
    const [dlyaresno, setDlyaresno] = useState('');
    const [dlydepsno, setDlydepsno] = useState('');

    // Cascading lists for AMEND / DELETE
    const [cascadeCompanies, setCascadeCompanies] = useState<CompanyOption[]>([]);
    const [cascadeAreas, setCascadeAreas] = useState<AreaOption[]>([]);
    const [cascadeDepartments, setCascadeDepartments] = useState<DepartmentOption[]>([]);

    // Detail visibility and time fields
    const [valKey, setValKey] = useState(false);
    const [dlysthh, setDlysthh] = useState('');
    const [dlystmm, setDlystmm] = useState('');
    const [dlyfnhh, setDlyfnhh] = useState('');
    const [dlyfnmm, setDlyfnmm] = useState('');
    const [dlyholsthh, setDlyholsthh] = useState('');
    const [dlyholstmm, setDlyholstmm] = useState('');
    const [dlyholfnhh, setDlyholfnhh] = useState('');
    const [dlyholfnmm, setDlyholfnmm] = useState('');

    const sthhRef = useRef<HTMLInputElement | null>(null);
    const stmmRef = useRef<HTMLInputElement | null>(null);
    const fnhhRef = useRef<HTMLInputElement | null>(null);
    const fnmmRef = useRef<HTMLInputElement | null>(null);
    const holsthhRef = useRef<HTMLInputElement | null>(null);
    const holstmmRef = useRef<HTMLInputElement | null>(null);
    const holfnhhRef = useRef<HTMLInputElement | null>(null);
    const holfnmmRef = useRef<HTMLInputElement | null>(null);
    const saveBtnRef = useRef<HTMLButtonElement | null>(null);

    async function loadOptions(resetDate: boolean): Promise<void> {
        try {
            const data = await call<OptionsData>('/options');
            if (!alive()) {
                return;
            }
            setOptions(data);
            if (resetDate) {
                if (cmdopt === 'add') {
                    setDlyddt(data.defaultDate);
                } else {
                    setDlyddt('');
                }
            }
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
        void loadOptions(true);
    }, [alive]);

    function clearDetail(): void {
        setValKey(false);
        setDlysthh('');
        setDlystmm('');
        setDlyfnhh('');
        setDlyfnmm('');
        setDlyholsthh('');
        setDlyholstmm('');
        setDlyholfnhh('');
        setDlyholfnmm('');
    }

    function switchTab(next: 'add' | 'ame' | 'del'): void {
        setCmdopt(next);
        setError('');
        setNotice('');
        clearDetail();
        setDlycomsno('');
        setDlyaresno('');
        setDlydepsno('');
        setCascadeCompanies([]);
        setCascadeAreas([]);
        setCascadeDepartments([]);
        if (next === 'add' && options) {
            setDlyddt(options.defaultDate);
        } else {
            setDlyddt('');
        }
    }

    async function handleDateSelectChange(nextDate: string): Promise<void> {
        setDlyddt(nextDate);
        setDlycomsno('');
        setDlyaresno('');
        setDlydepsno('');
        setCascadeCompanies([]);
        setCascadeAreas([]);
        setCascadeDepartments([]);
        clearDetail();

        if (!nextDate || cmdopt === 'add') {
            return;
        }

        try {
            const res = await call<{ companies: CompanyOption[] }>(
                `/companies?dlyddt=${encodeURIComponent(nextDate)}`
            );
            if (!alive()) {
                return;
            }
            setCascadeCompanies(res.companies);
        } catch (e) {
            if (alive()) {
                setError(errMsg(e));
            }
        }
    }

    async function handleCompanyChange(nextCom: string): Promise<void> {
        setDlycomsno(nextCom);
        clearDetail();

        if (cmdopt === 'add') {
            return;
        }

        setDlyaresno('');
        setDlydepsno('');
        setCascadeAreas([]);
        setCascadeDepartments([]);

        if (!dlyddt || !nextCom) {
            return;
        }

        try {
            const res = await call<{ areas: AreaOption[] }>(
                `/areas?dlyddt=${encodeURIComponent(dlyddt)}&dlycomsno=${encodeURIComponent(nextCom)}`
            );
            if (!alive()) {
                return;
            }
            setCascadeAreas(res.areas);
        } catch (e) {
            if (alive()) {
                setError(errMsg(e));
            }
        }
    }

    async function handleAreaChange(nextArea: string): Promise<void> {
        setDlyaresno(nextArea);
        clearDetail();

        if (cmdopt === 'add') {
            return;
        }

        setDlydepsno('');
        setCascadeDepartments([]);

        if (!dlyddt || !dlycomsno || !nextArea) {
            return;
        }

        try {
            const res = await call<{ departments: DepartmentOption[] }>(
                `/departments?dlyddt=${encodeURIComponent(dlyddt)}&dlycomsno=${encodeURIComponent(dlycomsno)}&dlyaresno=${encodeURIComponent(nextArea)}`
            );
            if (!alive()) {
                return;
            }
            setCascadeDepartments(res.departments);
        } catch (e) {
            if (alive()) {
                setError(errMsg(e));
            }
        }
    }

    function validateKey(): boolean {
        if (!dlyddt) {
            setError('Please select Date');
            return false;
        }
        if (!dlycomsno) {
            setError('Please select Com');
            return false;
        }
        if (!dlyaresno) {
            setError('Please select Area');
            return false;
        }
        if (!dlydepsno) {
            setError('Please select Dep');
            return false;
        }
        return true;
    }

    async function handleCheck(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');
        setNotice('');

        if (!validateKey()) {
            return;
        }

        setChecking(true);
        try {
            const params = new URLSearchParams();
            params.set('cmdopt', cmdopt);
            params.set('dlyddt', dlyddt);
            params.set('dlycomsno', dlycomsno);
            params.set('dlyaresno', dlyaresno);
            params.set('dlydepsno', dlydepsno);

            const res = await call<{
                found: boolean;
                record: {
                    dlysthh: string;
                    dlystmm: string;
                    dlyfnhh: string;
                    dlyfnmm: string;
                    dlyholsthh: string;
                    dlyholstmm: string;
                    dlyholfnhh: string;
                    dlyholfnmm: string;
                } | null;
            }>(`/check?${params.toString()}`);

            if (!alive()) {
                return;
            }

            if (res.record) {
                setDlysthh(res.record.dlysthh);
                setDlystmm(res.record.dlystmm);
                setDlyfnhh(res.record.dlyfnhh);
                setDlyfnmm(res.record.dlyfnmm);
                setDlyholsthh(res.record.dlyholsthh);
                setDlyholstmm(res.record.dlyholstmm);
                setDlyholfnhh(res.record.dlyholfnhh);
                setDlyholfnmm(res.record.dlyholfnmm);
            } else {
                setDlysthh('');
                setDlystmm('');
                setDlyfnhh('');
                setDlyfnmm('');
                setDlyholsthh('');
                setDlyholstmm('');
                setDlyholfnhh('');
                setDlyholfnmm('');
            }

            setValKey(true);
            setTimeout(() => {
                if (sthhRef.current) {
                    sthhRef.current.focus();
                }
            }, 0);
        } catch (err) {
            if (!alive()) {
                return;
            }
            setValKey(false);
            setError(errMsg(err));
        } finally {
            if (alive()) {
                setChecking(false);
            }
        }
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

    async function handleSave(): Promise<void> {
        setError('');
        setNotice('');

        if (!validateKey()) {
            return;
        }

        if (cmdopt === 'add' || cmdopt === 'ame') {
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
        }

        setSaving(true);
        try {
            const res = await call<{ message: string }>('/save', 'POST', {
                cmdopt,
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
            });
            if (!alive()) {
                return;
            }

            setNotice(res.message);
            clearDetail();
            setDlycomsno('');
            setDlyaresno('');
            setDlydepsno('');
            setCascadeCompanies([]);
            setCascadeAreas([]);
            setCascadeDepartments([]);
            if (cmdopt !== 'add') {
                setDlyddt('');
            }
            await loadOptions(false);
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

    let companyList: CompanyOption[] = [];
    let areaList: AreaOption[] = [];
    let departmentList: DepartmentOption[] = [];

    if (cmdopt === 'add') {
        if (options) {
            companyList = options.companies;
            areaList = options.areas;
            departmentList = options.departments;
        }
    } else {
        companyList = cascadeCompanies;
        areaList = cascadeAreas;
        departmentList = cascadeDepartments;
    }

    let dateInputField = null;
    if (cmdopt === 'add') {
        dateInputField = (
            <DateInput
                id="dlyddt"
                value={dlyddt}
                onChange={(e) => {
                    setDlyddt(e.target.value);
                    clearDetail();
                }}
            />
        );
    } else {
        const dateList: string[] = [];
        if (options && options.dates) {
            for (let i = 0; i < options.dates.length; i++) {
                dateList.push(options.dates[i]);
            }
        }
        dateInputField = (
            <Select
                id="dlyddt"
                value={dlyddt}
                onChange={(e) => void handleDateSelectChange(e.target.value)}
            >
                <option value="">-- Select Date --</option>
                {dateList.map((dt) => (
                    <option key={dt} value={dt}>
                        {dt}
                    </option>
                ))}
            </Select>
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

    let checkLabel = 'CHECK';
    if (checking) {
        checkLabel = 'Checking...';
    }

    let saveLabel = 'SAVE';
    if (cmdopt === 'del') {
        saveLabel = 'DELETE';
    }
    if (saving) {
        saveLabel = 'Saving...';
    }

    let detailSection = null;
    if (valKey) {
        const isReadOnly = cmdopt === 'del';
        let saveBtnClass = 'btn btn-primary';
        if (cmdopt === 'del') {
            saveBtnClass = 'btn btn-danger';
        }

        detailSection = (
            <div className="card-soft mb-4">
                <div className="card-head">
                    <i className="bi bi-clock"></i> Working Hours
                </div>
                <div className="card-body-pad">
                    <div className="row g-3 mb-3">
                        <div className="col-md-6">
                            <label className="form-label">Start (HH : MM)</label>
                            <div className="d-flex align-items-center gap-2">
                                <input
                                    ref={sthhRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    style={{ width: '76px' }}
                                    placeholder="HH"
                                    value={dlysthh}
                                    readOnly={isReadOnly}
                                    onChange={(e) => setDlysthh(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, stmmRef.current)}
                                />
                                <span>:</span>
                                <input
                                    ref={stmmRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    style={{ width: '76px' }}
                                    placeholder="MM"
                                    value={dlystmm}
                                    readOnly={isReadOnly}
                                    onChange={(e) => setDlystmm(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, fnhhRef.current)}
                                />
                            </div>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label">Finish (HH : MM)</label>
                            <div className="d-flex align-items-center gap-2">
                                <input
                                    ref={fnhhRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    style={{ width: '76px' }}
                                    placeholder="HH"
                                    value={dlyfnhh}
                                    readOnly={isReadOnly}
                                    onChange={(e) => setDlyfnhh(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, fnmmRef.current)}
                                />
                                <span>:</span>
                                <input
                                    ref={fnmmRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    style={{ width: '76px' }}
                                    placeholder="MM"
                                    value={dlyfnmm}
                                    readOnly={isReadOnly}
                                    onChange={(e) => setDlyfnmm(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, holsthhRef.current)}
                                />
                            </div>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label">Hol Start (HH : MM)</label>
                            <div className="d-flex align-items-center gap-2">
                                <input
                                    ref={holsthhRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    style={{ width: '76px' }}
                                    placeholder="HH"
                                    value={dlyholsthh}
                                    readOnly={isReadOnly}
                                    onChange={(e) => setDlyholsthh(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, holstmmRef.current)}
                                />
                                <span>:</span>
                                <input
                                    ref={holstmmRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    style={{ width: '76px' }}
                                    placeholder="MM"
                                    value={dlyholstmm}
                                    readOnly={isReadOnly}
                                    onChange={(e) => setDlyholstmm(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, holfnhhRef.current)}
                                />
                            </div>
                        </div>

                        <div className="col-md-6">
                            <label className="form-label">Hol Finish (HH : MM)</label>
                            <div className="d-flex align-items-center gap-2">
                                <input
                                    ref={holfnhhRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    style={{ width: '76px' }}
                                    placeholder="HH"
                                    value={dlyholfnhh}
                                    readOnly={isReadOnly}
                                    onChange={(e) => setDlyholfnhh(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, holfnmmRef.current)}
                                />
                                <span>:</span>
                                <input
                                    ref={holfnmmRef}
                                    type="text"
                                    maxLength={2}
                                    className="form-control text-center"
                                    style={{ width: '76px' }}
                                    placeholder="MM"
                                    value={dlyholfnmm}
                                    readOnly={isReadOnly}
                                    onChange={(e) => setDlyholfnmm(e.target.value)}
                                    onKeyDown={(e) => handleEnterNext(e, saveBtnRef.current)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="d-flex justify-content-end">
                        <button
                            ref={saveBtnRef}
                            type="button"
                            className={saveBtnClass}
                            disabled={saving}
                            onClick={() => void handleSave()}
                        >
                            <i className="bi bi-save me-1"></i>
                            {saveLabel}
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    const summaryRows: SummaryRow[] = [];
    if (options && options.rows) {
        for (let i = 0; i < options.rows.length; i++) {
            summaryRows.push(options.rows[i]);
        }
    }

    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">Daily Shift</h4>
                    <div className="text-muted small">Manage daily shift working hours (a_dlymast)</div>
                </div>
                <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => switchTab(cmdopt)}
                >
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            <ul className="nav nav-tabs mb-3">
                {canAdd ? (
                    <li className="nav-item">
                        <button
                            type="button"
                            className={cmdopt === 'add' ? 'nav-link active' : 'nav-link'}
                            onClick={() => switchTab('add')}
                        >
                            ADD
                        </button>
                    </li>
                ) : null}
                {canAmend ? (
                    <li className="nav-item">
                        <button
                            type="button"
                            className={cmdopt === 'ame' ? 'nav-link active' : 'nav-link'}
                            onClick={() => switchTab('ame')}
                        >
                            AMEND
                        </button>
                    </li>
                ) : null}
                {canDelete ? (
                    <li className="nav-item">
                        <button
                            type="button"
                            className={cmdopt === 'del' ? 'nav-link active' : 'nav-link'}
                            onClick={() => switchTab('del')}
                        >
                            DELETE
                        </button>
                    </li>
                ) : null}
            </ul>

            {errorAlert}
            {noticeAlert}

            <form className="card-soft mb-4" onSubmit={(e) => void handleCheck(e)}>
                <div className="card-head">
                    <i className="bi bi-key"></i> Shift Key
                </div>
                <div className="card-body-pad">
                    <div className="row g-3">
                        <div className="col-md-3">
                            <label className="form-label" htmlFor="dlyddt">
                                Date *
                            </label>
                            {dateInputField}
                        </div>

                        <div className="col-md-3">
                            <label className="form-label" htmlFor="dlycomsno">
                                Com *
                            </label>
                            <Select
                                id="dlycomsno"
                                value={dlycomsno}
                                onChange={(e) => void handleCompanyChange(e.target.value)}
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
                                onChange={(e) => void handleAreaChange(e.target.value)}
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
                                onChange={(e) => {
                                    setDlydepsno(e.target.value);
                                    clearDetail();
                                }}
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

                    <div className="d-flex justify-content-end mt-3">
                        <button type="submit" className="btn btn-primary" disabled={checking || saving}>
                            <i className="bi bi-search me-1"></i>
                            {checkLabel}
                        </button>
                    </div>
                </div>
            </form>

            {detailSection}

            <div className="card-soft">
                <div className="card-head">
                    <i className="bi bi-table me-1"></i>
                    Daily Shift Records ({summaryRows.length})
                </div>
                <div className="table-responsive" style={{ maxHeight: '420px', overflowY: 'auto' }}>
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
                            </tr>
                        </thead>
                        <tbody>
                            {summaryRows.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="text-center text-muted py-4">
                                        No daily shift records found
                                    </td>
                                </tr>
                            ) : (
                                summaryRows.map((r, idx) => (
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
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
