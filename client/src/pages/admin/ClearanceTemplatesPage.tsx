import React, { useEffect, useState, useCallback } from 'react';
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

  const [officeCode, setOfficeCode] = useState('');
  const [officeName, setOfficeName] = useState('');
  const [stepOrder, setStepOrder] = useState(9);
  const [isMandatory, setIsMandatory] = useState(true);
  const [reason, setReason] = useState('');

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ templates: ClearanceTemplate[] }>('/api/admin/clearance-templates')
      .then((res) => setTemplates(res.templates))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiRequest('/api/admin/clearance-templates', {
        method: 'POST',
        body: JSON.stringify({ officeCode, officeName, stepOrder, isMandatory, reason })
      });
      setOfficeCode('');
      setOfficeName('');
      setReason('');
      setFeedback({ type: 'success', msg: 'Clearance step added to workflow.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Failed to add template' });
    }
  };

  const toggleMandatory = async (tpl: ClearanceTemplate) => {
    const auditReason = window.prompt(`Enter audit reason to update ${tpl.office_code} template:`);
    if (!auditReason || !auditReason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/clearance-templates/${tpl.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isMandatory: !tpl.is_mandatory, reason: auditReason })
      });
      setFeedback({ type: 'success', msg: `Updated ${tpl.office_code} template (new version recorded).` });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  const handleRemove = async (tpl: ClearanceTemplate) => {
    const auditReason = window.prompt(`Audit reason to remove ${tpl.office_code} step:`);
    if (!auditReason || !auditReason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/clearance-templates/${tpl.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ reason: auditReason })
      });
      setFeedback({ type: 'success', msg: `Removed ${tpl.office_code} step.` });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Delete failed' });
    }
  };

  if (loading) return <LoadingState label="Loading clearance templates..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Clearance Workflow Templates</h1>
        <p className="text-sm text-slate-500">Add, configure, or remove versioned clearance office routing steps.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Add Clearance Step</h2>
        <form onSubmit={handleAdd} className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <input required value={officeCode} onChange={(e) => setOfficeCode(e.target.value)} placeholder="Office Code (e.g. SPORT) *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required value={officeName} onChange={(e) => setOfficeName(e.target.value)} placeholder="Office Name *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required type="number" min={1} value={stepOrder} onChange={(e) => setStepOrder(Number(e.target.value))} placeholder="Step Order *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <label className="flex items-center gap-2 text-slate-700">
            <input type="checkbox" checked={isMandatory} onChange={(e) => setIsMandatory(e.target.checked)} />
            Mandatory Step
          </label>
          <input required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Audit Reason *" className="rounded-lg border border-slate-300 px-3 py-2 sm:col-span-2" />
          <div>
            <button type="submit" className="rounded-lg bg-eu-green px-4 py-2 font-semibold text-white">Add Step</button>
          </div>
        </form>
      </section>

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
                <th className="py-2 text-right">Actions</th>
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
                  <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => toggleMandatory(t)}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                    >
                      Toggle Mandatory
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(t)}
                      className="rounded border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                    >
                      Remove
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
