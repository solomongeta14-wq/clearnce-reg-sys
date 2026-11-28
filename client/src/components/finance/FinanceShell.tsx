import { useEffect, useState, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import { FinanceSidebar } from './FinanceSidebar';
import { FinanceTopNav } from './FinanceTopNav';
import { apiRequest } from '../../api/client';

export interface FinanceOutletContext {
  refreshCounts: () => Promise<void>;
}

export function FinanceShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [paymentsCount, setPaymentsCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshCounts = useCallback(async () => {
    try {
      const [notifRes, ovRes] = await Promise.all([
        apiRequest<{ unreadCount: number }>('/api/notifications'),
        apiRequest<{ cards: { newRequests: number; awaitingPaymentVerification: number } }>('/api/finance/overview')
      ]);
      setUnreadCount(notifRes.unreadCount);
      setPendingCount(ovRes.cards.newRequests);
      setPaymentsCount(ovRes.cards.awaitingPaymentVerification);
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts]);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <FinanceSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        pendingCount={pendingCount}
        paymentsCount={paymentsCount}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <FinanceTopNav
          onMenuClick={() => setSidebarOpen(true)}
          unreadCount={unreadCount}
          paymentsCount={paymentsCount}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet context={{ refreshCounts } satisfies FinanceOutletContext} />
          </div>
        </main>
      </div>
    </div>
  );
}
