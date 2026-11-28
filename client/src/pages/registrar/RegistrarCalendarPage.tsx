import { useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../../api/client';
import type { AcademicTerm } from '../../types';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';

export function RegistrarCalendarPage() {
  const [terms, setTerms] = useState<AcademicTerm[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ terms: AcademicTerm[] }>('/api/platform/terms')
      .then((res) => setTerms(res.terms))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleRegistration = async (term: AcademicTerm) => {
    setFeedback(null);
    try {
      await apiRequest(`/api/registrar/calendar/${term.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ registrationOpen: !term.registration_open })
      });
      setFeedback({ type: 'success', msg: `Updated registration window for ${term.academic_year} ${term.semester}.` });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  if (loading) return <LoadingState label="Loading academic calendar..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Academic Calendar</h1>
        <p className="text-sm text-slate-500">Configure university registration, add/drop, and clearance windows.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <div className="space-y-4">
        {terms.map((term) => (
          <section key={term.id} className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{term.academic_year} — {term.semester}</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Registration: {term.registration_start} to {term.registration_end} • Add/Drop: {term.add_drop_start} to {term.add_drop_end} • Clearance: {term.clearance_start} to {term.clearance_end}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleRegistration(term)}
                className={`rounded-lg px-4 py-2 text-xs font-semibold text-white ${
                  term.registration_open ? 'bg-rose-600 hover:bg-rose-700' : 'bg-eu-green hover:bg-eu-green-dark'
                }`}
              >
                {term.registration_open ? 'Close Registration Window' : 'Open Registration Window'}
              </button>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
