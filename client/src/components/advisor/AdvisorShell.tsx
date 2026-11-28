import { useEffect, useState, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import { AdvisorSidebar } from './AdvisorSidebar';
import { AdvisorTopNav } from './AdvisorTopNav';
import { apiRequest } from '../../api/client';
import type { AcademicTerm } from '../../types';

export interface AdvisorOutletContext {
  selectedTermId: number | null;
  refreshCounts: () => Promise<void>;
}

export function AdvisorShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [terms, setTerms] = useState<AcademicTerm[]>([]);
  const [selectedTermId, setSelectedTermId] = useState<number | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshCounts = useCallback(async () => {
    try {
      const [notifRes, ovRes] = await Promise.all([
        apiRequest<{ unreadCount: number }>('/api/notifications'),
        apiRequest<{ cards: { pendingCourseApprovals: number } }>(
          `/api/advisor/overview${selectedTermId ? `?termId=${selectedTermId}` : ''}`
        )
      ]);
      setUnreadCount(notifRes.unreadCount);
      setPendingCount(ovRes.cards.pendingCourseApprovals);
    } catch {
      // ignore transient errors
    }
  }, [selectedTermId]);

  useEffect(() => {
    apiRequest<{ terms: AcademicTerm[] }>('/api/platform/terms')
      .then((res) => {
        setTerms(res.terms);
        const current = res.terms.find((t) => t.is_current) || res.terms[0];
        if (current) setSelectedTermId(current.id);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts]);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdvisorSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        pendingCount={pendingCount}
        unreadCount={unreadCount}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdvisorTopNav
          onMenuClick={() => setSidebarOpen(true)}
          terms={terms}
          selectedTermId={selectedTermId}
          onTermChange={setSelectedTermId}
          pendingCount={pendingCount}
          unreadCount={unreadCount}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet context={{ selectedTermId, refreshCounts } satisfies AdvisorOutletContext} />
          </div>
        </main>
      </div>
    </div>
  );
}
