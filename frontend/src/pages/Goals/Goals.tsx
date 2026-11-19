
import { useEffect, useState, type FormEvent } from "react";
import {
  Target,
  Plus,
  Trophy,
  Clock3,
  CheckCircle2,
  CircleDashed,
  Trash2,
  Pencil,
  X,
  CalendarDays,
  LoaderCircle,
  Flag,
} from "lucide-react";

import goalService from "../../services/goalService";
import type {
  Goal,
  GoalCreate,
  GoalStatus,
  GoalSummary,
} from "../../types/goal";

import "./Goals.css";

const categories = [
  "Pessoal",
  "Carreira",
  "Estudos",
  "Saúde",
  "Financeiro",
  "Outros",
];

const statusLabels: Record<GoalStatus, string> = {
  pending: "Pendente",
  in_progress: "Em andamento",
  completed: "Concluída",
  cancelled: "Cancelada",
};

const emptySummary: GoalSummary = {
  total: 0,
  completed: 0,
  in_progress: 0,
  pending: 0,
  cancelled: 0,
  average_progress: 0,
  overdue: 0,
};

function formatDate(value: string | null) {
  if (!value) return "Sem prazo definido";

  return new Date(`${value}T00:00:00`).toLocaleDateString("pt-BR");
}

function formatError(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Não foi possível concluir a operação.";
}

export default function Goals() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [summary, setSummary] = useState<GoalSummary>(emptySummary);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  const [filter, setFilter] = useState("all");

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Pessoal",
    target_date: "",
  });

  async function loadGoals() {
    try {
      setLoading(true);
      setError("");

      const [goalsData, summaryData] = await Promise.all([
        goalService.getGoals(),
        goalService.getSummary(),
      ]);

      setGoals(goalsData);
      setSummary(summaryData);
    } catch (err) {
      setError(formatError(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadGoals();
  }, []);

  function openCreateForm() {
    setEditingGoal(null);

    setForm({
      title: "",
      description: "",
      category: "Pessoal",
      target_date: "",
    });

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
      } else {
        await goalService.createGoal(data);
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

  async function handleProgressChange(goal: Goal, progress: number) {
    try {
      setError("");

      const status: GoalStatus =
        progress === 100 ? "completed" : "in_progress";

      await goalService.updateGoal(goal.id, {
        progress,
        status,
      });

      await loadGoals();
    } catch (err) {
      setError(formatError(err));
    }
  }

  async function handleDelete(goal: Goal) {
    const confirmed = window.confirm(
      `Tem certeza que deseja excluir a meta "${goal.title}"?`
    );

    if (!confirmed) return;

    try {
      setError("");

      await goalService.deleteGoal(goal.id);

      await loadGoals();
    } catch (err) {
      setError(formatError(err));
    }
  }

  const filteredGoals = goals.filter((goal) => {
    if (filter === "all") return goal.status !== "cancelled";
    return goal.status === filter;
  });

  return (
    <main className="goals-page">
      <header className="goals-header">
        <div>
          <span className="goals-eyebrow">DESENVOLVIMENTO PESSOAL</span>
          <h1>Minhas metas</h1>
          <p>
            Transforme seus objetivos em conquistas, um passo de cada vez.
          </p>
        </div>

        <button className="goals-create-button" onClick={openCreateForm}>
          <Plus size={18} />
          Nova meta
        </button>
      </header>

      {error && (
        <div className="goals-error">
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <section className="goals-overview">
        <article className="goal-stat-card goal-stat-main">
          <div className="goal-stat-icon">
            <Target size={20} />
          </div>
          <span>Progresso geral</span>
          <strong>{summary.average_progress}%</strong>
          <div className="goal-stat-progress">
            <div style={{ width: `${summary.average_progress}%` }} />
          </div>
        </article>

        <article className="goal-stat-card">
          <div className="goal-stat-icon">
            <Flag size={20} />
          </div>
          <span>Total de metas</span>
          <strong>{summary.total}</strong>
          <small>Objetivos cadastrados</small>
        </article>

        <article className="goal-stat-card">
          <div className="goal-stat-icon">
            <Trophy size={20} />
          </div>
          <span>Concluídas</span>
          <strong>{summary.completed}</strong>
          <small>Objetivos alcançados</small>
        </article>

        <article className="goal-stat-card">
          <div className="goal-stat-icon">
            <Clock3 size={20} />
          </div>
          <span>Em andamento</span>
          <strong>{summary.in_progress}</strong>
          <small>{summary.overdue} metas atrasadas</small>
        </article>
      </section>

      <section className="goals-content">
        <div className="goals-section-header">
          <div>
            <h2>Seus objetivos</h2>
            <p>Acompanhe sua evolução e mantenha o foco.</p>
          </div>

          <span className="goals-count">
            {filteredGoals.length} metas
          </span>
        </div>

        <div className="goals-filters">
          {[
            { value: "all", label: "Todas" },
            { value: "pending", label: "Pendentes" },
            { value: "in_progress", label: "Em andamento" },
            { value: "completed", label: "Concluídas" },
          ].map((item) => (
            <button
              key={item.value}
              className={filter === item.value ? "active" : ""}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="goals-loading">
            <LoaderCircle className="goals-spinner" size={26} />
            <span>Carregando suas metas...</span>
          </div>
        ) : filteredGoals.length === 0 ? (
          <div className="goals-empty">
            <div className="goals-empty-icon">
              <Target size={30} />
            </div>

            <h3>Nenhuma meta por aqui</h3>
            <p>
              Comece definindo um objetivo e acompanhe seu progresso.
            </p>

            <button onClick={openCreateForm}>
              <Plus size={17} />
              Criar minha primeira meta
            </button>
          </div>
        ) : (
          <div className="goals-grid">
            {filteredGoals.map((goal) => (
              <article className="goal-card" key={goal.id}>
                <div className="goal-card-top">
                  <span className="goal-category">
                    {goal.category}
                  </span>

                  <div className="goal-card-actions">
                    <button
                      title="Editar meta"
                      onClick={() => openEditForm(goal)}
                    >
                      <Pencil size={15} />
                    </button>

                    <button
                      title="Excluir meta"
                      onClick={() => handleDelete(goal)}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                <h3>{goal.title}</h3>

                <p className="goal-description">
                  {goal.description || "Nenhuma descrição adicionada."}
                </p>

                <div className="goal-card-status">
                  {goal.status === "completed" ? (
                    <CheckCircle2 size={15} />
                  ) : (
                    <CircleDashed size={15} />
                  )}

                  <span>{statusLabels[goal.status]}</span>
                </div>

                <div className="goal-progress-heading">
                  <span>Progresso</span>
                  <strong>{goal.progress}%</strong>
                </div>

                <div className="goal-progress-track">
                  <div
                    className="goal-progress-fill"
                    style={{ width: `${goal.progress}%` }}
                  />
                </div>

                {goal.status !== "completed" &&
                  goal.status !== "cancelled" && (
                    <div className="goal-progress-control">
                      <label htmlFor={`progress-${goal.id}`}>
                        Atualizar progresso
                      </label>

                      <input
                        id={`progress-${goal.id}`}
                        type="range"
                        min="0"
                        max="100"
                        step="5"
                        value={goal.progress}
                        onChange={(event) =>
                          handleProgressChange(
                            goal,
                            Number(event.target.value)
                          )
                        }
                      />
                    </div>
                  )}

                <div className="goal-card-footer">
                  <CalendarDays size={15} />
                  <span>{formatDate(goal.target_date)}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {showForm && (
        <div
          className="goal-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowForm(false);
            }
          }}
        >
          <section className="goal-modal">
            <div className="goal-modal-header">
              <div>
                <span className="goals-eyebrow">SEUS OBJETIVOS</span>
                <h2>{editingGoal ? "Editar meta" : "Nova meta"}</h2>
              </div>

              <button
                onClick={() => setShowForm(false)}
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label htmlFor="goal-title">Nome da meta</label>
              <input
                id="goal-title"
                type="text"
                placeholder="Ex.: Concluir meu curso"
                maxLength={150}
                value={form.title}
                onChange={(event) =>
                  setForm({ ...form, title: event.target.value })
                }
                required
              />

              <label htmlFor="goal-description">Descrição</label>
              <textarea
                id="goal-description"
                placeholder="Descreva o que você deseja alcançar..."
                value={form.description}
                onChange={(event) =>
                  setForm({ ...form, description: event.target.value })
                }
                rows={3}
              />

              <label htmlFor="goal-category">Categoria</label>
              <select
                id="goal-category"
                value={form.category}
                onChange={(event) =>
                  setForm({ ...form, category: event.target.value })
                }
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

              <label htmlFor="goal-date">Data limite</label>
              <input
                id="goal-date"
                type="date"
                value={form.target_date}
                onChange={(event) =>
                  setForm({ ...form, target_date: event.target.value })
                }
              />

              <div className="goal-modal-actions">
                <button
                  type="button"
                  className="goal-cancel-button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="goals-create-button"
                  disabled={saving}
                >
                  {saving ? (
                    <LoaderCircle className="goals-spinner" size={17} />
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
    </main>
  );
}
