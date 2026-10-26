export interface Bar { label: string; value: number }

/** Plain SVG bar chart. Values are real counts; an all-zero series renders flat. */
export function BarChart({ data, unit, height = 160 }: { data: Bar[]; unit: string; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const niceMax = max <= 4 ? 4 : Math.ceil(max / 4) * 4;
  const W = 480;
  const left = 28;
  const bottom = 24;
  const plotH = height - bottom;
  const slot = (W - left) / data.length;
  const barW = Math.max(3, Math.min(28, slot * 0.62));
  const every = data.length > 14 ? Math.ceil(data.length / 7) : 1;
  const total = data.reduce((a, d) => a + d.value, 0);

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${height}`} className="w-full" role="img" aria-label={`${total} ${unit} in the last ${data.length} days`}>
        {[0, 0.5, 1].map((f) => {
          const y = plotH - f * (plotH - 6);
          return (
            <g key={f}>
              <line x1={left} x2={W} y1={y} y2={y} stroke="var(--line)" strokeWidth={1} />
              <text x={left - 6} y={y + 4} textAnchor="end" fontSize={12} fill="var(--subtle)" className="num">{Math.round(niceMax * f)}</text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const h = (d.value / niceMax) * (plotH - 6);
          const x = left + i * slot + (slot - barW) / 2;
          return (
            <g key={d.label + i}>
              <rect x={x} y={plotH - Math.max(h, d.value > 0 ? 2 : 0)} width={barW} height={Math.max(h, d.value > 0 ? 2 : 0)} rx={3} fill="var(--accent)">
                <title>{`${d.label}: ${d.value} ${unit}`}</title>
              </rect>
              {i % every === 0 && (
                <text x={x + barW / 2} y={height - 5} textAnchor="middle" fontSize={12} fill="var(--subtle)">{d.label}</text>
              )}
            </g>
          );
        })}
      </svg>
    </figure>
  );
}
