import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { ArrowUpRight, CalendarDays, Check, Wallet } from "lucide-react";
import { demoBudget, formatDemoCurrency } from "./demoBudget";
import "./Showcase.css";

/* ---------- utilidades ---------- */
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useInView<T extends HTMLElement>(threshold = 0.25) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  const observes = "IntersectionObserver" in window && !reduced();
  useEffect(() => {
    const el = ref.current;
    if (!el || !observes) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setInView(true); io.disconnect(); }
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold, observes]);
  return [ref, !observes || inView] as const;
}

function spotlight(e: ReactPointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const mil = (v: number) => `R$ ${(v / 1000).toFixed(1).replace(".", ",")} mil`;

/* ---------- bloco 1: rotina (tarefas + horas de estudo) ---------- */
const TASKS = [
  { id: "t1", name: "Enviar o trabalho", level: "Alta", due: "Hoje", done: false },
  { id: "t2", name: "Revisar a apresentação", level: "Alta", due: "Hoje", done: false },
  { id: "t3", name: "Ler 10 páginas", level: "Média", due: "Hoje", done: true },
  { id: "t4", name: "Separar material da aula", level: "Baixa", due: "Amanhã", done: false },
];

const STUDY = [
  { d: "S", min: 50 }, { d: "T", min: 65 }, { d: "Q", min: 40 }, { d: "Q", min: 60 },
  { d: "S", min: 50 }, { d: "S", min: 0 }, { d: "D", min: 0 },
];

function RoutineBlock() {
  const [ref, inView] = useInView<HTMLDivElement>(0.25);
  const [tasks, setTasks] = useState(TASKS);
  const done = tasks.filter((t) => t.done).length;
  const toggle = (id: string) => setTasks((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const peak = Math.max(...STUDY.map((s) => s.min));
  const total = STUDY.reduce((sum, s) => sum + s.min, 0);

  return (
    <div className="sc-block landing-block" ref={ref} data-in={inView} onPointerMove={spotlight}>
      <header className="sc-head">
        <div>
          <span className="sc-label"><CalendarDays size={15} aria-hidden="true" />Rotina</span>
          <h3>Tarefas e foco na mesma visão.</h3>
        </div>
        <p>Prioridades por prazo e horas de estudo da semana, sem trocar de tela.</p>
      </header>

      <div className="sc-duo">
        <section className="sc-panel" aria-label="Prioridades de hoje">
          <header className="sc-panel-head">
            <h4>Prioridades de hoje</h4>
            <small>{done} de {tasks.length} concluídas</small>
          </header>
          <ul className="landing-tasks sc-tasks">
            {tasks.map((t) => (
              <li key={t.id}>
                <button type="button" role="checkbox" aria-checked={t.done} data-done={t.done} onClick={() => toggle(t.id)}>
                  <span className="landing-check">{t.done && <Check size={11} aria-hidden="true" />}</span>
                  <span className="landing-task-name">{t.name}</span>
                  <em className="sc-level" data-level={t.level}>{t.level}</em>
                  <small>{t.due}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="sc-panel" aria-label="Horas de estudo na semana">
          <header className="sc-panel-head">
            <h4>Estudo na semana</h4>
            <small>Meta de 5 horas</small>
          </header>
          <p className="sc-total">4h 25min <small>estudados até agora</small></p>
          <div className="sc-bars">
            {STUDY.map((s, i) => (
              <div className="sc-bar" key={i} style={{ "--i": i } as CSSProperties}>
                <div className="sc-bar-track">
                  <i
                    data-top={s.min === peak}
                    style={{ "--h": s.min ? `${(s.min / peak) * 100}%` : "3px" } as CSSProperties}
                    aria-label={`${s.min} minutos`}
                  />
                </div>
                <span>{s.d}</span>
              </div>
            ))}
          </div>
          <div className="landing-meter" role="img" aria-label={`${Math.round((total / 300) * 100)}% da meta semanal`}>
            <span style={{ "--w": `${Math.round((total / 300) * 100)}%` } as CSSProperties} />
          </div>
        </section>
      </div>
    </div>
  );
}

/* ---------- bloco 2: finanças (gráfico dourado estilo investimento) ---------- */
type RangeKey = "1M" | "3M" | "6M" | "1A";
const RANGES: { key: RangeKey; n: number; days: number; start: number; seed: number }[] = [
  { key: "1M", n: 30, days: 30, start: 11800, seed: 7 },
  { key: "3M", n: 45, days: 90, start: 10900, seed: 11 },
  { key: "6M", n: 52, days: 180, start: 9700, seed: 5 },
  { key: "1A", n: 60, days: 365, start: 7600, seed: 13 },
];
const END = 12480;

function makeSeries(n: number, start: number, end: number, seed: number) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const amp = (end - start) * 0.12;
  let walk = 0;
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    walk = walk * 0.7 + (rnd() - 0.5) * amp;
    return start + (end - start) * (0.8 * t + 0.2 * t * t) + walk * Math.sin(Math.PI * t);
  });
}
const SERIES = Object.fromEntries(RANGES.map((r) => [r.key, makeSeries(r.n, r.start, END, r.seed)])) as Record<RangeKey, number[]>;

const W = 800, H = 240, PT = 20, PB = 10;
type Pt = readonly [number, number];

function geometry(values: number[]) {
  const lo = Math.min(...values), hi = Math.max(...values);
  const pad = (hi - lo) * 0.08;
  const min = lo - pad, max = hi + pad;
  const yOf = (v: number) => PT + (1 - (v - min) / (max - min)) * (H - PT - PB);
  const pts: Pt[] = values.map((v, i) => [(i / (values.length - 1)) * W, yOf(v)] as const);
  const grid = [0, 1, 2, 3].map((k) => { const v = min + ((max - min) * k) / 3; return { v, top: (yOf(v) / H) * 100 }; });
  return { pts, grid };
}

function smoothPath(pts: Pt[]) {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

function FinanceBlock() {
  const [ref, inView] = useInView<HTMLDivElement>(0.2);
  const uid = useId().replace(/:/g, "");
  const [range, setRange] = useState<RangeKey>("3M");
  const [hover, setHover] = useState<number | null>(null);

  const cfg = RANGES.find((r) => r.key === range) ?? RANGES[1];
  const values = SERIES[range];
  const geo = useMemo(() => geometry(values), [values]);
  const line = useMemo(() => smoothPath([...geo.pts]), [geo]);

  const last = values.length - 1;
  const idx = hover ?? last;
  const value = values[idx];
  const delta = ((value - values[0]) / values[0]) * 100;
  const [px, py] = geo.pts[idx];
  const left = (px / W) * 100;
  const top = (py / H) * 100;
  const daysAgo = Math.round(((last - idx) / last) * cfg.days);
  const when = daysAgo === 0 ? "Hoje" : `Há ${daysAgo} ${daysAgo === 1 ? "dia" : "dias"}`;
  const shift = left < 14 ? "0%" : left > 86 ? "-100%" : "-50%";

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    setHover(Math.round(f * last));
  };

  return (
    <div className="sc-block landing-block" ref={ref} data-in={inView} onPointerMove={spotlight}>
      <header className="sc-head">
        <div>
          <span className="sc-label"><Wallet size={15} aria-hidden="true" />Finanças</span>
          <h3>Entenda o mês antes do próximo gasto.</h3>
        </div>
        <p>Saldo, limite e quanto ainda cabe, em um gráfico que você lê de relance.</p>
      </header>

      <section className="sc-panel sc-fin" aria-label="Saldo acumulado">
        <div className="sc-fin-top">
          <div>
            <small>Saldo acumulado <span className="sc-sample">Dados de exemplo</span></small>
            <p className="sc-value">{brl.format(Math.round(value))}</p>
            <span className="sc-delta" data-neg={delta < 0}>
              <ArrowUpRight size={14} aria-hidden="true" />
              {delta >= 0 ? "+" : ""}{delta.toFixed(1).replace(".", ",")}% <small>no período</small>
            </span>
          </div>
          <div className="sc-ranges" role="group" aria-label="Período">
            {RANGES.map((r) => (
              <button key={r.key} type="button" aria-pressed={r.key === range} onClick={() => { setRange(r.key); setHover(null); }}>{r.key}</button>
            ))}
          </div>
        </div>

        <div className="sc-chart" data-in={inView} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          {geo.grid.map((g, i) => (
            <div className="sc-grid" key={i} style={{ top: `${g.top}%` }}><span>{mil(g.v)}</span></div>
          ))}
          <svg key={range} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Saldo acumulado: de ${brl.format(Math.round(values[0]))} para ${brl.format(END)}`}>
            <defs>
              <linearGradient id={`${uid}s`} x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#a9763f" />
                <stop offset=".65" stopColor="#efd1a6" />
                <stop offset="1" stopColor="#fff0d0" />
              </linearGradient>
              <linearGradient id={`${uid}a`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="#efd1a6" stopOpacity=".34" />
                <stop offset="1" stopColor="#efd1a6" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path className="sc-area" d={`${line} L${W} ${H} L0 ${H} Z`} fill={`url(#${uid}a)`} />
            <path className="sc-line" pathLength={1} d={line} fill="none" stroke={`url(#${uid}s)`} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {hover !== null && <div className="sc-cross" style={{ left: `${left}%` }} aria-hidden="true" />}
          <div className="sc-dot" data-live={hover === null} style={{ left: `${left}%`, top: `${top}%` }} aria-hidden="true" />
          {hover !== null && (
            <div className="sc-tip" style={{ left: `${left}%`, transform: `translateX(${shift})` }} aria-hidden="true">
              <strong>{brl.format(Math.round(value))}</strong><small>{when}</small>
            </div>
          )}
        </div>
        <div className="sc-axis" aria-hidden="true"><span>Há {cfg.days} dias</span><span>Hoje</span></div>

        <ul className="sc-stats">
          <li><small>Gasto no mês</small><strong>{formatDemoCurrency(demoBudget.spent)}</strong></li>
          <li><small>Limite mensal</small><strong>{formatDemoCurrency(demoBudget.limit)}</strong></li>
          <li><small>Orçamento disponível</small><strong className="sc-pos">{formatDemoCurrency(demoBudget.remaining)}</strong></li>
        </ul>
        <div className="landing-meter" role="img" aria-label={`${demoBudget.percentUsed}% do limite mensal usado`}>
          <span style={{ "--w": `${demoBudget.percentUsed}%` } as CSSProperties} />
        </div>
      </section>
    </div>
  );
}

/* ---------- seção completa ---------- */
export default function Showcase() {
  return (
    <section className="landing-section" id="rotina" aria-labelledby="journey-title">
      <div className="landing-wrap">
        <header className="landing-heading">
          <h2 id="journey-title">Um dia no VYKO</h2>
          <p>Da primeira tarefa à última despesa, veja como o painel acompanha a rotina.</p>
        </header>
        <div className="sc-stack">
          <RoutineBlock />
          <FinanceBlock />
        </div>
      </div>
    </section>
  );
}
