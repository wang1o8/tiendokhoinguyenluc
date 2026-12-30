import { SIX_STAT_KEYS, SIX_STAT_LABELS, type SixStatBlock } from '../../tuTien/types';

interface RadarChartProps {
  stats: SixStatBlock;
  maxVal?: number;
}

export function RadarChart({ stats, maxVal = 12 }: RadarChartProps) {
  const cx = 130;
  const cy = 120;
  const rMax = 80;
  const rings = [0.33, 0.66, 1];

  const pt = (idx: number, ratio: number) => {
    const angle = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * rMax * ratio,
      y: cy + Math.sin(angle) * rMax * ratio,
    };
  };

  const poly = (ratios: number[]) =>
    ratios.map((r, i) => {
      const p = pt(i, r);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    }).join(' ');

  const statRatios = SIX_STAT_KEYS.map((k) => Math.max(0.12, Math.min(1, stats[k] / maxVal)));

  return (
    <svg viewBox="0 0 260 240" style={{ width: '100%', maxWidth: 260, margin: '0 auto', display: 'block' }}>
      <defs>
        <radialGradient id="tmRadarFill" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="rgba(214, 180, 114, 0.55)" />
          <stop offset="100%" stopColor="rgba(107, 168, 146, 0.25)" />
        </radialGradient>
      </defs>

      {rings.map((ring) => (
        <polygon
          key={ring}
          points={poly([ring, ring, ring, ring, ring, ring])}
          fill="none"
          stroke="rgba(214, 180, 114, 0.22)"
          strokeWidth="1"
        />
      ))}

      {SIX_STAT_KEYS.map((_, i) => {
        const p = pt(i, 1);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={p.x}
            y2={p.y}
            stroke="rgba(214, 180, 114, 0.18)"
            strokeWidth="1"
          />
        );
      })}

      <polygon
        points={poly(statRatios)}
        fill="url(#tmRadarFill)"
        stroke="#ebd094"
        strokeWidth="2"
      />

      {statRatios.map((r, i) => {
        const p = pt(i, r);
        return <circle key={i} cx={p.x} cy={p.y} r="3.5" fill="#d94c45" stroke="#f5edd9" strokeWidth="1" />;
      })}

      {SIX_STAT_KEYS.map((k, i) => {
        const labelPt = pt(i, 1.28);
        return (
          <g key={k}>
            <text
              x={labelPt.x}
              y={labelPt.y - 4}
              textAnchor="middle"
              fill="#a6a095"
              fontSize="9.5"
              fontFamily="Noto Serif, Georgia, serif"
            >
              {SIX_STAT_LABELS[k]}
            </text>
            <text
              x={labelPt.x}
              y={labelPt.y + 10}
              textAnchor="middle"
              fill="#ebd094"
              fontSize="12.5"
              fontWeight="700"
              fontFamily="Noto Serif, Georgia, serif"
            >
              {stats[k]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
