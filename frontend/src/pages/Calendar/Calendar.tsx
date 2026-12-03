import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock3,
  BookOpen,
  Target,
  ListTodo,
  LoaderCircle,
  Plus,
  ArrowUpRight,
} from "lucide-react";

import taskService from "../../services/taskService";
import goalService from "../../services/goalService";
import studyService from "../../services/studyService";

import type { Task } from "../../types/task";
import type { Goal } from "../../types/goal";
import type { StudySession, StudySubject } from "../../types/study";

import "./Calendar.css";

type CalendarEvent = {
  id: string;
  title: string;
  date: string;
  description: string;
  type: "task" | "goal" | "study";
  status: string;
};

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const FILTERS = [{ value: "all", label: "Tudo" }, { value: "task", label: "Tarefas" }, { value: "goal", label: "Metas" }, { value: "study", label: "Estudos" }] as const;
const PRIORITIES = { low: "baixa", medium: "média", high: "alta" };

function dateToKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(date: Date) {
  return date.toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatWeekday(date: Date) {
  return date.toLocaleDateString("pt-BR", { weekday: "long" });
}

function formatMonth(date: Date) {
  return date.toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });
}

function pluralize(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function Calendar() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(dateToKey(new Date()));
  const [view, setView] = useState<"week" | "month">("week");

  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [subjects, setSubjects] = useState<StudySubject[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["value"]>("all");
  const [taskTitle, setTaskTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCalendarData() {
      try {
        setLoading(true);
        setError("");

        const [taskData, goalData, sessionData, subjectData] =
          await Promise.all([
            taskService.getTasks(),
            goalService.getGoals(),
            studyService.getSessions(),
            studyService.getSubjects(),
          ]);

        if (!cancelled) {
          setTasks(taskData);
          setGoals(goalData);
          setSessions(sessionData);
          setSubjects(subjectData);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Não foi possível carregar os dados do calendário."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCalendarData();

    return () => {
      cancelled = true;
    };
  }, []);

  const events = useMemo<CalendarEvent[]>(() => {
    const taskEvents: CalendarEvent[] = tasks
      .filter((task) => task.due_date && task.status !== "cancelled")
      .map((task) => ({
        id: task.id,
        title: task.title,
        date: task.due_date!,
        description: `Prioridade ${PRIORITIES[task.priority]}`,
        type: "task",
        status: task.status,
      }));

    const goalEvents: CalendarEvent[] = goals
      .filter((goal) => goal.target_date && goal.status !== "cancelled")
      .map((goal) => ({
        id: goal.id,
        title: goal.title,
        date: goal.target_date!,
        description: `Progresso: ${goal.progress}%`,
        type: "goal",
        status: goal.status,
      }));

    const studyEvents: CalendarEvent[] = sessions.map((session) => {
      const subject = subjects.find((item) => item.id === session.subject_id);

      return {
        id: session.id,
        title: subject?.name || "Sessão de estudo",
        date: session.study_date,
        description: `${session.duration_minutes} minutos de estudo`,
        type: "study",
        status: "completed",
      };
    });

    return [...taskEvents, ...goalEvents, ...studyEvents];
  }, [tasks, goals, sessions, subjects]);

  const visibleEvents = useMemo(() => filter === "all" ? events : events.filter((event) => event.type === filter), [events, filter]);

  /* Índice por dia: evita varrer todos os eventos para cada célula */
  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();

    for (const event of visibleEvents) {
      const list = map.get(event.date) ?? [];
      list.push(event);
      map.set(event.date, list);
    }

    return map;
  }, [visibleEvents]);

  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const startOffset = (firstDay.getDay() + 6) % 7;
    const totalDays = lastDay.getDate();

    const cells: {
      date: Date;
      key: string;
      currentMonth: boolean;
    }[] = [];

    const totalCells = Math.ceil((startOffset + totalDays) / 7) * 7;

    for (let i = 0; i < totalCells; i++) {
      const day = new Date(year, month, i - startOffset + 1);

      cells.push({
        date: day,
        key: dateToKey(day),
        currentMonth: day.getMonth() === month,
      });
    }

    return cells;
  }, [currentDate]);

  const selectedEvents = (eventsByDay.get(selectedDate) ?? [])
    .slice()
    .sort((a, b) => a.title.localeCompare(b.title));

  const selectedDay = new Date(`${selectedDate}T00:00:00`);
  const todayKey = dateToKey(new Date());

  const monthEvents = visibleEvents.filter((event) => {
    const eventDate = new Date(`${event.date}T00:00:00`);

    return (
      eventDate.getMonth() === currentDate.getMonth() &&
      eventDate.getFullYear() === currentDate.getFullYear()
    );
  });
  const upcoming = visibleEvents.filter((event) => event.date > todayKey && event.status !== "completed")
    .sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  const weekdayOffset = (selectedDay.getDay() + 6) % 7;
  const week = WEEKDAYS.map((label, index) => {
    const day = new Date(selectedDay.getFullYear(), selectedDay.getMonth(), selectedDay.getDate() + index - weekdayOffset);
    const key = dateToKey(day);
    const items = eventsByDay.get(key) ?? [];
    return { day, label, key, items, deadlines: items.filter((item) => item.status !== "completed").length };
  });
  const weekDeadlines = week.reduce((total, day) => total + day.deadlines, 0);
  const busiestDay = Math.max(1, ...week.map((day) => day.deadlines));
  const compactDate = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

  function selectDay(day: Date) {
    setSelectedDate(dateToKey(day));
    setCurrentDate(day);
    setFeedback("");
    setSaveError("");
  }

  function changePeriod(direction: number) {
    if (view === "week") {
      selectDay(new Date(selectedDay.getFullYear(), selectedDay.getMonth(), selectedDay.getDate() + direction * 7));
      return;
    }
    selectDay(new Date(currentDate.getFullYear(), currentDate.getMonth() + direction, 1));
  }

  function goToToday() {
    selectDay(new Date());
  }

  async function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = taskTitle.trim();
    if (!title || saving) return;
    const date = selectedDate;
    setSaving(true);
    setFeedback("");
    setSaveError("");
    try {
      const task = await taskService.createTask({ title, due_date: date, priority: "medium" });
      setTasks((previous) => [...previous, task]);
      setFilter((previous) => previous === "all" ? previous : "task");
      setTaskTitle("");
      setFeedback(`Tarefa adicionada para ${formatDate(new Date(date + "T12:00:00"))}.`);
    } catch (cause) {
      setSaveError(cause instanceof Error ? cause.message : "Não foi possível adicionar a tarefa.");
    } finally {
      setSaving(false);
    }
  }

  function getEventIcon(type: CalendarEvent["type"]) {
    if (type === "task") return <ListTodo size={15} />;
    if (type === "goal") return <Target size={15} />;
    return <BookOpen size={15} />;
  }

  function getEventLabel(type: CalendarEvent["type"]) {
    if (type === "task") return "Tarefa";
    if (type === "goal") return "Meta";
    return "Estudo";
  }

  return (
    <section className="calendar-page">
      <div className="calendar-header">
        <div>
          <h1>Calendário</h1>
          <p>Veja o que está marcado e reserve tempo para o que vem a seguir.</p>
        </div>

        <button className="calendar-today-button" onClick={goToToday}>
          <CalendarDays size={16} />
          Ir para hoje
        </button>
      </div>

      {error && (
        <div className="calendar-error" role="alert">
          {error}
        </div>
      )}

      <div className={`calendar-layout calendar-layout-${view}`}>
        <section className="calendar-main" aria-label={view === "week" ? "Calendário semanal" : "Calendário mensal"}>
          <div className="calendar-month-header">
            <div>
              <h2>{formatMonth(currentDate)}</h2>
              {!loading && !error && <span>{view === "week" ? `${pluralize(weekDeadlines, "prazo em aberto", "prazos em aberto")} na semana` : `${pluralize(monthEvents.length, "atividade", "atividades")} neste mês`}</span>}
            </div>

            <div className="calendar-view-controls">
              <div className="segmented" role="group" aria-label="Visualização do calendário">
                <button type="button" aria-pressed={view === "week"} onClick={() => setView("week")}>Semana</button>
                <button type="button" aria-pressed={view === "month"} onClick={() => setView("month")}>Mês</button>
              </div>
              <div className="calendar-navigation">
              <button aria-label={view === "week" ? "Semana anterior" : "Mês anterior"} onClick={() => changePeriod(-1)}>
                <ChevronLeft size={18} />
              </button>

              <button aria-label={view === "week" ? "Próxima semana" : "Próximo mês"} onClick={() => changePeriod(1)}>
                <ChevronRight size={18} />
              </button>
              </div>
            </div>
          </div>

          <div className="calendar-filters" role="group" aria-label="Filtrar calendário por tipo">
            {FILTERS.map(({ value, label }) => (
              <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>{value !== "all" && <i className={`legend-dot ${value}`} aria-hidden="true" />}{label}</button>
            ))}
          </div>

          {loading ? (
            <div className="calendar-loading">
              <LoaderCircle className="calendar-spinner" size={20} />
              Carregando calendário...
            </div>
          ) : view === "week" ? (
            <div className="calendar-week-strip">
              {week.map(({ day, label, key, items, deadlines }) => {
                return (
                  <button type="button" key={key} className="calendar-week-tile" aria-pressed={key === selectedDate}
                    aria-current={key === todayKey ? "date" : undefined}
                    aria-label={`${formatDate(day)}, ${pluralize(deadlines, "prazo em aberto", "prazos em aberto")}, ${pluralize(items.length, "atividade registrada", "atividades registradas")}`}
                    onClick={() => selectDay(day)}>
                    <span>{label}</span>
                    <strong>{day.getDate()}</strong>
                    <span className="calendar-week-markers" aria-hidden="true">
                      {[...new Set(items.map((item) => item.type))].map((type) => <i key={type} className={`legend-dot ${type}`} />)}
                    </span>
                    {!error && <span className="calendar-week-load" aria-hidden="true">
                      <span>{deadlines}<small> {deadlines === 1 ? "prazo" : "prazos"}</small></span>
                      <span className="calendar-load-track"><i style={{ width: `${deadlines / busiestDay * 100}%` }} /></span>
                    </span>}
                  </button>
                );
              })}
            </div>
          ) : (
            <>
              <div className="calendar-weekdays">
                {WEEKDAYS.map((day) => (
                  <div key={day}>{day}</div>
                ))}
              </div>

              <div className="calendar-grid">
                {calendarDays.map((day) => {
                  const dayEvents = eventsByDay.get(day.key) ?? [];

                  const isToday = day.key === todayKey;
                  const isSelected = day.key === selectedDate;

                  return (
                    <button
                      key={day.key}
                      type="button"
                      className={`calendar-day ${
                        !day.currentMonth ? "outside-month" : ""
                      } ${isToday ? "is-today" : ""} ${
                        isSelected ? "is-selected" : ""
                      }`}
                      aria-pressed={isSelected}
                      aria-current={isToday ? "date" : undefined}
                      aria-label={`${formatDate(day.date)}, ${pluralize(
                        dayEvents.length,
                        "atividade",
                        "atividades"
                      )}`}
                      onClick={() => selectDay(day.date)}
                    >
                      <span className="calendar-day-number">
                        {day.date.getDate()}
                      </span>

                      <div className="calendar-day-events">
                        {dayEvents.slice(0, 3).map((event) => (
                          <span
                            key={`${event.type}-${event.id}`}
                            className={`calendar-event-dot ${event.type}`}
                            title={event.title}
                          >
                            {event.title}
                          </span>
                        ))}

                        {dayEvents.length > 3 && (
                          <span className="calendar-more">
                            +{dayEvents.length - 3}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}

        </section>

        <aside className="calendar-sidebar" aria-label="Prazos e agenda do dia">
          {!loading && !error && (
            <section className="calendar-upcoming" aria-labelledby="calendar-upcoming-title">
              <h3 id="calendar-upcoming-title">Próximos prazos</h3>
              {upcoming.length === 0 && <p>Nenhum prazo futuro neste filtro.</p>}
              <ul>
                {upcoming.map((event) => {
                  const day = new Date(event.date + "T12:00:00");
                  return (
                    <li key={`${event.type}-${event.id}`}>
                      <button className="calendar-next" type="button" onClick={() => selectDay(day)}>
                        <time dateTime={event.date}>{compactDate.format(day)}</time>
                        <span><strong>{event.title}</strong><small>{getEventLabel(event.type)}</small></span>
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          <div className="calendar-day-agenda">
          <div className="calendar-selected-heading">
            <span>{formatWeekday(selectedDay)}</span>
            <h3>{formatDate(selectedDay)}</h3>
            {!loading && (
              <small>
                {pluralize(selectedEvents.length, "atividade", "atividades")}
              </small>
            )}
          </div>

          <form className="calendar-quick-add" onSubmit={addTask}>
            <label htmlFor="calendar-task-title">Nova tarefa para este dia</label>
            <div>
              <input id="calendar-task-title" placeholder="Ex.: Revisar apresentação" value={taskTitle} maxLength={120} onChange={(event) => setTaskTitle(event.target.value)} required />
              <button type="submit" className="btn btn-primary" disabled={loading || saving || !taskTitle.trim()}><Plus size={16} aria-hidden="true" /> Adicionar</button>
            </div>
          </form>
          {feedback && <p className="calendar-feedback" role="status">{feedback}</p>}
          {saveError && <p className="calendar-feedback neg-text" role="alert">{saveError}</p>}

          {loading ? (
            <div className="calendar-sidebar-loading">
              Carregando atividades...
            </div>
          ) : selectedEvents.length === 0 ? (
            <div className="calendar-empty">
              <div className="calendar-empty-icon">
                <CalendarDays size={22} />
              </div>

              <strong>{error ? "Agenda indisponível" : filter === "all" ? "Dia livre" : "Sem atividades neste filtro"}</strong>
              {!error && <p>{filter === "all" ? "Nenhum item registrado para esta data." : "Selecione Tudo para ver as outras atividades."}</p>}
            </div>
          ) : (
            <div className="calendar-events-list">
              {selectedEvents.map((event) => (
                <article
                  className={`calendar-event-card ${event.type}`}
                  key={`${event.type}-${event.id}`}
                >
                  <div className="calendar-event-card-top">
                    <div className={`calendar-event-icon ${event.type}`}>
                      {getEventIcon(event.type)}
                    </div>

                    <span className="calendar-event-type">
                      {getEventLabel(event.type)}
                    </span>
                  </div>

                  <h4>{event.title}</h4>
                  <p>{event.description}</p>

                  {event.type === "task" && event.status === "completed" && (
                    <span className="calendar-event-status">Concluída</span>
                  )}

                  {event.type === "goal" && (
                    <span className="calendar-event-status">
                      {event.status === "completed"
                        ? "Concluída"
                        : "Em acompanhamento"}
                    </span>
                  )}

                  {event.type === "study" && (
                    <span className="calendar-event-status">
                      <Clock3 size={13} /> Sessão registrada
                    </span>
                  )}
                </article>
              ))}
            </div>
          )}

          </div>
        </aside>
      </div>
    </section>
  );
}

export default Calendar;
