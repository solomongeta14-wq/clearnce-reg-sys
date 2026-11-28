import { useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../../api/client';
import type { AcademicTerm } from '../../types';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface HistoryRow {
  id: number;
  actor_username: string;
  config_area: string;
  change_summary: string;
  reason: string;
  version: number;
  created_at: string;
}

export function AcademicConfigPage() {
  const [terms, setTerms] = useState<AcademicTerm[]>([]);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ terms: AcademicTerm[]; history: HistoryRow[] }>('/api/admin/academic-config')
      .then((res) => {
        setTerms(res.terms);
        setHistory(res.history);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleTerm = async (term: AcademicTerm) => {
    const reason = window.prompt('Enter mandatory audit reason for changing registration window:');
    if (!reason || !reason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/academic-config/${term.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ registrationOpen: !term.registration_open, reason })
      });
      setFeedback({ type: 'success', msg: 'Academic configuration updated.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  if (loading) return <LoadingState label="Loading academic configuration..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Academic Configuration</h1>
        <p className="text-sm text-slate-500">Configure academic years, semesters, and registration windows with change history.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="space-y-3">
        {terms.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <p className="text-base font-semibold text-slate-900">{t.academic_year} • {t.semester}</p>
              <p className="text-xs text-slate-500">Reg: {t.registration_start} to {t.registration_end} • Clearance: {t.clearance_start} to {t.clearance_end}</p>
            </div>
            <button
              type="button"
              onClick={() => toggleTerm(t)}
              className={`rounded-lg px-4 py-2 text-xs font-semibold text-white ${t.registration_open ? 'bg-rose-600' : 'bg-eu-green'}`}
            >
              {t.registration_open ? 'Close Registration' : 'Open Registration'}
            </button>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Configuration Change History</h2>
        <div className="mt-3 divide-y divide-slate-100 text-xs">
          {history.map((h) => (
            <div key={h.id} className="py-2">
              <p className="font-semibold text-slate-800">[{h.config_area} v{h.version}] {h.change_summary}</p>
              <p className="text-slate-500">By {h.actor_username} • Reason: {h.reason} • {h.created_at}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
