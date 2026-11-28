import React, { useEffect, useState, useCallback } from 'react';
import { Upload, Send, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

interface OfficeTask {
  id: number;
  office_code: string;
  office_name: string;
  office_name_am: string;
  step_order: number;
  status: string;
  office_query: string | null;
  student_response: string | null;
  evidence_original_name: string | null;
  action_needed: string;
  updated_at: string;
}

interface ClearanceData {
  eligible: boolean;
  ineligibleReason: string | null;
  clearanceCase: {
    id: number;
    reference_number: string;
    reason: string;
    status: string;
    submitted_at: string;
  } | null;
  tasks: OfficeTask[];
}

export function ClearancePage() {
  const { t, lang } = useI18n();
  const [data, setData] = useState<ClearanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState('Graduation Clearance');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);
  const [responseMsg, setResponseMsg] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    apiRequest<ClearanceData>('/api/student/clearance')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleStartClearance = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await apiRequest('/api/student/clearance/start', {
        method: 'POST',
        body: JSON.stringify({ reason })
      });
      setFeedback({ type: 'success', msg: 'Clearance case initiated successfully.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Unable to start clearance' });
    } finally {
      setBusy(false);
    }
  };

  const handleRespond = async (e: React.FormEvent, taskId: number) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      if (responseMsg.trim()) formData.append('response', responseMsg.trim());
      if (file) formData.append('evidence', file);

      await apiRequest(`/api/student/clearance/tasks/${taskId}/respond`, {
        method: 'POST',
        body: formData
      });
      setActiveTaskId(null);
      setResponseMsg('');
      setFile(null);
      setFeedback({ type: 'success', msg: 'Response & evidence submitted to the office.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Submission failed' });
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label={t.common.loading} />;
  if (!data) return <AlertBanner variant="error" message="Unable to load clearance status." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.nav.clearance}</h1>
          <p className="text-sm text-slate-500">Initiate eligible clearance, track required offices, and respond to office queries.</p>
        </div>
        {data.clearanceCase && <StatusBadge status={data.clearanceCase.status} />}
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      {!data.clearanceCase ? (
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          {!data.eligible ? (
            <EmptyState
              icon={<ShieldCheck className="h-10 w-10" />}
              title="Clearance Not Currently Available"
              description={data.ineligibleReason || 'You are not eligible to start a clearance case at this time.'}
            />
          ) : (
            <form onSubmit={handleStartClearance} className="max-w-lg space-y-4">
              <h2 className="text-base font-semibold text-slate-900">Start Clearance Case</h2>
              <div>
                <label className="block text-xs font-medium text-slate-700">Clearance Reason</label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="Graduation Clearance">Graduation Clearance</option>
                  <option value="Transfer Clearance">University Transfer</option>
                  <option value="Official Withdrawal">Official Withdrawal</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-eu-green px-5 py-2.5 text-sm font-semibold text-white hover:bg-eu-green-dark disabled:opacity-50"
              >
                {busy ? 'Starting...' : 'Initiate Clearance'}
              </button>
            </form>
          )}
        </section>
      ) : (
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <p className="text-xs text-slate-500">Clearance Reference</p>
              <p className="font-mono text-sm font-bold text-slate-900">{data.clearanceCase.reference_number}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Reason</p>
              <p className="text-sm font-medium text-slate-800">{data.clearanceCase.reason}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Submitted</p>
              <p className="text-sm text-slate-700">{data.clearanceCase.submitted_at}</p>
            </div>
          </div>

          <div className="space-y-3">
            {data.tasks.map((task) => (
              <div key={task.id} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {task.step_order}. {lang === 'am' ? task.office_name_am : task.office_name}
                    </p>
                    <p className="text-xs text-slate-500">{task.action_needed}</p>
                  </div>
                  <StatusBadge status={task.status} />
                </div>

                {task.office_query && (
                  <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <strong>Office Query:</strong> {task.office_query}
                  </div>
                )}

                {task.student_response && (
                  <div className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                    <strong>Your Response:</strong> {task.student_response}
                    {task.evidence_original_name && (
                      <span className="ml-2 font-mono text-eu-green">[{task.evidence_original_name}]</span>
                    )}
                  </div>
                )}

                {task.status === 'Query' && (
                  <div className="mt-3">
                    {activeTaskId === task.id ? (
                      <form onSubmit={(e) => handleRespond(e, task.id)} className="space-y-3 rounded-lg bg-slate-50 p-3">
                        <textarea
                          value={responseMsg}
                          onChange={(e) => setResponseMsg(e.target.value)}
                          placeholder="Explain or provide details for the office..."
                          rows={2}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                        />
                        <div className="flex flex-wrap items-center gap-3">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
                            <Upload className="h-3.5 w-3.5" />
                            <span>{file ? file.name : 'Upload Evidence (PDF/Image)'}</span>
                            <input
                              type="file"
                              className="hidden"
                              onChange={(e) => setFile(e.target.files?.[0] || null)}
                            />
                          </label>
                          <button
                            type="submit"
                            disabled={busy}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-eu-green px-3 py-1.5 text-xs font-semibold text-white hover:bg-eu-green-dark disabled:opacity-50"
                          >
                            <Send className="h-3.5 w-3.5" />
                            Submit Response
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveTaskId(task.id)}
                        className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        Respond / Upload Evidence
                      </button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
