import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

interface StatusRow {
  status: string;
  count: number;
}

export function StudentAffairsReportsPage() {
  const [rows, setRows] = useState<StatusRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ byStatus: StatusRow[] }>('/api/student-affairs/reports')
      .then((res) => setRows(res.byStatus))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Generating Student Affairs report..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Student Affairs Reports</h1>
        <p className="text-sm text-slate-500">Task processing summary across Student Affairs clearance reviews.</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {rows.length === 0 ? (
          <EmptyState title="No report data" description="No Student Affairs clearance tasks found." />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {rows.map((r) => (
              <div key={r.status} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <StatusBadge status={r.status} />
                <p className="mt-2 text-2xl font-bold text-slate-900">{r.count}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
