import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
  Circle,
  CheckCircle2,
  Ban,
  Play,
  Pause,
  ListTodo,
} from "lucide-react";

import { api } from "../../services/api";
import taskService from "../../services/taskService";

import type {
  Task,
  TaskCreate,
  TaskPriority,
  TaskStatus,
} from "../../types/task";

import "./Productivity.css";

/* =========================================================
   Constantes
========================================================= */

const emptyForm: TaskCreate = {
  title: "",
  description: "",
  priority: "medium",
  due_date: null,
};

const statusLabels: Record<TaskStatus, string> = {
  pending: "Pendente",
  in_progress: "Em andamento",
  completed: "Concluída",
  cancelled: "Cancelada",
};

const priorityLabels: Record<TaskPriority, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
};

const priorityOrder: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 };

type View = "active" | "done" | "all";
type GroupKey = "overdue" | "today" | "week" | "later" | "none" | "finished";

const groupTitles: Record<GroupKey, string> = {
  overdue: "Atrasadas",
  today: "Hoje",
  week: "Próximos 7 dias",
  later: "Mais tarde",
  none: "Sem prazo",
  finished: "Finalizadas",
};

const groupOrder: GroupKey[] = ["overdue", "today", "week", "later", "none", "finished"];

/* =========================================================
   Datas
========================================================= */

function keyOf(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function parseKey(key: string) {
  return new Date(`${key}T00:00:00`);
}

function addDays(key: string, amount: number) {
  const date = parseKey(key);
  date.setDate(date.getDate() + amount);
  return keyOf(date);
}

function daysBetween(fromKey: string, toKey: string) {
  return Math.round((parseKey(toKey).getTime() - parseKey(fromKey).getTime()) / 86400000);
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function isActive(task: Task) {
  return task.status === "pending" || task.status === "in_progress";
}

function dueKey(task: Task) {
  return task.due_date ? task.due_date.slice(0, 10) : null;
}

/* =========================================================
   Página
========================================================= */

function Productivity({ startWithTaskForm = false }: { startWithTaskForm?: boolean }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [view, setView] = useState<View>("active");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [quickTitle, setQuickTitle] = useState("");
  const [quickPriority, setQuickPriority] = useState<TaskPriority>("medium");
  const [quickDate, setQuickDate] = useState("");

  const [modalOpen, setModalOpen] = useState(startWithTaskForm);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskCreate>(() => startWithTaskForm ? { ...emptyForm, due_date: keyOf(new Date()) } : emptyForm);
  const [formStatus, setFormStatus] = useState<TaskStatus>("pending");

  const todayKey = keyOf(new Date());
  const [pinnedTask, setPinnedTask] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    void api.get<{ task_id: string | null }[]>(`/profile/priorities?start=${todayKey}&end=${todayKey}`)
      .then((plans) => { if (!cancelled) setPinnedTask(plans[0]?.task_id ?? null); })
      .catch(() => { if (!cancelled) setPinnedTask(null); });
    return () => { cancelled = true; };
  }, [todayKey]);

  /* ---------- Dados ---------- */

  const loadTasks = useCallback(async () => {
    try {
      setTasks(await taskService.getTasks());
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível carregar as tarefas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadTasks(), 0);
    return () => window.clearTimeout(timer);
  }, [loadTasks]);

  useEffect(() => {
    if (!modalOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setModalOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  /* ---------- Derivados ---------- */

  const stats = useMemo(() => {
    const active = tasks.filter(isActive);
    const completed = tasks.filter((t) => t.status === "completed").length;
    const counted = tasks.filter((t) => t.status !== "cancelled").length;

    const diffOf = (t: Task) => {
      const due = dueKey(t);
      return due ? daysBetween(todayKey, due) : null;
    };

    return {
      active: active.length,
      inProgress: active.filter((t) => t.status === "in_progress").length,
      today: active.filter((t) => diffOf(t) === 0).length,
      upcoming: active.filter((t) => {
        const diff = diffOf(t);
        return diff !== null && diff >= 1 && diff <= 7;
      }).length,
      overdue: active.filter((t) => {
        const diff = diffOf(t);
        return diff !== null && diff < 0;
      }).length,
      completed,
      completedRate: counted > 0 ? Math.round((completed / counted) * 100) : 0,
    };
  }, [tasks, todayKey]);

  const nextTask = useMemo(() => tasks.filter(isActive).sort((first, second) =>
    Number(second.id === pinnedTask) - Number(first.id === pinnedTask) ||
    (dueKey(first) ?? "9999").localeCompare(dueKey(second) ?? "9999") ||
    priorityOrder[first.priority] - priorityOrder[second.priority] ||
    Number(second.status === "in_progress") - Number(first.status === "in_progress") ||
    first.title.localeCompare(second.title)
  )[0], [tasks, pinnedTask]);

  const groups = useMemo(() => {
    const term = search.trim().toLowerCase();

    const matches = (task: Task) => {
      if (priorityFilter !== "all" && task.priority !== priorityFilter) return false;
      if (!term) return true;
      return (
        task.title.toLowerCase().includes(term) ||
        (task.description || "").toLowerCase().includes(term)
      );
    };

    const buckets = new Map<GroupKey, Task[]>();

    for (const task of tasks.filter(matches)) {
      let key: GroupKey;

      if (!isActive(task)) {
        if (view === "active") continue;
        key = "finished";
      } else {
        if (view === "done") continue;

        const due = dueKey(task);
        const diff = due ? daysBetween(todayKey, due) : null;

        key =
          diff === null
            ? "none"
            : diff < 0
              ? "overdue"
              : diff === 0
                ? "today"
                : diff <= 7
                  ? "week"
                  : "later";
      }

      const list = buckets.get(key) ?? [];
      list.push(task);
      buckets.set(key, list);
    }

    return groupOrder
      .filter((key) => buckets.has(key))
      .map((key) => {
        const list = buckets.get(key)!;

        list.sort((a, b) => {
          if (key === "finished") return (dueKey(b) ?? "").localeCompare(dueKey(a) ?? "");

          return (
            (dueKey(a) ?? "9999").localeCompare(dueKey(b) ?? "9999") ||
            priorityOrder[a.priority] - priorityOrder[b.priority] ||
            a.title.localeCompare(b.title)
          );
        });

        return { key, list };
      });
  }, [tasks, view, priorityFilter, search, todayKey]);

  const visibleCount = groups.reduce((sum, group) => sum + group.list.length, 0);

  function dueLabel(task: Task) {
    const due = dueKey(task);
    if (!due) return "Sem prazo";

    const diff = daysBetween(todayKey, due);

    if (isActive(task)) {
      if (diff < 0) return `Atrasada há ${plural(-diff, "dia", "dias")}`;
      if (diff === 0) return "Hoje";
      if (diff === 1) return "Amanhã";
    }

    return parseKey(due).toLocaleDateString("pt-BR", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  }

  /* ---------- Ações ---------- */

  function openCreateModal() {
    setEditingTask(null);
    setForm({ ...emptyForm });
    setFormStatus("pending");
    setModalOpen(true);
  }

  function openEditModal(task: Task) {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description || "",
      priority: task.priority,
      due_date: task.due_date,
    });
    setFormStatus(task.status);
    setModalOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.title.trim()) return;

    try {
      setSaving(true);
      setError("");

      if (editingTask) {
        await taskService.updateTask(editingTask.id, { ...form, status: formStatus });
      } else {
        await taskService.createTask(form);
      }

      setModalOpen(false);
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar a tarefa.");
    } finally {
      setSaving(false);
    }
  }

  async function handleQuickAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const title = quickTitle.trim();
    if (!title) return;

    try {
      setSaving(true);
      setError("");

      await taskService.createTask({
        title,
        description: "",
        priority: quickPriority,
        due_date: quickDate || null,
      });

      setQuickTitle("");
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível criar a tarefa.");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(task: Task, status: TaskStatus) {
    /* Atualiza na hora; se a API falhar, recarrega o estado real. */
    setTasks((previous) => previous.map((t) => (t.id === task.id ? { ...t, status } : t)));

    try {
      await taskService.updateTask(task.id, { status });
      await loadTasks();
    } catch (err) {
      await loadTasks();
      setError(err instanceof Error ? err.message : "Não foi possível atualizar a tarefa.");
    }
  }

  async function handleDelete(task: Task) {
    if (!window.confirm(`Excluir a tarefa "${task.title}"?`)) return;

    try {
      setError("");
      await taskService.deleteTask(task.id);
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível excluir a tarefa.");
    }
  }

  function setFormDate(offset: number | null) {
    setForm((previous) => ({
      ...previous,
      due_date: offset === null ? null : addDays(todayKey, offset),
    }));
  }

  /* =========================================================
     Render
  ========================================================= */

  return (
    <section className="productivity-page">
      <header className="productivity-header">
        <div>
          <h1>Produtividade</h1>
          <p>Veja o que vence primeiro e mantenha o foco no que importa.</p>
        </div>

        <button className="task-primary-button" id="module-create" onClick={openCreateModal}>
          <Plus size={16} />
          Nova tarefa
        </button>
      </header>

      {error && (
        <div className="productivity-error" role="alert">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Fechar aviso">
            <X size={16} />
          </button>
        </div>
      )}

      {!loading && nextTask && (
        <section className="task-panel task-focus-card" aria-labelledby="task-focus-title">
          <div className="task-focus-content">
            <p id="task-focus-title">{nextTask.id === pinnedTask ? "Sua prioridade de hoje" : "Próxima tarefa sugerida"}</p>
            <h2>{nextTask.title}</h2>
            <div className="task-focus-details">
              <span>{dueLabel(nextTask) || "Sem prazo"}</span>
              <span>{priorityLabels[nextTask.priority]}</span>
              {nextTask.status === "in_progress" && <span>{statusLabels[nextTask.status]}</span>}
            </div>
            {nextTask.description && <p className="task-focus-description">{nextTask.description}</p>}
          </div>
          <div className="task-focus-actions">
            <button className="task-primary-button" disabled={saving} onClick={() => handleStatusChange(nextTask, nextTask.status === "in_progress" ? "completed" : "in_progress")}>
              {nextTask.status === "in_progress" ? "Concluir tarefa" : "Iniciar tarefa"}
            </button>
            <button className="task-secondary-button" onClick={() => openEditModal(nextTask)}>Ver detalhes</button>
          </div>
        </section>
      )}

      {/* ---------- Indicadores ---------- */}
      <section className="task-panel productivity-stats" aria-label="Resumo">
        <div className="task-stat">
          <span>Ativas</span>
          <strong>{stats.active}</strong>
          <small>{plural(stats.inProgress, "em andamento", "em andamento")}</small>
        </div>

        <div className="task-stat">
          <span>Para hoje</span>
          <strong>{stats.today}</strong>
          <small>{plural(stats.upcoming, "nos próximos 7 dias", "nos próximos 7 dias")}</small>
        </div>

        <div className={`task-stat ${stats.overdue > 0 ? "alert" : ""}`}>
          <span>Atrasadas</span>
          <strong>{stats.overdue}</strong>
          <small>{stats.overdue > 0 ? "Precisam de atenção" : "Nada atrasado"}</small>
        </div>

        <div className="task-stat">
          <span>Concluídas</span>
          <strong>{stats.completed}</strong>
          <small>{stats.completedRate}% do total</small>
        </div>
      </section>

      {/* ---------- Lista ---------- */}
      <section className="task-panel productivity-content" aria-labelledby="task-list-title">
        <h2 className="task-list-title" id="task-list-title">Minhas tarefas</h2>
        <form className="task-quick-add" onSubmit={handleQuickAdd}>
          <input
            type="text"
            maxLength={150}
            placeholder="Adicionar tarefa e pressionar Enter"
            aria-label="Título da nova tarefa"
            value={quickTitle}
            onChange={(event) => setQuickTitle(event.target.value)}
          />

          <input
            type="date"
            aria-label="Prazo"
            value={quickDate}
            onChange={(event) => setQuickDate(event.target.value)}
          />

          <select
            aria-label="Prioridade"
            value={quickPriority}
            onChange={(event) => setQuickPriority(event.target.value as TaskPriority)}
          >
            <option value="high">Prioridade alta</option>
            <option value="medium">Prioridade média</option>
            <option value="low">Prioridade baixa</option>
          </select>

          <button type="submit" className="task-primary-button" disabled={saving || !quickTitle.trim()}>
            Adicionar
          </button>
        </form>

        <div className="task-toolbar">
          <div className="task-segmented" role="group" aria-label="Exibir">
            {(
              [
                { value: "active", label: "Ativas" },
                { value: "done", label: "Finalizadas" },
                { value: "all", label: "Todas" },
              ] as { value: View; label: string }[]
            ).map((option) => (
              <button
                key={option.value}
                className={view === option.value ? "active" : ""}
                aria-pressed={view === option.value}
                onClick={() => setView(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="task-toolbar-right">
            <label className="task-search">
              <Search size={15} />
              <input
                type="search"
                placeholder="Buscar tarefas"
                aria-label="Buscar tarefas"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>

            <select
              className="task-filter-select"
              aria-label="Filtrar por prioridade"
              value={priorityFilter}
              onChange={(event) => setPriorityFilter(event.target.value)}
            >
              <option value="all">Todas as prioridades</option>
              <option value="high">Alta</option>
              <option value="medium">Média</option>
              <option value="low">Baixa</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="productivity-loading">
            <LoaderCircle size={22} className="task-spinner" />
            Carregando tarefas...
          </div>
        ) : visibleCount === 0 ? (
          <div className="productivity-empty">
            <div className="productivity-empty-icon">
              <ListTodo size={24} />
            </div>

            <h3>
              {tasks.length === 0
                ? "Nenhuma tarefa ainda"
                : view === "active" && !search && priorityFilter === "all"
                  ? "Tudo em dia"
                  : "Nada encontrado"}
            </h3>

            <p>
              {tasks.length === 0
                ? "Use o campo acima para adicionar a primeira tarefa. Basta digitar e pressionar Enter."
                : view === "active" && !search && priorityFilter === "all"
                  ? "Não há tarefas ativas no momento."
                  : "Ajuste a busca ou os filtros para ver outras tarefas."}
            </p>
          </div>
        ) : (
          groups.map(({ key, list }) => (
            <div className={`task-group ${key}`} key={key}>
              <div className="task-group-head">
                <h3>{groupTitles[key]}</h3>
                <span>{list.length}</span>
              </div>

              <ul className="tasks-list">
                {list.map((task) => {
                  const done = task.status === "completed";
                  const cancelled = task.status === "cancelled";
                  const overdue = key === "overdue";

                  return (
                    <li
                      className={`task-row ${done || cancelled ? "is-finished" : ""}`}
                      key={task.id}
                    >
                      <button
                        className={`task-check ${done ? "checked" : ""}`}
                        onClick={() =>
                          handleStatusChange(task, done || cancelled ? "pending" : "completed")
                        }
                        aria-label={
                          done || cancelled
                            ? `Reabrir ${task.title}`
                            : `Concluir ${task.title}`
                        }
                        title={done || cancelled ? "Reabrir tarefa" : "Marcar como concluída"}
                      >
                        {done ? <CheckCircle2 size={22} /> : cancelled ? <Ban size={20} /> : <Circle size={22} />}
                      </button>

                      <div className="task-info">
                        <h4>{task.title}</h4>

                        {task.description && <p>{task.description}</p>}

                        <div className="task-tags">
                          <span className={`task-priority priority-${task.priority}`}>
                            <i />
                            {priorityLabels[task.priority]}
                          </span>

                          {task.status !== "pending" && (
                            <span className={`task-status status-${task.status}`}>
                              {statusLabels[task.status]}
                            </span>
                          )}
                        </div>
                      </div>

                      <span className={`task-due ${overdue ? "overdue" : ""} ${key === "today" ? "today" : ""}`}>
                        {dueLabel(task)}
                      </span>

                      <div className="task-actions">
                        {isActive(task) && (
                          <button
                            onClick={() =>
                              handleStatusChange(
                                task,
                                task.status === "in_progress" ? "pending" : "in_progress"
                              )
                            }
                            aria-label={
                              task.status === "in_progress"
                                ? `Pausar ${task.title}`
                                : `Iniciar ${task.title}`
                            }
                            title={task.status === "in_progress" ? "Voltar para pendente" : "Iniciar"}
                          >
                            {task.status === "in_progress" ? <Pause size={15} /> : <Play size={15} />}
                          </button>
                        )}

                        <button
                          onClick={() => openEditModal(task)}
                          aria-label={`Editar ${task.title}`}
                          title="Editar"
                        >
                          <Pencil size={15} />
                        </button>

                        <button
                          onClick={() => handleDelete(task)}
                          aria-label={`Excluir ${task.title}`}
                          title="Excluir"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </section>

      {/* ---------- Modal ---------- */}
      {modalOpen && (
        <div
          className="task-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setModalOpen(false);
          }}
        >
          <div
            className="task-modal"
            role="dialog"
            aria-modal="true"
            aria-label={editingTask ? "Editar tarefa" : "Nova tarefa"}
          >
            <div className="task-modal-header">
              <h2>{editingTask ? "Editar tarefa" : "Nova tarefa"}</h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Fechar">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Título
                <input
                  autoFocus
                  maxLength={150}
                  placeholder="Ex.: Enviar relatório"
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  required
                />
              </label>

              <label>
                Descrição
                <textarea
                  rows={3}
                  placeholder="Detalhes, links ou próximos passos"
                  value={form.description || ""}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                />
              </label>

              <div className="task-field">
                <span>Prioridade</span>
                <div className="task-chips" role="group" aria-label="Prioridade">
                  {(["high", "medium", "low"] as TaskPriority[]).map((priority) => (
                    <button
                      type="button"
                      key={priority}
                      className={`${form.priority === priority ? "selected" : ""} priority-${priority}`}
                      aria-pressed={form.priority === priority}
                      onClick={() => setForm({ ...form, priority })}
                    >
                      <i />
                      {priorityLabels[priority]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="task-field">
                <span>Prazo</span>
                <div className="task-chips" role="group" aria-label="Atalhos de prazo">
                  <button type="button" onClick={() => setFormDate(0)}>Hoje</button>
                  <button type="button" onClick={() => setFormDate(1)}>Amanhã</button>
                  <button type="button" onClick={() => setFormDate(7)}>Em 1 semana</button>
                  <button type="button" onClick={() => setFormDate(null)}>Sem prazo</button>
                </div>
                <input
                  type="date"
                  aria-label="Data do prazo"
                  value={form.due_date ? form.due_date.slice(0, 10) : ""}
                  onChange={(event) => setForm({ ...form, due_date: event.target.value || null })}
                />
              </div>

              {editingTask && (
                <label>
                  Status
                  <select
                    value={formStatus}
                    onChange={(event) => setFormStatus(event.target.value as TaskStatus)}
                  >
                    {(Object.keys(statusLabels) as TaskStatus[]).map((status) => (
                      <option key={status} value={status}>
                        {statusLabels[status]}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div className="task-modal-actions">
                <button type="button" className="task-secondary-button" onClick={() => setModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="task-primary-button" disabled={saving}>
                  {saving ? "Salvando..." : editingTask ? "Salvar alterações" : "Criar tarefa"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default Productivity;
