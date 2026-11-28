import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

interface AcademicRecord {
  id: number;
  academic_year: string;
  semester: string;
  course_code: string;
  course_title: string;
  credit_hours: number;
  grade: string;
  grade_points: number;
}

export function AcademicRecordsPage() {
  const { t } = useI18n();
  const [data, setData] = useState<{
    cgpa: number;
    totalCreditsEarned: number;
    academicStatus: string;
    records: AcademicRecord[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<typeof data>('/api/student/academic-records')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label={t.common.loading} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.nav.records}</h1>
          <p className="text-sm text-slate-500">Official completed coursework, grades, and cumulative GPA (read-only).</p>
        </div>
        {data && <StatusBadge status={data.academicStatus} />}
      </div>

      {data && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Cumulative GPA (CGPA)</p>
            <p className="mt-1 text-2xl font-bold text-eu-green">{data.cgpa.toFixed(2)}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-medium text-slate-500">Total Credit Hours Earned</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">{data.totalCreditsEarned}</p>
          </div>
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {!data || data.records.length === 0 ? (
          <EmptyState title="No academic records found" description="Completed semester grades will appear here once published by the Registrar." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Academic Year</th>
                  <th className="py-2 pr-3">Semester</th>
                  <th className="py-2 pr-3">Course Code</th>
                  <th className="py-2 pr-3">Course Title</th>
                  <th className="py-2 pr-3">Credits</th>
                  <th className="py-2 pr-3">Grade</th>
                  <th className="py-2">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {data.records.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-3">{r.academic_year}</td>
                    <td className="py-2.5 pr-3">{r.semester}</td>
                    <td className="py-2.5 pr-3 font-semibold">{r.course_code}</td>
                    <td className="py-2.5 pr-3">{r.course_title}</td>
                    <td className="py-2.5 pr-3">{r.credit_hours}</td>
                    <td className="py-2.5 pr-3 font-bold text-eu-green">{r.grade}</td>
                    <td className="py-2.5">{r.grade_points.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
