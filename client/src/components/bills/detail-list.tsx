export function DetailList({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="rounded-2xl border border-navy/10 bg-white px-4">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex items-start justify-between gap-4 border-t border-navy/10 py-3 text-sm first:border-t-0"
        >
          <dt className="text-navy/70">{row.label}</dt>
          <dd className="max-w-[60%] break-words text-right font-semibold text-navy">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
