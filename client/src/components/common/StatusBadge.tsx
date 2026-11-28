interface StatusBadgeProps {
  status: string;
}

const STATUS_STYLES: Record<string, string> = {
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Good Standing': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Graduating: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Cleared: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  'Not Started': 'bg-slate-100 text-slate-600 border-slate-200',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Submitted: 'bg-blue-50 text-blue-700 border-blue-200',
  'Awaiting Approval': 'bg-blue-50 text-blue-700 border-blue-200',
  'Advisor Recommended': 'bg-teal-50 text-teal-800 border-teal-200',
  'Department Approved': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Returned: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Settled: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Passed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Waived: 'bg-slate-100 text-slate-700 border-slate-200',
  Assigned: 'bg-blue-50 text-blue-700 border-blue-200',
  Damaged: 'bg-amber-50 text-amber-800 border-amber-200',
  Missing: 'bg-rose-50 text-rose-700 border-rose-200',
  'Issue Flagged': 'bg-rose-50 text-rose-700 border-rose-200',
  'Payment Submitted': 'bg-blue-50 text-blue-700 border-blue-200',
  'Balance Due': 'bg-rose-50 text-rose-700 border-rose-200',
  'Not Applicable': 'bg-slate-100 text-slate-700 border-slate-200',
  Referred: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Outstanding: 'bg-rose-50 text-rose-700 border-rose-200',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
  'In Review': 'bg-blue-50 text-blue-700 border-blue-200',
  Open: 'bg-blue-50 text-blue-700 border-blue-200',
  Query: 'bg-amber-50 text-amber-800 border-amber-300',
  'Action Required': 'bg-amber-50 text-amber-800 border-amber-300',
  Probation: 'bg-amber-50 text-amber-800 border-amber-300',
  Rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  'Academic Hold': 'bg-rose-50 text-rose-700 border-rose-200'
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}>
      {status}
    </span>
  );
}
