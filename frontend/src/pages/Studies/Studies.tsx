import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, FormEvent, ReactNode } from "react";
import {
  Plus,
  BookOpen,
  Clock3,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
  Play,
  Square,
  Minus,
  Flame,
  ArrowUpRight,
  Target,
  Maximize2,
} from "lucide-react";

import studyService from "../../services/studyService";

import type {
  StudySubject,
  StudySubjectCreate,
  StudySession,
  StudySummary,
} from "../../types/study";

import "./Studies.css";

/* =========================================================
   Constantes e tipos
========================================================= */

const GOAL_KEY = "vyko.studies.weeklyGoalMinutes";
const TIMER_KEY = "vyko.studies.timer";
const DEFAULT_GOAL = 600;
const PAGE_SIZE = 15;

const SUBJECT_COLORS = [
  "#b98d5b",
  "#93a883",
  "#c97d66",
  "#d2ad66",
  "#7f9a93",
  "#8f8aa8",
  "#a98598",
  "#b8aa8c",
];

const DURATION_PRESETS = [25, 45, 60, 90, 120];

const emptySummary: StudySummary = {
  total_minutes: 0,
  total_hours: 0,
  total_sessions: 0,
  subjects_count: 0,
  today_minutes: 0,
  week_minutes: 0,
  month_minutes: 0,
};

const emptySubjectForm: StudySubjectCreate = {
  name: "",
  description: "",
  color: SUBJECT_COLORS[0],
};

type TimerState = { subjectId: string; startedAt: number; duration?: number; pausedAt?: number; pausedMs?: number; intention?: string };

const FOCUS_LENGTHS = [15, 25, 50] as const;

function focusMilliseconds(timer: TimerState, now: number) {
  const elapsed = Math.max(0, (timer.pausedAt ?? now) - timer.startedAt - (timer.pausedMs ?? 0));
  return timer.duration ? Math.min(elapsed, timer.duration * 60_000) : elapsed;
}

/* =========================================================
   Utilidades de data e formatação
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

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  if (hours === 0) return `${rest} min`;
  if (rest === 0) return `${hours}h`;

  return `${hours}h ${rest}min`;
}

function formatCompact(minutes: number) {
  if (minutes <= 0) return "";
  if (minutes < 60) return `${minutes}m`;

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return rest === 0 ? `${hours}h` : `${hours}h${String(rest).padStart(2, "0")}`;
}

function formatClock(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const parts = hours > 0 ? [hours, minutes, seconds] : [minutes, seconds];
  return parts.map((part) => String(part).padStart(2, "0")).join(":");
}

function formatDayLabel(key: string, todayKey: string) {
  if (key === todayKey) return "Hoje";
  if (key === addDays(todayKey, -1)) return "Ontem";

  return parseKey(key).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function readGoal() {
  try {
    const stored = Number(localStorage.getItem(GOAL_KEY));
    return Number.isFinite(stored) && stored >= 60 ? stored : DEFAULT_GOAL;
  } catch {
    return DEFAULT_GOAL;
  }
}

function readTimer(): TimerState | null {
  try {
    const raw = localStorage.getItem(TIMER_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as TimerState;
    return parsed.subjectId && Number.isFinite(parsed.startedAt) ? parsed : null;
  } catch {
    return null;
  }
}

/* =========================================================
   Modal reutilizável
========================================================= */

type ModalProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

function Modal({ title, onClose, children }: ModalProps) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="study-modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="study-modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="study-modal-header">
          <h2>{title}</h2>
          <button type="button" onClick={onClose} aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

/* =========================================================
   Página
========================================================= */

function Studies({ startWithForm = false, initialFocusLength = 25 }: { startWithForm?: boolean; initialFocusLength?: (typeof FOCUS_LENGTHS)[number] }) {
  const [subjects, setSubjects] = useState<StudySubject[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [summary, setSummary] = useState<StudySummary>(emptySummary);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [subjectModalOpen, setSubjectModalOpen] = useState(startWithForm);
  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<StudySubject | null>(null);
  const [subjectForm, setSubjectForm] = useState<StudySubjectCreate>(emptySubjectForm);

  const [sessionForm, setSessionForm] = useState({
    subject_id: "",
    duration_minutes: 60,
    study_date: new Date().toLocaleDateString("en-CA"),
    notes: "",
  });

  const [weeklyGoal, setWeeklyGoal] = useState(readGoal);
  const [timer, setTimer] = useState<TimerState | null>(readTimer);
  const [timerSubjectId, setTimerSubjectId] = useState("");
  const [focusLength, setFocusLength] = useState<(typeof FOCUS_LENGTHS)[number]>(initialFocusLength);
  const [intention, setIntention] = useState("");
  const [focusMode, setFocusMode] = useState(false);
  const clockDialog = useRef<HTMLDialogElement>(null);
  const [now, setNow] = useState(() => Date.now());

  const [historyFilter, setHistoryFilter] = useState("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  /* ---------- Dados ---------- */

  const loadData = useCallback(async () => {
    try {
      const [subjectsData, sessionsData, summaryData] = await Promise.all([
        studyService.getSubjects(),
        studyService.getSessions(),
        studyService.getSummary(),
      ]);

      setSubjects(subjectsData);
      setError("");
      setSessions(sessionsData);
      setSummary(summaryData);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os dados de estudos."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadData(), 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  /* ---------- Persistência local (meta e cronômetro) ---------- */

  useEffect(() => {
    try {
      localStorage.setItem(GOAL_KEY, String(weeklyGoal));
    } catch {
      /* armazenamento indisponível: segue sem persistir */
    }
  }, [weeklyGoal]);

  useEffect(() => {
    try {
      if (timer) localStorage.setItem(TIMER_KEY, JSON.stringify(timer));
      else localStorage.removeItem(TIMER_KEY);
    } catch {
      /* idem */
    }
  }, [timer]);

  useEffect(() => {
    if (!timer || timer.pausedAt) return;

    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [timer]);

  /* ---------- Derivados ---------- */

  const activeSubjects = useMemo(
    () => subjects.filter((subject) => subject.is_active),
    [subjects]
  );

  const subjectMap = useMemo(
    () => new Map(subjects.map((subject) => [subject.id, subject])),
    [subjects]
  );

  const todayKey = keyOf(new Date());

  const analytics = useMemo(() => {
    const byDay = new Map<string, number>();
    const bySubject = new Map<string, { minutes: number; count: number; last: string; week: number }>();

    const dow = (parseKey(todayKey).getDay() + 6) % 7;
    const weekStart = addDays(todayKey, -dow);

    for (const session of sessions) {
      const day = session.study_date.slice(0, 10);
      byDay.set(day, (byDay.get(day) ?? 0) + session.duration_minutes);

      const entry = bySubject.get(session.subject_id) ?? { minutes: 0, count: 0, last: "", week: 0 };
      entry.minutes += session.duration_minutes;
      entry.count += 1;
      if (day > entry.last) entry.last = day;
      if (day >= weekStart && day <= todayKey) entry.week += session.duration_minutes;
      bySubject.set(session.subject_id, entry);
    }

    let week = 0;
    for (const [day, minutes] of byDay) {
      if (day >= weekStart && day <= todayKey) week += minutes;
    }

    const last7 = Array.from({ length: 7 }, (_, i) => {
      const key = addDays(todayKey, i - 6);
      return {
        key,
        minutes: byDay.get(key) ?? 0,
        label: parseKey(key).toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""),
      };
    });

    /* sequências */
    let current = 0;
    let cursor = byDay.has(todayKey) ? todayKey : addDays(todayKey, -1);
    while (byDay.has(cursor)) {
      current += 1;
      cursor = addDays(cursor, -1);
    }

    const days = [...byDay.keys()].sort();
    let best = 0;
    let run = 0;
    days.forEach((day, i) => {
      run = i > 0 && daysBetween(days[i - 1], day) === 1 ? run + 1 : 1;
      if (run > best) best = run;
    });

    return {
      today: byDay.get(todayKey) ?? 0,
      week,
      last7,
      max7: Math.max(1, ...last7.map((d) => d.minutes)),
      current,
      best,
      bySubject,
      daysLeft: 7 - dow,
    };
  }, [sessions, todayKey]);

  const totalSubjectMinutes = activeSubjects.reduce(
    (sum, subject) => sum + (analytics.bySubject.get(subject.id)?.minutes ?? 0),
    0
  );

  const goalRemaining = Math.max(0, weeklyGoal - analytics.week);
  const goalPercent = Math.min(100, Math.round((analytics.week / weeklyGoal) * 100));
  const perDay = Math.ceil(goalRemaining / analytics.daysLeft);

  const suggestedSubjectId = useMemo(() => {
    let best: { id: string; last: string } | null = null;

    for (const subject of activeSubjects) {
      const last = analytics.bySubject.get(subject.id)?.last ?? "";
      if (!best || last > best.last) best = { id: subject.id, last };
    }

    return best?.id ?? "";
  }, [activeSubjects, analytics.bySubject]);

  const reviewSubject = useMemo(() => {
    const candidates = activeSubjects.map((subject) => ({
      subject,
      last: analytics.bySubject.get(subject.id)?.last ?? "",
    }));
    candidates.sort((first, second) => first.last.localeCompare(second.last));
    return candidates[0];
  }, [activeSubjects, analytics.bySubject]);

  const filteredSessions = useMemo(
    () =>
      sessions
        .filter((s) => historyFilter === "all" || s.subject_id === historyFilter)
        .slice()
        .sort((a, b) => b.study_date.localeCompare(a.study_date)),
    [sessions, historyFilter]
  );

  const historyGroups = useMemo(() => {
    const groups = new Map<string, StudySession[]>();

    for (const session of filteredSessions.slice(0, visibleCount)) {
      const day = session.study_date.slice(0, 10);
      const list = groups.get(day) ?? [];
      list.push(session);
      groups.set(day, list);
    }

    return [...groups.entries()];
  }, [filteredSessions, visibleCount]);

  const timerSubject = timer ? subjectMap.get(timer.subjectId) : undefined;
  const elapsedSeconds = timer ? Math.floor(focusMilliseconds(timer, now) / 1000) : 0;
  const remainingSeconds = timer?.duration ? timer.duration * 60 - elapsedSeconds : null;
  const clockProgress = timer?.duration ? (elapsedSeconds / (timer.duration * 60)) * 100 : 0;
  const clockFaceStyle = { "--clock-progress": `${clockProgress}%` } as CSSProperties;
  const clockDisplay = formatClock(timer ? (remainingSeconds ?? elapsedSeconds) : focusLength * 60);
  const clockStatus = remainingSeconds === 0 ? "Sessão concluída" : timer?.pausedAt ? "Em pausa" : timer ? "Em foco" : "Tempo de foco";
  const selectedTimerSubject = activeSubjects.some((subject) => subject.id === timerSubjectId) ? timerSubjectId : suggestedSubjectId;

  /* ---------- Ações: matérias ---------- */

  function openCreateSubject() {
    setEditingSubject(null);
    setSubjectForm({ ...emptySubjectForm });
    setSubjectModalOpen(true);
  }

  function openEditSubject(subject: StudySubject) {
    setEditingSubject(subject);
    setSubjectForm({
      name: subject.name,
      description: subject.description || "",
      color: subject.color,
    });
    setSubjectModalOpen(true);
  }

  async function handleSubjectSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!subjectForm.name.trim()) return;

    try {
      setSaving(true);
      setError("");

      if (editingSubject) {
        await studyService.updateSubject(editingSubject.id, subjectForm);
      } else {
        await studyService.createSubject(subjectForm);
      }

      setSubjectModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar a matéria.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteSubject(subject: StudySubject) {
    const confirmed = window.confirm(
      `Excluir a matéria "${subject.name}"? As sessões relacionadas também serão excluídas.`
    );

    if (!confirmed) return;

    try {
      setError("");
      if (timer?.subjectId === subject.id) setTimer(null);
      await studyService.deleteSubject(subject.id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível excluir a matéria.");
    }
  }

  /* ---------- Ações: sessões ---------- */

  function openSessionModal() {
    setSessionForm({
      subject_id: suggestedSubjectId,
      duration_minutes: 60,
      study_date: new Date().toLocaleDateString("en-CA"),
      notes: "",
    });
    setSessionModalOpen(true);
  }

  async function handleSessionSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const minutes = Math.round(Number(sessionForm.duration_minutes));

    if (!sessionForm.subject_id || !Number.isFinite(minutes) || minutes < 1) return;

    try {
      setSaving(true);
      setError("");

      await studyService.createSession({
        subject_id: sessionForm.subject_id,
        duration_minutes: minutes,
        study_date: sessionForm.study_date,
        notes: sessionForm.notes.trim() || null,
      });

      setSessionModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível registrar a sessão.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteSession(session: StudySession) {
    if (!window.confirm("Excluir este registro de estudo?")) return;

    try {
      setError("");
      await studyService.deleteSession(session.id);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível excluir a sessão.");
    }
  }

  /* ---------- Cronômetro ---------- */

  function startTimer() {
    if (!selectedTimerSubject) return;

    const startedAt = Date.now();
    setNow(startedAt);
    setTimer({ subjectId: selectedTimerSubject, startedAt, duration: focusLength, intention: intention.trim() });
    setFocusMode(true);
  }

  function togglePause() {
    if (!timer) return;
    const timestamp = Date.now();
    setNow(timestamp);
    setTimer(timer.pausedAt
      ? { ...timer, pausedAt: undefined, pausedMs: (timer.pausedMs ?? 0) + timestamp - timer.pausedAt }
      : { ...timer, pausedAt: timestamp });
  }

  async function finishTimer() {
    if (!timer || saving) return;

    const minutes = Math.min(1440, Math.max(1, Math.round(focusMilliseconds(timer, Date.now()) / 60_000)));

    try {
      setSaving(true);
      setError("");

      await studyService.createSession({
        subject_id: timer.subjectId,
        duration_minutes: minutes,
        study_date: keyOf(new Date(timer.startedAt)),
        notes: timer.intention || null,
      });

      clockDialog.current?.close();
      setTimer(null);
      setFocusMode(false);
      setIntention("");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar a sessão. O cronômetro continua ativo."
      );
    } finally {
      setSaving(false);
    }
  }

  function discardTimer() {
    if (window.confirm("Descartar o tempo deste cronômetro sem salvar?")) {
      setTimer(null);
      setFocusMode(false);
    }
  }

  /* =========================================================
     Render
  ========================================================= */

  const hasSubjects = activeSubjects.length > 0;

  return (
    <section className={`studies-page${timer && focusMode ? " studies-focus-mode" : ""}`}>
      <dialog
        ref={clockDialog}
        className="study-clock-dialog"
        aria-labelledby="study-clock-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
      >
        <div className="study-clock-stage">
          <button type="button" className="study-clock-close study-secondary-button" aria-label="Fechar relógio ampliado" onClick={() => clockDialog.current?.close()}>
            <X size={19} aria-hidden="true" />
          </button>
          <h2 id="study-clock-title">{clockStatus}</h2>
          <div className="study-clock-large study-clock-face" style={clockFaceStyle} data-hours={clockDisplay.length > 5 || undefined} role="timer">
            <span className="study-clock-digits">{clockDisplay}</span>
          </div>
          {timer?.duration && (
            <progress className="study-clock-line" aria-label="Progresso da sessão" value={elapsedSeconds} max={timer.duration * 60} />
          )}
          {(timer ? timer.intention : intention.trim()) && <p>{timer ? timer.intention : intention.trim()}</p>}
          {error && <p role="alert">{error}</p>}
          <div className="study-timer-actions">
            {timer ? (
              <>
                {remainingSeconds !== 0 && (
                  <button type="button" className="study-secondary-button" onClick={togglePause} disabled={saving}>
                    {timer.pausedAt ? "Retomar" : "Pausar"}
                  </button>
                )}
                <button type="button" className="study-primary-button" onClick={finishTimer} disabled={saving}>
                  {saving ? "Salvando..." : "Encerrar e salvar"}
                </button>
              </>
            ) : (
              <button type="button" className="study-primary-button" onClick={startTimer} disabled={!selectedTimerSubject}>
                <Play size={15} aria-hidden="true" />
                Iniciar foco
              </button>
            )}
          </div>
        </div>
      </dialog>
      <header className="studies-header">
        <div>
          <h1>Estudos</h1>
          <p>Prepare sua próxima sessão e acompanhe seu ritmo de estudo.</p>
        </div>

        <div className="studies-header-actions">
          <button className="study-secondary-button" id="module-create" onClick={openCreateSubject}>
            <Plus size={16} />
            Nova matéria
          </button>

          <button className="study-primary-button" onClick={openSessionModal} disabled={!hasSubjects}>
            <Plus size={16} />
            Registrar estudo
          </button>
        </div>
      </header>

      {error && (
        <div className="studies-error" role="alert">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Fechar aviso">
            <X size={16} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="studies-loading">
          <LoaderCircle size={22} className="study-spinner" />
          Carregando seus estudos...
        </div>
      ) : !hasSubjects ? (
        <div className="study-panel studies-empty">
          <div className="studies-empty-icon">
            <BookOpen size={24} />
          </div>
          <h3>Comece pela primeira matéria</h3>
          <p>
            Cadastre o que você está estudando. Depois disso, o cronômetro, a meta semanal e o
            histórico passam a funcionar automaticamente.
          </p>
          <button className="study-primary-button" onClick={openCreateSubject}>
            <Plus size={16} />
            Criar matéria
          </button>
        </div>
      ) : (
        <>
          <section className="study-panel study-timer" aria-labelledby="study-focus-title">
            <div className="study-panel-head">
              <div>
                <h2 id="study-focus-title">{timer ? "Sessão de foco" : "Prepare sua sessão"}</h2>
              </div>
              {timer && <button type="button" className="study-secondary-button" onClick={() => setFocusMode((enabled) => !enabled)}>{focusMode ? "Ver área de estudos" : "Modo foco"}</button>}
            </div>

            {timer ? (
              <div className="study-timer-running">
                <span className="study-timer-subject">
                  <i style={{ background: timerSubject?.color || SUBJECT_COLORS[0] }} />
                  {timerSubject?.name || "Matéria removida"}
                </span>

                <button type="button" className="study-clock-trigger study-clock-face" style={clockFaceStyle} data-hours={clockDisplay.length > 5 || undefined} aria-haspopup="dialog" onClick={() => clockDialog.current?.showModal()}>
                  <strong className="study-clock">{clockDisplay}</strong>
                  <Maximize2 size={16} aria-hidden="true" />
                </button>

                {timer.intention && <p className="study-focus-intention">{timer.intention}</p>}
                <p className="study-focus-status" role="status">{remainingSeconds === 0 ? "Bloco concluído. Salve a sessão quando estiver pronto." : timer.pausedAt ? "Em pausa" : "Sessão em andamento"}</p>
                {timer.duration && <progress className="study-focus-progress" aria-label="Progresso do bloco" value={elapsedSeconds} max={timer.duration * 60} />}
                <div className="study-timer-actions">
                  {remainingSeconds !== 0 && <button type="button" className="study-secondary-button" onClick={togglePause} disabled={saving}>{timer.pausedAt ? "Retomar" : "Pausar"}</button>}
                  <button className="study-primary-button" onClick={finishTimer} disabled={saving}>
                    <Square size={15} />
                    {saving ? "Salvando..." : "Encerrar e salvar"}
                  </button>
                  <button className="study-secondary-button" onClick={discardTimer} disabled={saving}>
                    Descartar
                  </button>
                </div>
              </div>
            ) : (
              <div className="study-timer-idle">
                <div className="study-setup-fields">
                  <label htmlFor="study-timer-subject">Matéria</label>
                  <select
                    id="study-timer-subject"
                    value={selectedTimerSubject}
                    onChange={(event) => setTimerSubjectId(event.target.value)}
                  >
                    {activeSubjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name}
                      </option>
                    ))}
                  </select>

                  <fieldset className="study-focus-presets">
                    <legend>Duração do bloco</legend>
                    <div className="segmented">
                      {FOCUS_LENGTHS.map((minutes) => <button key={minutes} type="button" aria-pressed={focusLength === minutes} onClick={() => setFocusLength(minutes)}>{minutes} min</button>)}
                    </div>
                  </fieldset>
                  <label htmlFor="study-focus-intention">O que você quer concluir? <small>Opcional</small></label>
                  <input id="study-focus-intention" value={intention} maxLength={200} placeholder="Ex.: Resolver 5 exercícios" onChange={(event) => setIntention(event.target.value)} />
                </div>

                <div className="study-launch">
                  <button type="button" className="study-clock-trigger study-clock-face" style={clockFaceStyle} data-hours={clockDisplay.length > 5 || undefined} aria-haspopup="dialog" onClick={() => clockDialog.current?.showModal()}>
                    <span>Tempo de foco</span>
                    <strong className="study-clock">{clockDisplay}</strong>
                    <Maximize2 size={16} aria-hidden="true" />
                  </button>
                  <button className="study-primary-button" onClick={startTimer}>
                    <Play size={15} aria-hidden="true" />
                    Iniciar foco
                  </button>
                </div>
              </div>
            )}
            {!timer && reviewSubject && (
              <div className="study-recommendation">
                <div className="study-recommendation-icon"><Target size={19} aria-hidden="true" /></div>
                <div className="study-recommendation-copy">
                  <span>Sugestão de estudo</span>
                  <strong>{reviewSubject.subject.name}</strong>
                  <small>{reviewSubject.last
                    ? `Última sessão em ${parseKey(reviewSubject.last).toLocaleDateString("pt-BR")}`
                    : "Ainda sem sessões registradas"}</small>
                </div>
                <button type="button" className="study-secondary-button" onClick={() => {
                  setTimerSubjectId(reviewSubject.subject.id);
                  document.getElementById("study-timer-subject")?.focus();
                }}>
                  Selecionar <ArrowUpRight size={15} aria-hidden="true" />
                </button>
              </div>
            )}
          </section>

          {/* ---------- Ritmo + cronômetro ---------- */}
            <section className="study-panel study-rhythm">
              <div className="study-panel-head">
                <div>
                  <h2>Ritmo de estudo</h2>
                  <p>Últimos 7 dias</p>
                </div>
              </div>

              <div className="study-chart" role="img" aria-label={analytics.last7.map((day) => day.label + ": " + formatDuration(day.minutes)).join(", ")}>
                {analytics.last7.map((day) => (
                  <div
                    key={day.key}
                    className={`study-day ${day.key === todayKey ? "today" : ""}`}
                    title={`${day.label}: ${formatDuration(day.minutes)}`}
                  >
                    <span className="study-day-value">{formatCompact(day.minutes)}</span>
                    <div className="study-day-track">
                      <i style={{ height: `${(day.minutes / analytics.max7) * 100}%` }} />
                    </div>
                    <span className="study-day-label">{day.label}</span>
                  </div>
                ))}
              </div>

              <div className="study-goal">
                <div className="study-goal-head">
                  <div>
                    <span className="study-goal-title">Meta semanal</span>
                    <strong>
                      {formatDuration(analytics.week)} <em>de {formatDuration(weeklyGoal)}</em>
                    </strong>
                  </div>

                  <div className="study-stepper" role="group" aria-label="Ajustar meta semanal">
                    <button
                      onClick={() => setWeeklyGoal((g) => Math.max(60, g - 60))}
                      aria-label="Diminuir meta em 1 hora"
                    >
                      <Minus size={15} />
                    </button>
                    <button
                      onClick={() => setWeeklyGoal((g) => Math.min(6000, g + 60))}
                      aria-label="Aumentar meta em 1 hora"
                    >
                      <Plus size={15} />
                    </button>
                  </div>
                </div>

                <div
                  className={`study-meter ${goalRemaining === 0 ? "done" : ""}`}
                  role="progressbar"
                  aria-valuenow={goalPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progresso da meta semanal"
                >
                  <i style={{ width: `${goalPercent}%` }} />
                </div>

                <p className="study-goal-note">
                  {goalRemaining === 0
                    ? "Meta da semana concluída."
                    : `Faltam ${formatDuration(goalRemaining)}. Cerca de ${formatDuration(perDay)} por dia até domingo.`}
                </p>
              </div>
            </section>

          {/* ---------- Indicadores ---------- */}
          <section className="study-panel studies-stats" aria-label="Resumo">
            <div className="study-stat">
              <span>Hoje</span>
              <strong>{formatDuration(analytics.today)}</strong>
              <small>{analytics.today > 0 ? "Bom ritmo" : "Nada registrado ainda"}</small>
            </div>

            <div className="study-stat">
              <span>Meta semanal</span>
              <strong>{goalPercent}%</strong>
              <small>{formatDuration(analytics.week)} de {formatDuration(weeklyGoal)}</small>
            </div>

            <div className="study-stat">
              <span>Sequência</span>
              <strong className="study-streak">
                <Flame size={20} />
                {plural(analytics.current, "dia", "dias")}
              </strong>
              <small>Melhor: {plural(analytics.best, "dia", "dias")}</small>
            </div>

            <div className="study-stat">
              <span>Total estudado</span>
              <strong>{formatDuration(summary.total_minutes)}</strong>
              <small>
                {plural(summary.total_sessions, "sessão", "sessões")} em{" "}
                {plural(activeSubjects.length, "matéria", "matérias")}
              </small>
            </div>
          </section>

          {/* ---------- Matérias ---------- */}
          <section className="study-panel studies-content study-subject-library">
            <div className="study-panel-head">
              <div>
                <h2>Matérias</h2>
                <p>{plural(activeSubjects.length, "matéria ativa", "matérias ativas")}</p>
              </div>
            </div>

            <div className="study-subjects-grid">
              {activeSubjects.map((subject) => {
                const stats = analytics.bySubject.get(subject.id);
                const minutes = stats?.minutes ?? 0;
                const share = totalSubjectMinutes > 0 ? (minutes / totalSubjectMinutes) * 100 : 0;
                const since = stats?.last ? daysBetween(stats.last, todayKey) : null;

                const status =
                  since === null
                    ? "Ainda sem sessões"
                    : since === 0
                      ? "Estudada hoje"
                      : since === 1
                        ? "Estudada ontem"
                        : `Sem estudar há ${since} dias`;

                return (
                  <article
                    className="study-subject-card"
                    key={subject.id}
                    style={{ ["--c" as string]: subject.color }}
                  >
                    <div className="study-subject-top">
                      <h3>
                        <i />
                        {subject.name}
                      </h3>

                      <div className="study-subject-actions">
                        <button
                          aria-label={`Editar ${subject.name}`}
                          title="Editar matéria"
                          onClick={() => openEditSubject(subject)}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          aria-label={`Excluir ${subject.name}`}
                          title="Excluir matéria"
                          onClick={() => handleDeleteSubject(subject)}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    {subject.description && <p>{subject.description}</p>}

                    <dl className="study-subject-numbers">
                      <div>
                        <dt>Total</dt>
                        <dd>{formatDuration(minutes)}</dd>
                      </div>
                      <div>
                        <dt>Semana</dt>
                        <dd>{formatDuration(stats?.week ?? 0)}</dd>
                      </div>
                      <div>
                        <dt>Sessões</dt>
                        <dd>{stats?.count ?? 0}</dd>
                      </div>
                    </dl>

                    <div className="study-share" title={`${Math.round(share)}% do tempo total`}>
                      <i style={{ width: `${share}%` }} />
                    </div>

                    <div className={`study-subject-status ${since !== null && since >= 7 ? "stale" : ""}`}>
                      {status}
                    </div>
                    {!timer && <button type="button" className="study-secondary-button study-subject-focus" onClick={() => {
                      setTimerSubjectId(subject.id);
                      document.getElementById("study-timer-subject")?.focus();
                    }}><Play size={14} aria-hidden="true" /> Preparar sessão</button>}
                  </article>
                );
              })}
            </div>
          </section>

          {/* ---------- Histórico ---------- */}
          <section className="study-panel studies-content">
            <div className="study-panel-head study-history-head">
              <div>
                <h2>Histórico</h2>
                <p>{plural(filteredSessions.length, "sessão registrada", "sessões registradas")}</p>
              </div>

              <select
                className="study-history-filter"
                aria-label="Filtrar por matéria"
                value={historyFilter}
                onChange={(event) => {
                  setHistoryFilter(event.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
              >
                <option value="all">Todas as matérias</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </div>

            {filteredSessions.length === 0 ? (
              <div className="studies-history-empty">
                <Clock3 size={20} />
                <span>As sessões registradas aparecem aqui, agrupadas por dia.</span>
              </div>
            ) : (
              <>
                {historyGroups.map(([day, list]) => (
                  <div className="study-history-day" key={day}>
                    <div className="study-history-day-head">
                      <h3>{formatDayLabel(day, todayKey)}</h3>
                      <span>{formatDuration(list.reduce((s, x) => s + x.duration_minutes, 0))}</span>
                    </div>

                    <ul className="study-sessions-list">
                      {list.map((session) => {
                        const subject = subjectMap.get(session.subject_id);

                        return (
                          <li
                            className="study-session-item"
                            key={session.id}
                            style={{ ["--c" as string]: subject?.color || SUBJECT_COLORS[0] }}
                          >
                            <div className="study-session-info">
                              <strong>{subject?.name || "Matéria removida"}</strong>
                              {session.notes && <span>{session.notes}</span>}
                            </div>

                            <span className="study-session-duration">
                              {formatDuration(session.duration_minutes)}
                            </span>

                            <button
                              className="study-session-delete"
                              aria-label="Excluir sessão"
                              title="Excluir sessão"
                              onClick={() => handleDeleteSession(session)}
                            >
                              <Trash2 size={15} />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}

                {filteredSessions.length > visibleCount && (
                  <button
                    className="study-secondary-button study-more"
                    onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                  >
                    Mostrar mais
                  </button>
                )}
              </>
            )}
          </section>
        </>
      )}

      {/* ---------- Modais ---------- */}
      {subjectModalOpen && (
        <Modal
          title={editingSubject ? "Editar matéria" : "Nova matéria"}
          onClose={() => setSubjectModalOpen(false)}
        >
          <form onSubmit={handleSubjectSubmit}>
            <label>
              Nome
              <input
                autoFocus
                maxLength={120}
                placeholder="Ex.: Cálculo II"
                value={subjectForm.name}
                onChange={(event) => setSubjectForm({ ...subjectForm, name: event.target.value })}
                required
              />
            </label>

            <label>
              Descrição
              <textarea
                rows={3}
                placeholder="O que você quer dominar nesta matéria?"
                value={subjectForm.description || ""}
                onChange={(event) =>
                  setSubjectForm({ ...subjectForm, description: event.target.value })
                }
              />
            </label>

            <div className="study-field">
              <span>Cor</span>
              <div className="study-swatches" role="group" aria-label="Cor da matéria">
                {SUBJECT_COLORS.map((color) => (
                  <button
                    type="button"
                    key={color}
                    className={subjectForm.color === color ? "selected" : ""}
                    aria-label={`Cor ${color}`}
                    aria-pressed={subjectForm.color === color}
                    onClick={() => setSubjectForm({ ...subjectForm, color })}
                  >
                    <span className="button-swatch" style={{ background: color }} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>

            <div className="study-modal-actions">
              <button type="button" className="study-cancel-button" onClick={() => setSubjectModalOpen(false)}>
                Cancelar
              </button>
              <button type="submit" className="study-primary-button" disabled={saving}>
                {saving ? "Salvando..." : editingSubject ? "Salvar alterações" : "Criar matéria"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {sessionModalOpen && (
        <Modal title="Registrar estudo" onClose={() => setSessionModalOpen(false)}>
          <form onSubmit={handleSessionSubmit}>
            <label>
              Matéria
              <select
                value={sessionForm.subject_id}
                onChange={(event) => setSessionForm({ ...sessionForm, subject_id: event.target.value })}
                required
              >
                <option value="">Selecione uma matéria</option>
                {activeSubjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="study-field">
              <span>Duração</span>
              <div className="study-presets" role="group" aria-label="Durações rápidas">
                {DURATION_PRESETS.map((minutes) => (
                  <button
                    type="button"
                    key={minutes}
                    className={sessionForm.duration_minutes === minutes ? "selected" : ""}
                    aria-pressed={sessionForm.duration_minutes === minutes}
                    onClick={() => setSessionForm({ ...sessionForm, duration_minutes: minutes })}
                  >
                    {formatDuration(minutes)}
                  </button>
                ))}
              </div>
            </div>

            <div className="study-form-row">
              <label>
                Minutos
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={sessionForm.duration_minutes}
                  onChange={(event) =>
                    setSessionForm({ ...sessionForm, duration_minutes: Number(event.target.value) })
                  }
                  required
                />
              </label>

              <label>
                Data
                <input
                  type="date"
                  value={sessionForm.study_date}
                  onChange={(event) => setSessionForm({ ...sessionForm, study_date: event.target.value })}
                  required
                />
              </label>
            </div>

            <label>
              Anotações
              <textarea
                rows={3}
                placeholder="O que você estudou? O que ficou pendente?"
                value={sessionForm.notes}
                onChange={(event) => setSessionForm({ ...sessionForm, notes: event.target.value })}
              />
            </label>

            <div className="study-modal-actions">
              <button type="button" className="study-cancel-button" onClick={() => setSessionModalOpen(false)}>
                Cancelar
              </button>
              <button type="submit" className="study-primary-button" disabled={saving}>
                {saving ? "Registrando..." : "Salvar sessão"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}

export default Studies;
