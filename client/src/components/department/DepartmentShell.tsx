import { useEffect, useState, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import { DepartmentSidebar } from './DepartmentSidebar';
import { DepartmentTopNav } from './DepartmentTopNav';
import { apiRequest } from '../../api/client';
import type { AcademicTerm } from '../../types';

export interface DepartmentOutletContext {
  selectedTermId: number | null;
  refreshCounts: () => Promise<void>;
}

export function DepartmentShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [terms, setTerms] = useState<AcademicTerm[]>([]);
  const [selectedTermId, setSelectedTermId] = useState<number | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshCounts = useCallback(async () => {
    try {
      const [notifRes, ovRes] = await Promise.all([
        apiRequest<{ unreadCount: number }>('/api/notifications'),
        apiRequest<{ cards: { awaitingDepartmentAction: number } }>(
          `/api/department/overview${selectedTermId ? `?termId=${selectedTermId}` : ''}`
        )
      ]);
      setUnreadCount(notifRes.unreadCount);
      setPendingCount(ovRes.cards.awaitingDepartmentAction);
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
      <DepartmentSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        pendingCount={pendingCount}
        unreadCount={unreadCount}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <DepartmentTopNav
          onMenuClick={() => setSidebarOpen(true)}
          terms={terms}
          selectedTermId={selectedTermId}
          onTermChange={setSelectedTermId}
          unreadCount={unreadCount}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet context={{ selectedTermId, refreshCounts } satisfies DepartmentOutletContext} />
          </div>
        </main>
      </div>
    </div>
  );
}
