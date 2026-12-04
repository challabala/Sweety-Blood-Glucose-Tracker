function StatCard({ title, value, unit = 'mg/dl', subtitle, accent = 'teal' }) {
  const accentStyles = {
    teal: 'border-teal-100 bg-teal-50/40 text-teal-700',
    rose: 'border-rose-100 bg-rose-50/40 text-rose-700',
    amber: 'border-amber-100 bg-amber-50/40 text-amber-700',
    sky: 'border-sky-100 bg-sky-50/40 text-sky-700',
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          {title}
        </p>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
            accentStyles[accent] || accentStyles.teal
          }`}
        >
          {unit || 'Count'}
        </span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
        {value !== null && value !== undefined ? value : '—'}
      </p>
      {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
    </div>
  );
}

export default StatCard;
