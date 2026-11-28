import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import type { AcademicTerm } from '../../types';

interface RegistrationStatusResponse {
  term: AcademicTerm | null;
  eligibility: { eligible: boolean; reason: string | null };
  registration: {
    id: number;
    reference_number: string;
    status: string;
    advisor_comment: string | null;
    submitted_at: string | null;
    approved_at: string | null;
  } | null;
  totalCredits: number;
  creditLimits: { min: number; max: number };
}

export function SemesterRegistrationPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [data, setData] = useState<RegistrationStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = () => {
    setLoading(true);
    apiRequest<RegistrationStatusResponse>('/api/student/registration/status')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const handleStart = async () => {
    setBusy(true);
    setError(null);
    try {
      await apiRequest('/api/student/registration/start', { method: 'POST' });
      setConfirmOpen(false);
      navigate('/registration/courses');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start registration');
      setConfirmOpen(false);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingState label={t.common.loading} />;
  if (!data) return <AlertBanner variant="error" message={error || 'Unable to load registration status'} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.nav.semesterReg}</h1>
        <p className="text-sm text-slate-500">
          Check your eligibility, registration window, and start your semester registration.
        </p>
      </div>

      {error && <AlertBanner variant="error" message={error} />}

      {!data.eligibility.eligible && data.eligibility.reason && (
        <AlertBanner
          variant="warning"
          title="Registration Unavailable"
          message={data.eligibility.reason}
        />
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {data.term ? `${data.term.academic_year} — ${data.term.semester}` : 'Current Semester'}
            </h2>
            {data.term && (
              <p className="mt-1 text-xs text-slate-500">
                Registration Window: {data.term.registration_start} to {data.term.registration_end} •
                Add/Drop: {data.term.add_drop_start} to {data.term.add_drop_end}
              </p>
            )}
          </div>
          <StatusBadge status={data.registration ? data.registration.status : 'Not Started'} />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 rounded-lg bg-slate-50 p-4 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs text-slate-500">Reference Number</p>
            <p className="font-mono font-semibold">{data.registration?.reference_number || '—'}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Selected Credits</p>
            <p className="font-semibold">{data.totalCredits} Cr (Min {data.creditLimits.min} / Max {data.creditLimits.max})</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Submitted At</p>
            <p className="font-medium">{data.registration?.submitted_at || 'Not submitted'}</p>
          </div>
        </div>

        {data.registration?.advisor_comment && (
          <div className="mt-4">
            <AlertBanner variant="info" title="Advisor Comment" message={data.registration.advisor_comment} />
          </div>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          {!data.registration ? (
            <button
              type="button"
              disabled={!data.eligibility.eligible}
              onClick={() => setConfirmOpen(true)}
              className="rounded-lg bg-eu-green px-5 py-2.5 text-sm font-semibold text-white hover:bg-eu-green-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              Start Semester Registration
            </button>
          ) : (
            <Link
              to="/registration/courses"
              className="rounded-lg bg-eu-green px-5 py-2.5 text-sm font-semibold text-white hover:bg-eu-green-dark"
            >
              Go to Course Registration
            </Link>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Start Semester Registration"
        message={`Do you want to initiate registration for ${data.term?.academic_year} ${data.term?.semester}?`}
        confirmLabel="Start Registration"
        busy={busy}
        onConfirm={handleStart}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}
