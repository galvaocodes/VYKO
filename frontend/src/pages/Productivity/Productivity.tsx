
import { useEffect, useState } from "react";
import {
  Plus,
  ListTodo,
  Clock3,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  LoaderCircle,
  Circle,
} from "lucide-react";

import taskService from "../../services/taskService";

import type {
  Task,
  TaskCreate,
  TaskPriority,
  TaskStatus,
  TaskSummary,
} from "../../types/task";

import "./Productivity.css";

const emptySummary: TaskSummary = {
  total: 0,
  pending: 0,
  in_progress: 0,
  completed: 0,
  overdue: 0,
};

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

function formatDate(value: string | null) {
  if (!value) return "Sem prazo";

  return new Date(`${value}T00:00:00`).toLocaleDateString("pt-BR");
}

function Productivity() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [summary, setSummary] = useState<TaskSummary>(emptySummary);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [form, setForm] = useState<TaskCreate>(emptyForm);

  async function loadTasks() {
    try {
      setLoading(true);
      setError("");

      const [tasksData, summaryData] = await Promise.all([
        taskService.getTasks(),
        taskService.getSummary(),
      ]);

      setTasks(tasksData);
      setSummary(summaryData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar as tarefas."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTasks();
  }, []);

  function openCreateModal() {
    setEditingTask(null);
    setForm({ ...emptyForm });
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

    setModalOpen(true);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (!form.title.trim()) return;

    try {
      setSaving(true);
      setError("");

      if (editingTask) {
        await taskService.updateTask(editingTask.id, form);
      } else {
        await taskService.createTask(form);
      }

      setModalOpen(false);
      await loadTasks();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar a tarefa."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(task: Task, status: TaskStatus) {
    try {
      setError("");

      await taskService.updateTask(task.id, { status });

      await loadTasks();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível atualizar a tarefa."
      );
    }
  }

  async function handleDelete(task: Task) {
    if (!window.confirm(`Excluir a tarefa "${task.title}"?`)) return;

    try {
      setError("");

      await taskService.deleteTask(task.id);

      await loadTasks();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir a tarefa."
      );
    }
  }

  const filteredTasks = tasks.filter((task) => {
    const matchesStatus =
      statusFilter === "all" || task.status === statusFilter;

    const matchesPriority =
      priorityFilter === "all" || task.priority === priorityFilter;

    return matchesStatus && matchesPriority;
  });

  return (
    <main className="productivity-page">
      <header className="productivity-header">
        <div>
          <span className="productivity-eyebrow">
            VYKO · ORGANIZAÇÃO
          </span>

          <h1>Produtividade</h1>

          <p>Organize suas tarefas e mantenha o foco no que importa.</p>
        </div>

        <button
          className="task-primary-button"
          onClick={openCreateModal}
        >
          <Plus size={17} />
          Nova tarefa
        </button>
      </header>

      {error && (
        <div className="productivity-error">
          {error}
        </div>
      )}

      <section className="productivity-overview">
        <article className="task-stat-card">
          <div className="task-stat-icon">
            <ListTodo size={19} />
          </div>

          <span>Total de tarefas</span>
          <strong>{summary.total}</strong>
          <small>Todas as atividades</small>
        </article>

        <article className="task-stat-card">
          <div className="task-stat-icon">
            <Clock3 size={19} />
          </div>

          <span>Pendentes</span>
          <strong>{summary.pending}</strong>
          <small>Aguardando início</small>
        </article>

        <article className="task-stat-card">
          <div className="task-stat-icon">
            <CheckCircle2 size={19} />
          </div>

          <span>Concluídas</span>
          <strong>{summary.completed}</strong>
          <small>Atividades finalizadas</small>
        </article>

        <article className="task-stat-card">
          <div className="task-stat-icon">
            <AlertCircle size={19} />
          </div>

          <span>Atrasadas</span>
          <strong>{summary.overdue}</strong>
          <small>Precisam de atenção</small>
        </article>
      </section>

      <section className="productivity-content">
        <div className="productivity-section-heading">
          <div>
            <h2>Suas tarefas</h2>
            <p>Acompanhe e organize suas atividades.</p>
          </div>

          <div className="task-filters">
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="all">Todos os status</option>
              <option value="pending">Pendentes</option>
              <option value="in_progress">Em andamento</option>
              <option value="completed">Concluídas</option>
              <option value="cancelled">Canceladas</option>
            </select>

            <select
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
            <LoaderCircle size={24} className="task-spinner" />
            Carregando tarefas...
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="productivity-empty">
            <div className="productivity-empty-icon">
              <ListTodo size={27} />
            </div>

            <h3>
              {tasks.length === 0
                ? "Sua organização começa aqui"
                : "Nenhuma tarefa encontrada"}
            </h3>

            <p>
              {tasks.length === 0
                ? "Adicione sua primeira tarefa e comece a organizar sua rotina."
                : "Tente alterar os filtros para encontrar suas tarefas."}
            </p>

            {tasks.length === 0 && (
              <button
                className="task-primary-button"
                onClick={openCreateModal}
              >
                <Plus size={16} />
                Criar primeira tarefa
              </button>
            )}
          </div>
        ) : (
          <div className="tasks-list">
            {filteredTasks.map((task) => (
              <article className="productivity-task-card" key={task.id}>
                <button
                  className={`task-status-button ${
                    task.status === "completed" ? "task-is-completed" : ""
                  }`}
                  title="Marcar como concluída"
                  onClick={() =>
                    handleStatusChange(
                      task,
                      task.status === "completed"
                        ? "pending"
                        : "completed"
                    )
                  }
                >
                  {task.status === "completed" ? (
                    <CheckCircle2 size={21} />
                  ) : (
                    <Circle size={21} />
                  )}
                </button>

                <div className="productivity-task-info">
                  <h3
                    className={
                      task.status === "completed" ? "task-title-completed" : ""
                    }
                  >
                    {task.title}
                  </h3>

                  {task.description && (
                    <p>{task.description}</p>
                  )}

                  <div className="task-metadata">
                    <span className={`task-priority priority-${task.priority}`}>
                      {priorityLabels[task.priority]}
                    </span>

                    <span className={`task-status status-${task.status}`}>
                      {statusLabels[task.status]}
                    </span>

                    <span className="task-due-date">
                      <CalendarDays size={13} />
                      {formatDate(task.due_date)}
                    </span>
                  </div>

                  {task.status !== "completed" &&
                    task.status !== "cancelled" && (
                      <select
                        className="task-status-select"
                        value={task.status}
                        onChange={(event) =>
                          handleStatusChange(
                            task,
                            event.target.value as TaskStatus
                          )
                        }
                      >
                        <option value="pending">Pendente</option>
                        <option value="in_progress">Em andamento</option>
                        <option value="completed">Concluída</option>
                        <option value="cancelled">Cancelada</option>
                      </select>
                    )}
                </div>

                <div className="productivity-task-actions">
                  <button
                    title="Editar tarefa"
                    onClick={() => openEditModal(task)}
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    title="Excluir tarefa"
                    onClick={() => handleDelete(task)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {modalOpen && (
        <div
          className="task-modal-overlay"
          onMouseDown={() => setModalOpen(false)}
        >
          <div
            className="task-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="task-modal-header">
              <div>
                <span className="productivity-eyebrow">
                  VYKO · ORGANIZAÇÃO
                </span>

                <h2>
                  {editingTask ? "Editar tarefa" : "Nova tarefa"}
                </h2>
              </div>

              <button onClick={() => setModalOpen(false)}>
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Nome da tarefa

                <input
                  autoFocus
                  maxLength={150}
                  placeholder="Ex.: Estudar programação"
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
                  rows={3}
                  placeholder="Descreva sua atividade..."
                  value={form.description || ""}
                  onChange={(event) =>
                    setForm({ ...form, description: event.target.value })
                  }
                />
              </label>

              <label>
                Prioridade

                <select
                  value={form.priority}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      priority: event.target.value as TaskPriority,
                    })
                  }
                >
                  <option value="low">Baixa</option>
                  <option value="medium">Média</option>
                  <option value="high">Alta</option>
                </select>
              </label>

              <label>
                Prazo

                <input
                  type="date"
                  value={form.due_date || ""}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      due_date: event.target.value || null,
                    })
                  }
                />
              </label>

              <div className="task-modal-actions">
                <button
                  type="button"
                  className="task-secondary-button"
                  onClick={() => setModalOpen(false)}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="task-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Salvando..."
                    : editingTask
                      ? "Salvar alterações"
                      : "Criar tarefa"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default Productivity;
