import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { apiRequest, getAuthToken } from '../../api/client';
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

export function AdminAuditPage() {
  const [events, setEvents] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ events: AuditRow[] }>('/api/admin/audit')
      .then((res) => setEvents(res.events))
      .finally(() => setLoading(false));
  }, []);

  const exportCsv = async () => {
    const token = getAuthToken();
    const res = await fetch('/api/admin/audit/export', {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'system_audit_logs.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  if (loading) return <LoadingState label="Loading platform audit logs..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Audit Logs</h1>
          <p className="text-sm text-slate-500">Privileged actions and platform-wide audit events (secrets and tokens redacted).</p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
        >
          <Download className="h-3.5 w-3.5" /> Export Audit CSV
        </button>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {events.length === 0 ? (
          <EmptyState title="No audit logs" description="Privileged actions will appear here." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Timestamp</th>
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2 pr-3">Action</th>
                  <th className="py-2 pr-3">Reference</th>
                  <th className="py-2">Reason</th>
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
