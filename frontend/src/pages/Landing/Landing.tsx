import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Activity, ArrowRight, CalendarDays, Check, GraduationCap, LayoutDashboard, ListTodo, Target, Wallet, type LucideIcon } from "lucide-react";
import "./Landing.css";

const modules = [
  { icon: LayoutDashboard, name: "Dashboard", text: "Veja as prioridades do dia em uma tela." },
  { icon: CalendarDays, name: "Calendário", text: "Enxergue prazos de tarefas e metas junto ao histórico de estudo." },
  { icon: ListTodo, name: "Produtividade", text: "Organize tarefas por prazo, prioridade e status." },
  { icon: Activity, name: "Hábitos", text: "Marque o que fez hoje e acompanhe a constância da semana." },
  { icon: Target, name: "Metas", text: "Acompanhe seu progresso e a próxima data importante." },
  { icon: GraduationCap, name: "Estudos", text: "Registre sessões e acompanhe o tempo por matéria." },
  { icon: Wallet, name: "Finanças", text: "Veja entradas, saídas e quanto ainda cabe no orçamento." },
];

const initialTasks = [
  { id: "t1", name: "Enviar o trabalho", tag: "Hoje", level: "Alta", done: false },
  { id: "t2", name: "Ler 10 páginas", tag: "Hábito", level: "Média", done: true },
  { id: "t3", name: "Separar material da aula", tag: "Amanhã", level: "Baixa", done: false },
];

const steps = [
  { title: "Crie sua conta", text: "Leva poucos instantes. Você já entra no painel." },
  { title: "Comece por uma área", text: "Escolha a que mais ajuda agora: tarefas, estudos ou finanças." },
  { title: "Volte amanhã", text: "Seu histórico fica guardado e o dia seguinte começa organizado." },
];

const toasts = [
  "Hábito concluído: Ler 10 páginas",
  "Despesa registrada: R$ 32 em Alimentação",
  "Sessão de foco salva: 25 min",
  "Meta atualizada: 68% concluído",
];

/* ---------- utilidades de movimento ---------- */
const prefersReduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useInView<T extends HTMLElement>(threshold = 0.3, once = true) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window) || (once && prefersReduced())) { setInView(true); return; }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setInView(true); if (once) io.disconnect(); } else if (!once) setInView(false);
    }, { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold, once]);
  return [ref, inView] as const;
}

function useCountUp(target: number, active: boolean, duration = 1400) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) return;
    if (prefersReduced()) { setValue(target); return; }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      setValue(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active, duration]);
  return value;
}

const fmtMinutes = (m: number) => {
  const total = Math.floor(m);
  return `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, "0")}min`;
};

function spotlight(e: ReactPointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}

/* ---------- fundo de água: linhas de nível que correm, ondulam e reagem ao mouse ---------- */
const hash3 = (x: number, y: number, z: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const fade = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function vnoise(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = fade(x - xi), yf = fade(y - yi), zf = fade(z - zi);
  const c = (dx: number, dy: number, dz: number) => hash3(xi + dx, yi + dy, zi + dz);
  return mix(
    mix(mix(c(0, 0, 0), c(1, 0, 0), xf), mix(c(0, 1, 0), c(1, 1, 0), xf), yf),
    mix(mix(c(0, 0, 1), c(1, 0, 1), xf), mix(c(0, 1, 1), c(1, 1, 1), xf), yf),
    zf,
  );
}
const fbm = (x: number, y: number, z: number) =>
  vnoise(x, y, z) * 0.6 + vnoise(x * 2, y * 2, z * 2 + 7) * 0.3 + vnoise(x * 4, y * 4, z * 4 + 13) * 0.1;

function WaterBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = prefersReduced();
    const LEVELS = 10, FREQ = 1 / 360, SIGMA = 150;
    let CELL = 18, width = 0, height = 0, cols = 0, rows = 0;
    let field = new Float32Array(0);
    const ptr = { x: 0, y: 0, tx: 0, ty: 0, s: 0, target: 0, last: -9999 };
    const ripples: { x: number; y: number; t0: number }[] = [];
    let raf = 0, lastFrame = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth; height = window.innerHeight;
      CELL = width > 1200 ? 20 : 16;
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / CELL) + 1; rows = Math.ceil(height / CELL) + 1;
      field = new Float32Array(cols * rows);
    };

    const draw = (t: number) => {
      const ox = t * 0.02, oy = t * 0.011, z = t * 0.00015;
      for (let k = ripples.length - 1; k >= 0; k--) if (t - ripples[k].t0 > 2800) ripples.splice(k, 1);

      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const x = i * CELL, y = j * CELL;
          const sx = (x + ox) * FREQ, sy = (y + oy) * FREQ;
          const wx = vnoise(sx * 0.7 + 11.3, sy * 0.7 + 3.1, z * 0.8) - 0.5;
          const wy = vnoise(sx * 0.7 + 5.7, sy * 0.7 + 17.9, z * 0.8 + 5) - 0.5;
          let v = fbm(sx + wx * 1.8, sy + wy * 1.8, z);
          v = 0.5 + (v - 0.5) * 1.7;
          if (ptr.s > 0.01) {
            const dx = x - ptr.x, dy = y - ptr.y;
            const d2 = dx * dx + dy * dy;
            const env = Math.exp(-d2 / (2 * SIGMA * SIGMA));
            v += ptr.s * env * (0.2 + 0.07 * Math.sin(Math.sqrt(d2) / 20 - t * 0.006));
          }
          for (let k = 0; k < ripples.length; k++) {
            const rp = ripples[k];
            const age = t - rp.t0;
            const dx = x - rp.x, dy = y - rp.y;
            const d = Math.sqrt(dx * dx + dy * dy) - age * 0.34;
            const life = 1 - age / 2800;
            v += 0.24 * life * life * Math.exp(-(d * d) / (2 * 42 * 42));
          }
          field[j * cols + i] = v;
        }
      }

      ctx.clearRect(0, 0, width, height);
      if (ptr.s > 0.02) {
        const g = ctx.createRadialGradient(ptr.x, ptr.y, 0, ptr.x, ptr.y, 380);
        g.addColorStop(0, `rgba(239,209,166,${0.1 * ptr.s})`);
        g.addColorStop(1, "rgba(239,209,166,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.lineWidth = 1;
      ctx.lineJoin = "round";
      for (let l = 0; l < LEVELS; l++) {
        const lv = 0.24 + (l * 0.52) / (LEVELS - 1);
        ctx.strokeStyle = l % 3 === 0 ? "rgba(239,209,166,.42)" : "rgba(219,167,110,.2)";
        ctx.beginPath();
        for (let j = 0; j < rows - 1; j++) {
          for (let i = 0; i < cols - 1; i++) {
            const a = field[j * cols + i], b = field[j * cols + i + 1];
            const c = field[(j + 1) * cols + i + 1], d = field[(j + 1) * cols + i];
            const idx = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0);
            if (idx === 0 || idx === 15) continue;
            const x0 = i * CELL, y0 = j * CELL;
            const tx = x0 + (CELL * (lv - a)) / (b - a), ty = y0;
            const rx = x0 + CELL, ry = y0 + (CELL * (lv - b)) / (c - b);
            const bx = x0 + (CELL * (lv - d)) / (c - d), by = y0 + CELL;
            const lx = x0, ly = y0 + (CELL * (lv - a)) / (d - a);
            const seg = (x1: number, y1: number, x2: number, y2: number) => { ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); };
            switch (idx) {
              case 1: case 14: seg(lx, ly, bx, by); break;
              case 2: case 13: seg(bx, by, rx, ry); break;
              case 3: case 12: seg(lx, ly, rx, ry); break;
              case 4: case 11: seg(tx, ty, rx, ry); break;
              case 6: case 9: seg(tx, ty, bx, by); break;
              case 7: case 8: seg(tx, ty, lx, ly); break;
              case 5: seg(tx, ty, rx, ry); seg(lx, ly, bx, by); break;
              case 10: seg(tx, ty, lx, ly); seg(bx, by, rx, ry); break;
            }
          }
        }
        ctx.stroke();
      }
    };

    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (document.hidden || t - lastFrame < 33) return;
      lastFrame = t;
      ptr.target = t - ptr.last < 700 ? 1 : 0;
      ptr.x += (ptr.tx - ptr.x) * 0.16;
      ptr.y += (ptr.ty - ptr.y) * 0.16;
      ptr.s += (ptr.target - ptr.s) * 0.08;
      draw(t);
    };

    const onMove = (e: PointerEvent) => {
      if (ptr.s < 0.05) { ptr.x = e.clientX; ptr.y = e.clientY; }
      ptr.tx = e.clientX; ptr.ty = e.clientY; ptr.last = performance.now();
    };
    const onDown = (e: PointerEvent) => { ripples.push({ x: e.clientX, y: e.clientY, t0: performance.now() }); };

    resize();
    if (reduce) {
      draw(0);
      const onResize = () => { resize(); draw(0); };
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return <canvas ref={canvasRef} className="landing-water" aria-hidden="true" />;
}

/* ---------- elementos de dados ---------- */
function Spark({ points }: { points: number[] }) {
  const uid = useId().replace(/:/g, "");
  const max = Math.max(...points);
  const min = Math.min(...points);
  const step = 100 / (points.length - 1);
  const xy = points.map((p, i) => [i * step, 26 - ((p - min) / (max - min || 1)) * 22] as const);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  return (
    <svg className="landing-spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={uid} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity=".28" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L100 30 L0 30 Z`} fill={`url(#${uid})`} />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Meter({ value, label }: { value: number; label: string }) {
  return <div className="landing-meter" role="img" aria-label={label}><span style={{ "--w": `${value}%` } as CSSProperties} /></div>;
}

function SpendChart() {
  const uid = useId().replace(/:/g, "");
  const data = [0, 380, 700, 1100, 1660];
  const pts = data.map((v, i) => [8 + (i / (data.length - 1)) * 456, 132 - (v / 2500) * 120] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y.toFixed(1)}`).join(" ");
  const [lx, ly] = pts[pts.length - 1];
  return (
    <div className="landing-chart">
      <svg viewBox="0 0 480 140" role="img" aria-label="Gastos acumulados no mês em relação ao limite de R$ 2.500">
        <defs>
          <linearGradient id={uid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#efd1a6" stopOpacity=".3" />
            <stop offset="1" stopColor="#efd1a6" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[12, 42, 72, 102, 132].map((y) => <line key={y} x1="0" x2="480" y1={y} y2={y} stroke="#fff0d61a" />)}
        <line x1="0" x2="480" y1="12" y2="12" stroke="#bce8cd" strokeDasharray="4 4" strokeOpacity=".7" />
        <path className="landing-chart-area" d={`${line} L464 140 L8 140 Z`} fill={`url(#${uid})`} />
        <path className="landing-chart-line" pathLength={1} d={line} fill="none" stroke="#efd1a6" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        <circle className="landing-chart-pulse" cx={lx} cy={ly} r="5" fill="#efd1a6" />
        <circle className="landing-chart-dot" cx={lx} cy={ly} r="4" fill="#efd1a6" />
      </svg>
      <div className="landing-chart-axis"><span>Dia 1</span><span>Dia 8</span><span>Dia 15</span><span>Dia 22</span><span>Hoje</span></div>
    </div>
  );
}

/* ---------- dashboard do hero: vivo ---------- */
function HeroApp() {
  const [tasks, setTasks] = useState(initialTasks);
  const [auto, setAuto] = useState(true);
  const [mounted, setMounted] = useState(false);
  const [toast, setToast] = useState(0);
  const [ref, onScreen] = useInView<HTMLDivElement>(0.15, false);
  const done = tasks.filter((t) => t.done).length;
  const focus = useCountUp(265, mounted, 1600);
  const budget = useCountUp(840, mounted, 1600);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!auto || !onScreen || prefersReduced()) return;
    const id = setInterval(() => {
      setTasks((list) => {
        const next = list.findIndex((t) => !t.done);
        if (next === -1) return initialTasks;
        return list.map((t, i) => (i === next ? { ...t, done: true } : t));
      });
    }, 2400);
    return () => clearInterval(id);
  }, [auto, onScreen]);

  useEffect(() => {
    if (!onScreen || prefersReduced()) return;
    const id = setInterval(() => setToast((n) => (n + 1) % toasts.length), 3400);
    return () => clearInterval(id);
  }, [onScreen]);

  const toggle = (id: string) => {
    setAuto(false);
    setTasks((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const kpis = [
    { label: "Tarefas de hoje", value: `${done} de ${tasks.length}`, note: "concluídas", points: [2, 3, 3, 5, 4, 6, 7], tone: "bronze" },
    { label: "Foco na semana", value: fmtMinutes(focus), note: "meta de 5 horas", points: [1, 3, 2, 5, 6, 6, 8], tone: "bronze" },
    { label: "Hábitos", value: "4 de 7", note: "dias nesta semana", points: [3, 2, 4, 4, 5, 5, 6], tone: "bronze" },
    { label: "Orçamento", value: `R$ ${Math.round(budget)}`, note: "restantes no mês", points: [9, 8, 7, 7, 5, 4, 3], tone: "green" },
  ];

  return (
    <div className="landing-window" ref={ref} data-in={mounted}>
      <div className="landing-chrome" aria-hidden="true"><i /><i /><i /></div>
      <div className="landing-toast" key={toast} aria-hidden="true"><Check size={12} />{toasts[toast]}</div>
      <div className="landing-shell">
        <aside className="landing-side" aria-hidden="true">
          <ul>
            {modules.map((m, i) => (
              <li key={m.name} data-active={i === 0}><m.icon size={15} />{m.name}</li>
            ))}
          </ul>
        </aside>
        <div className="landing-main-pane">
          <div className="landing-pane-head">
            <div><h2>Resumo do dia</h2><small>Tudo o que pede atenção hoje</small></div>
            <small className="landing-chip"><i aria-hidden="true" />Dados de exemplo</small>
          </div>
          <ul className="landing-kpis">
            {kpis.map((k) => (
              <li key={k.label} data-tone={k.tone}>
                <small>{k.label}</small>
                <strong>{k.value}</strong>
                <small>{k.note}</small>
                <Spark points={k.points} />
              </li>
            ))}
          </ul>
          <div className="landing-pane-grid">
            <section className="landing-ui" aria-label="Gastos do mês">
              <header><h3>Gastos do mês</h3><small>R$ 1.660 de R$ 2.500</small></header>
              <SpendChart />
            </section>
            <section className="landing-ui" aria-label="Prioridades">
              <header><h3>Prioridades</h3><small>Toque para concluir</small></header>
              <ul className="landing-tasks">
                {tasks.map((t) => (
                  <li key={t.id}>
                    <button type="button" role="checkbox" aria-checked={t.done} data-done={t.done} onClick={() => toggle(t.id)}>
                      <span className="landing-check">{t.done && <Check size={11} aria-hidden="true" />}</span>
                      <span className="landing-task-name">{t.name}</span>
                      <small>{t.tag}</small>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- blocos de funcionalidade ---------- */
function Feature({ icon: Icon, label, title, text, points, reverse, children }: {
  icon: LucideIcon; label: string; title: string; text: string; points: string[]; reverse?: boolean;
  children: (inView: boolean) => ReactNode;
}) {
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  return (
    <div className="landing-feature landing-block" ref={ref} data-in={inView} data-reverse={reverse ? "true" : "false"} onPointerMove={spotlight}>
      <div className="landing-feature-copy">
        <span className="landing-feature-label"><Icon size={16} aria-hidden="true" />{label}</span>
        <h3>{title}</h3>
        <p>{text}</p>
        <ul>{points.map((p) => <li key={p}><Check size={14} aria-hidden="true" />{p}</li>)}</ul>
      </div>
      <div className="landing-feature-visual">{children(inView)}</div>
    </div>
  );
}

function FocusVisual({ active }: { active: boolean }) {
  const [left, setLeft] = useState(1500);
  useEffect(() => {
    if (!active || prefersReduced()) return;
    const id = setInterval(() => setLeft((l) => (l <= 1 ? 1500 : l - 1)), 1000);
    return () => clearInterval(id);
  }, [active]);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  return (
    <div className="landing-ui landing-focus">
      <div className="landing-ring-wrap">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="52" fill="none" stroke="#fff0d61f" strokeWidth="6" />
          <circle className="landing-ring-arc" cx="60" cy="60" r="52" fill="none" stroke="#efd1a6" strokeWidth="6" strokeLinecap="round" strokeDasharray="326.7" strokeDashoffset={326.7 * (1 - left / 1500)} transform="rotate(-90 60 60)" />
        </svg>
        <div><strong>{mm}:{ss}</strong><small>Sessão de foco</small></div>
      </div>
      <div className="landing-focus-side">
        <small>Matéria</small>
        <b>Design de produto</b>
        <small>Objetivo</small>
        <b>Revisar fundamentos de design</b>
        <small>Tempo estudado: 4h 25min de 5h</small>
        <Meter value={88} label="88% da meta semanal" />
      </div>
    </div>
  );
}

function BudgetVisual({ active }: { active: boolean }) {
  const value = useCountUp(840, active, 1500);
  const cats: [string, number, number][] = [["Moradia", 880, 100], ["Alimentação", 410, 47], ["Transporte", 220, 25], ["Lazer", 150, 17]];
  return (
    <div className="landing-ui">
      <header><h4>Restantes no orçamento</h4><small>Limite R$ 2.500</small></header>
      <p className="landing-big">R$ {Math.round(value)}</p>
      <Meter value={66} label="R$ 1.660 de R$ 2.500 usados" />
      <ul className="landing-cats">
        {cats.map(([n, v, w], i) => (
          <li key={n} style={{ "--i": i, "--w": `${w}%` } as CSSProperties}><span>{n}</span><i><b /></i><small>R$ {v}</small></li>
        ))}
      </ul>
    </div>
  );
}

export default function Landing({ logo }: { logo: ReactNode }) {
  return (
    <div className="vyko-landing" id="inicio">
      <WaterBackground />
      <a className="landing-skip" href="#landing-main">Ir para o conteúdo</a>

      <header className="landing-header">
        <div className="landing-wrap landing-nav">
          <a className="landing-brand" href="#inicio">{logo}<span>VYKO</span></a>
          <nav aria-label="Nesta página" className="landing-jump">
            <a href="#rotina">Como funciona</a>
            <a href="#ferramentas">Ferramentas</a>
          </nav>
          <div className="landing-actions">
            <a className="landing-btn landing-ghost" href="?acesso=entrar">Entrar</a>
            <a className="landing-btn landing-primary" href="?acesso=cadastro">Criar conta</a>
          </div>
        </div>
      </header>

      <main id="landing-main">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-wrap">
            <div className="landing-hero-copy">
              <span className="landing-eyebrow">Organize sua vida</span>
              <h1 id="landing-title">Toda a sua rotina.<br /><em>Em perspectiva.</em></h1>
              <p>Organize tarefas, estudos e dinheiro em um painel que ajuda você a agir hoje e preparar o dia de amanhã.</p>
              <div className="landing-hero-actions">
                <a className="landing-btn landing-btn-lg landing-primary" href="?acesso=cadastro">Criar minha conta <ArrowRight size={15} aria-hidden="true" /></a>
                <a className="landing-btn landing-btn-lg landing-ghost" href="#rotina">Veja um dia no VYKO</a>
              </div>
            </div>
            <HeroApp />
          </div>
        </section>

        <section className="landing-section" id="rotina" aria-labelledby="journey-title">
          <div className="landing-wrap">
            <header className="landing-heading">
              <h2 id="journey-title">Um dia no VYKO</h2>
              <p>Da primeira tarefa à última despesa, veja como o painel acompanha a rotina.</p>
            </header>

            <div className="landing-features">
              <Feature
                icon={CalendarDays} label="Planejar"
                title="Comece pelo que precisa da sua atenção."
                text="Veja o que vence hoje, conclua hábitos direto no painel e escolha por onde começar amanhã."
                points={["Tarefas por prazo, prioridade e status", "Hábitos concluídos direto no painel", "Prioridade de amanhã definida"]}
              >
                {(inView) => (
                  <div className="landing-ui">
                    <header><h4>Prioridade de hoje</h4><small>Revisar a apresentação</small></header>
                    <ul className="landing-rows">
                      {initialTasks.map((t) => (
                        <li key={t.id}><span className="landing-check" data-on={t.done}>{t.done && <Check size={11} aria-hidden="true" />}</span><span>{t.name}</span><em data-level={t.level}>{t.level}</em><small>{t.tag}</small></li>
                      ))}
                    </ul>
                    <div className="landing-week" aria-label="Hábitos: 4 de 7 dias">
                      {["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => (
                        <span key={i} data-on={inView && i < 4} style={{ "--i": i } as CSSProperties}>{i < 4 ? <Check size={11} aria-hidden="true" /> : d}</span>
                      ))}
                    </div>
                  </div>
                )}
              </Feature>

              <Feature
                reverse icon={GraduationCap} label="Focar"
                title="Dê um propósito ao seu tempo de foco."
                text="Escolha uma matéria, defina o que quer concluir e use o cronômetro. Suas sessões ficam no histórico."
                points={["Matéria e objetivo definidos antes de começar", "Cronômetro com sessões salvas", "Meta semanal de horas de estudo"]}
              >
                {(inView) => <FocusVisual active={inView} />}
              </Feature>

              <Feature
                icon={Wallet} label="Revisar"
                title="Entenda o mês antes de decidir o próximo gasto."
                text="Registre uma despesa, confira quanto ainda cabe no orçamento e descubra quais categorias mais pesam."
                points={["Entradas, saídas e limite do mês", "Quanto ainda cabe no orçamento", "Categorias que mais pesam"]}
              >
                {(inView) => <BudgetVisual active={inView} />}
              </Feature>
            </div>
          </div>
        </section>

        <section className="landing-tools" id="ferramentas" aria-labelledby="tools-title">
          <div className="landing-wrap landing-tools-inner">
            <header className="landing-heading">
              <h2 id="tools-title">O que você precisa, no mesmo lugar</h2>
              <p>Comece pela área mais útil para você. As outras ficam à mão quando fizerem falta.</p>
            </header>
            <ul className="landing-cells">
              {modules.map((m) => (
                <li key={m.name} onPointerMove={spotlight}><m.icon size={18} aria-hidden="true" /><h3>{m.name}</h3><p>{m.text}</p></li>
              ))}
              <li className="landing-cell-cta" onPointerMove={spotlight}>
                <h3>Tudo conectado</h3>
                <p>Prazos, hábitos e gastos conversam entre si no mesmo painel.</p>
                <a href="?acesso=cadastro">Criar minha conta <ArrowRight size={14} aria-hidden="true" /></a>
              </li>
            </ul>
          </div>
        </section>

        <section className="landing-section" aria-labelledby="steps-title">
          <div className="landing-wrap">
            <header className="landing-heading">
              <h2 id="steps-title">Comece em três passos</h2>
            </header>
            <ol className="landing-steps">
              {steps.map((s, i) => (
                <li key={s.title}><span>{i + 1}</span><h3>{s.title}</h3><p>{s.text}</p></li>
              ))}
            </ol>
          </div>
        </section>

        <section className="landing-wrap landing-cta-wrap" aria-labelledby="landing-start">
          <div className="landing-cta">
            <h2 id="landing-start">Qual é o seu próximo passo?</h2>
            <p>Amanhã você abre o painel e já sabe por onde começar.</p>
            <div className="landing-hero-actions">
              <a className="landing-btn landing-btn-lg landing-primary" href="?acesso=cadastro">Criar minha conta <ArrowRight size={15} aria-hidden="true" /></a>
              <a className="landing-btn landing-btn-lg landing-ghost" href="?acesso=entrar">Já tenho conta</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-wrap landing-footer-grid">
          <div>
            <a className="landing-brand" href="#inicio">{logo}<span>VYKO</span></a>
            <p>Metas, finanças e rotina em um só lugar.</p>
          </div>
          <nav aria-label="Produto"><h3>Produto</h3><a href="#rotina">Como funciona</a><a href="#ferramentas">Ferramentas</a></nav>
          <nav aria-label="Conta"><h3>Conta</h3><a href="?acesso=entrar">Entrar</a><a href="?acesso=cadastro">Criar conta</a></nav>
        </div>
        <div className="landing-wrap landing-legal"><small>© 2026 VYKO</small><a href="#inicio">Voltar ao início</a></div>
      </footer>
    </div>
  );
}