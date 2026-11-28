import { useEffect, useState, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import { PropertySidebar } from './PropertySidebar';
import { PropertyTopNav } from './PropertyTopNav';
import { apiRequest } from '../../api/client';

export interface PropertyOutletContext {
  refreshCounts: () => Promise<void>;
}

export function PropertyShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [awaitingCount, setAwaitingCount] = useState(0);
  const [discrepancyCount, setDiscrepancyCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshCounts = useCallback(async () => {
    try {
      const [notifRes, ovRes] = await Promise.all([
        apiRequest<{ unreadCount: number }>('/api/notifications'),
        apiRequest<{
          cards: { itemsAwaitingVerification: number };
          discrepancies: Array<unknown>;
        }>('/api/property/overview')
      ]);
      setUnreadCount(notifRes.unreadCount);
      setAwaitingCount(ovRes.cards.itemsAwaitingVerification);
      setDiscrepancyCount(ovRes.discrepancies.length);
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts]);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <PropertySidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        awaitingCount={awaitingCount}
        discrepancyCount={discrepancyCount}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <PropertyTopNav
          onMenuClick={() => setSidebarOpen(true)}
          unreadCount={unreadCount}
          awaitingCount={awaitingCount}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet context={{ refreshCounts } satisfies PropertyOutletContext} />
          </div>
        </main>
      </div>
    </div>
  );
}
