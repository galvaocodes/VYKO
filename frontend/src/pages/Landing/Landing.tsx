import { useEffect, useRef, useState, type ReactNode } from "react";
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
  { icon: LayoutDashboard, name: "Dashboard", text: "Veja as prioridades do dia em uma tela." },
  { icon: CalendarDays, name: "Calendário", text: "Enxergue prazos de tarefas e metas junto ao histórico de estudo." },
  { icon: ListTodo, name: "Produtividade", text: "Organize tarefas por prazo, prioridade e status." },
  { icon: Activity, name: "Hábitos", text: "Marque o que fez hoje e acompanhe a constância da semana." },
  { icon: Target, name: "Metas", text: "Acompanhe seu progresso e a próxima data importante." },
  { icon: GraduationCap, name: "Estudos", text: "Registre sessões e acompanhe o tempo por matéria." },
  { icon: Wallet, name: "Finanças", text: "Veja entradas, saídas e quanto ainda cabe no orçamento." },
];

function Panel({ selected }: { selected: number }) {
  const moment = moments[selected];
  return (
    <div className="landing-panel" data-color={moment.color}>
      <header>
        <span><LayoutDashboard size={15} aria-hidden="true" /> Painel VYKO</span>
        <small>Dados de exemplo</small>
      </header>
      <div className="landing-panel-body" aria-live="polite">
        <div className="landing-panel-main">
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

export default function Landing({ logo }: { logo: ReactNode }) {
  const [selected, setSelected] = useState(0);
  const chapters = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = chapters.current;
    if (!list || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setSelected(Number((entry.target as HTMLElement).dataset.chapter));
      }
    }, { rootMargin: "-40% 0px -40% 0px" });
    for (const item of list.children) observer.observe(item);
    return () => observer.disconnect();
  }, []);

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
            <a className="landing-btn landing-primary" href="?acesso=cadastro">Criar conta <ArrowRight size={16} aria-hidden="true" /></a>
          </div>
        </div>
      </header>

      <main id="landing-main">
        <section className="landing-hero" aria-labelledby="landing-title">
          <div className="landing-wrap landing-hero-inner">
            <div className="landing-hero-copy">
              <h1 id="landing-title">Toda a sua rotina.<br /><em>Em perspectiva.</em></h1>
              <p>Organize tarefas, estudos e dinheiro em um painel que ajuda você a agir hoje e preparar o dia de amanhã.</p>
              <div className="landing-actions">
                <a className="landing-btn landing-primary" href="?acesso=cadastro">Criar minha conta <ArrowRight size={17} aria-hidden="true" /></a>
                <a className="landing-scroll" href="#rotina">Veja um dia no VYKO <ArrowDown size={16} aria-hidden="true" /></a>
              </div>
            </div>

            <div className="landing-hero-product" aria-label="Demonstração do painel">
              <div className="landing-orbit" aria-hidden="true" />
              <Panel selected={0} />
              <div className="landing-product-note"><Check size={17} aria-hidden="true" /> Prioridade de amanhã definida</div>
            </div>
          </div>
        </section>

        <section className="landing-wrap landing-journey" id="rotina" aria-labelledby="journey-title">
          <header className="landing-section-heading">
            <h2 id="journey-title">Um dia <em>no VYKO.</em></h2>
            <p>Da primeira tarefa à última despesa, veja como o painel acompanha a rotina.</p>
          </header>
          <div className="landing-story">
            <ol className="landing-chapters" ref={chapters}>
              {moments.map((moment, index) => (
                <li key={moment.label} data-chapter={index} data-color={moment.color}>
                  <div className="landing-chapter-copy">
                    <span>{moment.time} <span aria-hidden="true">/</span> {moment.label}</span>
                    <h3>{moment.title}</h3>
                    <p>{moment.description}</p>
                  </div>
                  <div className="landing-mobile-panel"><Panel selected={index} /></div>
                </li>
              ))}
            </ol>
            <div className="landing-sticky">
              <Panel selected={selected} />
            </div>
          </div>
        </section>

        <section id="ferramentas" className="landing-tools">
          <div className="landing-wrap">
            <header className="landing-section-heading">
              <h2>O que você precisa,<br /><em>no mesmo lugar.</em></h2>
              <p>Comece pela área mais útil para você. As outras ficam à mão quando fizerem falta.</p>
            </header>
            <ul>
              {modules.map((module) => (
                <li key={module.name}><module.icon size={21} aria-hidden="true" /><div><h3>{module.name}</h3><p>{module.text}</p></div></li>
              ))}
            </ul>
          </div>
        </section>

        <section className="landing-wrap landing-end" aria-labelledby="landing-start">
          <h2 id="landing-start">Qual é o seu<br /><em>próximo passo?</em></h2>
          <div className="landing-actions">
            <a className="landing-btn landing-primary" href="?acesso=cadastro">Criar minha conta <ArrowRight size={17} aria-hidden="true" /></a>
            <a className="landing-login" href="?acesso=entrar">Já tenho conta</a>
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
