import { useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { request } from './auth.ts';
import { can } from './auth.ts';
import { errMsg } from './ui.ts';
import { AlertBox } from './ui.tsx';
import { useAlive } from './App.tsx';

type ParsedPunchRow = {
    lineNo: number;
    raw: string;
    macCode: number | null;
    empeno: number | null;
    empnam: string | null;
    date: string;
    time: string;
    status: 'valid' | 'duplicate' | 'error';
    message: string;
};

type ValidateResponse = {
    fileName: string;
    totalLines: number;
    validCount: number;
    duplicateCount: number;
    errorCount: number;
    rows: ParsedPunchRow[];
    truncated: boolean;
};

type UploadResponse = {
    fileName: string;
    totalLines: number;
    validCount: number;
    duplicateCount: number;
    errorCount: number;
    insertedCount: number;
    message: string;
};

//------------------------ API POST helper for attendance upload endpoints
const call = <T,>(path: string, body: unknown): Promise<T> => {
    return request<T>('/a_uploadatts' + path, {
        method: 'POST',
        body: JSON.stringify(body),
    });
};

const MAX_BYTES = 8_000_000;

//------------------------ Upload Attendance Data To Cloud (a_uploadatts) page
// Render Upload Attendance Data To Cloud (a_uploadatts) page
export default function AUploadatts() {
    const alive = useAlive();
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [fileName, setFileName] = useState('');
    const [fileContent, setFileContent] = useState('');
    const [validating, setValidating] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [validation, setValidation] = useState<ValidateResponse | null>(null);
    const [statusFilter, setStatusFilter] = useState<'all' | 'valid' | 'duplicate' | 'error'>('all');

    //------------------------ Read and validate selected attendance .txt file
    async function handleFileChange(e: ChangeEvent<HTMLInputElement>): Promise<void> {
        setError('');
        setNotice('');
        setValidation(null);
        setFileName('');
        setFileContent('');

        const file = e.target.files?.[0];
        if (!file) {
            return;
        }

        if (!file.name.toLowerCase().endsWith('.txt')) {
            setError('Only .txt attendance files are allowed.');
            return;
        }
        if (file.size === 0) {
            setError('The selected file is empty.');
            return;
        }
        if (file.size > MAX_BYTES) {
            setError('File size exceeds the 8MB limit.');
            return;
        }

        try {
            const text = await file.text();
            if (!alive()) {
                return;
            }
            if (!text.trim()) {
                setError('The selected file contains no attendance lines.');
                return;
            }
            setFileName(file.name);
            setFileContent(text);
        } catch (err) {
            if (!alive()) {
                return;
            }
            setError(errMsg(err));
        }
    }

    //------------------------ Validate attendance file contents with server
    async function handleValidate(e: FormEvent): Promise<void> {
        e.preventDefault();
        setError('');
        setNotice('');
        setValidation(null);

        if (!fileName || !fileContent) {
            setError('Please select a valid .txt attendance file first.');
            return;
        }

        setValidating(true);
        try {
            //------------------------ Request server-side attendance validation
            const res = await call<ValidateResponse>('/validate', { fileName, content: fileContent });
            if (!alive()) {
                return;
            }
            setValidation(res);
            setStatusFilter('all');
        } catch (err) {
            if (!alive()) {
                return;
            }
            setError(errMsg(err));
        } finally {
            if (alive()) {
                setValidating(false);
            }
        }
    }

    //------------------------ Upload validated attendance rows to server
    async function handleUpload(): Promise<void> {
        if (!fileName || !fileContent || !validation || validation.validCount === 0) {
            return;
        }
        setError('');
        setNotice('');
        setUploading(true);
        try {
            //------------------------ Submit valid attendance rows
            const res = await call<UploadResponse>('/upload', { fileName, content: fileContent });
            if (!alive()) {
                return;
            }
            setNotice(res.message);
            //------------------------ Re-validate file to refresh duplicate statuses
            // Refresh validation status so uploaded rows show as duplicates
            const refreshed = await call<ValidateResponse>('/validate', { fileName, content: fileContent });
            if (!alive()) {
                return;
            }
            setValidation(refreshed);
        } catch (err) {
            if (!alive()) {
                return;
            }
            setError(errMsg(err));
        } finally {
            if (alive()) {
                setUploading(false);
            }
        }
    }

    //------------------------ Reset form state and file input
    function handleReload(): void {
        setFileName('');
        setFileContent('');
        setValidation(null);
        setError('');
        setNotice('');
        setStatusFilter('all');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    }

    const canUpload = can('a_uploadatts', 'add') || can('a_uploadatts', 'amend');
    const filteredRows = (validation?.rows ?? []).filter((r) =>
        statusFilter === 'all' ? true : r.status === statusFilter
    );

    //------------------------ Render Upload Attendance page
    return (
        <div className="fade-in">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <div>
                    <h4 className="mb-0 fw-semibold">Upload Attendance Data To Cloud</h4>
                    <div className="text-muted small">Validate and upload attendance .txt file (a_atttran)</div>
                </div>
                <button type="button" className="btn btn-outline-secondary btn-sm" onClick={handleReload}>
                    <i className="bi bi-arrow-clockwise me-1"></i>Reload
                </button>
            </div>

            {error ? <AlertBox message={error} /> : null}
            {notice ? <div className="alert alert-success py-2">{notice}</div> : null}

            <form className="card-soft mb-4" onSubmit={(e) => void handleValidate(e)}>
                <div className="card-head">
                    <i className="bi bi-cloud-upload"></i> Attendance Text File
                </div>
                <div className="card-body-pad">
                    <div className="row g-3 align-items-end">
                        <div className="col-md-8">
                            <label className="form-label" htmlFor="userfile1">
                                Attendance Text File (.txt, max 8MB) *
                            </label>
                            <input
                                ref={fileInputRef}
                                id="userfile1"
                                type="file"
                                accept=".txt,text/plain"
                                className="form-control"
                                onChange={(e) => void handleFileChange(e)}
                            />
                        </div>
                        <div className="col-md-4 d-flex gap-2 justify-content-md-end">
                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={validating || uploading || !fileContent}
                            >
                                <i className="bi bi-check2-circle me-1"></i>
                                {validating ? 'Validating...' : 'VALIDATE'}
                            </button>
                        </div>
                    </div>
                </div>
            </form>

            {validation ? (
                <div className="card-soft">
                    <div className="card-head d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            <span className="fw-semibold">
                                Validation Results ({validation.fileName})
                            </span>
                            <span className="badge bg-secondary">Total: {validation.totalLines}</span>
                            <span className="badge bg-success">Valid: {validation.validCount}</span>
                            <span className="badge bg-warning text-dark">Duplicates: {validation.duplicateCount}</span>
                            <span className="badge bg-danger">Errors: {validation.errorCount}</span>
                        </div>
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            <select
                                className="form-select form-select-sm"
                                style={{ width: '150px' }}
                                value={statusFilter}
                                onChange={(e) =>
                                    setStatusFilter(e.target.value as 'all' | 'valid' | 'duplicate' | 'error')
                                }
                            >
                                <option value="all">All Rows</option>
                                <option value="valid">Valid Only</option>
                                <option value="duplicate">Duplicates Only</option>
                                <option value="error">Errors Only</option>
                            </select>
                            {canUpload ? (
                                <button
                                    type="button"
                                    className="btn btn-success btn-sm"
                                    disabled={uploading || validation.validCount === 0}
                                    onClick={() => void handleUpload()}
                                >
                                    <i className="bi bi-upload me-1"></i>
                                    {uploading ? 'Uploading...' : `UPLOAD VALID (${validation.validCount})`}
                                </button>
                            ) : null}
                        </div>
                    </div>

                    {validation.truncated ? (
                        <div className="px-3 py-2 small text-muted border-bottom">
                            Showing first 500 rows in preview; all {validation.validCount} valid rows will be uploaded.
                        </div>
                    ) : null}

                    <div className="table-responsive">
                        <table className="table table-sm table-hover align-middle mb-0">
                            <thead>
                                <tr>
                                    <th style={{ width: '64px' }} className="text-end">Line</th>
                                    <th style={{ width: '100px' }}>Mac Code</th>
                                    <th style={{ width: '100px' }}>EMP #</th>
                                    <th>Employee Name</th>
                                    <th style={{ width: '120px' }}>Date</th>
                                    <th style={{ width: '110px' }}>Time</th>
                                    <th style={{ width: '110px' }}>Status</th>
                                    <th>Message</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredRows.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="text-center text-muted py-4">
                                            No matching rows
                                        </td>
                                    </tr>
                                ) : (
                                    filteredRows.map((r) => (
                                        <tr key={r.lineNo}>
                                            <td className="text-end text-muted">{r.lineNo}</td>
                                            <td>{r.macCode ?? '-'}</td>
                                            <td>{r.empeno ?? '-'}</td>
                                            <td>{r.empnam ?? '-'}</td>
                                            <td className="font-monospace">{r.date || '-'}</td>
                                            <td className="font-monospace">{r.time || '-'}</td>
                                            <td>
                                                {r.status === 'valid' ? (
                                                    <span className="badge bg-success">Valid</span>
                                                ) : r.status === 'duplicate' ? (
                                                    <span className="badge bg-warning text-dark">Duplicate</span>
                                                ) : (
                                                    <span className="badge bg-danger">Error</span>
                                                )}
                                            </td>
                                            <td className={r.status === 'error' ? 'text-danger' : 'text-muted'}>
                                                {r.message}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            ) : null}
        </div>
    );
}
