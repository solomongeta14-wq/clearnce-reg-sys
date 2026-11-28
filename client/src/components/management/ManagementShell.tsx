import { useCallback, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { ManagementSidebar } from './ManagementSidebar';
import { ManagementTopNav } from './ManagementTopNav';
import { apiRequest } from '../../api/client';
import type { AcademicTerm } from '../../types';

export interface ManagementOutletContext {
  termId: string;
  faculty: string;
  department: string;
  buildQuery: () => string;
  refreshHeader: () => Promise<void>;
}

export function ManagementShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [terms, setTerms] = useState<AcademicTerm[]>([]);
  const [selectedTermId, setSelectedTermId] = useState('');
  const [faculties, setFaculties] = useState<string[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [selectedFaculty, setSelectedFaculty] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [reportingPeriod, setReportingPeriod] = useState('');
  const [bottlenecksCount, setBottlenecksCount] = useState(0);

  const buildQuery = useCallback(() => {
    const params = new URLSearchParams();
    if (selectedTermId) params.set('termId', selectedTermId);
    if (selectedFaculty) params.set('faculty', selectedFaculty);
    if (selectedDepartment) params.set('department', selectedDepartment);
    const str = params.toString();
    return str ? `?${str}` : '';
  }, [selectedTermId, selectedFaculty, selectedDepartment]);

  const refreshHeader = useCallback(async () => {
    try {
      const ov = await apiRequest<{
        reportingPeriod: string;
        bottlenecks: unknown[];
        filterOptions: { faculties: string[]; departments: string[] };
      }>(`/api/management/overview${buildQuery()}`);
      setReportingPeriod(ov.reportingPeriod || '');
      setBottlenecksCount(ov.bottlenecks?.length || 0);
      setFaculties(ov.filterOptions?.faculties || []);
      setDepartments(ov.filterOptions?.departments || []);
    } catch {
      // ignore transient errors
    }
  }, [buildQuery]);

  useEffect(() => {
    apiRequest<{ terms: AcademicTerm[] }>('/api/platform/terms')
      .then((res) => {
        setTerms(res.terms || []);
        const active = res.terms?.find((t) => t.is_current) || res.terms?.[0];
        if (active) setSelectedTermId(String(active.id));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    refreshHeader();
  }, [refreshHeader]);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <ManagementSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        bottlenecksCount={bottlenecksCount}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <ManagementTopNav
          onMenuClick={() => setSidebarOpen(true)}
          terms={terms}
          selectedTermId={selectedTermId}
          onTermChange={setSelectedTermId}
          faculties={faculties}
          selectedFaculty={selectedFaculty}
          onFacultyChange={(f) => {
            setSelectedFaculty(f);
            setSelectedDepartment('');
          }}
          departments={departments}
          selectedDepartment={selectedDepartment}
          onDepartmentChange={setSelectedDepartment}
          reportingPeriod={reportingPeriod}
          bottlenecksCount={bottlenecksCount}
        />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <Outlet
              context={
                {
                  termId: selectedTermId,
                  faculty: selectedFaculty,
                  department: selectedDepartment,
                  buildQuery,
                  refreshHeader,
                } satisfies ManagementOutletContext
              }
            />
          </div>
        </main>
      </div>
    </div>
  );
}
