const COLORS = ['#6f1521', '#3b82f6', '#10b981', '#8b5cf6', '#f59e0b'];

export default function BarChart({ data }) {
  const entries = Object.entries(data);
  const max = Math.max(...entries.map(([, v]) => v), 1);

  return (
    <div className="space-y-3">
      {entries.map(([label, valor], i) => (
        <div key={label}>
          <div className="flex justify-between text-sm mb-1">
            <span className="text-slate-600 font-medium">{label}</span>
            <span className="font-bold">{valor}</span>
          </div>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full rounded-full transition-all" style={{ width: `${(valor / max) * 100}%`, background: COLORS[i % COLORS.length] }} />
          </div>
        </div>
      ))}
    </div>
  );
}
