import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  Plus,
  Check,
  Flame,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
  Activity,
} from "lucide-react";

import habitService from "../../services/habitService";
import type {
  Habit,
  HabitCreate,
  HabitSummary,
} from "../../types/habit";

import "./Habits.css";

/* =========================================================
   Constantes
========================================================= */

const categories = [
  "Saúde",
  "Estudos",
  "Produtividade",
  "Pessoal",
  "Fitness",
  "Outros",
];

const suggestions: { title: string; category: string }[] = [
  { title: "Beber 2 litros de água", category: "Saúde" },
  { title: "Ler por 20 minutos", category: "Estudos" },
  { title: "Planejar o dia", category: "Produtividade" },
  { title: "Treinar", category: "Fitness" },
];

const emptySummary: HabitSummary = {
  total: 0,
  active: 0,
  completed_today: 0,
  total_completions: 0,
};

const emptyForm: HabitCreate = {
  title: "",
  description: "",
  category: "Pessoal",
};

type StatusFilter = "all" | "pending" | "done";

/* =========================================================
   Datas
========================================================= */

function keyOf(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function addDays(key: string, amount: number) {
  const date = new Date(`${key}T00:00:00`);
  date.setDate(date.getDate() + amount);
  return keyOf(date);
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

/* =========================================================
   Página
========================================================= */

function Habits({ startWithForm = false }: { startWithForm?: boolean }) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [summary, setSummary] = useState<HabitSummary>(emptySummary);
  const [completions, setCompletions] = useState<Map<string, Set<string>>>(new Map());

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(startWithForm);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [form, setForm] = useState<HabitCreate>(emptyForm);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const todayKey = keyOf(new Date());

  /* ---------- Dados ---------- */

  const loadHabits = useCallback(async () => {
    try {
      const [habitsData, summaryData] = await Promise.all([
        habitService.getHabits(true),
        habitService.getSummary(),
      ]);

      const lists = await Promise.all(
        habitsData.map((habit) => habitService.getCompletions(habit.id))
      );

      const map = new Map<string, Set<string>>();
      habitsData.forEach((habit, index) => {
        map.set(
          habit.id,
          new Set(lists[index].map((item) => item.completion_date.slice(0, 10)))
        );
      });

      setHabits(habitsData);
      setError("");
      setSummary(summaryData);
      setCompletions(map);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Não foi possível carregar os hábitos."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadHabits(), 0);
    return () => window.clearTimeout(timer);
  }, [loadHabits]);

  /* ---------- Derivados ---------- */

  const rows = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => addDays(todayKey, i - 6));

    return habits.map((habit) => {
      const done = completions.get(habit.id) ?? new Set<string>();

      let streak = 0;
      let cursor = done.has(todayKey) ? todayKey : addDays(todayKey, -1);
      while (done.has(cursor)) {
        streak += 1;
        cursor = addDays(cursor, -1);
      }

      const week = days.map((key) => ({ key, done: done.has(key), today: key === todayKey }));
      const weekDone = week.filter((day) => day.done).length;

      return {
        habit,
        doneToday: done.has(todayKey),
        streak,
        week,
        weekDone,
        rate: Math.round((weekDone / 7) * 100),
      };
    });
  }, [habits, completions, todayKey]);

  const weekLabels = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const key = addDays(todayKey, i - 6);
        return new Date(`${key}T00:00:00`)
          .toLocaleDateString("pt-BR", { weekday: "short" })
          .replace(".", "");
      }),
    [todayKey]
  );

  const doneTodayCount = rows.filter((row) => row.doneToday).length;
  const nextHabit = rows.find((row) => !row.doneToday)?.habit;
  const pendingCount = rows.length - doneTodayCount;

  const weekTotal = rows.reduce((sum, row) => sum + row.weekDone, 0);
  const weekRate = rows.length > 0 ? Math.round((weekTotal / (rows.length * 7)) * 100) : 0;

  const bestStreak = rows.reduce<(typeof rows)[number] | null>(
    (best, row) => (row.streak > (best?.streak ?? 0) ? row : best),
    null
  );

  const usedCategories = useMemo(
    () => [...new Set(habits.map((habit) => habit.category))],
    [habits]
  );

  const visibleRows = rows.filter((row) => {
    if (statusFilter === "pending" && row.doneToday) return false;
    if (statusFilter === "done" && !row.doneToday) return false;
    if (categoryFilter !== "all" && row.habit.category !== categoryFilter) return false;
    return true;
  });

  /* ---------- Ações ---------- */

  function openCreateModal(preset?: { title: string; category: string }) {
    setEditingHabit(null);
    setForm({ ...emptyForm, ...(preset ?? {}) });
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

  useEffect(() => {
    if (!modalOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setModalOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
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
      setError(err instanceof Error ? err.message : "Não foi possível salvar o hábito.");
    } finally {
      setSaving(false);
    }
  }

  async function handleComplete(habit: Habit) {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      if (completions.get(habit.id)?.has(todayKey)) {
        await habitService.undoCompletion(habit.id, todayKey);
      } else {
        await habitService.completeHabit(habit.id);
      }
      await loadHabits();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível atualizar o hábito.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(habit: Habit) {
    if (!window.confirm(`Excluir o hábito "${habit.title}"?`)) return;

    try {
      setError("");
      await habitService.deleteHabit(habit.id);
      await loadHabits();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível excluir o hábito.");
    }
  }

  /* =========================================================
     Render
  ========================================================= */

  return (
    <section className="habits-page">
      <header className="habits-header">
        <div>
          <h1>Hábitos</h1>
          <p>Pequenas ações, repetidas todos os dias.</p>
        </div>

        <button className="habit-primary-button" id="module-create" onClick={() => openCreateModal()}>
          <Plus size={16} />
          Novo hábito
        </button>
      </header>

      {error && (
        <div className="habits-error" role="alert">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Fechar aviso">
            <X size={16} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="habits-loading">
          <LoaderCircle className="habit-spinner" size={22} />
          Carregando hábitos...
        </div>
      ) : habits.length === 0 ? (
        <div className="habit-panel habits-empty">
          <div className="habits-empty-icon">
            <Activity size={24} />
          </div>
          <h3>Comece com um hábito simples</h3>
          <p>
            Escolha um hábito pequeno e fácil de repetir. A página passa a mostrar sua
            sequência e sua constância a cada dia concluído.
          </p>

          <div className="habit-suggestions">
            {suggestions.map((item) => (
              <button key={item.title} onClick={() => openCreateModal(item)}>
                {item.title}
              </button>
            ))}
          </div>

          <button className="habit-secondary-button" onClick={() => openCreateModal()}>
            <Plus size={16} />
            Criar do zero
          </button>
        </div>
      ) : (
        <>
          <section className="habit-panel habit-daily" aria-labelledby="habit-daily-title">
            <div className="habit-daily-plan">
              <h2 id="habit-daily-title">Rotina de hoje</h2>
              <strong>{doneTodayCount}<span> / {rows.length}</span></strong>
              <progress aria-label="Hábitos concluídos hoje" value={doneTodayCount} max={rows.length} />
              <p>{pendingCount ? `${plural(pendingCount, "hábito pendente", "hábitos pendentes")}` : "Todos os hábitos de hoje concluídos"}</p>
              {nextHabit && (
                <button className="habit-primary-button" disabled={saving} onClick={() => handleComplete(nextHabit)}>
                  <Check size={16} aria-hidden="true" />
                  <span>Concluir {nextHabit.title}</span>
                </button>
              )}
            </div>
            <div className="habit-week-chart">
              <h3>Últimos 7 dias</h3>
              <div className="habit-week-bars">
                {weekLabels.map((label, index) => {
                  const count = rows.filter((row) => row.week[index]?.done).length;
                  return (
                    <div key={index} className={index === 6 ? "today" : ""}>
                      <span>{count}</span>
                      <i aria-hidden="true"><b style={{ height: `${(count / rows.length) * 100}%` }} /></i>
                      <small>{index === 6 ? "Hoje" : label}</small>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="habit-panel habits-stats habits-stats-summary" aria-label="Resumo">
            <div className="habit-stat">
              <span>Constância</span>
              <strong>{weekRate}%</strong>
              <small>Registros dos últimos 7 dias</small>
            </div>

            <div className="habit-stat">
              <span>Maior sequência</span>
              <strong className="habit-streak-value">
                <Flame size={20} />
                {plural(bestStreak?.streak ?? 0, "dia", "dias")}
              </strong>
              <small>{bestStreak ? bestStreak.habit.title : "Conclua um hábito hoje para começar"}</small>
            </div>

            <div className="habit-stat">
              <span>Total de conclusões</span>
              <strong>{summary.total_completions}</strong>
              <small>Desde o primeiro registro</small>
            </div>
          </section>

          {/* ---------- Rotina ---------- */}
          <section className="habit-panel habits-content">
            <div className="habit-panel-head">
              <div>
                <h2>Meus hábitos</h2>
                <p>
                  {new Date().toLocaleDateString("pt-BR", {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                </p>
              </div>

              <div className="habit-filters">
                <div className="habit-segmented" role="group" aria-label="Filtrar por status">
                  {(
                    [
                      { value: "all", label: "Todos" },
                      { value: "pending", label: "Pendentes" },
                      { value: "done", label: "Concluídos" },
                    ] as { value: StatusFilter; label: string }[]
                  ).map((option) => (
                    <button
                      key={option.value}
                      className={statusFilter === option.value ? "active" : ""}
                      aria-pressed={statusFilter === option.value}
                      onClick={() => setStatusFilter(option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                {usedCategories.length > 1 && (
                  <select
                    aria-label="Filtrar por categoria"
                    value={categoryFilter}
                    onChange={(event) => setCategoryFilter(event.target.value)}
                  >
                    <option value="all">Todas as categorias</option>
                    {usedCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="habit-list-head" aria-hidden="true">
              <span />
              <span>Hábito</span>
              <div className="habit-week">
                {weekLabels.map((label, index) => (
                  <span key={`${label}-${index}`} className={index === 6 ? "today" : ""}>
                    {label}
                  </span>
                ))}
              </div>
              <span>Sequência</span>
              <span>7 dias</span>
              <span />
            </div>

            {visibleRows.length === 0 ? (
              <div className="habits-filter-empty">Nenhum hábito neste filtro.</div>
            ) : (
              <ul className="habits-list">
                {visibleRows.map(({ habit, doneToday, streak, week, rate }) => (
                  <li className={`habit-row ${doneToday ? "is-completed" : ""}`} key={habit.id}>
                    <button
                      className={`habit-check ${doneToday ? "checked" : ""}`}
                      onClick={() => handleComplete(habit)}
                      disabled={saving}
                      aria-pressed={doneToday}
                      aria-label={doneToday ? `Desfazer conclusão de ${habit.title}` : `Concluir ${habit.title}`}
                      title={doneToday ? "Desfazer conclusão de hoje" : "Marcar como concluído hoje"}
                    >
                      {doneToday && <Check size={16} />}
                    </button>

                    <div className="habit-info">
                      <h3>{habit.title}</h3>
                      <span className="habit-category">{habit.category}</span>
                      {habit.description && <p>{habit.description}</p>}
                    </div>

                    <div className="habit-week" role="img" aria-label={`${week.filter((d) => d.done).length} de 7 dias`}>
                      {week.map((day) => (
                        <span
                          key={day.key}
                          className={`habit-dot-cell ${day.done ? "on" : ""} ${day.today ? "today" : ""}`}
                          title={`${new Date(`${day.key}T00:00:00`).toLocaleDateString("pt-BR", {
                            weekday: "long",
                            day: "numeric",
                            month: "short",
                          })}: ${day.done ? "feito" : "não feito"}`}
                        >
                          <i />
                        </span>
                      ))}
                    </div>

                    <span className={`habit-streak ${streak > 0 ? "active" : ""}`}>
                      <Flame size={15} />
                      {streak > 0 ? plural(streak, "dia", "dias") : "—"}
                    </span>

                    <span className="habit-rate">{rate}%</span>

                    <div className="habit-actions">
                      <button onClick={() => openEditModal(habit)} aria-label={`Editar ${habit.title}`} title="Editar">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => handleDelete(habit)} aria-label={`Excluir ${habit.title}`} title="Excluir">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      {/* ---------- Modal ---------- */}
      {modalOpen && (
        <div
          className="habit-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModalOpen(false);
          }}
        >
          <div
            className="habit-modal"
            role="dialog"
            aria-modal="true"
            aria-label={editingHabit ? "Editar hábito" : "Novo hábito"}
          >
            <div className="habit-modal-header">
              <h2>{editingHabit ? "Editar hábito" : "Novo hábito"}</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Fechar">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Nome
                <input
                  autoFocus
                  maxLength={150}
                  placeholder="Ex.: Ler por 30 minutos"
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  required
                />
              </label>

              <label>
                Descrição
                <textarea
                  placeholder="Quando e como você pretende fazer isso?"
                  value={form.description || ""}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  rows={3}
                />
              </label>

              <div className="habit-field">
                <span>Categoria</span>
                <div className="habit-chips" role="group" aria-label="Categoria">
                  {categories.map((category) => (
                    <button
                      type="button"
                      key={category}
                      className={form.category === category ? "selected" : ""}
                      aria-pressed={form.category === category}
                      onClick={() => setForm({ ...form, category })}
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </div>

              <div className="habit-modal-actions">
                <button type="button" className="habit-secondary-button" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="habit-primary-button" disabled={saving}>
                  {saving ? "Salvando..." : editingHabit ? "Salvar alterações" : "Criar hábito"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default Habits;