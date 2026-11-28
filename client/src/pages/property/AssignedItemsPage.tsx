import { useEffect, useState, useCallback } from 'react';
import { Search } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

interface AssetRow {
  id: number;
  asset_tag: string;
  item_description: string;
  category: string;
  issue_date: string;
  return_status: string;
  condition_notes: string | null;
  student_id_number: string;
  full_name: string;
  verified_by_username: string | null;
}

interface AssignedItemsPageProps {
  title: string;
  subtitle: string;
  filterStatuses?: string[];
}

export function AssignedItemsPage({ title, subtitle, filterStatuses }: AssignedItemsPageProps) {
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ assets: AssetRow[] }>(
      `/api/property/assets${search ? `?search=${encodeURIComponent(search)}` : ''}`
    )
      .then((res) => {
        const list = filterStatuses
          ? res.assets.filter((a) => filterStatuses.includes(a.return_status))
          : res.assets;
        setAssets(list);
      })
      .finally(() => setLoading(false));
  }, [search, filterStatuses]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500">{subtitle}</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by asset tag or student ID..."
            className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-xs"
          />
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        {loading ? (
          <LoadingState label="Loading asset records..." />
        ) : assets.length === 0 ? (
          <EmptyState title="No asset records found" description="No assigned equipment records match your filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Asset Tag</th>
                  <th className="py-2 pr-3">Item Description</th>
                  <th className="py-2 pr-3">Assigned Student</th>
                  <th className="py-2 pr-3">Issue Date</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2">Condition Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assets.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-3 font-mono font-semibold">{a.asset_tag}</td>
                    <td className="py-2.5 pr-3 font-medium">{a.item_description}</td>
                    <td className="py-2.5 pr-3">{a.full_name} ({a.student_id_number})</td>
                    <td className="py-2.5 pr-3 text-xs text-slate-500">{a.issue_date}</td>
                    <td className="py-2.5 pr-3"><StatusBadge status={a.return_status} /></td>
                    <td className="py-2.5 text-xs text-slate-600">{a.condition_notes || '—'}</td>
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
