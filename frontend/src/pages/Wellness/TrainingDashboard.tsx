import { useState } from "react";
import { Activity, ArrowRight, CalendarDays, CircleCheck, Crosshair, Dumbbell, Play, Sparkles, Timer } from "lucide-react";
import type { CardioRecord } from "./wellnessRecords";
import { dayKey } from "./wellness";
import "./TrainingDashboard.css";

type Visit = { day: string; title: string; photo: string; done: Record<string, boolean> };
type Recommendation = { title: string; description: string; action: string; open: () => void };
type Props = {
  visits: Visit[];
  cardio: CardioRecord[];
  goal: string;
  weeklyGoal: number;
  plan?: { name: string; exercises: unknown[] };
  todayCompleted: number;
  recommendation: Recommendation;
  busy: boolean;
  onSession: () => void;
  onCardio: () => void;
  onCalendar: () => void;
};

const shortDate = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });
const fullDate = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const labelFor = (date: string) => shortDate.format(new Date(date + "T12:00"));
const plural = (count: number, singular: string, pluralForm: string) => `${count} ${count === 1 ? singular : pluralForm}`;

export default function TrainingDashboard({
  visits, cardio, goal, weeklyGoal, plan, todayCompleted, recommendation, busy, onSession, onCardio, onCalendar,
}: Props) {
  const [range, setRange] = useState(7);
  const [metric, setMetric] = useState<"exercises" | "minutes">("exercises");
  const [selectedDay, setSelectedDay] = useState<string>();
  const today = new Date();
  const todayKey = dayKey(today);
  const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (today.getDay() + 6) % 7);
  const sessions = visits.filter((visit) => visit.photo || Object.values(visit.done).some(Boolean));
  const activeDays = new Set([...sessions.map((visit) => visit.day), ...cardio.map((entry) => entry.date)]);
  const weekDays = [...activeDays].filter((day) => day >= dayKey(monday) && day <= todayKey).length;
  const days = Array.from({ length: range }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - range + 1 + i);
    const key = dayKey(date);
    return {
      key, date,
      exercises: sessions.filter((visit) => visit.day === key).reduce((sum, visit) => sum + Object.values(visit.done).filter(Boolean).length, 0),
      minutes: cardio.filter((entry) => entry.date === key).reduce((sum, entry) => sum + entry.minutes, 0),
    };
  });
  const selected = days.find((day) => day.key === selectedDay) ?? days.at(-1)!;
  const total = days.reduce((sum, day) => sum + day[metric], 0);
  const step = Math.max(1, Math.ceil(Math.max(...days.map((day) => day[metric])) / 3));
  const chartMax = step * 3;
  const recent = [
    ...sessions.map((visit) => ({ day: visit.day, title: visit.title, detail: visit.photo ? "Check-in com foto" : "Exercícios concluídos", type: "strength" })),
    ...cardio.map((entry) => ({ day: entry.date, title: entry.equipment, detail: `${entry.minutes} min · ${entry.intensity}`, type: "cardio" })),
  ].sort((a, b) => b.day.localeCompare(a.day)).slice(0, 4);
  const canStart = Boolean(plan?.exercises.length);
  const started = canStart && todayCompleted > 0 && todayCompleted < (plan?.exercises.length ?? 0);
  const complete = canStart && todayCompleted === plan?.exercises.length;

  return (
    <div className="train-dashboard">
      <section className="train-command" aria-labelledby="train-today">
        <div className="train-orbit" aria-hidden="true"><span /><span /><span /><Dumbbell size={72} strokeWidth={1} /></div>
        <div className="train-command-content">
          <span className="train-date"><CalendarDays size={15} />{fullDate.format(today)}</span>
          <h2 id="train-today">{complete ? "Treino de hoje concluído" : started ? "Continue de onde parou" : "Seu próximo treino"}</h2>
          <p>{canStart ? plan?.name : recommendation.title}</p>
          {canStart && <div className="train-today-progress">
            <progress value={todayCompleted} max={plan!.exercises.length} aria-label="Exercícios concluídos hoje" />
            <span>{todayCompleted}/{plan!.exercises.length} exercícios concluídos</span>
          </div>}
          <div className="train-actions">
            <button type="button" className="train-gold" disabled={busy} onClick={canStart ? onSession : recommendation.open}>
              {complete ? <CircleCheck size={17} /> : <Play size={17} />}
              {complete ? "Ver sessão" : started ? "Retomar sessão" : canStart ? "Iniciar sessão" : recommendation.action}
            </button>
            {recommendation.action !== "Abrir programa" || canStart ? <button type="button" className="train-quiet" onClick={onCardio}><Timer size={17} /> Cardio programado</button> : null}
          </div>
        </div>
      </section>

      <div className="train-insights">
        <section className="train-card train-activity" aria-labelledby="train-activity">
          <div className="train-card-header">
            <div><h2 id="train-activity">Ritmo de treino</h2><p>{labelFor(days[0].key)} – {labelFor(todayKey)}</p></div>
            <div className="train-switch" role="group" aria-label="Período do gráfico">
              {[7, 14].map((value) => <button type="button" key={value} aria-pressed={range === value} onClick={() => { setRange(value); setSelectedDay(undefined); }}>{value} dias</button>)}
            </div>
          </div>
          <div className="train-chart-tools">
            <strong>{total}<small>{metric === "exercises" ? " exercícios" : " min de cardio"}</small></strong>
            <div className="train-switch" role="group" aria-label="Dados do gráfico">
              <button type="button" aria-pressed={metric === "exercises"} onClick={() => setMetric("exercises")}>Exercícios</button>
              <button type="button" aria-pressed={metric === "minutes"} onClick={() => setMetric("minutes")}>Cardio</button>
            </div>
          </div>
          <div className="train-chart">
            <div className="train-axis" aria-hidden="true">{[3, 2, 1, 0].map((level) => <span key={level}>{level * step}</span>)}</div>
            <div className="train-bars" data-series={metric}>
              {days.map((day, index) => <button type="button" key={day.key} aria-pressed={selected.key === day.key}
                aria-label={`${fullDate.format(day.date)}, ${metric === "exercises" ? plural(day.exercises, "exercício", "exercícios") : `${day.minutes} minutos de cardio`}`}
                onClick={() => setSelectedDay(day.key)}>
                <span className="train-bar-track"><span className="train-bar" data-empty={day[metric] === 0} style={{ height: `${day[metric] / chartMax * 100}%` }} /></span>
                <span className="train-bar-label" data-sparse={range > 7 && index % 2 !== 0 && index !== range - 1}>{day.date.getDate()}</span>
              </button>)}
            </div>
          </div>
          <p className="train-chart-detail" aria-live="polite">
            <strong>{labelFor(selected.key)}</strong><span>{plural(selected.exercises, "exercício concluído", "exercícios concluídos")}</span><span>{selected.minutes} min de cardio</span>
          </p>
        </section>

        <section className="train-card train-week" aria-labelledby="train-week">
          <div className="train-card-header"><div><h2 id="train-week">Meta da semana</h2><p>A partir de segunda-feira</p></div><Crosshair size={20} /></div>
          <div className="train-ring" style={{ background: `conic-gradient(#ffdc8e, #bd7c33 ${Math.min(weekDays / weeklyGoal, 1) * 100}%, var(--train-track) 0)` }}>
            <div><strong>{weekDays}<small>/{weeklyGoal}</small></strong><span>{weekDays === 1 ? "dia ativo" : "dias ativos"}</span></div>
          </div>
          <p>{weekDays >= weeklyGoal ? "Você atingiu a meta desta semana." : `Falta${weeklyGoal - weekDays === 1 ? "" : "m"} ${plural(weeklyGoal - weekDays, "dia", "dias")} para sua meta.`}</p>
          <small>Conta dias com check-in, exercício marcado ou cardio salvo.</small>
        </section>
      </div>

      <div className="train-insights">
        <section className="train-card train-recommendation">
          <div className="train-card-header"><div><h2>Treino recomendado</h2><p>{goal}</p></div><Sparkles size={20} /></div>
          <h3>{recommendation.title}</h3><p>{recommendation.description}</p>
          {canStart && <button type="button" className="train-quiet" disabled={busy} onClick={recommendation.open}>{recommendation.action}<ArrowRight size={16} /></button>}
        </section>
        <section className="train-card train-history">
          <div className="train-card-header"><div><h2>Últimos registros</h2></div><button type="button" className="train-link" onClick={onCalendar}>Calendário<ArrowRight size={15} /></button></div>
          {recent.length ? <ul>{recent.map((entry, index) => <li key={`${entry.day}:${index}`}>
            {entry.type === "cardio" ? <Activity size={17} /> : <Dumbbell size={17} />}
            <span><strong>{entry.title}</strong><small>{entry.detail}</small></span><time dateTime={entry.day}>{labelFor(entry.day)}</time>
          </li>)}</ul> : <p>Seus treinos e cardios aparecem aqui depois do primeiro registro.</p>}
        </section>
      </div>
    </div>
  );
}
