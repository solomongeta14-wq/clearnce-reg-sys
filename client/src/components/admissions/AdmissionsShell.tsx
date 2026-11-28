import { useCallback, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { AdmissionsSidebar } from './AdmissionsSidebar';
import { AdmissionsTopNav } from './AdmissionsTopNav';
import { apiRequest } from '../../api/client';

export interface AdmissionsOutletContext {
  intakeYear: string;
  buildQuery: () => string;
  refreshCounts: () => Promise<void>;
}

export function AdmissionsShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [intakeYears, setIntakeYears] = useState<string[]>([]);
  const [selectedIntakeYear, setSelectedIntakeYear] = useState('');
  const [pendingDocsCount, setPendingDocsCount] = useState(0);
  const [correctionsCount, setCorrectionsCount] = useState(0);
  const [duplicateWarningsCount, setDuplicateWarningsCount] = useState(0);

  const buildQuery = useCallback(() => {
    return selectedIntakeYear ? `?intakeYear=${encodeURIComponent(selectedIntakeYear)}` : '';
  }, [selectedIntakeYear]);

  const refreshCounts = useCallback(async () => {
    try {
      const ov = await apiRequest<{
        cards: { documentsAwaitingVerification: number; correctionRequestsOpen: number };
        duplicateWarnings: unknown[];
        intakeYears: string[];
      }>(`/api/admissions/overview${buildQuery()}`);
      setPendingDocsCount(ov.cards.documentsAwaitingVerification || 0);
      setCorrectionsCount(ov.cards.correctionRequestsOpen || 0);
      setDuplicateWarningsCount(ov.duplicateWarnings?.length || 0);
      if (ov.intakeYears?.length) setIntakeYears(ov.intakeYears);
    } catch {
      // ignore transient errors
    }
  }, [buildQuery]);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts]);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <AdmissionsSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        pendingDocsCount={pendingDocsCount}
        correctionsCount={correctionsCount}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdmissionsTopNav
          onMenuClick={() => setSidebarOpen(true)}
          intakeYears={intakeYears}
          selectedIntakeYear={selectedIntakeYear}
          onIntakeYearChange={setSelectedIntakeYear}
          duplicateWarningsCount={duplicateWarningsCount}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet
              context={
                {
                  intakeYear: selectedIntakeYear,
                  buildQuery,
                  refreshCounts,
                } satisfies AdmissionsOutletContext
              }
            />
          </div>
        </main>
      </div>
    </div>
  );
}
