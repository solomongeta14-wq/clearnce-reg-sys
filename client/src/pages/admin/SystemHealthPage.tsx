import { useEffect, useState } from 'react';
import { Activity, HardDrive } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';

interface HealthData {
  environment: string;
  apiStatus: string;
  databaseStatus: string;
  nodeVersion: string;
  uptimeSeconds: number;
  memoryMb: number;
  freeSystemMemMb: number;
}

interface BackupData {
  mode: string;
  storageBackend: string;
  databaseSizeKb: number;
  lastVerifiedAt: string;
}

export function SystemHealthPage({ mode = 'health' }: { mode?: 'health' | 'backups' }) {
  const [health, setHealth] = useState<HealthData | null>(null);
  const [backup, setBackup] = useState<BackupData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<HealthData>('/api/admin/health'),
      apiRequest<BackupData>('/api/admin/backups')
    ])
      .then(([h, b]) => {
        setHealth(h);
        setBackup(b);
      })
      .finally(() => setLoading(false));
  }, []);

  const [backupMsg, setBackupMsg] = useState('');

  const runBackupCheck = async () => {
    setBackupMsg('');
    const res = await apiRequest<{ status: string; databaseSizeKb: number; verifiedAt: string }>('/api/admin/backups/run', {
      method: 'POST'
    });
    setBackup((prev) => (prev ? { ...prev, databaseSizeKb: res.databaseSizeKb, lastVerifiedAt: res.verifiedAt } : prev));
    setBackupMsg(`Snapshot verified at ${new Date(res.verifiedAt).toLocaleTimeString()}`);
  };

  if (loading) return <LoadingState label="Checking system status..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          {mode === 'backups' ? 'Backup Status (Read-Only)' : 'System Health'}
        </h1>
        <p className="text-sm text-slate-500">Live operational metrics from monitored backend services.</p>
      </div>

      {mode === 'health' && health && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="flex items-center gap-2 text-xs text-slate-500"><Activity className="h-4 w-4 text-eu-green" /> API Status</p>
            <p className="mt-2 text-lg font-bold text-emerald-700">{health.apiStatus}</p>
            <p className="text-xs text-slate-500">Environment: {health.environment}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs text-slate-500">Database Status</p>
            <p className="mt-2 text-lg font-bold text-slate-900">{health.databaseStatus}</p>
            <p className="text-xs text-slate-500">Node {health.nodeVersion}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <p className="text-xs text-slate-500">Process & Memory</p>
            <p className="mt-2 text-lg font-bold text-slate-900">{health.memoryMb} MB RSS</p>
            <p className="text-xs text-slate-500">Uptime: {health.uptimeSeconds}s • Free RAM: {health.freeSystemMemMb} MB</p>
          </div>
        </section>
      )}

      {mode === 'backups' && backup && (
        <section className="max-w-xl rounded-xl border border-slate-200 bg-white p-6 space-y-3 text-sm">
          <p className="flex items-center gap-2 font-semibold text-slate-900">
            <HardDrive className="h-5 w-5 text-eu-green" /> {backup.mode}
          </p>
          <p className="text-xs text-slate-600">Storage Backend: <strong>{backup.storageBackend}</strong></p>
          <p className="text-xs text-slate-600">Database Size: <strong>{backup.databaseSizeKb} KB</strong></p>
          <p className="text-xs text-slate-500">Last Verified: {backup.lastVerifiedAt}</p>
          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={runBackupCheck}
              className="rounded-lg bg-eu-green px-4 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark"
            >
              Verify & Snapshot Backup
            </button>
            {backupMsg && <span className="text-xs font-medium text-emerald-700">{backupMsg}</span>}
          </div>
        </section>
      )}
    </div>
  );
}
