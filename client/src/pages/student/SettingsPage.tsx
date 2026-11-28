import { LogOut, Globe } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/useI18n';

export function SettingsPage() {
  const { user, student, logout } = useAuth();
  const { lang, setLanguage, t } = useI18n();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t.nav.settings}</h1>
        <p className="text-sm text-slate-500">Manage portal language preferences and your active session.</p>
      </div>

      <section className="max-w-xl space-y-5 rounded-xl border border-slate-200 bg-white p-6">
        <div>
          <p className="text-xs font-medium text-slate-500">Signed in as</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {student?.full_name} ({user?.email})
          </p>
          <p className="text-xs text-slate-500">Role: {user?.role} • ID: {student?.student_id_number}</p>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-800">
            <Globe className="h-4 w-4 text-eu-green" />
            Portal Language
          </label>
          <div className="mt-2 flex gap-3">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
                lang === 'en' ? 'border-eu-green bg-emerald-50 text-eu-green' : 'border-slate-200 text-slate-700'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('am')}
              className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
                lang === 'am' ? 'border-eu-green bg-emerald-50 text-eu-green' : 'border-slate-200 text-slate-700'
              }`}
            >
              አማርኛ (Amharic)
            </button>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          >
            <LogOut className="h-4 w-4" />
            {t.topbar.logout}
          </button>
        </div>
      </section>
    </div>
  );
}
