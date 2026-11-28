import React, { useEffect, useState, useCallback } from 'react';
import { apiRequest } from '../../api/client';
import { LoadingState } from '../../components/common/LoadingState';
import { AlertBanner } from '../../components/common/AlertBanner';

interface UnitRow {
  id: number;
  unit_type: string;
  name: string;
  code: string;
  parent_name: string | null;
}

export function UniversityStructurePage() {
  const [units, setUnits] = useState<UnitRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [unitType, setUnitType] = useState('Department');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [parentName, setParentName] = useState('College of Computing & Informatics');
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ units: UnitRow[] }>('/api/admin/structure')
      .then((res) => setUnits(res.units))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiRequest('/api/admin/structure', {
        method: 'POST',
        body: JSON.stringify({ unitType, name, code, parentName, reason })
      });
      setName('');
      setCode('');
      setReason('');
      setFeedback({ type: 'success', msg: 'University organizational unit added.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Failed to add unit' });
    }
  };

  const handleRename = async (u: UnitRow) => {
    const newName = window.prompt(`Rename ${u.unit_type} (${u.code}):`, u.name);
    if (!newName || !newName.trim()) return;
    const auditReason = window.prompt('Audit reason for structure update:', 'Updated organizational unit name');
    if (!auditReason || !auditReason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/structure/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: newName.trim(), reason: auditReason.trim() })
      });
      setFeedback({ type: 'success', msg: 'Unit updated.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  const handleRemove = async (u: UnitRow) => {
    const auditReason = window.prompt(`Audit reason to remove ${u.name} (${u.code}):`);
    if (!auditReason || !auditReason.trim()) return;
    setFeedback(null);
    try {
      await apiRequest(`/api/admin/structure/${u.id}`, {
        method: 'DELETE',
        body: JSON.stringify({ reason: auditReason.trim() })
      });
      setFeedback({ type: 'success', msg: 'Organizational unit removed.' });
      load();
    } catch (err) {
      setFeedback({ type: 'error', msg: err instanceof Error ? err.message : 'Delete failed' });
    }
  };

  if (loading) return <LoadingState label="Loading university structure..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">University Structure</h1>
        <p className="text-sm text-slate-500">Configure campuses, colleges, departments, and academic programs.</p>
      </div>

      {feedback && <AlertBanner variant={feedback.type} message={feedback.msg} />}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Add Organizational Unit</h2>
        <form onSubmit={handleAdd} className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <select value={unitType} onChange={(e) => setUnitType(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2">
            <option value="Campus">Campus</option>
            <option value="College">College</option>
            <option value="Department">Department</option>
            <option value="Program">Program</option>
          </select>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Unit Name *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code (e.g. DEP-IS) *" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input value={parentName} onChange={(e) => setParentName(e.target.value)} placeholder="Parent Unit" className="rounded-lg border border-slate-300 px-3 py-2" />
          <input required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Audit Reason *" className="rounded-lg border border-slate-300 px-3 py-2 sm:col-span-2" />
          <div>
            <button type="submit" className="rounded-lg bg-eu-green px-4 py-2 font-semibold text-white">Add Unit</button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Code</th>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Parent</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {units.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-3 font-semibold">{u.unit_type}</td>
                  <td className="py-2.5 pr-3 font-mono text-xs">{u.code}</td>
                  <td className="py-2.5 pr-3">{u.name}</td>
                  <td className="py-2.5 pr-3 text-xs text-slate-500">{u.parent_name || '—'}</td>
                  <td className="py-2.5 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleRename(u)}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(u)}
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
