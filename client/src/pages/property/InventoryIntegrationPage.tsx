import { useEffect, useState } from 'react';
import { Database } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';

interface InventoryStatusData {
  integrationMode: string;
  totalAssets: number;
  byReturnStatus: Array<{ return_status: string; count: number }>;
}

export function InventoryIntegrationPage() {
  const [data, setData] = useState<InventoryStatusData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<InventoryStatusData>('/api/property/inventory-status')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Checking inventory integration..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Inventory Integration</h1>
        <p className="text-sm text-slate-500">Approved university asset register status (inventory values restricted).</p>
      </div>

      {data && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center gap-3">
            <Database className="h-6 w-6 text-eu-green" />
            <div>
              <p className="text-sm font-semibold text-slate-900">{data.integrationMode}</p>
              <p className="text-xs text-slate-500">Total Tracked Student-Assigned Assets: {data.totalAssets}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {data.byReturnStatus.map((s) => (
              <div key={s.return_status} className="rounded-lg bg-slate-50 p-3">
                <StatusBadge status={s.return_status} />
                <p className="mt-2 text-xl font-bold text-slate-900">{s.count}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
