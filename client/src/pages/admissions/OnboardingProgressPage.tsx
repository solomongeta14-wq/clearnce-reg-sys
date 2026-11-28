import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
import type { AdmissionsOutletContext } from '../../components/admissions/AdmissionsShell';

interface ProgramRow {
  program: string;
  intake_year: string;
  admission_type: string;
  total: number;
  activated: number;
  in_progress: number;
}

export function OnboardingProgressPage() {
  const { buildQuery } = useOutletContext<AdmissionsOutletContext>();
  const [rows, setRows] = useState<ProgramRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiRequest<{ onboardingByProgram: ProgramRow[] }>(`/api/admissions/overview${buildQuery()}`)
      .then((res) => setRows(res.onboardingByProgram || []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load onboarding progress'))
      .finally(() => setLoading(false));
  }, [buildQuery]);

  if (loading) return <LoadingState label="Loading onboarding progress..." />;
  if (error) return <AlertBanner variant="error" title="Error" message={error} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Onboarding Progress</h1>
        <p className="mt-1 text-sm text-slate-600">
          Track pre-registration onboarding completion by academic program, intake year, and modality
        </p>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50 text-left text-xs font-semibold uppercase text-slate-600">
            <tr>
              <th className="px-4 py-3">Program</th>
              <th className="px-4 py-3">Intake Year</th>
              <th className="px-4 py-3">Modality</th>
              <th className="px-4 py-3 text-right">Total Admitted</th>
              <th className="px-4 py-3 text-right">In Progress</th>
              <th className="px-4 py-3 text-right">Activated</th>
              <th className="px-4 py-3 text-right">Activation %</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r, idx) => {
              const pct = r.total ? Math.round((r.activated / r.total) * 100) : 0;
              return (
                <tr key={idx} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-medium text-slate-900">{r.program}</td>
                  <td className="px-4 py-3 text-slate-600">{r.intake_year}</td>
                  <td className="px-4 py-3 text-slate-600">{r.admission_type}</td>
                  <td className="px-4 py-3 text-right">{r.total}</td>
                  <td className="px-4 py-3 text-right text-amber-700">{r.in_progress}</td>
                  <td className="px-4 py-3 text-right text-emerald-700">{r.activated}</td>
                  <td className="px-4 py-3 text-right font-semibold">{pct}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
