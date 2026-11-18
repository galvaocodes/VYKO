
import { useState } from "react";
import {
  LayoutDashboard,
  Wallet,
  GraduationCap,
  Activity,
  ListTodo,
  Target,
  Settings,
  Search,
  Bell,
  ChevronDown,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  CalendarDays,
  Clock3,
  BookOpen,
} from "lucide-react";
import "./App.css";

const navigation = [
  { title: "VISÃO GERAL", items: [{ label: "Dashboard", icon: LayoutDashboard }] },
  {
    title: "GERENCIAMENTO",
    items: [
      { label: "Finanças", icon: Wallet },
      { label: "Estudos", icon: GraduationCap },
      { label: "Hábitos", icon: Activity },
      { label: "Produtividade", icon: ListTodo },
      { label: "Metas", icon: Target },
    ],
  },
];

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <h1>VYKO</h1>
          <span>PERSONAL SPACE</span>
        </div>

        <nav className="navigation">
          {navigation.map((group) => (
            <div className="nav-group" key={group.title}>
              <span className="nav-heading">{group.title}</span>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    className={`nav-item ${activePage === item.label ? "active" : ""}`}
                    key={item.label}
                    onClick={() => setActivePage(item.label)}
                  >
                    <Icon size={19} strokeWidth={1.7} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <button
          className={`nav-item settings-link ${activePage === "Configurações" ? "active" : ""}`}
          onClick={() => setActivePage("Configurações")}
        >
          <Settings size={19} strokeWidth={1.7} />
          <span>Configurações</span>
        </button>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="page-context">
            <span>ESPAÇO PESSOAL</span>
            <h2>{activePage}</h2>
          </div>

          <div className="topbar-actions">
            <button className="icon-button" aria-label="Pesquisar">
              <Search size={20} />
            </button>
            <button className="icon-button notification" aria-label="Notificações">
              <Bell size={20} />
              <i />
            </button>
            <div className="profile">
              <div className="avatar">M</div>
              <div>
                <strong>Meu perfil</strong>
                <span>Conta pessoal</span>
              </div>
              <ChevronDown size={16} />
            </div>
          </div>
        </header>

        {activePage === "Dashboard" ? (
          <section className="dashboard">
            <div className="welcome">
              <div>
                <span className="eyebrow">SEU ESPAÇO, SUA ORGANIZAÇÃO</span>
                <h1>Bem-vinda de volta.</h1>
                <p>Um passo de cada vez. Acompanhe o que importa para você.</p>
              </div>
              <div className="date-label">
                <CalendarDays size={17} />
                <span>Sua visão geral</span>
              </div>
            </div>

            <div className="section-heading">
              <div>
                <h3>Visão geral</h3>
                <p>Um resumo da sua vida em um só lugar.</p>
              </div>
                <button className="period-button">Este mês <ChevronDown size={15} /></button>
            </div>

            <div className="overview-grid">
              <article className="overview-card">
                <div className="card-top">
                  <span>Saldo disponível</span>
                  <div className="card-icon"><Wallet size={18} /></div>
                </div>
                <h2>R$ 0,00</h2>
                <span className="card-note">Seu saldo atual</span>
                <div className="card-footer"><span>Finanças</span><ArrowUpRight size={16} /></div>
              </article>

              <article className="overview-card">
                <div className="card-top">
                  <span>Despesas do mês</span>
                  <div className="card-icon"><ArrowDownRight size={18} /></div>
                </div>
                <h2>R$ 0,00</h2>
                <span className="card-note">Nenhuma despesa registrada</span>
                <div className="card-footer"><span>Finanças</span><ArrowUpRight size={16} /></div>
              </article>

              <article className="overview-card">
                <div className="card-top">
                  <span>Horas de estudo</span>
                  <div className="card-icon"><BookOpen size={18} /></div>
                </div>
                <h2>0h</h2>
                <span className="card-note">Tempo registrado neste mês</span>
                <div className="card-footer"><span>Estudos</span><ArrowUpRight size={16} /></div>
              </article>

              <article className="overview-card">
                <div className="card-top">
                  <span>Hábitos concluídos</span>
                  <div className="card-icon"><Activity size={18} /></div>
                </div>
                <h2>0%</h2>
                <span className="card-note">Acompanhe sua consistência</span>
                <div className="card-footer"><span>Hábitos</span><ArrowUpRight size={16} /></div>
              </article>
            </div>

            <div className="content-grid">
              <section className="panel tasks-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Suas tarefas</h3>
                    <p>O que precisa da sua atenção.</p>
                  </div>
                  <button className="add-button"><Plus size={16} /> Nova tarefa</button>
                </div>
                <div className="empty-state">
                  <div className="empty-icon"><ListTodo size={23} /></div>
                  <strong>Nenhuma tarefa por aqui</strong>
                  <span>Adicione suas atividades e organize seu dia.</span>
                </div>
              </section>

              <section className="panel goals-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Metas em andamento</h3>
                    <p>Pequenos passos, grandes conquistas.</p>
                  </div>
                  <Target size={19} />
                </div>
                <div className="empty-state">
                  <div className="empty-icon"><Target size={23} /></div>
                  <strong>Suas metas começam aqui</strong>
                  <span>Defina objetivos para acompanhar seu progresso.</span>
                </div>
              </section>
            </div>

            <section className="panel activity-panel">
              <div className="panel-heading">
                <div>
                  <h3>Atividade recente</h3>
                  <p>Suas últimas movimentações no VYKO.</p>
                </div>
                <Clock3 size={19} />
              </div>
              <div className="activity-empty">Suas atividades registradas aparecerão aqui.</div>
            </section>
          </section>
        ) : (
          <section className="module-placeholder">
            <span className="eyebrow">VYKO · {activePage.toUpperCase()}</span>
            <h1>{activePage}</h1>
            <p>Este espaço será desenvolvido na etapa do módulo correspondente.</p>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
