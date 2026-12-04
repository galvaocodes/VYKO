import { useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { Activity, ArrowDown, ArrowRight, CalendarDays, Check, GraduationCap, LayoutDashboard, ListTodo, Target, Wallet } from "lucide-react";
import "./Landing.css";

const moments = [
  {
    time: "08:10", label: "Planejar", icon: CalendarDays, color: "bronze",
    title: "Comece pelo que precisa da sua atenção.",
    description: "Veja o que vence hoje, conclua hábitos direto no painel e escolha por onde começar amanhã.",
    main: "Revisar a apresentação", note: "Prioridade de hoje",
    rows: [["Enviar o trabalho", "Vence hoje"], ["Ler 10 páginas", "Hábito de hoje"], ["Separar material da aula", "Amanhã"]],
  },
  {
    time: "14:20", label: "Focar", icon: GraduationCap, color: "copper",
    title: "Dê um propósito ao seu tempo de foco.",
    description: "Escolha uma matéria, defina o que quer concluir e use o cronômetro. Suas sessões ficam no histórico.",
    main: "25:00", note: "Revisar fundamentos de design",
    rows: [["Design de produto", "Matéria da sessão"], ["Tempo estudado", "4h 25min nesta semana"], ["Meta semanal", "5 horas"]],
  },
  {
    time: "19:45", label: "Revisar", icon: Wallet, color: "green",
    title: "Entenda o mês antes de decidir o próximo gasto.",
    description: "Registre uma despesa, confira quanto ainda cabe no orçamento e descubra quais categorias mais pesam.",
    main: "R$ 840", note: "Restantes no orçamento do mês",
    rows: [["Limite de gastos", "R$ 2.500"], ["Despesas registradas", "R$ 1.660"], ["Maior categoria", "Moradia"]],
  },
];

const modules = [
  { icon: LayoutDashboard, name: "Dashboard", text: "Veja as prioridades do dia em uma tela.", size: "wide" },
  { icon: CalendarDays, name: "Calendário", text: "Enxergue prazos de tarefas e metas junto ao histórico de estudo.", size: "small" },
  { icon: ListTodo, name: "Produtividade", text: "Organize tarefas por prazo, prioridade e status.", size: "small" },
  { icon: Activity, name: "Hábitos", text: "Marque o que fez hoje e acompanhe a constância da semana.", size: "small" },
  { icon: Target, name: "Metas", text: "Acompanhe seu progresso e a próxima data importante.", size: "small" },
  { icon: GraduationCap, name: "Estudos", text: "Registre sessões e acompanhe o tempo por matéria.", size: "half" },
  { icon: Wallet, name: "Finanças", text: "Veja entradas, saídas e quanto ainda cabe no orçamento.", size: "half" },
];

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

function Spark({ points }: { points: number[] }) {
  const max = Math.max(...points);
  const min = Math.min(...points);
  const step = 200 / (points.length - 1);
  const xy = points.map((p, i) => [i * step, 52 - ((p - min) / (max - min || 1)) * 44] as const);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  return (
    <svg className="landing-spark" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="spark-fill" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="currentColor" stopOpacity=".34" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L200 60 L0 60 Z`} fill="url(#spark-fill)" />
      <path d={line} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Dots({ filled }: { filled: number[] }) {
  return (
    <div className="landing-dots" aria-hidden="true">
      {["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => (
        <span key={i} data-on={filled[i] ? "true" : "false"}>{filled[i] ? <Check size={11} /> : d}</span>
      ))}
    </div>
  );
}

function Visual({ index }: { index: number }) {
  if (index === 1) {
    return (
      <svg className="landing-ring" viewBox="0 0 110 110" aria-hidden="true">
        <circle cx="55" cy="55" r="44" fill="none" stroke="currentColor" strokeOpacity=".16" strokeWidth="6" />
        <circle cx="55" cy="55" r="44" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeDasharray="276.5" strokeDashoffset="105" transform="rotate(-90 55 55)" />
      </svg>
    );
  }
  if (index === 2) {
    return (
      <div className="landing-meter" aria-hidden="true"><span style={{ width: "66%" }} /></div>
    );
  }
  return <Dots filled={[1, 1, 1, 1, 0, 0, 0]} />;
}

function Panel({ selected }: { selected: number }) {
  const moment = moments[selected];
  return (
    <div className="landing-panel" data-color={moment.color}>
      <header>
        <span><LayoutDashboard size={15} aria-hidden="true" /> Painel VYKO</span>
        <small>Dados de exemplo</small>
      </header>
      <div className="landing-panel-body" aria-live="polite" key={selected}>
        <div className="landing-panel-main">
          <div className="landing-panel-visual"><Visual index={selected} /></div>
          <moment.icon size={20} aria-hidden="true" />
          <small>{moment.note}</small>
          <strong>{moment.main}</strong>
        </div>
        <ul>
          {moment.rows.map(([name, value]) => (
            <li key={name}><span>{name}</span><small>{value}</small></li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function AppFrame() {
  const ref = useRef<HTMLDivElement>(null);
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--ry", String((x * 5).toFixed(2)));
    el.style.setProperty("--rx", String((3 - y * 4).toFixed(2)));
  };
  const onLeave = () => {
    ref.current?.style.removeProperty("--ry");
    ref.current?.style.removeProperty("--rx");
  };

  return (
    <div className="landing-stage-wrap" onPointerMove={onMove} onPointerLeave={onLeave}>
      <div className="landing-orbit" aria-hidden="true" />
      <div className="landing-app" ref={ref} role="img" aria-label="Demonstração do painel do VYKO com tarefas, foco, orçamento e hábitos">
        <aside className="landing-app-side" aria-hidden="true">
          {modules.map((m, i) => (
            <span key={m.name} data-active={i === 0 ? "true" : "false"}><m.icon size={18} /></span>
          ))}
        </aside>
        <div className="landing-app-main" aria-hidden="true">
          <div className="landing-app-top">
            <div>
              <small>Quinta-feira, 08:10</small>
              <strong>Bom dia. Três coisas pedem sua atenção.</strong>
            </div>
            <small className="landing-chip">Dados de exemplo</small>
          </div>
          <div className="landing-app-grid">
            <div className="landing-card landing-card-tasks" data-color="bronze">
              <small>Prioridade de hoje</small>
              <strong>Revisar a apresentação</strong>
              <ul>
                <li><span className="tick" data-on="true"><Check size={11} /></span>Enviar o trabalho<small>Vence hoje</small></li>
                <li><span className="tick" data-on="true"><Check size={11} /></span>Ler 10 páginas<small>Hábito</small></li>
                <li><span className="tick" data-on="false" />Separar material da aula<small>Amanhã</small></li>
              </ul>
            </div>
            <div className="landing-card" data-color="copper">
              <small>Tempo estudado</small>
              <strong>4h 25min</strong>
              <div className="landing-bars">
                {[38, 64, 30, 82, 56, 0, 0].map((h, i) => <span key={i} style={{ height: `${Math.max(h, 8)}%` }} data-on={h ? "true" : "false"} />)}
              </div>
              <small>Meta semanal: 5 horas</small>
            </div>
            <div className="landing-card" data-color="green">
              <small>Restantes no orçamento</small>
              <strong>R$ 840</strong>
              <Spark points={[10, 18, 14, 26, 30, 28, 40, 46, 52]} />
              <small>Maior categoria: Moradia</small>
            </div>
            <div className="landing-card landing-card-habits" data-color="bronze">
              <small>Hábitos da semana</small>
              <Dots filled={[1, 1, 1, 1, 0, 0, 0]} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function spotlight(e: PointerEvent<HTMLLIElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}

function ModuleVisual({ name }: { name: string }) {
  switch (name) {
    case "Dashboard":
      return (
        <div className="landing-mini landing-mini-dash">
          <Spark points={[12, 20, 16, 28, 24, 36, 34, 48, 52]} />
          <ul><li>Enviar o trabalho<small>Hoje</small></li><li>Ler 10 páginas<small>Hábito</small></li></ul>
        </div>
      );
    case "Calendário":
      return (
        <div className="landing-mini landing-mini-cal" aria-hidden="true">
          {Array.from({ length: 21 }, (_, i) => <span key={i} data-on={[3, 6, 9, 13, 16].includes(i) ? "true" : "false"} data-now={i === 9 ? "true" : "false"} />)}
        </div>
      );
    case "Produtividade":
      return (
        <ul className="landing-mini landing-mini-list" aria-hidden="true">
          <li><i /><b style={{ width: "72%" }} /><em>Alta</em></li>
          <li><i /><b style={{ width: "54%" }} /><em>Média</em></li>
          <li><i /><b style={{ width: "36%" }} /><em>Baixa</em></li>
        </ul>
      );
    case "Hábitos":
      return <div className="landing-mini"><Dots filled={[1, 1, 1, 1, 0, 0, 0]} /></div>;
    case "Metas":
      return (
        <div className="landing-mini landing-mini-goal" aria-hidden="true">
          <div className="landing-meter"><span style={{ width: "68%" }} /></div>
          <small>68% concluído</small>
        </div>
      );
    case "Estudos":
      return (
        <div className="landing-mini landing-mini-study" aria-hidden="true">
          <div className="landing-bars">
            {[38, 64, 30, 82, 56, 20, 44].map((h, i) => <span key={i} style={{ height: `${h}%` }} data-on="true" />)}
          </div>
        </div>
      );
    default:
      return (
        <div className="landing-mini" aria-hidden="true"><Spark points={[30, 26, 34, 22, 28, 18, 24, 14, 10]} /></div>
      );
  }
}

export default function Landing({ logo }: { logo: ReactNode }) {
  const story = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [stuck, setStuck] = useState(false);
  const selected = Math.min(moments.length - 1, Math.floor(progress * moments.length));

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setStuck(window.scrollY > 24);
      const el = story.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      setProgress(total > 0 ? clamp(-rect.top / total) : 0);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const goTo = (index: number) => {
    const el = story.current;
    if (!el) return;
    const total = el.offsetHeight - window.innerHeight;
    const top = el.getBoundingClientRect().top + window.scrollY + total * ((index + 0.5) / moments.length);
    window.scrollTo({ top, behavior: "smooth" });
  };

  return (
    <div className="vyko-landing" id="inicio">
      <a className="landing-skip" href="#landing-main">Ir para o conteúdo</a>
      <header className="landing-header" data-stuck={stuck}>
        <div className="landing-wrap landing-nav">
          <a className="landing-brand" href="#inicio">{logo}<span>VYKO</span></a>
          <nav aria-label="Nesta página" className="landing-jump">
            <a href="#rotina">Como funciona</a>
            <a href="#ferramentas">Ferramentas</a>
          </nav>
          <div className="landing-actions">
            <a className="landing-login" href="?acesso=entrar">Entrar</a>
            <a className="landing-btn landing-primary" href="?acesso=cadastro">Criar conta <ArrowRight size={16} aria-hidden="true" /></a>
          </div>
        </div>
      </header>

      <main id="landing-main">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-wrap landing-hero-inner">
            <div className="landing-hero-copy">
              <h1 id="landing-title">Toda a sua rotina.<br /><em>Em perspectiva.</em></h1>
              <div className="landing-hero-side">
                <p>Organize tarefas, estudos e dinheiro em um painel que ajuda você a agir hoje e preparar o dia de amanhã.</p>
                <div className="landing-actions">
                  <a className="landing-btn landing-primary" href="?acesso=cadastro">Criar minha conta <ArrowRight size={17} aria-hidden="true" /></a>
                  <a className="landing-scroll" href="#rotina">Veja um dia no VYKO <ArrowDown size={16} aria-hidden="true" /></a>
                </div>
              </div>
            </div>
            <AppFrame />
          </div>
        </section>

        <section className="landing-strip" aria-label="Áreas do VYKO">
          <div className="landing-wrap">
            <ul>
              {modules.map((m) => <li key={m.name}><m.icon size={16} aria-hidden="true" />{m.name}</li>)}
            </ul>
          </div>
        </section>

        <section className="landing-journey" id="rotina" aria-labelledby="journey-title">
          <header className="landing-wrap landing-section-heading">
            <h2 id="journey-title">Um dia <em>no VYKO.</em></h2>
            <p>Da primeira tarefa à última despesa, veja como o painel acompanha a rotina.</p>
          </header>

          <div className="landing-story" ref={story}>
            <div className="landing-stage">
              <div className="landing-wrap landing-stage-grid">
                <div className="landing-chapter-stack">
                  {moments.map((moment, index) => (
                    <div className="landing-chapter" key={moment.label} data-active={index === selected} data-color={moment.color} aria-hidden={index !== selected}>
                      <span className="landing-time">{moment.time}<i aria-hidden="true" />{moment.label}</span>
                      <h3>{moment.title}</h3>
                      <p>{moment.description}</p>
                    </div>
                  ))}
                </div>
                <Panel selected={selected} />
              </div>
              <div className="landing-wrap">
                <div className="landing-rail" role="tablist" aria-label="Momentos do dia">
                  {moments.map((moment, index) => (
                    <button
                      key={moment.label}
                      type="button"
                      role="tab"
                      aria-selected={index === selected}
                      data-active={index === selected}
                      style={{ "--fill": `${clamp(progress * moments.length - index) * 100}%` } as CSSProperties}
                      onClick={() => goTo(index)}
                    >
                      <span>{moment.time}</span>
                      <b>{moment.label}</b>
                      <i aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <ol className="landing-chapters landing-wrap">
              {moments.map((moment, index) => (
                <li key={moment.label} data-color={moment.color}>
                  <div className="landing-chapter-copy">
                    <span className="landing-time">{moment.time}<i aria-hidden="true" />{moment.label}</span>
                    <h3>{moment.title}</h3>
                    <p>{moment.description}</p>
                  </div>
                  <div className="landing-mobile-panel"><Panel selected={index} /></div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="ferramentas" className="landing-tools">
          <div className="landing-wrap">
            <header className="landing-section-heading">
              <h2>O que você precisa,<br /><em>no mesmo lugar.</em></h2>
              <p>Comece pela área mais útil para você. As outras ficam à mão quando fizerem falta.</p>
            </header>
            <ul className="landing-bento">
              {modules.map((module) => (
                <li key={module.name} data-size={module.size} onPointerMove={spotlight}>
                  <div className="landing-bento-head">
                    <module.icon size={21} aria-hidden="true" />
                    <div><h3>{module.name}</h3><p>{module.text}</p></div>
                  </div>
                  <ModuleVisual name={module.name} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="landing-end" aria-labelledby="landing-start">
          <div className="landing-wrap">
            <h2 id="landing-start">Qual é o seu<br /><em>próximo passo?</em></h2>
            <p>Amanhã você abre o painel e já sabe por onde começar.</p>
            <div className="landing-actions">
              <a className="landing-btn landing-primary" href="?acesso=cadastro">Criar minha conta <ArrowRight size={17} aria-hidden="true" /></a>
              <a className="landing-login" href="?acesso=entrar">Já tenho conta</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-wrap landing-footer">
        <a className="landing-brand" href="#inicio">{logo}<span>VYKO</span></a>
        <a href="#inicio">Voltar ao início</a>
      </footer>
    </div>
  );
}