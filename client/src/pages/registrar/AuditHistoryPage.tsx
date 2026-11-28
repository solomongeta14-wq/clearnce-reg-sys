import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';

interface AuditRow {
  id: number;
  actor_username: string;
  actor_role: string;
  action_type: string;
  target_type: string;
  reason: string | null;
  reference_number: string | null;
  created_at: string;
}

export function AuditHistoryPage() {
  const [events, setEvents] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ events: AuditRow[] }>('/api/registrar/audit')
      .then((res) => setEvents(res.events))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading audit trail..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Audit History (Authorized)</h1>
        <p className="text-sm text-slate-500">Immutable log of registrar overrides, status transitions, and final certifications.</p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {events.length === 0 ? (
          <EmptyState title="No audit events" description="Audit events will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Timestamp</th>
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Reference</th>
                  <th className="py-2">Reason / Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((e) => (
                  <tr key={e.id}>
                    <td className="py-2.5 pr-3 text-xs text-slate-500">{e.created_at}</td>
                    <td className="py-2.5 pr-3 font-medium">{e.actor_username} ({e.actor_role})</td>
                    <td className="py-2.5 pr-3 font-mono text-xs">{e.action_type}</td>
                    <td className="py-2.5 pr-3 font-mono text-xs">{e.reference_number || '—'}</td>
                    <td className="py-2.5 text-xs text-slate-700">{e.reason || '—'}</td>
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
