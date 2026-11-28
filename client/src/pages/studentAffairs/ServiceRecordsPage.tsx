import { useEffect, useState } from 'react';
import { Lock, Search } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

interface ServiceRecordRow {
  id: number;
  student_id_number: string;
  full_name: string;
  department: string;
  service_category: string;
  summary: string;
  confidential_notes: string | null;
  service_status: string;
}

export function ServiceRecordsPage() {
  const [records, setRecords] = useState<ServiceRecordRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ records: ServiceRecordRow[] }>(
      `/api/student-affairs/records${search ? `?search=${encodeURIComponent(search)}` : ''}`
    )
      .then((res) => setRecords(res.records))
      .finally(() => setLoading(false));
  }, [search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <Lock className="h-5 w-5 text-eu-green" /> Student Service Records (Restricted)
        </h1>
        <p className="text-sm text-slate-500">Accessible only to authorized Student Affairs officers and supervisors.</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student ID or name..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs"
          />
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {loading ? (
          <LoadingState label="Loading restricted service records..." />
        ) : records.length === 0 ? (
          <EmptyState title="No service records" description="No restricted Student Affairs records match your search." />
        ) : (
          <div className="space-y-3">
            {records.map((r) => (
              <div key={r.id} className="rounded-lg border border-slate-200 p-4 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">{r.full_name} ({r.student_id_number}) — {r.service_category}</p>
                  <StatusBadge status={r.service_status} />
                </div>
                <p className="mt-1 text-slate-700">{r.summary}</p>
                {r.confidential_notes && (
                  <p className="mt-2 rounded bg-rose-50 p-2 text-rose-900">
                    <strong>Confidential Note:</strong> {r.confidential_notes}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
