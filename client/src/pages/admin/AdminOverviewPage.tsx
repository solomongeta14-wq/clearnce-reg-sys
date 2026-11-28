import { useEffect, useState } from 'react';
import {
  Users,
  UserCheck,
  UserX,
  Upload,
  Plug,
  AlertTriangle
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface AdminOverviewData {
  environment: string;
  cards: {
    totalAccounts: number;
    activeAccounts: number;
    suspendedAccounts: number;
    pendingOrFailedImports: number;
    integrationHealth: string;
    systemAlerts: number;
  };
  roleSummary: Array<{ role: string; total: number; active_count: number }>;
  structureSummary: Array<{ unit_type: string; count: number }>;
  workflowSummary: {
    clearanceOfficesConfigured: number;
    currentTerm: { academic_year: string; semester: string; registration_open: number } | null;
  };
  integrations: Array<{ id: number; name: string; status: string; last_checked_at: string }>;
  recentAudit: Array<{ id: number; actor_username: string; action_type: string; target_type: string; reason: string | null; created_at: string }>;
  health: { apiStatus: string; databaseStatus: string; uptimeSeconds: number };
}

export function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<AdminOverviewData>('/api/admin/overview')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load admin overview'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label="Loading system administration overview..." />;
  if (error || !data) return <AlertBanner variant="error" message={error || 'Unable to load overview'} />;

  const { cards, roleSummary, structureSummary, workflowSummary, integrations, recentAudit, health } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">System Administrator Dashboard</h1>
        <p className="text-sm text-slate-500">
          Manage platform configuration, accounts, university structures, integrations, and operational health.
        </p>
      </div>

      {/* 6 Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard title="Total User Accounts" value={cards.totalAccounts} icon={<Users className="h-5 w-5" />} accent="blue" />
        <StatCard title="Active Accounts" value={cards.activeAccounts} icon={<UserCheck className="h-5 w-5" />} accent="green" />
        <StatCard title="Suspended Accounts" value={cards.suspendedAccounts} icon={<UserX className="h-5 w-5" />} accent={cards.suspendedAccounts > 0 ? 'rose' : 'slate'} />
        <StatCard title="Pending / Failed Imports" value={cards.pendingOrFailedImports} icon={<Upload className="h-5 w-5" />} accent="amber" />
        <StatCard title="Integration Health" value={cards.integrationHealth} icon={<Plug className="h-5 w-5" />} accent="green" />
        <StatCard title="System Alerts" value={cards.systemAlerts} icon={<AlertTriangle className="h-5 w-5" />} accent={cards.systemAlerts > 0 ? 'amber' : 'slate'} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. User & Role Activity Summary */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">User & Role Summary</h2>
          <div className="mt-3 divide-y divide-slate-100 text-xs">
            {roleSummary.map((r) => (
              <div key={r.role} className="flex items-center justify-between py-2">
                <span className="font-mono font-semibold text-slate-800">{r.role}</span>
                <span className="text-slate-600">{r.active_count} active / {r.total} total</span>
              </div>
            ))}
          </div>
        </section>

        {/* 2. University Structure & Workflow Summary */}
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">University Structure Status</h2>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
              {structureSummary.map((s) => (
                <div key={s.unit_type} className="rounded-lg bg-slate-50 p-2.5 text-center">
                  <p className="text-lg font-bold text-slate-900">{s.count}</p>
                  <p className="text-slate-500">{s.unit_type}s</p>
                </div>
              ))}
            </div>
          </div>
          <div className="border-t border-slate-100 pt-3 text-xs">
            <h3 className="font-semibold text-slate-800">Workflow Configuration</h3>
            <p className="mt-1 text-slate-600">
              Active Clearance Offices: <strong>{workflowSummary.clearanceOfficesConfigured}</strong> • Current Term:{' '}
              <strong>
                {workflowSummary.currentTerm
                  ? `${workflowSummary.currentTerm.academic_year} ${workflowSummary.currentTerm.semester}`
                  : 'None'}
              </strong>
            </p>
          </div>
        </section>

        {/* 3. Integration Status & System Health */}
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Integrations & System Health</h2>
          <div className="space-y-2 text-xs">
            {integrations.map((i) => (
              <div key={i.id} className="flex items-center justify-between rounded bg-slate-50 p-2.5">
                <span className="font-medium text-slate-800">{i.name}</span>
                <StatusBadge status={i.status === 'Healthy' ? 'Approved' : 'Rejected'} />
              </div>
            ))}
          </div>
          <div className="border-t border-slate-100 pt-3 text-xs text-slate-600">
            API: <strong>{health.apiStatus}</strong> • DB: <strong>{health.databaseStatus}</strong> • Uptime: <strong>{health.uptimeSeconds}s</strong>
          </div>
        </section>

        {/* 4. Recent Privileged Actions & Audit Events */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-semibold text-slate-900">Recent Privileged Actions & Audit</h2>
          <div className="mt-3 divide-y divide-slate-100 text-xs">
            {recentAudit.map((a) => (
              <div key={a.id} className="py-2">
                <p className="font-medium text-slate-800">
                  <span className="font-semibold">{a.actor_username}:</span> {a.action_type} — {a.reason || a.target_type}
                </p>
                <p className="text-[11px] text-slate-400">{a.created_at}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
