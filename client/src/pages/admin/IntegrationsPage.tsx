import React, { useEffect, useState, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';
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
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Identity');
  const [endpointLabel, setEndpointLabel] = useState('');
  const [reason, setReason] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ integrations: IntegrationRow[] }>('/api/admin/integrations')
      .then((res) => setItems(res.integrations))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiRequest('/api/admin/integrations', {
        method: 'POST',
        body: JSON.stringify({ name, category, endpointLabel, reason })
      });
      setName('');
      setEndpointLabel('');
      setReason('');
      setFeedback({ type: 'success', msg: 'System integration added.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Failed to add integration' });
    }
  };

  const checkNow = async (id: number) => {
    await apiRequest(`/api/admin/integrations/${id}/check`, { method: 'POST' });
    load();
  };

  const toggleStatus = async (item: IntegrationRow) => {
    const auditReason = window.prompt(`Audit reason to toggle ${item.name} status:`);
    if (!auditReason || !auditReason.trim()) return;
    await apiRequest(`/api/admin/integrations/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: item.status === 'Healthy' ? 'Disabled' : 'Healthy', reason: auditReason })
    });
    load();
  };

  const removeIntegration = async (item: IntegrationRow) => {
    const auditReason = window.prompt(`Audit reason to remove ${item.name}:`);
    if (!auditReason || !auditReason.trim()) return;
    await apiRequest(`/api/admin/integrations/${item.id}`, {
      method: 'DELETE',
      body: JSON.stringify({ reason: auditReason })
    });
    load();
  };

  if (loading) return <LoadingState label="Loading system integrations..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Integrations</h1>
        <p className="text-sm text-slate-500">Add, monitor, toggle, or remove institutional connectors (credentials are protected).</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Add System Integration</h2>
        <form onSubmit={handleAdd} className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Connector Name *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category (e.g. Finance, SIS) *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required value={endpointLabel} onChange={(e) => setEndpointLabel(e.target.value)} placeholder="Endpoint Label *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Audit Reason *" className="rounded-lg border border-slate-300 px-3 py-2 sm:col-span-2" />
          <div>
            <button type="submit" className="rounded-lg bg-eu-green px-4 py-2 font-semibold text-white">Add Connector</button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        {items.map((i) => (
          <div key={i.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5">
            <div>
              <p className="text-sm font-semibold text-slate-900">{i.name} ({i.category})</p>
              <p className="text-xs text-slate-500">Endpoint: {i.endpoint_label} • Checked: {i.last_checked_at}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={i.status === 'Healthy' ? 'Approved' : 'Rejected'} />
              <button
                type="button"
                onClick={() => checkNow(i.id)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Ping
              </button>
              <button
                type="button"
                onClick={() => toggleStatus(i)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
              >
                {i.status === 'Healthy' ? 'Disable' : 'Enable'}
              </button>
              <button
                type="button"
                onClick={() => removeIntegration(i)}
                className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
              >
                Remove
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
