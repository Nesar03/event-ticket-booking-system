export function StatusBadge({ status }) {
  const isConfirmed = status === 'CONFIRMED';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
        isConfirmed
          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20'
          : 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20'
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${isConfirmed ? 'bg-emerald-500' : 'bg-rose-500'}`}
      />
      {status}
    </span>
  );
}
