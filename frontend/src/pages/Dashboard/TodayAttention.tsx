import { useEffect, useState } from "react";
import { Activity, CalendarDays, Check, ListTodo } from "lucide-react";
import { Surface } from "../../components/Charts/Charts";
import habitService from "../../services/habitService";
import taskService from "../../services/taskService";
import type { Habit } from "../../types/habit";
import type { Task } from "../../types/task";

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
  onNavigate: (page: string) => void;
  onCreateTask: () => void;
  onComplete: () => void;
};

export default function TodayAttention({ today, tomorrow, userId, onNavigate, onCreateTask, onComplete }: Props) {
  const planKey = `vyko_day_plan:${userId}`;
  const [plans, setPlans] = useState(() => readPlans(planKey));
  const [tasks, setTasks] = useState<Task[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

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

  const datedTasks = tasks.filter((task) => task.due_date && (task.status === "pending" || task.status === "in_progress"));
  const todayTaskId = plans.find((plan) => plan.date === today)?.taskId;
  const plannedToday = datedTasks.find((task) => task.id === todayTaskId && task.due_date === today);
  const due = datedTasks.filter((task) => task.due_date! <= today).sort((a, b) =>
    Number(b.id === plannedToday?.id) - Number(a.id === plannedToday?.id) ||
    a.due_date!.localeCompare(b.due_date!) || priority[a.priority] - priority[b.priority]);
  const next = datedTasks.filter((task) => task.due_date! > today).sort((a, b) => a.due_date!.localeCompare(b.due_date!))[0];
  const tomorrowTasks = datedTasks.filter((task) => task.due_date === tomorrow);
  const tomorrowTaskId = plans.find((plan) => plan.date === tomorrow)?.taskId;
  const plannedTomorrow = tomorrowTasks.find((task) => task.id === tomorrowTaskId);
  const options = [...tomorrowTasks, ...due].filter((task) => task.id !== plannedTomorrow?.id);

  async function planForTomorrow(task: Task, pin: boolean) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (task.due_date !== tomorrow) {
        const updated = await taskService.updateTask(task.id, { due_date: tomorrow });
        setTasks((items) => items.map((item) => item.id === task.id ? updated : item));
        onComplete();
      }
      if (pin) {
        const nextPlans = [...readPlans(planKey).filter((plan) => plan.date === today), { date: tomorrow, taskId: task.id }];
        try {
          localStorage.setItem(planKey, JSON.stringify(nextPlans));
        } catch {
          setError("A tarefa está marcada para amanhã, mas este navegador não conseguiu salvar a prioridade.");
          return;
        }
        setPlans(nextPlans);
      }
      setNotice(pin ? `Prioridade de amanhã: ${task.title}.` : `${task.title} foi movida para amanhã.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível reagendar a tarefa.");
    } finally {
      setBusy(false);
    }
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
      <h2 className="card-title" id="attention-title" tabIndex={-1}>O que precisa da sua atenção hoje</h2>
      <div className="attention-layout">
        <div className="attention-current">
          {loading && <p className="sub" role="status">Carregando suas prioridades…</p>}
          {loadError && <p className="sub" role="status">Não foi possível carregar todos os itens de hoje.</p>}
          {!loading && !loadError && due.length + habits.length === 0 && (
            <div className="attention-empty">
              <span className="attention-empty-icon"><Check size={20} aria-hidden="true" /></span>
              <div><strong>Nada pendente para hoje</strong><p className="sub">Planeje o próximo passo ou acompanhe um hábito.</p></div>
              <button type="button" className="btn btn-primary" onClick={onCreateTask}>Nova tarefa</button>
            </div>
          )}
          <ul className="attention-list">
            {due.slice(0, 3).map((task, index) => (
              <li key={task.id} className={index === 0 ? "attention-first" : undefined}>
                <ListTodo size={17} aria-hidden="true" />
                <div><strong>{task.title}</strong><span className={task.due_date! < today ? "neg-text" : undefined}>{task.id === plannedToday?.id ? "Sua prioridade de hoje · " : index === 0 ? "Comece por aqui · " : ""}{task.due_date! < today ? "Tarefa atrasada" : "Vence hoje"}{task.priority === "high" ? " · Prioridade alta" : ""}</span></div>
                <div className="attention-actions">
                  <button type="button" className="icon-btn" disabled={busy} title="Mover para amanhã" aria-label={`Mover para amanhã: ${task.title}`} onClick={() => void planForTomorrow(task, false)}><CalendarDays size={16} aria-hidden="true" /></button>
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
          <div className="attention-links">
            <button type="button" className="link" onClick={() => onNavigate("Produtividade")}>Tarefas{due.length > 3 ? ` (${due.length})` : ""}</button>
            <button type="button" className="link" onClick={() => onNavigate("Hábitos")}>Hábitos{habits.length > 2 ? ` (${habits.length})` : ""}</button>
            <button type="button" className="link" onClick={() => onNavigate("Calendário")}>Calendário</button>
          </div>
        </div>
        {(due.length > 0 || tomorrowTasks.length > 0) && (
          <section className="attention-plan" aria-labelledby="attention-tomorrow">
            <h3 id="attention-tomorrow"><CalendarDays size={17} aria-hidden="true" /> Amanhã</h3>
            {plannedTomorrow && <div className="attention-saved"><Check size={16} aria-hidden="true" /><div><span>Prioridade definida</span><strong>{plannedTomorrow.title}</strong></div></div>}
            {options.length > 0 && (
              <>
                <p>{plannedTomorrow ? "Quer começar por outra tarefa?" : "Escolha por onde começar."}</p>
                <ul className="attention-options">
                  {options.map((task) => (
                    <li key={task.id}>
                      <button type="button" disabled={busy} onClick={() => void planForTomorrow(task, true)}>
                        <span><strong>{task.title}</strong><small>{task.due_date === tomorrow ? "Definir como prioridade" : "Mover e definir como prioridade"}</small></span>
                        <CalendarDays size={16} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}
      </div>
      {error && <p className="neg-text" role="alert">{error}</p>}
      <p className="attention-notice" role="status">{notice}</p>
    </Surface>
  );
}
