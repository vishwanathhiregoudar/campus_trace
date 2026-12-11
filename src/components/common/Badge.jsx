const VARIANT_STYLES = {
  navy: 'bg-navy-900 text-white border-navy-900',
  navySoft: 'bg-navy-50 text-navy-800 border-navy-200',
  lost: 'bg-rose-50 text-rose-700 border-rose-200',
  found: 'bg-sky-50 text-sky-700 border-sky-200',
  open: 'bg-amber-50 text-amber-800 border-amber-200',
  reviewing: 'bg-sky-50 text-sky-700 border-sky-200',
  claimed: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  dismissed: 'bg-slate-100 text-slate-600 border-slate-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
  suspended: 'bg-rose-50 text-rose-700 border-rose-200',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
};

export function Badge({ children, variant = 'neutral', className = '' }) {
  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.neutral;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight ${style} ${className}`}
    >
      {children}
    </span>
  );
}
