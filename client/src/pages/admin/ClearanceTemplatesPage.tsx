import { useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface ClearanceTemplate {
  id: number;
  office_code: string;
  office_name: string;
  step_order: number;
  is_mandatory: number;
  is_active: number;
  version: number;
}

export function ClearanceTemplatesPage() {
  const [templates, setTemplates] = useState<ClearanceTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ templates: ClearanceTemplate[] }>('/api/admin/clearance-templates')
      .then((res) => setTemplates(res.templates))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleMandatory = async (tpl: ClearanceTemplate) => {
    const reason = window.prompt(`Enter audit reason to update ${tpl.office_code} template:`);
    if (!reason || !reason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/clearance-templates/${tpl.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isMandatory: !tpl.is_mandatory, reason })
      });
      setFeedback({ type: 'success', msg: `Updated ${tpl.office_code} template (new version recorded).` });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  if (loading) return <LoadingState label="Loading clearance templates..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Clearance Workflow Templates</h1>
        <p className="text-sm text-slate-500">Versioned clearance office routing and mandatory step configuration.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-3">Order</th>
                <th className="py-2 pr-3">Office Code</th>
                <th className="py-2 pr-3">Office Name</th>
                <th className="py-2 pr-3">Mandatory</th>
                <th className="py-2 pr-3">Version</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {templates.map((t) => (
                <tr key={t.id}>
                  <td className="py-2.5 pr-3">{t.step_order}</td>
                  <td className="py-2.5 pr-3 font-mono font-semibold">{t.office_code}</td>
                  <td className="py-2.5 pr-3">{t.office_name}</td>
                  <td className="py-2.5 pr-3">{t.is_mandatory ? 'Yes' : 'Optional'}</td>
                  <td className="py-2.5 pr-3 font-mono text-xs">v{t.version}</td>
                  <td className="py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleMandatory(t)}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                    >
                      Toggle Mandatory
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
