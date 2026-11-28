import { useState } from 'react';
import { apiRequest } from '../../api/client';
import { AlertBanner } from '../../components/common/AlertBanner';

interface PreviewResponse {
  validRows: Array<{ username: string; email: string; role: string; department?: string }>;
  invalidRows: Array<{ rowNumber: number; errors: string[] }>;
  totalRows: number;
}

export function ImportExportPage() {
  const [jsonInput, setJsonInput] = useState(
    JSON.stringify(
      [
        { username: 'advisor.new2', email: 'advisor.new2@eu.edu.et', role: 'advisor', department: 'Computer Science' }
      ],
      null,
      2
    )
  );
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const handlePreview = async () => {
    setFeedback(null);
    try {
      const rows = JSON.parse(jsonInput);
      const res = await apiRequest<PreviewResponse>('/api/admin/import/preview', {
        method: 'POST',
        body: JSON.stringify({ rows })
      });
      setPreview(res);
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Invalid JSON or preview failed' });
    }
  };

  const handleCommit = async () => {
    if (!preview || preview.validRows.length === 0) return;
    setFeedback(null);
    try {
      const res = await apiRequest<{ committedCount: number }>('/api/admin/import/commit', {
        method: 'POST',
        body: JSON.stringify({ validRows: preview.validRows, reason })
      });
      setPreview(null);
      setReason('');
      setFeedback({ type: 'success', msg: `Committed ${res.committedCount} validated record(s).` });
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Commit failed' });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Import / Export Tools</h1>
        <p className="text-sm text-slate-500">Preview and validate approved user imports before committing to the platform.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Batch User Import (Preview & Validate)</h2>
        <textarea
          rows={6}
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          className="w-full rounded-lg border border-slate-300 font-mono text-xs p-3"
        />
        <button
          type="button"
          onClick={handlePreview}
          className="rounded-lg bg-eu-green px-4 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark"
        >
          Preview & Validate Rows
        </button>

        {preview && (
          <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs">
            <p className="font-semibold text-slate-900">
              Validation Result: {preview.validRows.length} valid, {preview.invalidRows.length} invalid (of {preview.totalRows})
            </p>
            {preview.invalidRows.length > 0 && (
              <ul className="list-disc pl-5 text-rose-700">
                {preview.invalidRows.map((inv) => (
                  <li key={inv.rowNumber}>Row {inv.rowNumber}: {inv.errors.join(', ')}</li>
                ))}
              </ul>
            )}
            {preview.validRows.length > 0 && (
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Mandatory audit reason to commit..."
                  className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5"
                />
                <button
                  type="button"
                  onClick={handleCommit}
                  className="rounded-lg bg-emerald-700 px-4 py-1.5 font-semibold text-white"
                >
                  Commit Valid Rows
                </button>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
