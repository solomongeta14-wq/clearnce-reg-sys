import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { I18nProvider } from './i18n/useI18n';
import { AppShell } from './components/layout/AppShell';
import { LoadingState } from './components/common/LoadingState';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/student/OverviewPage';
import { ProfilePage } from './pages/student/ProfilePage';
import { AcademicRecordsPage } from './pages/student/AcademicRecordsPage';
import { SemesterRegistrationPage } from './pages/student/SemesterRegistrationPage';
import { CourseRegistrationPage } from './pages/student/CourseRegistrationPage';
import { TimetablePage } from './pages/student/TimetablePage';
import { ClearancePage } from './pages/student/ClearancePage';
import { DocumentsPage } from './pages/student/DocumentsPage';
import { NotificationsPage } from './pages/student/NotificationsPage';
import { SupportPage } from './pages/student/SupportPage';
import { SettingsPage } from './pages/student/SettingsPage';
import { AdvisorShell } from './components/advisor/AdvisorShell';
import { AdvisorOverviewPage } from './pages/advisor/AdvisorOverviewPage';
import { AdviseesPage } from './pages/advisor/AdviseesPage';
import { PendingApprovalsPage } from './pages/advisor/PendingApprovalsPage';
import { AdvisorStudentRecordsPage } from './pages/advisor/AdvisorStudentRecordsPage';
import { AdvisingNotesPage } from './pages/advisor/AdvisingNotesPage';
import { RegistrationHistoryPage } from './pages/advisor/RegistrationHistoryPage';
import { AdvisorReportsPage } from './pages/advisor/AdvisorReportsPage';
import { AdvisorProfilePage } from './pages/advisor/AdvisorProfilePage';
import { DepartmentShell } from './components/department/DepartmentShell';
import { DepartmentOverviewPage } from './pages/department/DepartmentOverviewPage';
import { DepartmentStudentsPage } from './pages/department/DepartmentStudentsPage';
import { DepartmentApprovalsPage } from './pages/department/DepartmentApprovalsPage';
import { CourseOfferingsPage } from './pages/department/CourseOfferingsPage';
import { AcademicCalendarPage } from './pages/department/AcademicCalendarPage';
import { DepartmentClearancePage } from './pages/department/DepartmentClearancePage';
import { DepartmentReportsPage } from './pages/department/DepartmentReportsPage';
import { AdvisorAssignmentsPage } from './pages/department/AdvisorAssignmentsPage';
import { DepartmentSettingsPage } from './pages/department/DepartmentSettingsPage';
import { RegistrarShell } from './components/registrar/RegistrarShell';
import { RegistrarOverviewPage } from './pages/registrar/RegistrarOverviewPage';
import { RegistrarStudentsPage } from './pages/registrar/RegistrarStudentsPage';
import { AdmissionsOnboardingPage } from './pages/registrar/AdmissionsOnboardingPage';
import { RegistrarApprovalsPage } from './pages/registrar/RegistrarApprovalsPage';
import { RegistrarCalendarPage } from './pages/registrar/RegistrarCalendarPage';
import { RegistrarClearancePage } from './pages/registrar/RegistrarClearancePage';
import { GraduationEligibilityPage } from './pages/registrar/GraduationEligibilityPage';
import { RegistrarDocumentsPage } from './pages/registrar/RegistrarDocumentsPage';
import { RegistrarReportsPage } from './pages/registrar/RegistrarReportsPage';
import { AuditHistoryPage } from './pages/registrar/AuditHistoryPage';
import { LibraryShell } from './components/library/LibraryShell';
import { LibraryOverviewPage } from './pages/library/LibraryOverviewPage';
import { LibraryTaskQueuePage } from './pages/library/LibraryTaskQueuePage';
import { LibraryObligationsPage } from './pages/library/LibraryObligationsPage';
import { LibraryReportsPage } from './pages/library/LibraryReportsPage';
import { LibraryAssignmentsPage } from './pages/library/LibraryAssignmentsPage';
import { FinanceShell } from './components/finance/FinanceShell';
import { FinanceOverviewPage } from './pages/finance/FinanceOverviewPage';
import { FinanceQueuePage } from './pages/finance/FinanceQueuePage';
import { OutstandingBalancesPage } from './pages/finance/OutstandingBalancesPage';
import { PaymentVerificationPage } from './pages/finance/PaymentVerificationPage';
import { FinanceReportsPage } from './pages/finance/FinanceReportsPage';
import { FinanceAuditPage } from './pages/finance/FinanceAuditPage';
import { DormitoryShell } from './components/dormitory/DormitoryShell';
import { DormitoryOverviewPage } from './pages/dormitory/DormitoryOverviewPage';
import { DormitoryQueuePage } from './pages/dormitory/DormitoryQueuePage';
import { ResidenceRecordsPage } from './pages/dormitory/ResidenceRecordsPage';
import { DormitoryReportsPage } from './pages/dormitory/DormitoryReportsPage';
import { DormitoryAssignmentsPage } from './pages/dormitory/DormitoryAssignmentsPage';
import { PropertyShell } from './components/property/PropertyShell';
import { PropertyOverviewPage } from './pages/property/PropertyOverviewPage';
import { PropertyQueuePage } from './pages/property/PropertyQueuePage';
import { AssignedItemsPage } from './pages/property/AssignedItemsPage';
import { InventoryIntegrationPage } from './pages/property/InventoryIntegrationPage';
import { PropertyReportsPage } from './pages/property/PropertyReportsPage';
import { StudentAffairsShell } from './components/studentAffairs/StudentAffairsShell';
import { StudentAffairsOverviewPage } from './pages/studentAffairs/StudentAffairsOverviewPage';
import { StudentAffairsQueuePage } from './pages/studentAffairs/StudentAffairsQueuePage';
import { ServiceRecordsPage } from './pages/studentAffairs/ServiceRecordsPage';
import { CaseReferralsPage } from './pages/studentAffairs/CaseReferralsPage';
import { StudentAffairsReportsPage } from './pages/studentAffairs/StudentAffairsReportsPage';
import { AdminShell } from './components/admin/AdminShell';
import { AdminOverviewPage } from './pages/admin/AdminOverviewPage';
import { UserManagementPage } from './pages/admin/UserManagementPage';
import { RolesPermissionsPage } from './pages/admin/RolesPermissionsPage';
import { UniversityStructurePage } from './pages/admin/UniversityStructurePage';
import { AcademicConfigPage } from './pages/admin/AcademicConfigPage';
import { ClearanceTemplatesPage } from './pages/admin/ClearanceTemplatesPage';
import { NotificationSettingsPage } from './pages/admin/NotificationSettingsPage';
import { IntegrationsPage } from './pages/admin/IntegrationsPage';
import { ImportExportPage } from './pages/admin/ImportExportPage';
import { AdminAuditPage } from './pages/admin/AdminAuditPage';
import { SystemHealthPage } from './pages/admin/SystemHealthPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { ManagementShell } from './components/management/ManagementShell';
import { ManagementOverviewPage } from './pages/management/ManagementOverviewPage';
import { RegistrationAnalyticsPage } from './pages/management/RegistrationAnalyticsPage';
import { ClearanceAnalyticsPage } from './pages/management/ClearanceAnalyticsPage';
import { StudentPopulationPage } from './pages/management/StudentPopulationPage';
import { ComparisonPage } from './pages/management/ComparisonPage';
import { OperationalPerformancePage } from './pages/management/OperationalPerformancePage';
import { ManagementReportsPage } from './pages/management/ManagementReportsPage';
import { ManagementAnnouncementsPage } from './pages/management/ManagementAnnouncementsPage';
import { AdmissionsShell } from './components/admissions/AdmissionsShell';
import { AdmissionsOverviewPage } from './pages/admissions/AdmissionsOverviewPage';
import { AdmissionBatchesPage } from './pages/admissions/AdmissionBatchesPage';
import { AdmittedStudentsPage } from './pages/admissions/AdmittedStudentsPage';
import { OnboardingProgressPage } from './pages/admissions/OnboardingProgressPage';
import { DocumentVerificationPage } from './pages/admissions/DocumentVerificationPage';
import { CorrectionRequestsPage } from './pages/admissions/CorrectionRequestsPage';
import { StudentIdAllocationPage } from './pages/admissions/StudentIdAllocationPage';
import { ImportHistoryPage } from './pages/admissions/ImportHistoryPage';
import { AdmissionsReportsPage } from './pages/admissions/AdmissionsReportsPage';
import { AdmissionsNotificationsPage } from './pages/admissions/AdmissionsNotificationsPage';

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingState label="Initializing Ethiopian University Portal..." />
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="*" element={<LoginPage />} />
      </Routes>
    );
  }

  if (user.role === 'advisor') {
    return (
      <Routes>
        <Route element={<AdvisorShell />}>
          <Route path="/advisor" element={<AdvisorOverviewPage />} />
          <Route path="/advisor/advisees" element={<AdviseesPage />} />
          <Route path="/advisor/approvals" element={<PendingApprovalsPage />} />
          <Route path="/advisor/records" element={<AdvisorStudentRecordsPage />} />
          <Route path="/advisor/notes" element={<AdvisingNotesPage />} />
          <Route path="/advisor/history" element={<RegistrationHistoryPage />} />
          <Route path="/advisor/notifications" element={<NotificationsPage />} />
          <Route path="/advisor/reports" element={<AdvisorReportsPage />} />
          <Route path="/advisor/profile" element={<AdvisorProfilePage />} />
          <Route path="*" element={<Navigate to="/advisor" replace />} />
        </Route>
      </Routes>
    );
  }

  if (user.role === 'department_head') {
    return (
      <Routes>
        <Route element={<DepartmentShell />}>
          <Route path="/department" element={<DepartmentOverviewPage />} />
          <Route path="/department/students" element={<DepartmentStudentsPage />} />
          <Route path="/department/approvals" element={<DepartmentApprovalsPage />} />
          <Route path="/department/offerings" element={<CourseOfferingsPage />} />
          <Route path="/department/calendar" element={<AcademicCalendarPage />} />
          <Route path="/department/clearance" element={<DepartmentClearancePage />} />
          <Route path="/department/reports" element={<DepartmentReportsPage />} />
          <Route path="/department/assignments" element={<AdvisorAssignmentsPage />} />
          <Route path="/department/notifications" element={<NotificationsPage />} />
          <Route path="/department/settings" element={<DepartmentSettingsPage />} />
          <Route path="*" element={<Navigate to="/department" replace />} />
        </Route>
      </Routes>
    );
  }

  if (user.role === 'registrar' || user.role === 'registrar_manager') {
    return (
      <Routes>
        <Route element={<RegistrarShell />}>
          <Route path="/registrar" element={<RegistrarOverviewPage />} />
          <Route path="/registrar/students" element={<RegistrarStudentsPage />} />
          <Route path="/registrar/admissions" element={<AdmissionsOnboardingPage />} />
          <Route path="/registrar/semester" element={<RegistrarReportsPage />} />
          <Route path="/registrar/approvals" element={<RegistrarApprovalsPage />} />
          <Route path="/registrar/calendar" element={<RegistrarCalendarPage />} />
          <Route path="/registrar/clearance" element={<RegistrarClearancePage />} />
          <Route path="/registrar/graduation" element={<GraduationEligibilityPage />} />
          <Route path="/registrar/documents" element={<RegistrarDocumentsPage />} />
          <Route path="/registrar/reports" element={<RegistrarReportsPage />} />
          <Route path="/registrar/audit" element={<AuditHistoryPage />} />
          <Route path="/registrar/notifications" element={<NotificationsPage />} />
          <Route path="*" element={<Navigate to="/registrar" replace />} />
        </Route>
      </Routes>
    );
  }

  if (user.role === 'library_officer' || user.role === 'library_supervisor') {
    return (
      <Routes>
        <Route element={<LibraryShell />}>
          <Route path="/library" element={<LibraryOverviewPage />} />
          <Route
            path="/library/requests"
            element={<LibraryTaskQueuePage title="New Clearance Requests" subtitle="Incoming library clearance requests awaiting initial review." defaultStatus="Pending" />}
          />
          <Route
            path="/library/pending"
            element={<LibraryTaskQueuePage title="Pending Reviews" subtitle="Verify obligations and evidence for pending library clearance tasks." defaultStatus="" />}
          />
          <Route
            path="/library/action-required"
            element={<LibraryTaskQueuePage title="Action Required" subtitle="Students notified to return books or settle fines." defaultStatus="Query" />}
          />
          <Route
            path="/library/cleared"
            element={<LibraryTaskQueuePage title="Cleared Students" subtitle="Completed library clearance verifications." defaultStatus="Approved" />}
          />
          <Route path="/library/obligations" element={<LibraryObligationsPage />} />
          <Route path="/library/reports" element={<LibraryReportsPage />} />
          <Route path="/library/assignments" element={<LibraryAssignmentsPage />} />
          <Route path="/library/notifications" element={<NotificationsPage />} />
          <Route path="*" element={<Navigate to="/library" replace />} />
        </Route>
      </Routes>
    );
  }

  if (user.role === 'finance_officer' || user.role === 'finance_supervisor') {
    return (
      <Routes>
        <Route element={<FinanceShell />}>
          <Route path="/finance" element={<FinanceOverviewPage />} />
          <Route
            path="/finance/requests"
            element={<FinanceQueuePage title="Financial Clearance Requests" subtitle="Incoming financial clearance tasks." defaultStatus="" />}
          />
          <Route
            path="/finance/pending"
            element={<FinanceQueuePage title="Pending Verification" subtitle="Verify financial obligations before clearing." defaultStatus="Pending" />}
          />
          <Route path="/finance/balances" element={<OutstandingBalancesPage />} />
          <Route path="/finance/payments" element={<PaymentVerificationPage />} />
          <Route
            path="/finance/action-required"
            element={<FinanceQueuePage title="Action Required" subtitle="Students notified to settle obligations." defaultStatus="Query" />}
          />
          <Route
            path="/finance/cleared"
            element={<FinanceQueuePage title="Cleared Records" subtitle="Completed financial clearances." defaultStatus="Approved" />}
          />
          <Route path="/finance/reports" element={<FinanceReportsPage />} />
          <Route path="/finance/audit" element={<FinanceAuditPage />} />
          <Route path="/finance/notifications" element={<NotificationsPage />} />
          <Route path="*" element={<Navigate to="/finance" replace />} />
        </Route>
      </Routes>
    );
  }

  if (user.role === 'dormitory_officer' || user.role === 'residence_supervisor') {
    return (
      <Routes>
        <Route element={<DormitoryShell />}>
          <Route path="/dormitory" element={<DormitoryOverviewPage />} />
          <Route
            path="/dormitory/requests"
            element={<DormitoryQueuePage title="Clearance Requests" subtitle="Students requesting dormitory clearance." defaultStatus="" />}
          />
          <Route path="/dormitory/records" element={<ResidenceRecordsPage />} />
          <Route
            path="/dormitory/inspections"
            element={<DormitoryQueuePage title="Pending Inspections" subtitle="Complete room inspection checklists and verify departure." defaultStatus="Pending" />}
          />
          <Route
            path="/dormitory/keys"
            element={<DormitoryQueuePage title="Key / Property Return" subtitle="Record returned room keys and university residence property." defaultStatus="" />}
          />
          <Route
            path="/dormitory/action-required"
            element={<DormitoryQueuePage title="Action Required" subtitle="Students notified for corrective dormitory action." defaultStatus="Query" />}
          />
          <Route
            path="/dormitory/cleared"
            element={<DormitoryQueuePage title="Cleared Students" subtitle="Completed dormitory clearances." defaultStatus="Approved" />}
          />
          <Route path="/dormitory/reports" element={<DormitoryReportsPage />} />
          <Route path="/dormitory/assignments" element={<DormitoryAssignmentsPage />} />
          <Route path="/dormitory/notifications" element={<NotificationsPage />} />
          <Route path="*" element={<Navigate to="/dormitory" replace />} />
        </Route>
      </Routes>
    );
  }

  if (user.role === 'property_officer') {
    return (
      <Routes>
        <Route element={<PropertyShell />}>
          <Route path="/property" element={<PropertyOverviewPage />} />
          <Route
            path="/property/requests"
            element={<PropertyQueuePage title="Clearance Requests" subtitle="Student property clearance requests." defaultStatus="" />}
          />
          <Route
            path="/property/items"
            element={<AssignedItemsPage title="Assigned Items" subtitle="Search university-owned assets assigned to students." />}
          />
          <Route
            path="/property/verification"
            element={<PropertyQueuePage title="Return Verification" subtitle="Verify equipment returns and record condition notes." defaultStatus="Pending" />}
          />
          <Route
            path="/property/discrepancies"
            element={
              <AssignedItemsPage
                title="Missing / Damaged Items"
                subtitle="Unresolved missing, damaged, or action-required asset records."
                filterStatuses={['Missing', 'Damaged', 'Action Required']}
              />
            }
          />
          <Route
            path="/property/action-required"
            element={<PropertyQueuePage title="Action Required" subtitle="Students notified to resolve property obligations." defaultStatus="Query" />}
          />
          <Route
            path="/property/cleared"
            element={<PropertyQueuePage title="Cleared Records" subtitle="Completed property & store clearances." defaultStatus="Approved" />}
          />
          <Route path="/property/inventory" element={<InventoryIntegrationPage />} />
          <Route path="/property/reports" element={<PropertyReportsPage />} />
          <Route path="/property/notifications" element={<NotificationsPage />} />
          <Route path="*" element={<Navigate to="/property" replace />} />
        </Route>
      </Routes>
    );
  }

  if (user.role === 'student_affairs_officer' || user.role === 'student_affairs_supervisor') {
    return (
      <Routes>
        <Route element={<StudentAffairsShell />}>
          <Route path="/student-affairs" element={<StudentAffairsOverviewPage />} />
          <Route
            path="/student-affairs/requests"
            element={<StudentAffairsQueuePage title="Clearance Requests" subtitle="Incoming Student Affairs clearance tasks." defaultStatus="" />}
          />
          <Route
            path="/student-affairs/pending"
            element={<StudentAffairsQueuePage title="Pending Reviews" subtitle="Verify Student Affairs requirements and record confidential notes." defaultStatus="Pending" />}
          />
          <Route
            path="/student-affairs/action-required"
            element={<StudentAffairsQueuePage title="Action Required" subtitle="Students notified for additional Student Affairs follow-up." defaultStatus="Query" />}
          />
          <Route path="/student-affairs/records" element={<ServiceRecordsPage />} />
          <Route path="/student-affairs/referrals" element={<CaseReferralsPage />} />
          <Route
            path="/student-affairs/completed"
            element={<StudentAffairsQueuePage title="Completed Tasks" subtitle="Completed Student Affairs clearance tasks." defaultStatus="Approved" />}
          />
          <Route path="/student-affairs/reports" element={<StudentAffairsReportsPage />} />
          <Route path="/student-affairs/notifications" element={<NotificationsPage />} />
          <Route path="*" element={<Navigate to="/student-affairs" replace />} />
        </Route>
      </Routes>
    );
  }

  if (user.role === 'admin') {
    return (
      <Routes>
        <Route element={<AdminShell />}>
          <Route path="/admin" element={<AdminOverviewPage />} />
          <Route path="/admin/users" element={<UserManagementPage />} />
          <Route path="/admin/roles" element={<RolesPermissionsPage />} />
          <Route path="/admin/structure" element={<UniversityStructurePage />} />
          <Route path="/admin/academic-config" element={<AcademicConfigPage />} />
          <Route path="/admin/clearance-templates" element={<ClearanceTemplatesPage />} />
          <Route path="/admin/notifications-config" element={<NotificationSettingsPage />} />
          <Route path="/admin/integrations" element={<IntegrationsPage />} />
          <Route path="/admin/import-export" element={<ImportExportPage />} />
          <Route path="/admin/audit" element={<AdminAuditPage />} />
          <Route path="/admin/health" element={<SystemHealthPage mode="health" />} />
          <Route path="/admin/backups" element={<SystemHealthPage mode="backups" />} />
          <Route path="/admin/settings" element={<AdminSettingsPage />} />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Route>
      </Routes>
    );
  }

  if (user.role === 'management') {
    return (
      <Routes>
        <Route element={<ManagementShell />}>
          <Route path="/management" element={<ManagementOverviewPage />} />
          <Route path="/management/registration" element={<RegistrationAnalyticsPage />} />
          <Route path="/management/clearance" element={<ClearanceAnalyticsPage />} />
          <Route path="/management/population" element={<StudentPopulationPage />} />
          <Route path="/management/comparison" element={<ComparisonPage />} />
          <Route path="/management/performance" element={<OperationalPerformancePage />} />
          <Route path="/management/reports" element={<ManagementReportsPage />} />
          <Route path="/management/announcements" element={<ManagementAnnouncementsPage />} />
          <Route path="*" element={<Navigate to="/management" replace />} />
        </Route>
      </Routes>
    );
  }

  if (user.role === 'admissions_officer' || user.role === 'admissions_supervisor') {
    return (
      <Routes>
        <Route element={<AdmissionsShell />}>
          <Route path="/admissions" element={<AdmissionsOverviewPage />} />
          <Route path="/admissions/batches" element={<AdmissionBatchesPage />} />
          <Route path="/admissions/students" element={<AdmittedStudentsPage />} />
          <Route path="/admissions/onboarding" element={<OnboardingProgressPage />} />
          <Route path="/admissions/documents" element={<DocumentVerificationPage />} />
          <Route path="/admissions/corrections" element={<CorrectionRequestsPage />} />
          <Route path="/admissions/id-allocation" element={<StudentIdAllocationPage />} />
          <Route path="/admissions/imports" element={<ImportHistoryPage />} />
          <Route path="/admissions/reports" element={<AdmissionsReportsPage />} />
          <Route path="/admissions/notifications" element={<AdmissionsNotificationsPage />} />
          <Route path="*" element={<Navigate to="/admissions" replace />} />
        </Route>
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/records" element={<AcademicRecordsPage />} />
        <Route path="/registration/semester" element={<SemesterRegistrationPage />} />
        <Route path="/registration/courses" element={<CourseRegistrationPage />} />
        <Route path="/timetable" element={<TimetablePage />} />
        <Route path="/clearance" element={<ClearancePage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </I18nProvider>
  );
}
