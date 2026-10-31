export interface BandPoint { at: string; band: number }
export interface BandSeries { label: string; color: string; points: BandPoint[] }

const MIN = 3;
const MAX = 9;

/** Plain SVG line chart of band scores over time, with an optional dashed target line. */
export function BandChart({ series, target }: { series: BandSeries[]; target?: number }) {
  const all = series.flatMap((s) => s.points).sort((a, b) => (a.at < b.at ? -1 : 1));
  const W = 560, H = 200, left = 30, right = 12, top = 10, bottom = 26;
  const t0 = all.length ? new Date(all[0].at).getTime() : 0;
  const t1 = all.length ? new Date(all[all.length - 1].at).getTime() : 1;
  const x = (at: string) => (t1 === t0 ? (left + W - right) / 2 : left + ((new Date(at).getTime() - t0) / (t1 - t0)) * (W - left - right));
  const y = (b: number) => top + (1 - (Math.min(MAX, Math.max(MIN, b)) - MIN) / (MAX - MIN)) * (H - top - bottom);
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Band scores over time">
        {[4, 5, 6, 7, 8, 9].map((b) => (
          <g key={b}>
            <line x1={left} x2={W - right} y1={y(b)} y2={y(b)} stroke="var(--line)" strokeWidth={1} />
            <text x={left - 6} y={y(b) + 4} textAnchor="end" fontSize={12} fill="var(--subtle)" className="num">{b}</text>
          </g>
        ))}
        {target !== undefined && (
          <g>
            <line x1={left} x2={W - right} y1={y(target)} y2={y(target)} stroke="var(--fg)" strokeWidth={1.5} strokeDasharray="5 4" />
            <text x={W - right} y={y(target) - 5} textAnchor="end" fontSize={12} fill="var(--muted)">Target {target}</text>
          </g>
        )}
        {series.map((s) => (
          <g key={s.label}>
            {s.points.length > 1 && (
              <polyline fill="none" stroke={s.color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round"
                points={[...s.points].sort((a, b) => (a.at < b.at ? -1 : 1)).map((p) => `${x(p.at)},${y(p.band)}`).join(" ")} />
            )}
            {s.points.map((p, i) => (
              <circle key={i} cx={x(p.at)} cy={y(p.band)} r={4} fill={s.color} stroke="var(--bg)" strokeWidth={2}><title>{`${s.label} ${p.band} · ${fmt(p.at)}`}</title></circle>
            ))}
          </g>
        ))}
        {all.length > 0 && (
          <>
            <text x={left} y={H - 6} fontSize={12} fill="var(--subtle)">{fmt(all[0].at)}</text>
            {all.length > 1 && <text x={W - right} y={H - 6} textAnchor="end" fontSize={12} fill="var(--subtle)">{fmt(all[all.length - 1].at)}</text>}
          </>
        )}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-4 text-[13px] text-muted">
        {series.map((s) => <span key={s.label} className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: s.color }} />{s.label}</span>)}
      </figcaption>
    </figure>
  );
}
