import { useId, useState } from "react";
import type { ElementType, HTMLAttributes, MouseEvent, PointerEvent, ReactNode } from "react";

/* =========================================================
   Surface — cartão com brilho que acompanha o mouse
========================================================= */

type SurfaceProps = HTMLAttributes<HTMLElement> & {
  as?: ElementType;
  children?: ReactNode;
};

export function Surface({
  as: Tag = "article",
  className = "",
  onMouseMove,
  children,
  ...rest
}: SurfaceProps) {
  function handleMove(event: MouseEvent<HTMLElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty("--my", `${event.clientY - rect.top}px`);
    onMouseMove?.(event);
  }

  return (
    <Tag
      className={`surface ${className}`.trim()}
      onMouseMove={handleMove}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/* =========================================================
   Utilidades
========================================================= */

function smoothPath(points: [number, number][]) {
  if (points.length < 2) return "";

  let d = `M${points[0][0]},${points[0][1]}`;
  const t = 0.18;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;

    const c1x = p1[0] + (p2[0] - p0[0]) * t;
    const c1y = p1[1] + (p2[1] - p0[1]) * t;
    const c2x = p2[0] - (p3[0] - p1[0]) * t;
    const c2y = p2[1] - (p3[1] - p1[1]) * t;

    d += ` C${c1x},${c1y} ${c2x},${c2y} ${p2[0]},${p2[1]}`;
  }

  return d;
}

function useSafeId() {
  return useId().replace(/:/g, "");
}

/* =========================================================
   AreaChart — evolução com cursor e tooltip
========================================================= */

export type Point = { label: string; value: number };

const AW = 640;
const AH = 240;

type AreaChartProps = {
  data: Point[];
  format: (value: number) => string;
  height?: number;
};

export function AreaChart({ data, format, height = 230 }: AreaChartProps) {
  const uid = useSafeId();
  const [active, setActive] = useState<number | null>(null);

  if (data.length < 2) {
    return (
      <div className="chart-empty" style={{ height }}>
        <strong>Sem movimentações ainda</strong>
        <span>Registre receitas e despesas para ver a evolução do seu saldo.</span>
      </div>
    );
  }

  const last = data.length - 1;
  const values = data.map((d) => d.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || Math.abs(max) || 1;
  const lo = min - span * 0.14;
  const hi = max + span * 0.14;

  const xAt = (i: number) => (i / last) * AW;
  const yAt = (v: number) => 8 + (1 - (v - lo) / (hi - lo)) * (AH - 16);

  const points = data.map((d, i) => [xAt(i), yAt(d.value)] as [number, number]);
  const line = smoothPath(points);
  const area = `${line} L${AW},${AH} L0,${AH} Z`;

  const shown = active === null ? last : Math.min(active, last);
  const frac = shown / last;
  const edge = frac < 0.12 ? "start" : frac > 0.88 ? "end" : "mid";

  function inspectPoint(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / rect.width;
    setActive(Math.min(last, Math.max(0, Math.round(ratio * last))));
  }

  return (
    <div className="chart-wrap chart-with-scale">
      <div className="chart-scale" aria-hidden="true">
        {[0.25, 0.5, 0.75].map((fraction) => (
          <span key={fraction} style={{ top: `${fraction * 100}%` }}>
            {format(hi - ((AH * fraction - 8) / (AH - 16)) * (hi - lo))}
          </span>
        ))}
      </div>
      <div
        className="chart"
        style={{ height }}
        onPointerMove={(event) => { if (event.pointerType === "mouse") inspectPoint(event); }}
        onPointerDown={inspectPoint}
        onPointerLeave={(event) => { if (event.pointerType === "mouse") setActive(null); }}
        tabIndex={0}
        role="slider"
        aria-label="Consultar saldo por data"
        aria-valuemin={1}
        aria-valuemax={data.length}
        aria-valuenow={shown + 1}
        aria-valuetext={`${data[shown].label}: ${format(data[shown].value)}`}
        onBlur={() => setActive(null)}
        onKeyDown={(event) => {
          const positions: Record<string, number> = { ArrowLeft: shown - 1, ArrowDown: shown - 1, ArrowRight: shown + 1, ArrowUp: shown + 1, Home: 0, End: last };
          const next = positions[event.key];
          if (next === undefined || typeof next !== "number") return;
          event.preventDefault();
          setActive(Math.max(0, Math.min(last, next)));
        }}
      >
        <svg viewBox={`0 0 ${AW} ${AH}`} preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}f`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--chart-fill, #c58b57)" stopOpacity=".48" />
              <stop offset=".55" stopColor="var(--chart-fill, #c58b57)" stopOpacity=".15" />
              <stop offset="1" stopColor="var(--chart-fill, #c58b57)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id={`${uid}s`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="var(--bronze-lo, #86623f)" />
              <stop offset=".55" stopColor="var(--bronze, #b98d5b)" />
              <stop offset="1" stopColor="var(--bronze-hi, #d9c19a)" />
            </linearGradient>
          </defs>

          {[0.25, 0.5, 0.75].map((g) => (
            <line
              key={g}
              x1="0"
              x2={AW}
              y1={AH * g}
              y2={AH * g}
              className="chart-grid"
              vectorEffect="non-scaling-stroke"
            />
          ))}

          <path d={area} fill={`url(#${uid}f)`} />
          <path
            d={line}
            fill="none"
            stroke={`url(#${uid}s)`}
            strokeWidth="2.8"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {active !== null && (
          <span className="chart-cross" style={{ left: `${frac * 100}%` }} />
        )}

        <span
          className={`chart-dot ${active === null ? "live" : ""}`}
          style={{ left: `${frac * 100}%`, top: `${(points[shown][1] / AH) * 100}%` }}
        />

        {active !== null && (
          <div
            className={`chart-tip ${edge}`}
            style={{ left: `${frac * 100}%`, top: `${(points[shown][1] / AH) * 100}%` }}
          >
            <em>{data[shown].label}</em>
            <strong>{format(data[shown].value)}</strong>
          </div>
        )}
      </div>

      <div className="chart-axis">
        <span>{data[0].label}</span>
        <span>{data[Math.floor(last / 2)].label}</span>
        <span>{data[last].label}</span>
      </div>
    </div>
  );
}

/* =========================================================
   Sparkline — mini gráfico para os indicadores
========================================================= */

export function Sparkline({ values, color }: { values: number[]; color: string }) {
  const uid = useSafeId();
  const W = 120;
  const H = 40;

  if (values.length < 2 || values.every((v) => v === 0)) {
    return <div className="spark spark-empty" />;
  }

  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;

  const points = values.map(
    (v, i) =>
      [(i / (values.length - 1)) * W, 4 + (1 - (v - min) / span) * (H - 8)] as [number, number]
  );
  const line = smoothPath(points);

  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={uid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity=".32" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${W},${H} L0,${H} Z`} fill={`url(#${uid})`} />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/* =========================================================
   Donut — com legenda sincronizada ao hover
========================================================= */

export type Segment = { label: string; value: number; color: string };

export function Donut({ segments, centerLabel }: { segments: Segment[]; centerLabel: string }) {
  const uid = useSafeId();
  const [hover, setHover] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const current = hover ?? selected;
  const activeSegment = current === null ? undefined : segments[current];

  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const R = 52;
  const C = 2 * Math.PI * R;
  const gap = total > 0 && segments.filter((s) => s.value > 0).length > 1 ? 3 : 0;

  let offset = 0;

  return (
    <div className="donut-block">
      <div className="donut">
        <svg viewBox="0 0 140 140" aria-hidden="true">
          <defs>
            {segments.map((segment, index) => (
              <linearGradient key={segment.label} id={`${uid}-segment-${index}`} x2="1" y2="1">
                <stop offset="0" style={{ stopColor: `color-mix(in srgb, ${segment.color} 68%, white)` }} />
                <stop offset=".52" stopColor={segment.color} />
                <stop offset="1" style={{ stopColor: `color-mix(in srgb, ${segment.color} 65%, black)` }} />
              </linearGradient>
            ))}
          </defs>
          <circle cx="70" cy="70" r={R} className="donut-track" />

          {total > 0 &&
            segments.map((s, i) => {
              if (s.value <= 0) return null;

              const length = (s.value / total) * C;
              const dash = Math.max(length - gap, 0.5);
              const node = (
                <circle
                  key={s.label}
                  cx="70"
                  cy="70"
                  r={R}
                  fill="none"
                  stroke={`url(#${uid}-segment-${i})`}
                  strokeWidth={current === i ? 16 : 13}
                  strokeDasharray={`${dash} ${C - dash}`}
                  strokeDashoffset={-offset}
                  transform="rotate(-90 70 70)"
                  className="donut-seg"
                  style={{ opacity: current === null || current === i ? 1 : 0.35 }}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                />
              );

              offset += length;
              return node;
            })}
        </svg>

        <div className="donut-center">
          <strong>{activeSegment?.value ?? total}</strong>
          <span>{activeSegment?.label ?? centerLabel}</span>
        </div>
      </div>

      <ul className="donut-legend">
        {segments.map((s, i) => (
          <li
            key={s.label}
            className={current === i ? "on" : ""}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
          >
            <button type="button" aria-pressed={selected === i} onClick={() => setSelected((value) => value === i ? null : i)}>
              <i style={{ background: s.color }} />
              <span>{s.label}</span>
              <strong>{s.value}</strong>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* =========================================================
   Ring — progresso circular
========================================================= */

export function Ring({ value, size = 132, label }: { value: number; size?: number; label: string }) {
  const uid = useSafeId();
  const R = 46;
  const C = 2 * Math.PI * R;
  const v = Math.min(100, Math.max(0, value));

  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <defs>
          <linearGradient id={uid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--bronze-hi, #ecd0a8)" />
            <stop offset=".48" stopColor="var(--bronze, #c58b57)" />
            <stop offset="1" stopColor="var(--bronze-lo, #8a5a36)" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={R} className="ring-track" />
        <circle
          cx="60"
          cy="60"
          r={R}
          className="ring-value"
          stroke={`url(#${uid})`}
          strokeDasharray={`${(C * v) / 100} ${C}`}
          transform="rotate(-90 60 60)"
        />
      </svg>

      <div className="ring-center">
        <strong>{Math.round(v)}%</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

/* =========================================================
   GroupedBars — receitas x despesas por mês
========================================================= */

export type BarDatum = { label: string; detail?: string; a: number; b: number };

type GroupedBarsProps = {
  data: BarDatum[];
  format: (value: number) => string;
  aLabel: string;
  bLabel: string;
};

export function GroupedBars({ data, format, aLabel, bLabel }: GroupedBarsProps) {
  const max = Math.max(1, ...data.flatMap((d) => [d.a, d.b]));

  return (
    <div className="bars">
      {data.map((d) => (
        <div className="bar-col" key={d.label} tabIndex={0} role="img" aria-label={`${d.detail ?? d.label}, ${aLabel}: ${format(d.a)}, ${bLabel}: ${format(d.b)}`}>
          <div className="bar-pair">
            <span className="bar inc" style={{ height: `${(d.a / max) * 100}%`, opacity: d.a === 0 ? 0 : undefined }} />
            <span className="bar exp" style={{ height: `${(d.b / max) * 100}%`, opacity: d.b === 0 ? 0 : undefined }} />
          </div>

          <span className="bar-label">{d.label}</span>

          <div className="bar-tip">
            <em>{d.detail ?? d.label}</em>
            <span>
              <i className="dot inc" />
              {aLabel} <strong>{format(d.a)}</strong>
            </span>
            <span>
              <i className="dot exp" />
              {bLabel} <strong>{format(d.b)}</strong>
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
