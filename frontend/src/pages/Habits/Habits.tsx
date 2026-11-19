
import { useEffect, useState } from "react";
import {
  Plus,
  Check,
  Flame,
  Target,
  Activity,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  LoaderCircle,
} from "lucide-react";

import habitService from "../../services/habitService";
import type {
  Habit,
  HabitCreate,
  HabitSummary,
} from "../../types/habit";

import "./Habits.css";

const categories = [
  "Saúde",
  "Estudos",
  "Produtividade",
  "Pessoal",
  "Fitness",
  "Outros",
];

const emptySummary: HabitSummary = {
  total: 0,
  active: 0,
  completed_today: 0,
  total_completions: 0,
};

function getToday() {
  return new Date().toLocaleDateString("en-CA");
}

function Habits() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [summary, setSummary] = useState<HabitSummary>(emptySummary);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const [form, setForm] = useState<HabitCreate>({
    title: "",
    description: "",
    category: "Pessoal",
  });

  async function loadHabits() {
    try {
      setLoading(true);
      setError("");

      const [habitsData, summaryData] = await Promise.all([
        habitService.getHabits(true),
        habitService.getSummary(),
      ]);

      setHabits(habitsData);
      setSummary(summaryData);

      const completions = await Promise.all(
        habitsData.map((habit) =>
          habitService.getCompletions(habit.id)
        )
      );

      setCompletedIds(
        habitsData
          .filter((_, index) =>
            completions[index].some(
              (item) => item.completion_date === getToday()
            )
          )
          .map((habit) => habit.id)
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os hábitos."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadHabits();
  }, []);

  function openCreateModal() {
    setEditingHabit(null);
    setForm({
      title: "",
      description: "",
      category: "Pessoal",
    });
    setModalOpen(true);
  }

  function openEditModal(habit: Habit) {
    setEditingHabit(habit);
    setForm({
      title: habit.title,
      description: habit.description || "",
      category: habit.category,
    });
    setModalOpen(true);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (!form.title.trim()) return;

    try {
      setSaving(true);
      setError("");

      if (editingHabit) {
        await habitService.updateHabit(editingHabit.id, form);
      } else {
        await habitService.createHabit(form);
      }

      setModalOpen(false);
      await loadHabits();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar o hábito."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleComplete(habit: Habit) {
    try {
      setError("");

      if (completedIds.includes(habit.id)) return;

      await habitService.completeHabit(habit.id);
      await loadHabits();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível concluir o hábito."
      );
    }
  }

  async function handleDelete(habit: Habit) {
    if (!window.confirm(`Excluir o hábito "${habit.title}"?`)) return;

    try {
      setError("");
      await habitService.deleteHabit(habit.id);
      await loadHabits();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir o hábito."
      );
    }
  }

  const completionRate =
    summary.active > 0
      ? Math.round((summary.completed_today / summary.active) * 100)
      : 0;

  return (
    <main className="habits-page">
      <header className="habits-header">
        <div>
          <span className="habits-eyebrow">VYKO · BEM-ESTAR</span>
          <h1>Hábitos</h1>
          <p>Pequenas ações. Grandes transformações.</p>
        </div>

        <button className="habit-primary-button" onClick={openCreateModal}>
          <Plus size={17} />
          Novo hábito
        </button>
      </header>

      {error && <div className="habits-error">{error}</div>}

      <section className="habits-overview">
        <article className="habit-stat-card">
          <div className="habit-stat-icon"><Target size={19} /></div>
          <span>Hábitos ativos</span>
          <strong>{summary.active}</strong>
          <small>Em acompanhamento</small>
        </article>

        <article className="habit-stat-card">
          <div className="habit-stat-icon"><Check size={19} /></div>
          <span>Concluídos hoje</span>
          <strong>{summary.completed_today}</strong>
          <small>De {summary.active} hábitos ativos</small>
        </article>

        <article className="habit-stat-card">
          <div className="habit-stat-icon"><Activity size={19} /></div>
          <span>Consistência diária</span>
          <strong>{completionRate}%</strong>
          <small>Conclusões de hoje</small>
        </article>

        <article className="habit-stat-card">
          <div className="habit-stat-icon"><Flame size={19} /></div>
          <span>Total de conclusões</span>
          <strong>{summary.total_completions}</strong>
          <small>Registros acumulados</small>
        </article>
      </section>

      <section className="habits-content">
        <div className="habits-section-heading">
          <div>
            <h2>Sua rotina</h2>
            <p>Acompanhe suas atividades de hoje.</p>
          </div>
          <span className="habits-date">
            <CalendarDays size={15} />
            {new Date().toLocaleDateString("pt-BR", {
              day: "2-digit",
              month: "long",
            })}
          </span>
        </div>

        {loading ? (
          <div className="habits-loading">
            <LoaderCircle className="habit-spinner" size={24} />
            Carregando hábitos...
          </div>
        ) : habits.length === 0 ? (
          <div className="habits-empty">
            <div className="habits-empty-icon"><Activity size={27} /></div>
            <h3>Comece construindo sua rotina</h3>
            <p>Adicione seu primeiro hábito e acompanhe sua evolução diariamente.</p>
            <button className="habit-primary-button" onClick={openCreateModal}>
              <Plus size={16} />
              Criar primeiro hábito
            </button>
          </div>
        ) : (
          <div className="habits-list">
            {habits.map((habit) => {
              const completed = completedIds.includes(habit.id);

              return (
                <article className={`habit-card ${completed ? "is-completed" : ""}`} key={habit.id}>
                  <button
                    className={`habit-check ${completed ? "checked" : ""}`}
                    onClick={() => handleComplete(habit)}
                    disabled={completed}
                    title={completed ? "Concluído hoje" : "Concluir hábito"}
                  >
                    {completed && <Check size={17} />}
                  </button>

                  <div className="habit-card-info">
                    <div className="habit-card-title">
                      <h3>{habit.title}</h3>
                      {completed && <span className="habit-completed-label">Concluído</span>}
                    </div>
                    {habit.description && <p>{habit.description}</p>}
                    <span className="habit-category">{habit.category}</span>
                  </div>

                  <div className="habit-card-actions">
                    <button onClick={() => openEditModal(habit)} title="Editar">
                      <Pencil size={16} />
                    </button>
                    <button onClick={() => handleDelete(habit)} title="Excluir">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {modalOpen && (
        <div className="habit-modal-overlay" onMouseDown={() => setModalOpen(false)}>
          <div className="habit-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="habit-modal-header">
              <div>
                <span className="habits-eyebrow">VYKO · ROTINA</span>
                <h2>{editingHabit ? "Editar hábito" : "Novo hábito"}</h2>
              </div>
              <button onClick={() => setModalOpen(false)}><X size={19} /></button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Nome do hábito
                <input
                  autoFocus
                  maxLength={150}
                  placeholder="Ex.: Ler por 30 minutos"
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  required
                />
              </label>

              <label>
                Descrição
                <textarea
                  placeholder="Descreva seu objetivo..."
                  value={form.description || ""}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                  rows={3}
                />
              </label>

              <label>
                Categoria
                <select
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.target.value })
                  }
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>{category}</option>
                  ))}
                </select>
              </label>

              <div className="habit-modal-actions">
                <button
                  type="button"
                  className="habit-secondary-button"
                  onClick={() => setModalOpen(false)}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="habit-primary-button"
                  disabled={saving}
                >
                  {saving ? "Salvando..." : editingHabit ? "Salvar alterações" : "Criar hábito"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default Habits;
