const COLORS = ['#de972a', '#377fb7', '#c54440', '#895398', '#18896c', '#64748b'];

export default function DonutChart({ data, total }) {
  const entries = Object.entries(data);
  const sum = entries.reduce((a, [, v]) => a + v, 0) || 1;
  let acumulado = 0;
  const radio = 60;
  const circunferencia = 2 * Math.PI * radio;

  return (
    <div className="flex items-center gap-6 flex-wrap">
      <svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label={total === 1 ? '1 expediente' : `${total} expedientes en total`}>
        <circle cx="80" cy="80" r={radio} fill="none" stroke="#f1f5f9" strokeWidth="20" />
        {entries.map(([label, valor], i) => {
          const frac = valor / sum;
          const dash = frac * circunferencia;
          const offset = circunferencia - (acumulado / sum) * circunferencia;
          acumulado += valor;
          return (
            <circle key={label} cx="80" cy="80" r={radio} fill="none" stroke={COLORS[i % COLORS.length]} strokeWidth="20"
              strokeDasharray={`${dash} ${circunferencia - dash}`} strokeDashoffset={offset}
              transform="rotate(-90 80 80)" strokeLinecap="butt" />
          );
        })}
        <text x="80" y="76" textAnchor="middle" fontSize="24" fontWeight="800" fill="#1e293b">{total ?? sum}</text>
        <text x="80" y="96" textAnchor="middle" fontSize="11" fill="#64748b">{total === 1 ? 'expediente' : 'expedientes'}</text>
      </svg>
      <div className="space-y-1.5">
        {entries.map(([label, valor], i) => (
          <div key={label} className="flex items-center gap-2 text-xs">
            <span className="w-3 h-3 rounded-sm inline-block" style={{ background: COLORS[i % COLORS.length] }} />
            <span className="text-slate-600">{label}</span>
            <span className="font-bold ml-auto tabular-nums">{valor} ({Math.round((valor / sum) * 100)}%)</span>
          </div>
        ))}
      </div>
    </div>
  );
}
