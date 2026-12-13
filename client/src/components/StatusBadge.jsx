const STYLES = {
  applied: 'bg-blue-100 text-blue-800',
  reviewing: 'bg-amber-100 text-amber-800',
  shortlisted: 'bg-violet-100 text-violet-800',
  hired: 'bg-emerald-100 text-emerald-800',
  open: 'bg-emerald-100 text-emerald-800',
  active: 'bg-emerald-100 text-emerald-800',
  rejected: 'bg-red-100 text-red-800',
  suspended: 'bg-red-100 text-red-800',
  hidden: 'bg-red-100 text-red-800',
  withdrawn: 'bg-slate-200 text-slate-700',
  closed: 'bg-slate-200 text-slate-700',
};

export default function StatusBadge({ status }) {
  return (
    <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${STYLES[status] || STYLES.closed}`}>
      {status}
    </span>
  );
}
