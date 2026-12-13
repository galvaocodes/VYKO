import { useEffect, useRef, useState, type FormEvent } from "react";
import { Activity, CalendarDays, Check, ListTodo } from "lucide-react";
import { Surface } from "../../components/Charts/Charts";
import { api } from "../../services/api";
import habitService from "../../services/habitService";
import taskService from "../../services/taskService";
import type { Habit } from "../../types/habit";
import type { Task } from "../../types/task";
import TaskFocus from "./TaskFocus";

const priority = { high: 0, medium: 1, low: 2 };

type DayPlan = { date: string; taskId: string };

function readPlans(key: string): DayPlan[] {
  try {
    const plans = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(plans) ? plans.filter((plan) => typeof plan?.date === "string" && typeof plan?.taskId === "string") : [];
  } catch {
    return [];
  }
}

type Props = {
  today: string;
  tomorrow: string;
  userId: string;
  startingOut: boolean;
  onNavigate: (page: string) => void;
  onCreateTask: () => void;
  onComplete: () => void;
};

export default function TodayAttention({ today, tomorrow, userId, startingOut, onNavigate, onCreateTask, onComplete }: Props) {
  const planKey = `vyko_day_plan:${userId}`;
  const [plans, setPlans] = useState(() => readPlans(planKey));
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [firstTaskId, setFirstTaskId] = useState<string | null>(null);
  const planner = useRef<HTMLSelectElement>(null);

  const [syncing, setSyncing] = useState(true);
  useEffect(() => {
    let cancelled = false;
    api.get<{ day: string; task_id: string | null }[]>(`/profile/priorities?start=${today}&end=${tomorrow}`)
      .then((remote) => {
        if (cancelled) return;
        const local = readPlans(planKey).filter((plan) => !remote.some((row) => row.day === plan.date));
        const merged = [...local, ...remote.flatMap((row) => row.task_id ? [{ date: row.day, taskId: row.task_id }] : [])];
        setPlans(merged);
      })
      .catch(() => {
        if (!cancelled) setNotice("Sincronização indisponível. Confira sua prioridade antes de sair.");
      })
      .finally(() => { if (!cancelled) setSyncing(false); });
    return () => { cancelled = true; };
  }, [planKey, today, tomorrow]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      const [taskResult, habitResult] = await Promise.allSettled([
        taskService.getTasks(),
        habitService.getHabits(true).then(async (activeHabits) => {
          const entries = await Promise.allSettled(activeHabits.filter((habit) => habit.is_active).map(async (habit) => ({
            habit,
            done: (await habitService.getCompletions(habit.id)).some((completion) => completion.completion_date === today),
          })));
          return {
            pending: entries.flatMap((entry) => entry.status === "fulfilled" && !entry.value.done ? [entry.value.habit] : []),
            partial: entries.some((entry) => entry.status === "rejected"),
          };
        }),
      ]);
      if (cancelled) return;
      setTasks(taskResult.status === "fulfilled" ? taskResult.value : []);
      setHabits(habitResult.status === "fulfilled" ? habitResult.value.pending : []);
      setLoadError(taskResult.status === "rejected" || habitResult.status === "rejected" || habitResult.value.partial);
      setLoading(false);
    }
    void load();
    return () => { cancelled = true; };
  }, [today]);

  const active = tasks.filter((task) => task.status === "pending" || task.status === "in_progress");
  const todayTaskId = plans.find((plan) => plan.date === today)?.taskId;
  const tomorrowTaskId = plans.find((plan) => plan.date === tomorrow)?.taskId;
  const plannedTomorrow = active.find((task) => task.id === tomorrowTaskId);
  const showFirstTaskForm = startingOut && !loading && !loadError && tasks.length === 0;
  const choosingFirstPriority = firstTaskId !== null && !plannedTomorrow;
  const ordered = [...active].sort((a, b) =>
    (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999") ||
    priority[a.priority] - priority[b.priority] || a.title.localeCompare(b.title));
  const due = ordered.filter((task) => task.id === todayTaskId || (task.due_date && task.due_date <= today))
    .sort((a, b) => Number(b.id === todayTaskId) - Number(a.id === todayTaskId));
  const next = ordered.find((task) => task.id !== todayTaskId && task.due_date && task.due_date > today);

  useEffect(() => {
    if (firstTaskId && !syncing) planner.current?.focus();
  }, [firstTaskId, syncing]);

  async function createFirstTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const title = String(fields.get("title") ?? "").trim();
    if (!title) {
      setError("Escreva o nome da tarefa.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const task = await taskService.createTask({ title, due_date: String(fields.get("due_date") || "") || null, priority: "medium", description: null });
      setTasks((items) => [...items, task]);
      setFirstTaskId(task.id);
      setNotice("Tarefa criada. Agora escolha sua prioridade de amanhã.");
      onComplete();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível criar a tarefa.");
    } finally {
      setBusy(false);
    }
  }

  async function planForTomorrow(taskId: string) {
    if (busy || syncing) return;
    setBusy(true);
    setError("");
    setNotice("");
    const updated = plans.filter((plan) => plan.date === today);
    if (taskId) updated.push({ date: tomorrow, taskId });
    try {
      await api.patch("/profile/priorities", { day: tomorrow, task_id: taskId || null });
      setPlans(updated);
      if (taskId) setFirstTaskId(null);
      setNotice(taskId ? "Prioridade salva na sua conta." : "Prioridade removida.");
      try {
        localStorage.setItem(planKey, JSON.stringify(updated));
      } catch {
        // A conta já tem a escolha. A cópia local é opcional.
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível salvar a prioridade.");
    } finally {
      setBusy(false);
    }
  }

  function deadline(task: Task) {
    if (!task.due_date) return "Sem prazo";
    if (task.due_date === today) return "Vence hoje";
    const date = new Date(task.due_date + "T12:00:00").toLocaleDateString("pt-BR");
    return task.due_date < today ? `Atrasada desde ${date}` : `Prazo em ${date}`;
  }

  async function complete(kind: "task" | "habit", id: string, title: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (kind === "task") {
        const updated = await taskService.updateTask(id, { status: "completed" });
        setTasks((items) => items.map((item) => item.id === id ? updated : item));
      } else {
        await habitService.completeHabit(id);
        setHabits((items) => items.filter((item) => item.id !== id));
      }
      setNotice(`${title} concluído.`);
      onComplete();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível concluir este item.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Surface as="section" className="card attention-card" aria-labelledby="attention-title">
      <header className="attention-heading">
        <div>
          <h2 className="card-title" id="attention-title" tabIndex={-1}>O que precisa da sua atenção hoje</h2>
          {!loading && !loadError && (
            <p className="sub">
              {due.length} {due.length === 1 ? "tarefa na fila" : "tarefas na fila"} ·{" "}
              {habits.length} {habits.length === 1 ? "hábito pendente" : "hábitos pendentes"}
            </p>
          )}
        </div>
        {!showFirstTaskForm && <button type="button" className="btn btn-ghost" onClick={onCreateTask}>Nova tarefa</button>}
      </header>
      {showFirstTaskForm ? (
        <form className="attention-plan attention-first-task" onSubmit={(event) => void createFirstTask(event)}>
          <div><p>Passo 1 de 2</p><h3>Cadastre sua primeira tarefa</h3><p>Escolha algo real que você quer fazer. Depois, defina por onde começar amanhã.</p></div>
          <label>Tarefa<input name="title" placeholder="Ex.: revisar a apresentação" required maxLength={150} /></label>
          <label>Prazo (opcional)<input name="due_date" type="date" /></label>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? "Salvando…" : "Criar tarefa"}</button>
        </form>
      ) : (
      <div className="attention-layout">
        <div className="attention-current">
          {loading && <p className="sub" role="status">Carregando suas prioridades…</p>}
          {loadError && <p className="sub" role="status">Não foi possível carregar todos os itens de hoje.</p>}
          {!loading && !loadError && due.length + habits.length === 0 && (
            <div className="attention-empty">
              <span className="attention-empty-icon"><Check size={20} aria-hidden="true" /></span>
              <div><strong>Nada pendente para hoje</strong><p className="sub">Planeje o próximo passo ou acompanhe um hábito.</p></div>
            </div>
          )}
          <ul className="attention-list">
            {due.slice(0, 3).map((task, index) => (
              <li key={task.id} className={index === 0 ? "attention-first" : undefined}>
                <ListTodo size={17} aria-hidden="true" />
                <div>
                  <strong>{task.title}</strong>
                  <span className={task.due_date && task.due_date < today ? "neg-text" : undefined}>
                    {task.id === todayTaskId ? "Sua prioridade · " : index === 0 ? "Comece por aqui · " : ""}
                    {deadline(task)}{task.priority === "high" ? " · Prioridade alta" : ""}
                  </span>
                </div>
                <div className="attention-actions">
                  <button type="button" className="icon-btn" disabled={busy || syncing} title="Priorizar amanhã" aria-label={`Priorizar amanhã: ${task.title}`} onClick={() => planForTomorrow(task.id)}><CalendarDays size={16} aria-hidden="true" /></button>
                  <button type="button" className="icon-btn" disabled={busy} aria-label={`Concluir tarefa: ${task.title}`} onClick={() => void complete("task", task.id, task.title)}><Check size={17} aria-hidden="true" /></button>
                </div>
              </li>
            ))}
            {habits.slice(0, 2).map((habit) => (
              <li key={`habit-${habit.id}`}>
                <Activity size={17} aria-hidden="true" />
                <div><strong>{habit.title}</strong><span>Hábito de hoje</span></div>
                <button type="button" className="icon-btn" disabled={busy} aria-label={`Concluir hábito: ${habit.title}`} onClick={() => void complete("habit", habit.id, habit.title)}><Check size={17} /></button>
              </li>
            ))}
            {next && (
              <li>
                <CalendarDays size={17} aria-hidden="true" />
                <div><strong>{next.title}</strong><span>Próxima tarefa · {new Date(`${next.due_date}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "short" })}</span></div>
              </li>
            )}
          </ul>
          <TaskFocus userId={userId} task={due[0]} />
          <div className="attention-links">
            <button type="button" className="link" onClick={() => onNavigate("Produtividade")}>Tarefas{due.length > 3 ? ` (${due.length})` : ""}</button>
            <button type="button" className="link" onClick={() => onNavigate("Hábitos")}>Hábitos{habits.length > 2 ? ` (${habits.length})` : ""}</button>
            <button type="button" className="link" onClick={() => onNavigate("Calendário")}>Calendário</button>
          </div>
        </div>
        {!loading && active.length > 0 && (
          <section className="attention-plan" aria-labelledby="attention-tomorrow">
            {choosingFirstPriority && <p>Passo 2 de 2</p>}
            <h3 id="attention-tomorrow"><CalendarDays size={17} aria-hidden="true" /> {choosingFirstPriority ? "Escolha a prioridade de amanhã" : "Amanhã"}</h3>
            <label htmlFor="tomorrow-priority">Por onde você quer começar?</label>
            <select ref={planner} disabled={busy || syncing} id="tomorrow-priority" value={plannedTomorrow?.id ?? ""} onChange={(event) => planForTomorrow(event.target.value)}>
              <option value="">Sem prioridade definida</option>
              {ordered.map((task) => <option key={task.id} value={task.id}>{task.title} · {deadline(task)}</option>)}
            </select>
            <p>Essa tarefa aparece primeiro amanhã. O prazo original é mantido.</p>
            {plannedTomorrow && <strong>{deadline(plannedTomorrow)}</strong>}
          </section>
        )}
      </div>
      )}
      {error && <p className="neg-text" role="alert">{error}</p>}
      <p className="attention-notice" role="status">{notice}</p>
    </Surface>
  );
}
