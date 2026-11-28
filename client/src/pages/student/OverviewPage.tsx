import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Megaphone,
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingState } from '../../components/common/LoadingState';
import { EmptyState } from '../../components/common/EmptyState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface OverviewData {
  cards: {
    academicStatus: string;
    holdReason: string | null;
    registrationStatus: string;
    registrationReference: string | null;
    registeredCreditHours: number;
    outstandingActionsCount: number;
    clearanceProgress: {
      exists: boolean;
      referenceNumber?: string;
      status?: string;
      completedOffices?: number;
      totalOffices?: number;
      percentage?: number;
    };
    unreadNotifications: number;
  };
  outstandingActions: Array<{ code: string; title: string; detail: string; link: string }>;
  registrationPanel: {
    status: string;
    referenceNumber: string | null;
    advisorComment: string | null;
    submittedAt: string | null;
    approvedAt: string | null;
    termOpen: boolean;
    canContinue: boolean;
  };
  deadlines: Array<{ id: string; task: string; endDate: string; isOpen: boolean }>;
  coursesPreview: Array<{
    id: number;
    code: string;
    title: string;
    title_am: string;
    credit_hours: number;
    section_name: string;
  }>;
  clearanceTracker: Array<{
    id: number;
    office_code: string;
    office_name: string;
    status: string;
    action_needed: string;
    updated_at: string;
  }>;
  recentActivity: Array<{
    id: number;
    description: string;
    reference_number: string | null;
    created_at: string;
  }>;
  announcements: Array<{
    id: number;
    title: string;
    body: string;
    department: string | null;
    priority: string;
    published_at: string;
  }>;
}

export function OverviewPage() {
  const { t, lang } = useI18n();
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<OverviewData>('/api/student/overview')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState label={t.common.loading} />;
  if (error || !data) return <AlertBanner variant="error" message={error || 'Unable to load overview'} />;

  const { cards, outstandingActions, registrationPanel, deadlines, coursesPreview, clearanceTracker, recentActivity, announcements } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.nav.overview}</h1>
          <p className="text-sm text-slate-500">
            Track your registration, courses, clearance progress, and university notices.
          </p>
        </div>
      </div>

      {cards.holdReason && (
        <AlertBanner
          variant="error"
          title="Academic Hold Active"
          message={cards.holdReason}
        />
      )}

      {outstandingActions.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-4">
          <h2 className="text-sm font-semibold text-amber-900">Next Required Action</h2>
          <div className="mt-2 space-y-2">
            {outstandingActions.map((act) => (
              <div key={act.code} className="flex flex-col justify-between gap-2 rounded-lg bg-white/80 p-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{act.title}</p>
                  <p className="text-xs text-slate-600">{act.detail}</p>
                </div>
                <Link
                  to={act.link}
                  className="inline-flex items-center gap-1 self-start rounded-lg bg-eu-green px-3 py-1.5 text-xs font-semibold text-white hover:bg-eu-green-dark sm:self-auto"
                >
                  {t.common.continue} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 6 Dashboard Overview Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          title={t.cards.academicStatus}
          value={cards.academicStatus}
          icon={<Award className="h-5 w-5" />}
          accent={cards.academicStatus === 'Academic Hold' ? 'rose' : 'green'}
        />
        <StatCard
          title={t.cards.regStatus}
          value={cards.registrationStatus}
          subtitle={cards.registrationReference ? `${t.common.reference}: ${cards.registrationReference}` : undefined}
          icon={<ClipboardList className="h-5 w-5" />}
          accent={cards.registrationStatus === 'Approved' ? 'green' : 'blue'}
        />
        <StatCard
          title={t.cards.creditHours}
          value={`${cards.registeredCreditHours} Cr`}
          subtitle="Current semester enrolled credits"
          icon={<BookOpen className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          title={t.cards.outstandingActions}
          value={cards.outstandingActionsCount}
          subtitle={cards.outstandingActionsCount === 0 ? 'All caught up' : 'Action needed'}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent={cards.outstandingActionsCount > 0 ? 'amber' : 'green'}
        />
        <StatCard
          title={t.cards.clearanceProgress}
          value={
            cards.clearanceProgress.exists
              ? `${cards.clearanceProgress.completedOffices}/${cards.clearanceProgress.totalOffices} (${cards.clearanceProgress.percentage}%)`
              : 'No Active Case'
          }
          subtitle={cards.clearanceProgress.referenceNumber || 'Not initiated'}
          icon={<ShieldCheck className="h-5 w-5" />}
          accent={cards.clearanceProgress.exists ? 'blue' : 'slate'}
        />
        <StatCard
          title={t.cards.unreadNotifications}
          value={cards.unreadNotifications}
          icon={<Bell className="h-5 w-5" />}
          accent={cards.unreadNotifications > 0 ? 'amber' : 'slate'}
        />
      </div>

      {/* Main Dashboard Sections */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Registration Status Panel */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">{t.sections.regPanel}</h2>
            <StatusBadge status={registrationPanel.status} />
          </div>
          <div className="mt-3 space-y-2 text-sm text-slate-600">
            {registrationPanel.referenceNumber && (
              <p>
                <span className="font-medium text-slate-800">{t.common.reference}:</span>{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">{registrationPanel.referenceNumber}</code>
              </p>
            )}
            {registrationPanel.advisorComment && (
              <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                <strong>Advisor Note:</strong> {registrationPanel.advisorComment}
              </p>
            )}
            <p className="text-xs text-slate-500">
              {registrationPanel.termOpen
                ? 'Registration window is currently open.'
                : 'Registration window is currently closed.'}
            </p>
          </div>
          <div className="mt-4">
            <Link
              to={registrationPanel.status === 'Not Started' ? '/registration/semester' : '/registration/courses'}
              className="inline-flex items-center gap-1.5 rounded-lg bg-eu-green px-4 py-2 text-xs font-semibold text-white hover:bg-eu-green-dark"
            >
              {registrationPanel.status === 'Not Started' ? 'Start Registration' : 'Manage Registration'}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* 2. Upcoming Deadlines */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">{t.sections.deadlines}</h2>
            <Calendar className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-3 divide-y divide-slate-100">
            {deadlines.length === 0 ? (
              <EmptyState title="No configured dates" description="University calendar dates are not yet published." />
            ) : (
              deadlines.map((d) => (
                <div key={d.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="font-medium text-slate-800">{d.task}</span>
                  <span className="text-xs font-medium text-slate-500">Due {d.endDate}</span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* 3. My Courses Preview */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">{t.sections.coursesPreview}</h2>
            <Link to="/registration/courses" className="text-xs font-semibold text-eu-green hover:underline">
              View all
            </Link>
          </div>
          <div className="mt-3">
            {coursesPreview.length === 0 ? (
              <EmptyState
                title="No courses selected yet"
                description="Start semester registration and select your courses to see them here."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-2">Code</th>
                      <th className="py-2 pr-2">Title</th>
                      <th className="py-2 pr-2">Cr</th>
                      <th className="py-2">Section</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {coursesPreview.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2 pr-2 font-semibold text-slate-900">{c.code}</td>
                        <td className="py-2 pr-2 text-slate-700">{lang === 'am' ? c.title_am : c.title}</td>
                        <td className="py-2 pr-2">{c.credit_hours}</td>
                        <td className="py-2">{c.section_name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* 4. Clearance Tracker */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">{t.sections.clearanceTracker}</h2>
            <Link to="/clearance" className="text-xs font-semibold text-eu-green hover:underline">
              Open tracker
            </Link>
          </div>
          <div className="mt-3">
            {clearanceTracker.length === 0 ? (
              <EmptyState
                title="No active clearance case"
                description="Clearance tracking appears here once you initiate an eligible clearance request."
              />
            ) : (
              <div className="space-y-2">
                {clearanceTracker.map((task) => (
                  <div key={task.id} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
                    <div>
                      <p className="font-semibold text-slate-800">{task.office_name}</p>
                      <p className="text-slate-500">{task.action_needed}</p>
                    </div>
                    <StatusBadge status={task.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 5. Recent Activity */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">{t.sections.recentActivity}</h2>
            <Clock className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-3">
            {recentActivity.length === 0 ? (
              <EmptyState title="No recent activity" description="Your submissions and approvals will appear here." />
            ) : (
              <ul className="divide-y divide-slate-100 text-xs">
                {recentActivity.map((act) => (
                  <li key={act.id} className="py-2.5">
                    <p className="font-medium text-slate-800">{act.description}</p>
                    <p className="mt-0.5 text-slate-500">
                      {act.reference_number ? `Ref: ${act.reference_number} • ` : ''}
                      {act.created_at}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* 6. Announcements */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">{t.sections.announcements}</h2>
            <Megaphone className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-3 space-y-3">
            {announcements.length === 0 ? (
              <EmptyState title="No announcements" description="University and department notices will appear here." />
            ) : (
              announcements.map((a) => (
                <div key={a.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-slate-900">{a.title}</p>
                    {a.department && (
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-800">
                        {a.department}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">{a.body}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
