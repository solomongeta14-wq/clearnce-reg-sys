import { useEffect, useState, FormEvent } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Upload, CheckCircle2, Eye } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import type { AdmissionsOutletContext } from '../../components/admissions/AdmissionsShell';

interface Batch {
  id: number;
  batch_code: string;
  intake_year: string;
  program: string;
  source_system: string;
  total_rows: number;
  valid_rows: number;
  error_rows: number;
  status: string;
  created_at: string;
}

interface BatchRow {
  row_number: number;
  reference_number: string;
  full_name: string;
  email: string;
  department: string;
  validation_status: string;
  validation_errors: string | null;
}

const SAMPLE_CSV = `ADM-2026-880201,Abebech Tessema,abebech.t@eu.edu.et,Software Engineering,College of Computing & Informatics,Regular
ADM-2026-880202,Dawit Invalid,not-an-email,Software Engineering,College of Computing & Informatics,Regular`;

export function AdmissionBatchesPage() {
  const { buildQuery, refreshCounts } = useOutletContext<AdmissionsOutletContext>();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [intakeYear, setIntakeYear] = useState('2026/2027');
  const [program, setProgram] = useState('BSc in Software Engineering');
  const [sourceSystem, setSourceSystem] = useState('MoE National Placement');
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [previewBatch, setPreviewBatch] = useState<Batch | null>(null);
  const [previewRows, setPreviewRows] = useState<BatchRow[]>([]);

  const loadBatches = () => {
    setLoading(true);
    apiRequest<{ batches: Batch[] }>(`/api/admissions/batches${buildQuery()}`)
      .then((res) => setBatches(res.batches || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load batches'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBatches();
  }, [buildQuery]);

  const handlePreview = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const rows = lines.map((line) => {
      const [reference_number, full_name, email, department, faculty, admission_type] = line.split(',').map((s) => s.trim());
      return { reference_number, full_name, email, department, faculty, admission_type: admission_type || 'Regular' };
    });

    try {
      const res = await apiRequest<{ batch: Batch; rows: BatchRow[] }>('/api/admissions/batches/preview', {
        method: 'POST',
        body: JSON.stringify({ intakeYear, program, sourceSystem, rows }),
      });
      setPreviewBatch(res.batch);
      setPreviewRows(res.rows);
      setSuccess(`Previewed ${res.batch.total_rows} rows: ${res.batch.valid_rows} valid, ${res.batch.error_rows} errors.`);
      loadBatches();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Preview failed');
    }
  };

  const handleCommit = async (batchId: number) => {
    setError('');
    setSuccess('');
    try {
      const res = await apiRequest<{ committedCount: number }>(`/api/admissions/batches/${batchId}/commit`, {
        method: 'POST',
      });
      setSuccess(`Committed ${res.committedCount} valid admitted student records.`);
      setPreviewBatch(null);
      setPreviewRows([]);
      loadBatches();
      await refreshCounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Commit failed');
    }
  };

  const inspectBatch = async (batchId: number) => {
    try {
      const res = await apiRequest<{ batch: Batch; rows: BatchRow[] }>(`/api/admissions/batches/${batchId}/rows`);
      setPreviewBatch(res.batch);
      setPreviewRows(res.rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load batch rows');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admission Batches</h1>
        <p className="mt-1 text-sm text-slate-600">
          Import approved admission lists, preview row-level validation errors, and commit valid records
        </p>
      </div>

      {error && <AlertBanner variant="error" title="Error" message={error} />}
      {success && <AlertBanner variant="success" title="Success" message={success} />}

      <form onSubmit={handlePreview} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Upload className="h-4 w-4 text-indigo-600" />
          Import & Preview Admission Data
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Intake Year</label>
            <input
              type="text"
              required
              value={intakeYear}
              onChange={(e) => setIntakeYear(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Program</label>
            <input
              type="text"
              required
              value={program}
              onChange={(e) => setProgram(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Source System</label>
            <input
              type="text"
              value={sourceSystem}
              onChange={(e) => setSourceSystem(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            CSV Rows (reference_number, full_name, email, department, faculty, admission_type)
          </label>
          <textarea
            rows={4}
            required
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Preview & Validate Rows
          </button>
        </div>
      </form>

      {previewBatch && (
        <div className="rounded-xl border border-indigo-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Batch Preview: {previewBatch.batch_code}
              </h3>
              <p className="text-xs text-slate-500">
                Valid: {previewBatch.valid_rows} • Errors/Duplicates: {previewBatch.total_rows - previewBatch.valid_rows}
              </p>
            </div>
            {previewBatch.status === 'Previewed' && previewBatch.valid_rows > 0 && (
              <button
                onClick={() => handleCommit(previewBatch.id)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-4 w-4" />
                Commit {previewBatch.valid_rows} Valid Records
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50 text-left font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">Reference</th>
                  <th className="px-3 py-2">Full Name</th>
                  <th className="px-3 py-2">Email</th>
                  <th className="px-3 py-2">Validation</th>
                  <th className="px-3 py-2">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewRows.map((r) => (
                  <tr key={r.row_number}>
                    <td className="px-3 py-2">{r.row_number}</td>
                    <td className="px-3 py-2 font-mono">{r.reference_number}</td>
                    <td className="px-3 py-2">{r.full_name}</td>
                    <td className="px-3 py-2">{r.email}</td>
                    <td className="px-3 py-2">
                      <StatusBadge status={r.validation_status} />
                    </td>
                    <td className="px-3 py-2 text-rose-600">{r.validation_errors || 'OK'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingState label="Loading admission batches..." />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3">Batch Code</th>
                <th className="px-4 py-3">Intake</th>
                <th className="px-4 py-3">Program</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Valid</th>
                <th className="px-4 py-3 text-right">Errors</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {batches.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">{b.batch_code}</td>
                  <td className="px-4 py-3 text-slate-600">{b.intake_year}</td>
                  <td className="px-4 py-3 text-slate-800">{b.program}</td>
                  <td className="px-4 py-3 text-right">{b.total_rows}</td>
                  <td className="px-4 py-3 text-right text-emerald-700">{b.valid_rows}</td>
                  <td className="px-4 py-3 text-right text-rose-600">{b.error_rows}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => inspectBatch(b.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                    >
                      <Eye className="h-3.5 w-3.5" /> Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
