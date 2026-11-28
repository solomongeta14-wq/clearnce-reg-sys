import { useEffect, useState, useCallback } from 'react';
import { Outlet } from 'react-router-dom';
import { RegistrarSidebar } from './RegistrarSidebar';
import { RegistrarTopNav } from './RegistrarTopNav';
import { apiRequest } from '../../api/client';
import type { AcademicTerm } from '../../types';

export interface RegistrarOutletContext {
  selectedTermId: number | null;
  refreshCounts: () => Promise<void>;
}

export function RegistrarShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [terms, setTerms] = useState<AcademicTerm[]>([]);
  const [selectedTermId, setSelectedTermId] = useState<number | null>(null);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const [pendingClearanceCount, setPendingClearanceCount] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshCounts = useCallback(async () => {
    try {
      const [notifRes, ovRes] = await Promise.all([
        apiRequest<{ unreadCount: number }>('/api/notifications'),
        apiRequest<{ cards: { pendingRegistrationApprovals: number; clearanceAwaitingRegistrar: number } }>(
          `/api/registrar/overview${selectedTermId ? `?termId=${selectedTermId}` : ''}`
        )
      ]);
      setUnreadCount(notifRes.unreadCount);
      setPendingApprovalsCount(ovRes.cards.pendingRegistrationApprovals);
      setPendingClearanceCount(ovRes.cards.clearanceAwaitingRegistrar);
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
      <RegistrarSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        pendingApprovalsCount={pendingApprovalsCount}
        pendingClearanceCount={pendingClearanceCount}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <RegistrarTopNav
          onMenuClick={() => setSidebarOpen(true)}
          terms={terms}
          selectedTermId={selectedTermId}
          onTermChange={setSelectedTermId}
          unreadCount={unreadCount}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet context={{ selectedTermId, refreshCounts } satisfies RegistrarOutletContext} />
          </div>
        </main>
      </div>
    </div>
  );
}
