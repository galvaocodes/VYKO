import { useEffect, useId, useMemo, useState, type FormEvent } from "react";
import {
  Target,
  Plus,
  Trophy,
  Clock3,
  CheckCircle2,
  Trash2,
  Pencil,
  X,
  CalendarDays,
  LoaderCircle,
  Search,
  Check,
  Play,
  RotateCcw,
  Archive,
  AlertTriangle,
  Lightbulb,
  User,
  Briefcase,
  GraduationCap,
  HeartPulse,
  Wallet,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

import goalService from "../../services/goalService";
import type { Goal, GoalCreate, GoalStatus } from "../../types/goal";

import "./Goals.css";
import "./Goals.polish.css";

/* ---------- Constantes ---------- */

const categoryMeta: Record<string, { icon: LucideIcon; color: string }> = {
  Pessoal: { icon: User, color: "#b6a28b" },
  Carreira: { icon: Briefcase, color: "#8fa7c4" },
  Estudos: { icon: GraduationCap, color: "#a69bc9" },
  Saúde: { icon: HeartPulse, color: "#c58e7d" },
  Financeiro: { icon: Wallet, color: "#8fb08a" },
  Outros: { icon: Sparkles, color: "#d4b36a" },
};

const categories = Object.keys(categoryMeta);

const statusLabels: Record<GoalStatus, string> = {
  pending: "Pendente",
  in_progress: "Em andamento",
  completed: "Concluída",
  cancelled: "Arquivada",
};

const suggestions = [
  { title: "Criar uma reserva de emergência", category: "Financeiro" },
  { title: "Treinar 3 vezes por semana", category: "Saúde" },
  { title: "Ler 12 livros este ano", category: "Estudos" },
  { title: "Conquistar uma promoção", category: "Carreira" },
  { title: "Aprender um novo idioma", category: "Estudos" },
  { title: "Fazer uma viagem especial", category: "Pessoal" },
];

const sortOptions = [
  { value: "deadline", label: "Prazo mais próximo" },
  { value: "progress_desc", label: "Maior progresso" },
  { value: "progress_asc", label: "Menor progresso" },
  { value: "title", label: "Nome (A–Z)" },
];

const dateShortcuts = [
  { label: "Hoje", days: 0 },
  { label: "+7 dias", days: 7 },
  { label: "+30 dias", days: 30 },
  { label: "+90 dias", days: 90 },
];

const emptyForm = {
  title: "",
  description: "",
  category: "Pessoal",
  target_date: "",
};

/* ---------- Utilitários ---------- */

function addDaysISO(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${String(d.getDate()).padStart(2, "0")}`;
}

function todayISO() {
  return addDaysISO(0);
}

function daysUntil(value: string | null): number | null {
  if (!value) return null;

  const target = new Date(`${value}T00:00:00`);
  const today = new Date(`${todayISO()}T00:00:00`);

  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

function formatDate(value: string | null) {
  if (!value) return "Sem prazo definido";

  return new Date(`${value}T00:00:00`).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getDeadline(goal: Goal) {
  const isClosed = goal.status === "completed" || goal.status === "cancelled";
  const days = daysUntil(goal.target_date);

  if (isClosed || days === null) return { label: "", tone: "none" as const };
  if (days < 0) {
    const n = Math.abs(days);
    return {
      label: `Atrasada há ${n} ${n === 1 ? "dia" : "dias"}`,
      tone: "danger" as const,
    };
  }
  if (days === 0) return { label: "Vence hoje", tone: "warning" as const };
  if (days === 1) return { label: "Vence amanhã", tone: "warning" as const };
  if (days <= 7) return { label: `Faltam ${days} dias`, tone: "warning" as const };

  return { label: `Faltam ${days} dias`, tone: "neutral" as const };
}

function statusFromProgress(progress: number): GoalStatus {
  if (progress >= 100) return "completed";
  if (progress <= 0) return "pending";
  return "in_progress";
}

function formatError(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Não foi possível concluir a operação.";
}

function ProgressRing({ value }: { value: number }) {
  const gradientId = useId();
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="goals-ring" role="img" aria-label={`Progresso geral: ${value}%`}>
      <svg viewBox="0 0 108 108" aria-hidden="true">
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--bronze)" />
            <stop offset="55%" stopColor="var(--bronze-hi)" />
            <stop offset="100%" stopColor="var(--ink)" />
          </linearGradient>
        </defs>
        <circle className="goals-ring-track" cx="54" cy="54" r={radius} />
        <circle
          className="goals-ring-fill"
          style={{ stroke: `url(#${gradientId})` }}
          visibility={value > 0 ? "visible" : "hidden"}
          cx="54"
          cy="54"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="goals-ring-label"><strong>{value}%</strong><span>Progresso médio</span></div>
    </div>
  );
}

/* ---------- Página ---------- */

export default function Goals({ startWithForm = false, highlightedGoal }: { startWithForm?: boolean; highlightedGoal?: string }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const [showForm, setShowForm] = useState(startWithForm);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [goalToDelete, setGoalToDelete] = useState<Goal | null>(null);
  const [form, setForm] = useState(emptyForm);

  const [filter, setFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState("deadline");
  const [search, setSearch] = useState("");

  // valor temporário do slider enquanto a pessoa arrasta
  const [drafts, setDrafts] = useState<Record<string, number>>({});

  async function loadGoals() {
    try {
      setGoals(await goalService.getGoals());
      setError("");
    } catch (err) {
      setError(formatError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => void loadGoals(), 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!loading && highlightedGoal) document.getElementById(`goal-item-${highlightedGoal}`)?.focus();
  }, [highlightedGoal, loading]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || saving) return;
      setShowForm(false);
      setGoalToDelete(null);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saving]);

  /* ----- Dados derivados ----- */

  const summary = useMemo(() => {
    const active = goals.filter((g) => g.status !== "cancelled");
    const completed = active.filter((g) => g.status === "completed").length;
    const inProgress = active.filter((g) => g.status === "in_progress").length;
    const overdue = active.filter((g) => getDeadline(g).tone === "danger").length;
    const average = active.length
      ? Math.round(active.reduce((sum, g) => sum + g.progress, 0) / active.length)
      : 0;

    return { total: active.length, completed, inProgress, overdue, average };
  }, [goals]);

  const counts = useMemo(
    () => ({
      all: goals.filter((g) => g.status !== "cancelled").length,
      pending: goals.filter((g) => g.status === "pending").length,
      in_progress: goals.filter((g) => g.status === "in_progress").length,
      completed: goals.filter((g) => g.status === "completed").length,
      cancelled: goals.filter((g) => g.status === "cancelled").length,
    }),
    [goals]
  );

  const upcoming = useMemo(
    () =>
      goals
        .filter(
          (g) =>
            g.target_date && g.status !== "completed" && g.status !== "cancelled"
        )
        .sort((a, b) => (a.target_date! < b.target_date! ? -1 : 1))
        .slice(0, 3),
    [goals]
  );

  const visibleGoals = useMemo(() => {
    const term = search.trim().toLowerCase();

    const list = goals.filter((goal) => {
      if (filter === "all" ? goal.status === "cancelled" : goal.status !== filter)
        return false;
      if (categoryFilter !== "all" && goal.category !== categoryFilter) return false;
      if (!term) return true;

      return (
        goal.title.toLowerCase().includes(term) ||
        (goal.description || "").toLowerCase().includes(term)
      );
    });

    return list.sort((a, b) => {
      if (sortBy === "progress_desc") return b.progress - a.progress;
      if (sortBy === "progress_asc") return a.progress - b.progress;
      if (sortBy === "title") return a.title.localeCompare(b.title, "pt-BR");

      // prazo: concluídas por último, sem prazo depois das com prazo
      const doneA = a.status === "completed" ? 1 : 0;
      const doneB = b.status === "completed" ? 1 : 0;
      if (doneA !== doneB) return doneA - doneB;
      if (!a.target_date && !b.target_date) return 0;
      if (!a.target_date) return 1;
      if (!b.target_date) return -1;
      return a.target_date < b.target_date ? -1 : 1;
    });
  }, [goals, filter, categoryFilter, search, sortBy]);

  /* ----- Ações ----- */

  function openCreateForm() {
    setEditingGoal(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEditForm(goal: Goal) {
    setEditingGoal(goal);
    setForm({
      title: goal.title,
      description: goal.description || "",
      category: goal.category,
      target_date: goal.target_date || "",
    });
    setShowForm(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.title.trim()) return;

    try {
      setSaving(true);
      setError("");

      const data: GoalCreate = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        category: form.category,
        target_date: form.target_date || null,
      };

      if (editingGoal) {
        await goalService.updateGoal(editingGoal.id, data);
        setToast("Meta atualizada");
      } else {
        await goalService.createGoal(data);
        setToast("Meta criada");
      }

      setShowForm(false);
      setEditingGoal(null);
      await loadGoals();
    } catch (err) {
      setError(formatError(err));
    } finally {
      setSaving(false);
    }
  }

  // atualiza a tela na hora e confirma no servidor em seguida
  async function patchGoal(
    goal: Goal,
    patch: { progress?: number; status?: GoalStatus },
    message?: string
  ) {
    setGoals((prev) =>
      prev.map((item) => (item.id === goal.id ? { ...item, ...patch } : item))
    );

    try {
      setError("");
      await goalService.updateGoal(goal.id, patch);
      if (message) setToast(message);
    } catch (err) {
      setError(formatError(err));
      loadGoals();
    }
  }

  function setProgress(goal: Goal, value: number) {
    const progress = Math.min(100, Math.max(0, value));

    setDrafts((prev) => {
      const next = { ...prev };
      delete next[String(goal.id)];
      return next;
    });

    patchGoal(
      goal,
      { progress, status: statusFromProgress(progress) },
      progress === 100 ? "Meta concluída. Parabéns!" : undefined
    );
  }

  async function confirmDelete() {
    if (!goalToDelete) return;

    try {
      setSaving(true);
      setError("");
      await goalService.deleteGoal(goalToDelete.id);
      setGoalToDelete(null);
      setToast("Meta excluída");
      await loadGoals();
    } catch (err) {
      setError(formatError(err));
    } finally {
      setSaving(false);
    }
  }

  /* ----- Render ----- */

  const tabs = [
    { value: "all", label: "Ativas", count: counts.all },
    { value: "pending", label: "Pendentes", count: counts.pending },
    { value: "in_progress", label: "Em andamento", count: counts.in_progress },
    { value: "completed", label: "Concluídas", count: counts.completed },
    { value: "cancelled", label: "Arquivadas", count: counts.cancelled },
  ];

  const insight =
    summary.overdue > 0
      ? `${summary.overdue} ${summary.overdue === 1 ? "meta está atrasada" : "metas estão atrasadas"}. Que tal ajustar o prazo ou dar o próximo passo hoje?`
      : summary.total === 0
        ? "Defina sua primeira meta e transforme um desejo em um plano."
        : summary.completed === summary.total
          ? "Todas as suas metas foram concluídas. Hora de sonhar mais alto."
          : "Você está no caminho certo. Pequenos avanços diários somam muito.";

  return (
    <main className="goals-page">
      <header className="goals-header">
        <div>
          <h1>Minhas metas</h1>
          <p>Defina o que importa, acompanhe o avanço e celebre cada conquista.</p>
        </div>

        <button type="button" className="goals-create-button" id="module-create" onClick={openCreateForm}>
          <Plus size={18} />
          Nova meta
        </button>
      </header>

      {error && (
        <div className="goals-error" role="alert">
          <span>{error}</span>
          <button type="button" aria-label="Fechar aviso" onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* PAINEL GERAL */}
      <section className="goals-dashboard">
        <article className="goals-panel goals-panel-main">
          <header className="goals-panel-text">
            <h2>Progresso geral</h2>
            <p>Média do avanço das suas metas, incluindo as concluídas.</p>
          </header>

          <ProgressRing value={summary.average} />
          <p className="goals-overview-note">{insight}</p>

            <ul className="goals-mini-stats">
              <li>
                <Trophy size={15} />
                <span>Concluídas</span>
                <strong>{summary.completed}</strong>
              </li>
              <li>
                <Clock3 size={15} />
                <span>Em andamento</span>
                <strong>{summary.inProgress}</strong>
              </li>
              <li className={summary.overdue > 0 ? "is-danger" : ""}>
                <AlertTriangle size={15} />
                <span>Atrasadas</span>
                <strong>{summary.overdue}</strong>
              </li>
            </ul>
        </article>

        <article className="goals-panel goals-deadlines">
          <h2>Próximos prazos</h2>

          {upcoming.length === 0 ? (
            <p className="goals-panel-empty">
              Adicione uma data limite às suas metas para vê-las aqui.
            </p>
          ) : (
            <ul className="goals-upcoming">
              {upcoming.map((goal) => {
                const deadline = getDeadline(goal);
                return (
                  <li key={goal.id}>
                    <button type="button" onClick={() => openEditForm(goal)} aria-label={`Editar meta ${goal.title}`}>
                      <div>
                        <strong>{goal.title}</strong>
                        <span>{formatDate(goal.target_date)}</span>
                      </div>
                      <em className={`goal-chip tone-${deadline.tone}`}>{deadline.label}</em>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </section>

      {/* LISTA */}
      <section className="goals-content">
        <div className="goals-toolbar">
          <label className="goals-search">
            <Search size={16} />
            <input
              type="search"
              placeholder="Buscar metas"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Buscar metas"
            />
          </label>

          <select
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filtrar por categoria"
          >
            <option value="all">Todas as categorias</option>
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
            aria-label="Ordenar metas"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="goals-filters" role="tablist">
          {tabs.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={filter === item.value}
              className={filter === item.value ? "active" : ""}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
              <span>{item.count}</span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="goals-loading">
            <LoaderCircle className="goals-spinner" size={26} />
            <span>Carregando suas metas...</span>
          </div>
        ) : visibleGoals.length === 0 ? (
          <div className="goals-empty">
            <div className="goals-empty-icon">
              <Target size={30} />
            </div>

            {goals.length === 0 ? (
              <>
                <h3>Você ainda não tem metas</h3>
                <p>Comece com uma ideia pronta ou crie a sua do zero.</p>
                <div className="goals-suggestions">
                  {suggestions.slice(0, 4).map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => {
                        setEditingGoal(null);
                        setForm({ ...emptyForm, ...item });
                        setShowForm(true);
                      }}
                    >
                      {item.title}
                    </button>
                  ))}
                </div>
                <button type="button" className="goals-empty-cta" onClick={openCreateForm}>
                  <Plus size={17} />
                  Criar minha primeira meta
                </button>
              </>
            ) : (
              <>
                <h3>Nenhuma meta encontrada</h3>
                <p>Tente mudar os filtros ou a busca.</p>
                <button
                  type="button"
                  className="goals-empty-cta"
                  onClick={() => {
                    setSearch("");
                    setCategoryFilter("all");
                    setFilter("all");
                  }}
                >
                  Limpar filtros
                </button>
              </>
            )}
          </div>
        ) : (
          <div className="goals-grid">
            {visibleGoals.map((goal) => {
              const meta = categoryMeta[goal.category] ?? categoryMeta.Outros;
              const Icon = meta.icon;
              const deadline = getDeadline(goal);
              const isOpen = goal.status !== "completed" && goal.status !== "cancelled";
              const shown = drafts[String(goal.id)] ?? goal.progress;

              // confirma o valor arrastado; ignora se não houve alteração
              const commitDraft = () => {
                if (drafts[String(goal.id)] !== undefined) setProgress(goal, shown);
              };

              return (
                <article
                  id={`goal-item-${goal.id}`}
                  tabIndex={-1}
                  className={`goal-card status-${goal.status}${deadline.tone === "danger" ? " is-overdue" : ""}`}
                  key={goal.id}
                  style={{ ["--goal-color" as string]: meta.color }}
                >
                  <div className="goal-card-top">
                    <span className="goal-category">
                      <Icon size={14} />
                      {goal.category}
                    </span>

                    <div className="goal-card-actions">
                      <button
                        type="button"
                        title="Editar meta"
                        aria-label={`Editar ${goal.title}`}
                        onClick={() => openEditForm(goal)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        title="Excluir meta"
                        aria-label={`Excluir ${goal.title}`}
                        onClick={() => setGoalToDelete(goal)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <h3>{goal.title}</h3>

                  <p className="goal-description">
                    {goal.description || "Nenhuma descrição adicionada."}
                  </p>

                  <div className="goal-progress-heading">
                    <span className="goal-status-label">
                      {goal.status === "completed" && <CheckCircle2 size={14} />}
                      {statusLabels[goal.status]}
                    </span>
                    <strong>{shown}%</strong>
                  </div>

                  <div className="goal-progress-track">
                    <div className="goal-progress-fill" style={{ width: `${shown}%` }} />
                  </div>

                  {isOpen && (
                    <div className="goal-progress-control">
                      <label className="goal-progress-caption" htmlFor={`goal-progress-${goal.id}`}>Atualizar progresso</label>
                      <input
                        id={`goal-progress-${goal.id}`}
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={shown}
                        aria-label={`Progresso de ${goal.title}`}
                        onChange={(event) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [String(goal.id)]: Number(event.target.value),
                          }))
                        }
                        onPointerUp={commitDraft}
                        onKeyUp={commitDraft}
                        onBlur={commitDraft}
                      />

                      <div className="goal-quick-actions">
                        <button
                          type="button"
                          onClick={() => setProgress(goal, goal.progress + 10)}
                        >
                          Avançar 10 pontos
                        </button>
                        {goal.status === "pending" && (
                          <button
                            type="button"
                            onClick={() =>
                              patchGoal(goal, { status: "in_progress" }, "Meta iniciada")
                            }
                          >
                            <Play size={13} />
                            Iniciar
                          </button>
                        )}
                        <button type="button" onClick={() => setProgress(goal, 100)}>
                          <Check size={13} />
                          Concluir
                        </button>
                      </div>
                    </div>
                  )}

                  {goal.status === "completed" && (
                    <div className="goal-quick-actions">
                      <button
                        type="button"
                        onClick={() =>
                          patchGoal(goal, { progress: 90, status: "in_progress" }, "Meta reaberta")
                        }
                      >
                        <RotateCcw size={13} />
                        Reabrir
                      </button>
                    </div>
                  )}

                  {goal.status === "cancelled" && (
                    <div className="goal-quick-actions">
                      <button
                        type="button"
                        onClick={() =>
                          patchGoal(
                            goal,
                            { status: statusFromProgress(goal.progress) },
                            "Meta restaurada"
                          )
                        }
                      >
                        <RotateCcw size={13} />
                        Restaurar
                      </button>
                    </div>
                  )}

                  <div className="goal-card-footer">
                    <span className="goal-date">
                      <CalendarDays size={14} />
                      {formatDate(goal.target_date)}
                    </span>

                    {deadline.label && (
                      <em className={`goal-chip tone-${deadline.tone}`}>{deadline.label}</em>
                    )}

                    {isOpen && (
                      <button
                        type="button"
                        className="goal-archive"
                        title="Arquivar meta"
                        aria-label={`Arquivar ${goal.title}`}
                        onClick={() => patchGoal(goal, { status: "cancelled" }, "Meta arquivada")}
                      >
                        <Archive size={14} />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* MODAL: CRIAR / EDITAR */}
      {showForm && (
        <div
          className="goal-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setShowForm(false);
          }}
        >
          <section className="goal-modal" role="dialog" aria-modal="true" aria-labelledby="goal-modal-title">
            <div className="goal-modal-header">
              <h2 id="goal-modal-title">{editingGoal ? "Editar meta" : "Nova meta"}</h2>

              <button
                type="button"
                aria-label="Fechar"
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            {!editingGoal && (
              <div className="goal-suggest">
                <span>Ideias para começar</span>
                <div className="goals-suggestions">
                  {suggestions.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => setForm({ ...form, ...item })}
                    >
                      {item.title}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <label htmlFor="goal-title">O que você quer alcançar?</label>
              <input
                id="goal-title"
                type="text"
                placeholder="Ex.: Concluir meu curso de inglês"
                maxLength={150}
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                autoFocus
                required
              />

              <label htmlFor="goal-description">Por que isso é importante?</label>
              <textarea
                id="goal-description"
                placeholder="Descreva o resultado esperado e o que muda na sua vida."
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                rows={3}
              />

              <div className="goal-form-row">
                <div>
                  <label htmlFor="goal-category">Categoria</label>
                  <select
                    id="goal-category"
                    value={form.category}
                    onChange={(event) => setForm({ ...form, category: event.target.value })}
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="goal-date">Data limite</label>
                  <input
                    id="goal-date"
                    type="date"
                    min={editingGoal ? undefined : todayISO()}
                    value={form.target_date}
                    onChange={(event) => setForm({ ...form, target_date: event.target.value })}
                  />
                </div>
              </div>

              <div className="goal-date-shortcuts">
                {dateShortcuts.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => setForm({ ...form, target_date: addDaysISO(item.days) })}
                  >
                    {item.label}
                  </button>
                ))}
                <button type="button" onClick={() => setForm({ ...form, target_date: "" })}>
                  Sem prazo
                </button>
              </div>

              <p className="goal-tip">
                <Lightbulb size={14} />
                Metas com resultado claro e data limite têm mais chance de sair do papel.
              </p>

              <div className="goal-modal-actions">
                <button
                  type="button"
                  className="goal-cancel-button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancelar
                </button>

                <button type="submit" className="goals-create-button" disabled={saving}>
                  {saving ? (
                    <LoaderCircle className="goals-spinner" size={17} />
                  ) : editingGoal ? (
                    <Check size={17} />
                  ) : (
                    <Plus size={17} />
                  )}
                  {editingGoal ? "Salvar alterações" : "Criar meta"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* MODAL: CONFIRMAR EXCLUSÃO */}
      {goalToDelete && (
        <div
          className="goal-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setGoalToDelete(null);
          }}
        >
          <section className="goal-modal goal-modal-small" role="alertdialog" aria-modal="true">
            <h2>Excluir meta?</h2>
            <p className="goal-confirm-text">
              “{goalToDelete.title}” será removida de forma permanente. Se quiser apenas
              tirá-la da lista, use Arquivar.
            </p>

            <div className="goal-modal-actions">
              <button
                type="button"
                className="goal-cancel-button"
                onClick={() => setGoalToDelete(null)}
                disabled={saving}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="goals-create-button goals-danger-button"
                onClick={confirmDelete}
                disabled={saving}
              >
                {saving ? <LoaderCircle className="goals-spinner" size={17} /> : <Trash2 size={16} />}
                Excluir meta
              </button>
            </div>
          </section>
        </div>
      )}

      {toast && (
        <div className="goals-toast" role="status">
          <Check size={15} />
          {toast}
        </div>
      )}
    </main>
  );
}