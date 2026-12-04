import { useState, type KeyboardEvent, type ReactNode } from "react";
import { Activity, ArrowRight, CalendarDays, Check, GraduationCap, LayoutDashboard, ListTodo, Target, Wallet } from "lucide-react";
import "./Landing.css";

const moments = [
  {
    time: "08:10", label: "Planejar",
    title: "Comece pelo que precisa da sua atenção.",
    description: "Veja o que vence hoje, conclua hábitos direto no painel e escolha por onde começar amanhã.",
    note: "Prioridade de hoje", main: "Revisar a apresentação",
    progress: 33, progressLabel: "1 de 3 tarefas concluídas",
    rows: [["Enviar o trabalho", "Vence hoje"], ["Ler 10 páginas", "Hábito de hoje"], ["Separar material da aula", "Amanhã"]],
  },
  {
    time: "14:20", label: "Focar",
    title: "Dê um propósito ao seu tempo de foco.",
    description: "Escolha uma matéria, defina o que quer concluir e use o cronômetro. Suas sessões ficam no histórico.",
    note: "Revisar fundamentos de design", main: "25:00",
    progress: 88, progressLabel: "4h 25min de 5h nesta semana",
    rows: [["Design de produto", "Matéria da sessão"], ["Tempo estudado", "4h 25min"], ["Meta semanal", "5 horas"]],
  },
  {
    time: "19:45", label: "Revisar",
    title: "Entenda o mês antes de decidir o próximo gasto.",
    description: "Registre uma despesa, confira quanto ainda cabe no orçamento e descubra quais categorias mais pesam.",
    note: "Restantes no orçamento do mês", main: "R$ 840",
    progress: 66, progressLabel: "R$ 1.660 de R$ 2.500 usados",
    rows: [["Limite de gastos", "R$ 2.500"], ["Despesas registradas", "R$ 1.660"], ["Maior categoria", "Moradia"]],
  },
];

const modules = [
  { icon: LayoutDashboard, name: "Dashboard", text: "Veja as prioridades do dia em uma tela.", size: "wide" },
  { icon: CalendarDays, name: "Calendário", text: "Enxergue prazos de tarefas e metas junto ao histórico de estudo.", size: "small" },
  { icon: ListTodo, name: "Produtividade", text: "Organize tarefas por prazo, prioridade e status.", size: "third" },
  { icon: Activity, name: "Hábitos", text: "Marque o que fez hoje e acompanhe a constância da semana.", size: "third" },
  { icon: Target, name: "Metas", text: "Acompanhe seu progresso e a próxima data importante.", size: "third" },
  { icon: GraduationCap, name: "Estudos", text: "Registre sessões e acompanhe o tempo por matéria.", size: "half" },
  { icon: Wallet, name: "Finanças", text: "Veja entradas, saídas e quanto ainda cabe no orçamento.", size: "half" },
];

const benefits = [
  { title: "Saiba por onde começar", text: "O painel mostra o que vence hoje, sem você precisar procurar." },
  { title: "Registre em segundos", text: "Marque um hábito, anote um gasto ou inicie um foco direto da tela inicial." },
  { title: "Continue de onde parou", text: "Seu histórico fica guardado e o dia seguinte começa já organizado." },
];

const initialTasks = [
  { id: "t1", name: "Enviar o trabalho", tag: "Vence hoje", done: false },
  { id: "t2", name: "Ler 10 páginas", tag: "Hábito", done: true },
  { id: "t3", name: "Separar material da aula", tag: "Amanhã", done: false },
];

function Meter({ value, label }: { value: number; label: string }) {
  return (
    <div className="landing-meter" role="img" aria-label={label}>
      <span style={{ width: `${value}%` }} />
    </div>
  );
}

function Habits({ filled }: { filled: number }) {
  return (
    <div className="landing-habits" aria-hidden="true">
      {["S", "T", "Q", "Q", "S", "S", "D"].map((day, i) => (
        <span key={i} data-on={i < filled}>{i < filled ? <Check size={11} /> : day}</span>
      ))}
    </div>
  );
}

/* Painel interativo do hero: o visitante pode marcar tarefas e ver o progresso mudar */
function HeroApp() {
  const [tasks, setTasks] = useState(initialTasks);
  const done = tasks.filter((t) => t.done).length;
  const toggle = (id: string) => setTasks((list) => list.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));

  return (
    <div className="landing-app">
      <div className="landing-app-bar">
        <span><LayoutDashboard size={14} aria-hidden="true" /> Hoje</span>
        <small>Dados de exemplo</small>
      </div>
      <div className="landing-app-body">
        <section className="landing-tile landing-tile-tasks" aria-label="Tarefas de hoje">
          <header>
            <h2>Prioridades</h2>
            <small>{done} de {tasks.length} concluídas</small>
          </header>
          <Meter value={(done / tasks.length) * 100} label={`${done} de ${tasks.length} tarefas concluídas`} />
          <ul>
            {tasks.map((task) => (
              <li key={task.id}>
                <button type="button" role="checkbox" aria-checked={task.done} onClick={() => toggle(task.id)} data-done={task.done}>
                  <span className="landing-check">{task.done && <Check size={12} aria-hidden="true" />}</span>
                  <span className="landing-task-name">{task.name}</span>
                  <small>{task.tag}</small>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="landing-tile" aria-label="Estudos">
          <small>Tempo estudado</small>
          <strong>4h 25min</strong>
          <Meter value={88} label="88% da meta semanal" />
          <small>Meta semanal: 5 horas</small>
        </section>

        <section className="landing-tile" aria-label="Orçamento">
          <small>Restantes no orçamento</small>
          <strong>R$ 840</strong>
          <Meter value={66} label="66% do orçamento usado" />
          <small>Maior categoria: Moradia</small>
        </section>

        <section className="landing-tile landing-tile-habits" aria-label="Hábitos">
          <small>Hábitos da semana</small>
          <Habits filled={4} />
        </section>
      </div>
    </div>
  );
}

function MomentPanel({ index }: { index: number }) {
  const m = moments[index];
  return (
    <div className="landing-panel" key={index}>
      <div className="landing-app-bar">
        <span><LayoutDashboard size={14} aria-hidden="true" /> Painel VYKO</span>
        <small>Dados de exemplo</small>
      </div>
      <div className="landing-panel-body">
        <small>{m.note}</small>
        <strong>{m.main}</strong>
        <Meter value={m.progress} label={m.progressLabel} />
        <small>{m.progressLabel}</small>
        <ul>
          {m.rows.map(([name, value]) => (
            <li key={name}><span>{name}</span><small>{value}</small></li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function Landing({ logo }: { logo: ReactNode }) {
  const [active, setActive] = useState(0);

  const onTabKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = e.key === "ArrowDown" || e.key === "ArrowRight" ? active + 1 : active - 1;
    const index = (next + moments.length) % moments.length;
    setActive(index);
    document.getElementById(`landing-tab-${index}`)?.focus();
  };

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
            <a className="landing-login" href="?acesso=entrar">Entrar</a>
            <a className="landing-btn landing-primary" href="?acesso=cadastro">Criar conta</a>
          </div>
        </div>
      </header>

      <main id="landing-main">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-wrap">
            <div className="landing-hero-copy">
              <h1 id="landing-title">Toda a sua rotina.<br /><em>Em perspectiva.</em></h1>
              <p>Organize tarefas, estudos e dinheiro em um painel que ajuda você a agir hoje e preparar o dia de amanhã.</p>
              <div className="landing-actions">
                <a className="landing-btn landing-primary" href="?acesso=cadastro">Criar minha conta <ArrowRight size={16} aria-hidden="true" /></a>
                <a className="landing-link" href="#rotina">Veja um dia no VYKO</a>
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
            <div className="landing-tabs-layout">
              <div className="landing-tabs" role="tablist" aria-orientation="vertical" aria-label="Momentos do dia" onKeyDown={onTabKey}>
                {moments.map((m, i) => (
                  <div key={m.label} className="landing-tab" data-active={i === active}>
                    <button
                      type="button" role="tab" id={`landing-tab-${i}`}
                      aria-selected={i === active} aria-controls="landing-tabpanel"
                      tabIndex={i === active ? 0 : -1} onClick={() => setActive(i)}
                    >
                      <small>{m.time} · {m.label}</small>
                      <span>{m.title}</span>
                    </button>
                    {i === active && <p>{m.description}</p>}
                  </div>
                ))}
              </div>
              <div id="landing-tabpanel" role="tabpanel" aria-labelledby={`landing-tab-${active}`}>
                <MomentPanel index={active} />
              </div>
            </div>
          </div>
        </section>

        <section className="landing-section landing-tools" id="ferramentas" aria-labelledby="tools-title">
          <div className="landing-wrap">
            <header className="landing-heading">
              <h2 id="tools-title">O que você precisa, no mesmo lugar</h2>
              <p>Comece pela área mais útil para você. As outras ficam à mão quando fizerem falta.</p>
            </header>
            <ul className="landing-grid">
              {modules.map((m) => (
                <li key={m.name} data-size={m.size}>
                  <m.icon size={20} aria-hidden="true" />
                  <h3>{m.name}</h3>
                  <p>{m.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="landing-section" aria-labelledby="benefits-title">
          <div className="landing-wrap">
            <header className="landing-heading">
              <h2 id="benefits-title">Feito para usar todo dia</h2>
            </header>
            <ul className="landing-benefits">
              {benefits.map((b) => (
                <li key={b.title}><h3>{b.title}</h3><p>{b.text}</p></li>
              ))}
            </ul>
          </div>
        </section>

        <section className="landing-end" aria-labelledby="landing-start">
          <div className="landing-wrap">
            <h2 id="landing-start">Qual é o seu próximo passo?</h2>
            <p>Amanhã você abre o painel e já sabe por onde começar.</p>
            <div className="landing-actions">
              <a className="landing-btn landing-primary" href="?acesso=cadastro">Criar minha conta <ArrowRight size={16} aria-hidden="true" /></a>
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