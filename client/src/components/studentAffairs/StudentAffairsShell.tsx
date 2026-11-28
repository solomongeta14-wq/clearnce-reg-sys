import { useEffect, useState, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import { StudentAffairsSidebar } from './StudentAffairsSidebar';
import { StudentAffairsTopNav } from './StudentAffairsTopNav';
import { apiRequest } from '../../api/client';

export interface StudentAffairsOutletContext {
  refreshCounts: () => Promise<void>;
}

export function StudentAffairsShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [referredCount, setReferredCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshCounts = useCallback(async () => {
    try {
      const [notifRes, ovRes] = await Promise.all([
        apiRequest<{ unreadCount: number }>('/api/notifications'),
        apiRequest<{ cards: { pendingReview: number; referredCases: number } }>('/api/student-affairs/overview')
      ]);
      setUnreadCount(notifRes.unreadCount);
      setPendingCount(ovRes.cards.pendingReview);
      setReferredCount(ovRes.cards.referredCases);
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts]);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <StudentAffairsSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        pendingCount={pendingCount}
        referredCount={referredCount}
        unreadCount={unreadCount}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <StudentAffairsTopNav
          onMenuClick={() => setSidebarOpen(true)}
          unreadCount={unreadCount}
          referredCount={referredCount}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet context={{ refreshCounts } satisfies StudentAffairsOutletContext} />
          </div>
        </main>
      </div>
    </div>
  );
}
