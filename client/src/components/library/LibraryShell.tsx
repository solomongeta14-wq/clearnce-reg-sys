import { useEffect, useState, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import { LibrarySidebar } from './LibrarySidebar';
import { LibraryTopNav } from './LibraryTopNav';
import { apiRequest } from '../../api/client';

export interface LibraryOutletContext {
  search: string;
  refreshCounts: () => Promise<void>;
}

export function LibraryShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [pendingCount, setPendingCount] = useState(0);
  const [actionRequiredCount, setActionRequiredCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshCounts = useCallback(async () => {
    try {
      const [notifRes, ovRes] = await Promise.all([
        apiRequest<{ unreadCount: number }>('/api/notifications'),
        apiRequest<{ cards: { pendingVerification: number; actionRequiredCases: number } }>('/api/library/overview')
      ]);
      setUnreadCount(notifRes.unreadCount);
      setPendingCount(ovRes.cards.pendingVerification);
      setActionRequiredCount(ovRes.cards.actionRequiredCases);
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts]);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <LibrarySidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        pendingCount={pendingCount}
        actionRequiredCount={actionRequiredCount}
        unreadCount={unreadCount}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <LibraryTopNav
          onMenuClick={() => setSidebarOpen(true)}
          unreadCount={unreadCount}
          pendingCount={pendingCount}
          search={search}
          onSearchChange={setSearch}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet context={{ search, refreshCounts } satisfies LibraryOutletContext} />
          </div>
        </main>
      </div>
    </div>
  );
}
