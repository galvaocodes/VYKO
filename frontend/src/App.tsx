
import { useEffect, useState } from "react";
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
  ArrowDownLeft,
  CalendarDays,
  Clock3,
  BookOpen,
  LogOut,
  UserRound,
} from "lucide-react";

import { useAuth } from "./contexts/AuthContext";
import Login from "./pages/Login/Login";
import Profile from "./pages/Profile/Profile";
import Finance from "./pages/Finance/Finance";
import Goals from "./pages/Goals/Goals";
import Habits from "./pages/Habits/Habits";
import Productivity from "./pages/Productivity/Productivity";
import Studies from "./pages/Studies/Studies";
import Calendar from "./pages/Calendar/Calendar";
import SettingsPage from "./pages/Settings/Settings";

import { financeService } from "./services/financeService";
import habitService from "./services/habitService";
import studyService from "./services/studyService";
import taskService from "./services/taskService";
import goalService from "./services/goalService";

import type {
  FinanceSummary,
  FinanceTransaction,
} from "./types/finance";

import type { HabitSummary } from "./types/habit";
import type { StudySummary } from "./types/study";
import type { TaskSummary } from "./types/task";
import type { GoalSummary } from "./types/goal";

import "./App.css";

const navigation = [
  {
    title: "VISÃO GERAL",
    items: [
      { label: "Dashboard", icon: LayoutDashboard },
      { label: "Calendário", icon: CalendarDays },
    ],
  },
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

const emptySummary: FinanceSummary = {
  total_income: "0",
  total_expenses: "0",
  balance: "0",
};

const emptyHabitSummary: HabitSummary = {
  total: 0,
  active: 0,
  completed_today: 0,
  total_completions: 0,
};

const emptyStudySummary: StudySummary = {
  total_minutes: 0,
  total_hours: 0,
  total_sessions: 0,
  subjects_count: 0,
  today_minutes: 0,
  week_minutes: 0,
  month_minutes: 0,
};

const emptyTaskSummary: TaskSummary = {
  total: 0,
  pending: 0,
  in_progress: 0,
  completed: 0,
  overdue: 0,
};

const emptyGoalSummary: GoalSummary = {
  total: 0,
  completed: 0,
  in_progress: 0,
  pending: 0,
  cancelled: 0,
  average_progress: 0,
  overdue: 0,
};

function formatCurrency(value: string | number) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("pt-BR");
}

function formatStudyTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) {
    return `${remainingMinutes}min`;
  }

  if (remainingMinutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${remainingMinutes}min`;
}

function getCurrentMonthRange() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();

  return {
    startDate: `${year}-${month}-01`,
    endDate: `${year}-${month}-${String(lastDay).padStart(2, "0")}`,
  };
}

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  const [balanceSummary, setBalanceSummary] =
    useState<FinanceSummary>(emptySummary);

  const [monthlySummary, setMonthlySummary] =
    useState<FinanceSummary>(emptySummary);

  const [recentTransactions, setRecentTransactions] =
    useState<FinanceTransaction[]>([]);

  const [habitSummary, setHabitSummary] =
    useState<HabitSummary>(emptyHabitSummary);

  const [studySummary, setStudySummary] =
    useState<StudySummary>(emptyStudySummary);

  const [taskSummary, setTaskSummary] =
    useState<TaskSummary>(emptyTaskSummary);

  const [goalSummary, setGoalSummary] =
    useState<GoalSummary>(emptyGoalSummary);

  const [financeLoading, setFinanceLoading] = useState(false);
  const [financeError, setFinanceError] = useState("");

  const { user, isAuthenticated, isLoading, logout } = useAuth();

  useEffect(() => {
    if (!isAuthenticated || activePage !== "Dashboard") {
      return;
    }

    let cancelled = false;

    async function loadDashboardData() {
      try {
        setFinanceLoading(true);
        setFinanceError("");

        const { startDate, endDate } = getCurrentMonthRange();

        const [
          generalSummary,
          monthSummary,
          transactions,
        ] = await Promise.all([
          financeService.getSummary(),
          financeService.getSummary(startDate, endDate),
          financeService.getTransactions(),
        ]);

        if (!cancelled) {
          setBalanceSummary(generalSummary);
          setMonthlySummary(monthSummary);
          setRecentTransactions(transactions.slice(0, 5));
        }
      } catch (error) {
        if (!cancelled) {
          setFinanceError(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar os dados financeiros."
          );
        }
      } finally {
        if (!cancelled) {
          setFinanceLoading(false);
        }
      }
    }

    loadDashboardData();

    return () => {
      cancelled = true;
    };
  }, [activePage, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated || activePage !== "Dashboard") {
      return;
    }

    let cancelled = false;

    async function loadDashboardModules() {
      const [
        habits,
        studies,
        tasks,
        goals,
      ] = await Promise.allSettled([
        habitService.getSummary(),
        studyService.getSummary(),
        taskService.getSummary(),
        goalService.getSummary(),
      ]);

      if (cancelled) return;

      if (habits.status === "fulfilled") {
        setHabitSummary(habits.value);
      } else {
        console.error("Erro ao carregar hábitos:", habits.reason);
      }

      if (studies.status === "fulfilled") {
        setStudySummary(studies.value);
      } else {
        console.error("Erro ao carregar estudos:", studies.reason);
      }

      if (tasks.status === "fulfilled") {
        setTaskSummary(tasks.value);
      } else {
        console.error("Erro ao carregar tarefas:", tasks.reason);
      }

      if (goals.status === "fulfilled") {
        setGoalSummary(goals.value);
      } else {
        console.error("Erro ao carregar metas:", goals.reason);
      }
    }

    loadDashboardModules();

    return () => {
      cancelled = true;
    };
  }, [activePage, isAuthenticated]);

  if (isLoading) {
    return (
      <div className="app-loading">
        <span>VYKO</span>
        <p>Preparando seu espaço...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  const habitCompletionRate =
    habitSummary.active > 0
      ? Math.round(
          (habitSummary.completed_today / habitSummary.active) * 100
        )
      : 0;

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
                    className={`nav-item ${
                      activePage === item.label ? "active" : ""
                    }`}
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

        <div className="sidebar-bottom">
          <button
            className={`nav-item ${
              activePage === "Perfil" ? "active" : ""
            }`}
            onClick={() => setActivePage("Perfil")}
          >
            <UserRound size={19} strokeWidth={1.7} />
            <span>Perfil</span>
          </button>

          <button
            className={`nav-item settings-link ${
              activePage === "Configurações" ? "active" : ""
            }`}
            onClick={() => setActivePage("Configurações")}
          >
            <Settings size={19} strokeWidth={1.7} />
            <span>Configurações</span>
          </button>
        </div>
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

            <button
              className="icon-button notification"
              aria-label="Notificações"
            >
              <Bell size={20} />
              <i />
            </button>

            <div className="profile">
              <div className="avatar">
                {user?.name?.charAt(0).toUpperCase() || "U"}
              </div>

              <div>
                <strong>{user?.name}</strong>
                <span>Conta pessoal</span>
              </div>

              <button
                className="icon-button"
                aria-label="Sair da conta"
                title="Sair da conta"
                onClick={logout}
              >
                <LogOut size={17} />
              </button>
            </div>
          </div>
        </header>

        {activePage === "Dashboard" ? (
          <section className="dashboard">
            <div className="welcome">
              <div>
                <span className="eyebrow">
                  SEU ESPAÇO, SUA ORGANIZAÇÃO
                </span>

                <h1>
                  Bem-vinda de volta, {user?.name.split(" ")[0]}.
                </h1>

                <p>
                  Um passo de cada vez. Acompanhe o que importa para você.
                </p>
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

              <button className="period-button">
                Este mês <ChevronDown size={15} />
              </button>
            </div>

            {financeError && (
              <p role="alert" className="finance-error">
                Não foi possível atualizar os dados financeiros: {financeError}
              </p>
            )}

            <div className="overview-grid">
              <article className="overview-card">
                <div className="card-top">
                  <span>Saldo disponível</span>
                  <div className="card-icon">
                    <Wallet size={18} />
                  </div>
                </div>

                <h2>
                  {financeLoading
                    ? "Carregando..."
                    : formatCurrency(balanceSummary.balance)}
                </h2>

                <span className="card-note">
                  Resultado de todas as movimentações
                </span>

                <div className="card-footer">
                  <span>Finanças</span>
                  <ArrowUpRight size={16} />
                </div>
              </article>

              <article className="overview-card">
                <div className="card-top">
                  <span>Despesas do mês</span>
                  <div className="card-icon">
                    <ArrowDownRight size={18} />
                  </div>
                </div>

                <h2>
                  {financeLoading
                    ? "Carregando..."
                    : formatCurrency(monthlySummary.total_expenses)}
                </h2>

                <span className="card-note">
                  Despesas registradas neste mês
                </span>

                <div className="card-footer">
                  <span>Finanças</span>
                  <ArrowUpRight size={16} />
                </div>
              </article>

              <article className="overview-card">
                <div className="card-top">
                  <span>Horas de estudo</span>
                  <div className="card-icon">
                    <BookOpen size={18} />
                  </div>
                </div>

                <h2>{formatStudyTime(studySummary.month_minutes)}</h2>

                <span className="card-note">
                  {studySummary.total_sessions} sessões registradas no total
                </span>

                <div className="card-footer">
                  <span>Estudos</span>
                  <ArrowUpRight size={16} />
                </div>
              </article>

              <article className="overview-card">
                <div className="card-top">
                  <span>Hábitos concluídos</span>
                  <div className="card-icon">
                    <Activity size={18} />
                  </div>
                </div>

                <h2>{habitCompletionRate}%</h2>

                <span className="card-note">
                  {habitSummary.completed_today} de {habitSummary.active} hábitos concluídos hoje
                </span>

                <div className="card-footer">
                  <span>Hábitos</span>
                  <ArrowUpRight size={16} />
                </div>
              </article>
            </div>

            <div className="content-grid">
              <section className="panel tasks-panel">
                <div className="panel-heading">
                  <div>
                    <h3>Suas tarefas</h3>
                    <p>O que precisa da sua atenção.</p>
                  </div>

                  <button
                    className="add-button"
                    onClick={() => setActivePage("Produtividade")}
                  >
                    <Plus size={16} /> Ver tarefas
                  </button>
                </div>

                <div className="empty-state">
                  <div className="empty-icon">
                    <ListTodo size={23} />
                  </div>

                  <strong>
                    {taskSummary.pending} tarefas pendentes
                  </strong>

                  <span>
                    {taskSummary.completed} concluídas · {taskSummary.overdue} atrasadas
                  </span>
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
                  <div className="empty-icon">
                    <Target size={23} />
                  </div>

                  <strong>
                    {goalSummary.in_progress} metas em andamento
                  </strong>

                  <span>
                    Progresso médio: {Math.round(goalSummary.average_progress)}% · {goalSummary.completed} concluídas
                  </span>

                  <button
                    className="add-button"
                    onClick={() => setActivePage("Metas")}
                  >
                    Ver minhas metas
                  </button>
                </div>
              </section>
            </div>

            <section className="panel activity-panel">
              <div className="panel-heading">
                <div>
                  <h3>Atividade recente</h3>
                  <p>Suas últimas movimentações financeiras.</p>
                </div>

                <Clock3 size={19} />
              </div>

              {financeLoading ? (
                <div className="activity-empty">
                  Carregando movimentações...
                </div>
              ) : recentTransactions.length === 0 ? (
                <div className="activity-empty">
                  Nenhuma movimentação financeira registrada ainda.
                </div>
              ) : (
                <div className="recent-transactions">
                  {recentTransactions.map((transaction) => {
                    const isIncome =
                      transaction.transaction_type === "income";

                    return (
                      <div
                        className="recent-transaction"
                        key={transaction.id}
                      >
                        <div
                          className={`recent-transaction-icon ${
                            isIncome ? "recent-income" : "recent-expense"
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft size={18} />
                          ) : (
                            <ArrowUpRight size={18} />
                          )}
                        </div>

                        <div className="recent-transaction-info">
                          <strong>{transaction.description}</strong>
                          <span>
                            {transaction.category} ·{" "}
                            {formatDate(transaction.transaction_date)}
                          </span>
                        </div>

                        <strong
                          className={`recent-transaction-amount ${
                            isIncome
                              ? "recent-income-text"
                              : "recent-expense-text"
                          }`}
                        >
                          {isIncome ? "+" : "-"}
                          {formatCurrency(transaction.amount)}
                        </strong>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </section>
        ) : activePage === "Calendário" ? (
          <Calendar />
        ) : activePage === "Finanças" ? (
          <Finance />
        ) : activePage === "Estudos" ? (
          <Studies />
        ) : activePage === "Metas" ? (
          <Goals />
        ) : activePage === "Hábitos" ? (
          <Habits />
        ) : activePage === "Produtividade" ? (
          <Productivity />
        ) : activePage === "Perfil" ? (
          <Profile />
        ) : activePage === "Configurações" ? (
          <SettingsPage />
        ) : (
          <section className="module-placeholder">
            <span className="eyebrow">
              VYKO · {activePage.toUpperCase()}
            </span>

            <h1>{activePage}</h1>

            <p>
              Este espaço será desenvolvido na etapa do módulo correspondente.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
