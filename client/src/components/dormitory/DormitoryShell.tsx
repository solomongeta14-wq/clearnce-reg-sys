import { useEffect, useState, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import { DormitorySidebar } from './DormitorySidebar';
import { DormitoryTopNav } from './DormitoryTopNav';
import { apiRequest } from '../../api/client';

export interface DormitoryOutletContext {
  selectedResidence: string;
  refreshCounts: () => Promise<void>;
}

export function DormitoryShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [residences, setResidences] = useState<string[]>([]);
  const [selectedResidence, setSelectedResidence] = useState('');
  const [pendingCount, setPendingCount] = useState(0);
  const [actionRequiredCount, setActionRequiredCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshCounts = useCallback(async () => {
    try {
      const [notifRes, ovRes] = await Promise.all([
        apiRequest<{ unreadCount: number }>('/api/notifications'),
        apiRequest<{
          cards: { pendingInspections: number; actionRequiredCases: number };
          residences: string[];
        }>('/api/dormitory/overview')
      ]);
      setUnreadCount(notifRes.unreadCount);
      setPendingCount(ovRes.cards.pendingInspections);
      setActionRequiredCount(ovRes.cards.actionRequiredCases);
      setResidences(ovRes.residences);
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts]);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <DormitorySidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        pendingCount={pendingCount}
        actionRequiredCount={actionRequiredCount}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <DormitoryTopNav
          onMenuClick={() => setSidebarOpen(true)}
          residences={residences}
          selectedResidence={selectedResidence}
          onResidenceChange={setSelectedResidence}
          unreadCount={unreadCount}
          pendingCount={pendingCount}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet context={{ selectedResidence, refreshCounts } satisfies DormitoryOutletContext} />
          </div>
        </main>
      </div>
    </div>
  );
}
