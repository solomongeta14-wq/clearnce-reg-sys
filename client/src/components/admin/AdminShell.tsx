import { useEffect, useState, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import { AdminSidebar } from './AdminSidebar';
import { AdminTopNav } from './AdminTopNav';
import { apiRequest } from '../../api/client';

export interface AdminOutletContext {
  refreshCounts: () => Promise<void>;
}

export function AdminShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [environment, setEnvironment] = useState('development');
  const [alertsCount, setAlertsCount] = useState(0);

  const refreshCounts = useCallback(async () => {
    try {
      const ov = await apiRequest<{ environment: string; cards: { systemAlerts: number } }>('/api/admin/overview');
      setEnvironment(ov.environment);
      setAlertsCount(ov.cards.systemAlerts);
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts]);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} alertsCount={alertsCount} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopNav
          onMenuClick={() => setSidebarOpen(true)}
          environment={environment}
          alertsCount={alertsCount}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet context={{ refreshCounts } satisfies AdminOutletContext} />
          </div>
        </main>
      </div>
    </div>
  );
}
