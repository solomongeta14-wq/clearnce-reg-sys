import { useEffect, useState, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';

interface IntegrationRow {
  id: number;
  name: string;
  category: string;
  endpoint_label: string;
  status: string;
  last_checked_at: string;
  last_error: string | null;
}

export function IntegrationsPage() {
  const [items, setItems] = useState<IntegrationRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ integrations: IntegrationRow[] }>('/api/admin/integrations')
      .then((res) => setItems(res.integrations))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const checkNow = async (id: number) => {
    await apiRequest(`/api/admin/integrations/${id}/check`, { method: 'POST' });
    load();
  };

  if (loading) return <LoadingState label="Loading system integrations..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Integrations</h1>
        <p className="text-sm text-slate-500">Monitor institutional connectors (secret keys and credentials are protected).</p>
      </div>

      <section className="space-y-3">
        {items.map((i) => (
          <div key={i.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <p className="text-sm font-semibold text-slate-900">{i.name} ({i.category})</p>
              <p className="text-xs text-slate-500">Endpoint: {i.endpoint_label} • Checked: {i.last_checked_at}</p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge status={i.status === 'Healthy' ? 'Approved' : 'Rejected'} />
              <button
                type="button"
                onClick={() => checkNow(i.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Ping
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
