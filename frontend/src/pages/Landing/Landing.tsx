import { useId, useState, type ReactNode } from "react";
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
  return <div className="landing-meter" role="img" aria-label={label}><span style={{ width: `${value}%` }} /></div>;
}

function SpendChart() {
  const uid = useId().replace(/:/g, "");
  const data = [0, 380, 700, 1100, 1660];
  const pts = data.map((v, i) => [(i / (data.length - 1)) * 480, 136 - (v / 2500) * 126] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y.toFixed(1)}`).join(" ");
  return (
    <div className="landing-chart">
      <svg viewBox="0 0 480 140" preserveAspectRatio="none" role="img" aria-label="Gastos acumulados no mês em relação ao limite de R$ 2.500">
        <defs>
          <linearGradient id={uid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#efd1a6" stopOpacity=".3" />
            <stop offset="1" stopColor="#efd1a6" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[10, 41, 73, 104, 136].map((y) => <line key={y} x1="0" x2="480" y1={y} y2={y} stroke="#fff0d61a" vectorEffect="non-scaling-stroke" />)}
        <line x1="0" x2="480" y1="10" y2="10" stroke="#bce8cd" strokeDasharray="4 4" strokeOpacity=".7" vectorEffect="non-scaling-stroke" />
        <path d={`${line} L480 140 L0 140 Z`} fill={`url(#${uid})`} />
        <path d={line} fill="none" stroke="#efd1a6" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="landing-chart-axis"><span>Dia 1</span><span>Dia 8</span><span>Dia 15</span><span>Dia 22</span><span>Hoje</span></div>
    </div>
  );
}

function HeroApp() {
  const [tasks, setTasks] = useState(initialTasks);
  const done = tasks.filter((t) => t.done).length;
  const toggle = (id: string) => setTasks((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));

  const kpis = [
    { label: "Tarefas de hoje", value: `${done} de ${tasks.length}`, note: "concluídas", points: [2, 3, 3, 5, 4, 6, 7], tone: "bronze" },
    { label: "Foco na semana", value: "4h 25min", note: "meta de 5 horas", points: [1, 3, 2, 5, 6, 6, 8], tone: "bronze" },
    { label: "Hábitos", value: "4 de 7", note: "dias nesta semana", points: [3, 2, 4, 4, 5, 5, 6], tone: "bronze" },
    { label: "Orçamento", value: "R$ 840", note: "restantes no mês", points: [9, 8, 7, 7, 5, 4, 3], tone: "green" },
  ];

  return (
    <div className="landing-window">
      <div className="landing-chrome" aria-hidden="true"><i /><i /><i /></div>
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
            <small className="landing-chip">Dados de exemplo</small>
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

function Feature({ icon: Icon, label, title, text, points, reverse, children }: {
  icon: LucideIcon; label: string; title: string; text: string; points: string[]; reverse?: boolean; children: ReactNode;
}) {
  return (
    <div className="landing-feature" data-reverse={reverse ? "true" : "false"}>
      <div className="landing-feature-copy">
        <span className="landing-feature-label"><Icon size={16} aria-hidden="true" />{label}</span>
        <h3>{title}</h3>
        <p>{text}</p>
        <ul>{points.map((p) => <li key={p}><Check size={14} aria-hidden="true" />{p}</li>)}</ul>
      </div>
      <div className="landing-feature-visual">{children}</div>
    </div>
  );
}

export default function Landing({ logo }: { logo: ReactNode }) {
  return (
    <div className="vyko-landing" id="inicio">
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
              <h1 id="landing-title">Toda a sua rotina.<br /><span>Em perspectiva.</span></h1>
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
                <div className="landing-ui">
                  <header><h4>Prioridade de hoje</h4><small>Revisar a apresentação</small></header>
                  <ul className="landing-rows">
                    {initialTasks.map((t) => (
                      <li key={t.id}><span className="landing-check" data-on={t.done}>{t.done && <Check size={11} aria-hidden="true" />}</span><span>{t.name}</span><em data-level={t.level}>{t.level}</em><small>{t.tag}</small></li>
                    ))}
                  </ul>
                  <div className="landing-week" aria-label="Hábitos: 4 de 7 dias">
                    {["S", "T", "Q", "Q", "S", "S", "D"].map((d, i) => <span key={i} data-on={i < 4}>{i < 4 ? <Check size={11} aria-hidden="true" /> : d}</span>)}
                  </div>
                </div>
              </Feature>

              <Feature
                reverse icon={GraduationCap} label="Focar"
                title="Dê um propósito ao seu tempo de foco."
                text="Escolha uma matéria, defina o que quer concluir e use o cronômetro. Suas sessões ficam no histórico."
                points={["Matéria e objetivo definidos antes de começar", "Cronômetro com sessões salvas", "Meta semanal de horas de estudo"]}
              >
                <div className="landing-ui landing-focus">
                  <div className="landing-ring-wrap">
                    <svg viewBox="0 0 120 120" aria-hidden="true">
                      <circle cx="60" cy="60" r="52" fill="none" stroke="#fff0d61f" strokeWidth="6" />
                      <circle cx="60" cy="60" r="52" fill="none" stroke="#efd1a6" strokeWidth="6" strokeLinecap="round" strokeDasharray="326.7" strokeDashoffset="124" transform="rotate(-90 60 60)" />
                    </svg>
                    <div><strong>25:00</strong><small>Sessão de foco</small></div>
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
              </Feature>

              <Feature
                icon={Wallet} label="Revisar"
                title="Entenda o mês antes de decidir o próximo gasto."
                text="Registre uma despesa, confira quanto ainda cabe no orçamento e descubra quais categorias mais pesam."
                points={["Entradas, saídas e limite do mês", "Quanto ainda cabe no orçamento", "Categorias que mais pesam"]}
              >
                <div className="landing-ui">
                  <header><h4>Restantes no orçamento</h4><small>Limite R$ 2.500</small></header>
                  <p className="landing-big">R$ 840</p>
                  <Meter value={66} label="R$ 1.660 de R$ 2.500 usados" />
                  <ul className="landing-cats">
                    {[["Moradia", 880, 100], ["Alimentação", 410, 47], ["Transporte", 220, 25], ["Lazer", 150, 17]].map(([n, v, w]) => (
                      <li key={String(n)}><span>{n}</span><i><b style={{ width: `${w}%` }} /></i><small>R$ {v}</small></li>
                    ))}
                  </ul>
                </div>
              </Feature>
            </div>
          </div>
        </section>

        <section className="landing-section landing-tools" id="ferramentas" aria-labelledby="tools-title">
          <div className="landing-wrap">
            <header className="landing-heading">
              <h2 id="tools-title">O que você precisa, no mesmo lugar</h2>
              <p>Comece pela área mais útil para você. As outras ficam à mão quando fizerem falta.</p>
            </header>
            <ul className="landing-cells">
              {modules.map((m) => (
                <li key={m.name}><m.icon size={18} aria-hidden="true" /><h3>{m.name}</h3><p>{m.text}</p></li>
              ))}
              <li className="landing-cell-cta">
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