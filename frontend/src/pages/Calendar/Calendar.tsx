import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Clock3,
  BookOpen,
  Target,
  ListTodo,
  LoaderCircle,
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
  time?: string;
};

const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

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

  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [subjects, setSubjects] = useState<StudySubject[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
      .filter((task) => task.due_date)
      .map((task) => ({
        id: task.id,
        title: task.title,
        date: task.due_date!,
        description: `Prioridade: ${task.priority}`,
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

  /* Índice por dia: evita varrer todos os eventos para cada célula */
  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();

    for (const event of events) {
      const list = map.get(event.date) ?? [];
      list.push(event);
      map.set(event.date, list);
    }

    return map;
  }, [events]);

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

  const monthEvents = events.filter((event) => {
    const eventDate = new Date(`${event.date}T00:00:00`);

    return (
      eventDate.getMonth() === currentDate.getMonth() &&
      eventDate.getFullYear() === currentDate.getFullYear()
    );
  });

  function changeMonth(direction: number) {
    setCurrentDate((previous) => {
      return new Date(previous.getFullYear(), previous.getMonth() + direction, 1);
    });
  }

  function goToToday() {
    const today = new Date();

    setCurrentDate(today);
    setSelectedDate(dateToKey(today));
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
          <p>Tarefas, metas e sessões de estudo organizadas por dia.</p>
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

      <div className="calendar-layout">
        <section className="calendar-main" aria-label="Calendário mensal">
          <div className="calendar-month-header">
            <div>
              <h2>{formatMonth(currentDate)}</h2>
              <span>{pluralize(monthEvents.length, "atividade", "atividades")} neste mês</span>
            </div>

            <div className="calendar-navigation">
              <button aria-label="Mês anterior" onClick={() => changeMonth(-1)}>
                <ChevronLeft size={18} />
              </button>

              <button aria-label="Próximo mês" onClick={() => changeMonth(1)}>
                <ChevronRight size={18} />
              </button>
            </div>
          </div>

          {loading ? (
            <div className="calendar-loading">
              <LoaderCircle className="calendar-spinner" size={20} />
              Carregando calendário...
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
                      onClick={() => setSelectedDate(day.key)}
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

          <div className="calendar-legend">
            <span>
              <i className="legend-dot task" /> Tarefas
            </span>
            <span>
              <i className="legend-dot goal" /> Metas
            </span>
            <span>
              <i className="legend-dot study" /> Estudos
            </span>
          </div>
        </section>

        <aside className="calendar-sidebar" aria-label="Agenda do dia">
          <div className="calendar-selected-heading">
            <span>{formatWeekday(selectedDay)}</span>
            <h3>{formatDate(selectedDay)}</h3>
            {!loading && (
              <small>
                {pluralize(selectedEvents.length, "atividade", "atividades")}
              </small>
            )}
          </div>

          {loading ? (
            <div className="calendar-sidebar-loading">
              Carregando atividades...
            </div>
          ) : selectedEvents.length === 0 ? (
            <div className="calendar-empty">
              <div className="calendar-empty-icon">
                <CalendarDays size={22} />
              </div>

              <strong>Dia livre</strong>
              <p>Nenhuma tarefa, meta ou sessão de estudo para esta data.</p>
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

          <div className="calendar-summary">
            <span>Resumo do mês</span>

            <div>
              <ListTodo size={15} />
              <span>Tarefas</span>
              <strong>
                {monthEvents.filter((event) => event.type === "task").length}
              </strong>
            </div>

            <div>
              <Target size={15} />
              <span>Metas</span>
              <strong>
                {monthEvents.filter((event) => event.type === "goal").length}
              </strong>
            </div>

            <div>
              <BookOpen size={15} />
              <span>Estudos</span>
              <strong>
                {monthEvents.filter((event) => event.type === "study").length}
              </strong>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}

export default Calendar;