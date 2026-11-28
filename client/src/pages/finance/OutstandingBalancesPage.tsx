import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState } from '../../components/common/EmptyState';

interface AccountRow {
  id: number;
  student_id_number: string;
  full_name: string;
  department: string;
  accounting_period: string;
  tuition_balance: number;
  cost_sharing_balance: number;
  other_fees_balance: number;
  total_outstanding: number;
  account_status: string;
}

export function OutstandingBalancesPage() {
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiRequest<{ accounts: AccountRow[] }>(
      `/api/finance/balances${search ? `?search=${encodeURIComponent(search)}` : ''}`
    )
      .then((res) => setAccounts(res.accounts))
      .finally(() => setLoading(false));
  }, [search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Outstanding Balances (Authorized)</h1>
        <p className="text-sm text-slate-500">Verified student financial account balances restricted to authorized finance staff.</p>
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
          <LoadingState label="Loading balances..." />
        ) : accounts.length === 0 ? (
          <EmptyState title="No financial accounts" description="No student financial account records found." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3">Student</th>
                  <th className="py-2 pr-3">Period</th>
                  <th className="py-2 pr-3">Tuition</th>
                  <th className="py-2 pr-3">Cost Sharing</th>
                  <th className="py-2 pr-3">Total Due</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accounts.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2.5 pr-3">{a.full_name} ({a.student_id_number})</td>
                    <td className="py-2.5 pr-3 text-xs">{a.accounting_period}</td>
                    <td className="py-2.5 pr-3">{a.tuition_balance} ETB</td>
                    <td className="py-2.5 pr-3">{a.cost_sharing_balance} ETB</td>
                    <td className="py-2.5 pr-3 font-bold">{a.total_outstanding} ETB</td>
                    <td className="py-2.5"><StatusBadge status={a.account_status} /></td>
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
