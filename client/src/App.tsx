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
