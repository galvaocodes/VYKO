
import { useEffect, useState } from "react";
import {
  Plus,
  BookOpen,
  Clock3,
  CalendarDays,
  GraduationCap,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
  BookMarked,
  Timer,
  History,
  PlayCircle,
} from "lucide-react";

import studyService from "../../services/studyService";

import type {
  StudySubject,
  StudySubjectCreate,
  StudySession,
  StudySummary,
} from "../../types/study";

import "./Studies.css";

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
  color: "#A18A70",
};

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${remainingMinutes} min`;
  if (remainingMinutes === 0) return `${hours}h`;

  return `${hours}h ${remainingMinutes}min`;
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("pt-BR");
}

function Studies() {
  const [subjects, setSubjects] = useState<StudySubject[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [summary, setSummary] = useState<StudySummary>(emptySummary);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [sessionModalOpen, setSessionModalOpen] = useState(false);

  const [editingSubject, setEditingSubject] =
    useState<StudySubject | null>(null);

  const [subjectForm, setSubjectForm] =
    useState<StudySubjectCreate>(emptySubjectForm);

  const [sessionForm, setSessionForm] = useState({
    subject_id: "",
    duration_minutes: 60,
    study_date: new Date().toLocaleDateString("en-CA"),
    notes: "",
  });

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [subjectsData, sessionsData, summaryData] =
        await Promise.all([
          studyService.getSubjects(),
          studyService.getSessions(),
          studyService.getSummary(),
        ]);

      setSubjects(subjectsData);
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
  }

  useEffect(() => {
    loadData();
  }, []);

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

  async function handleSubjectSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!subjectForm.name.trim()) return;

    try {
      setSaving(true);
      setError("");

      if (editingSubject) {
        await studyService.updateSubject(
          editingSubject.id,
          subjectForm
        );
      } else {
        await studyService.createSubject(subjectForm);
      }

      setSubjectModalOpen(false);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar a matéria."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSessionSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!sessionForm.subject_id || sessionForm.duration_minutes <= 0) {
      return;
    }

    try {
      setSaving(true);
      setError("");

      await studyService.createSession({
        subject_id: sessionForm.subject_id,
        duration_minutes: Number(sessionForm.duration_minutes),
        study_date: sessionForm.study_date,
        notes: sessionForm.notes.trim() || null,
      });

      setSessionModalOpen(false);

      setSessionForm({
        subject_id: "",
        duration_minutes: 60,
        study_date: new Date().toLocaleDateString("en-CA"),
        notes: "",
      });

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível registrar a sessão."
      );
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
      await studyService.deleteSubject(subject.id);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir a matéria."
      );
    }
  }

  async function handleDeleteSession(session: StudySession) {
    if (!window.confirm("Excluir este registro de estudo?")) return;

    try {
      setError("");
      await studyService.deleteSession(session.id);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir a sessão."
      );
    }
  }

  const activeSubjects = subjects.filter((subject) => subject.is_active);

  const subjectMap = new Map(
    subjects.map((subject) => [subject.id, subject])
  );

  return (
    <main className="studies-page">
      <header className="studies-header">
        <div>
          <span className="studies-eyebrow">VYKO · DESENVOLVIMENTO PESSOAL</span>
          <h1>Estudos</h1>
          <p>
            Acompanhe seu aprendizado e construa sua evolução todos os dias.
          </p>
        </div>

        <button
          className="study-primary-button"
          onClick={() => setSessionModalOpen(true)}
          disabled={activeSubjects.length === 0}
        >
          <Plus size={17} />
          Registrar estudo
        </button>
      </header>

      {error && (
        <div className="studies-error" role="alert">
          {error}
        </div>
      )}

      <section className="studies-overview">
        <article className="study-stat-card">
          <div className="study-stat-icon">
            <Clock3 size={19} />
          </div>
          <span>Total estudado</span>
          <strong>{formatDuration(summary.total_minutes)}</strong>
          <small>{summary.total_sessions} sessões registradas</small>
        </article>

        <article className="study-stat-card">
          <div className="study-stat-icon">
            <CalendarDays size={19} />
          </div>
          <span>Hoje</span>
          <strong>{formatDuration(summary.today_minutes)}</strong>
          <small>Tempo de estudo diário</small>
        </article>

        <article className="study-stat-card">
          <div className="study-stat-icon">
            <Timer size={19} />
          </div>
          <span>Esta semana</span>
          <strong>{formatDuration(summary.week_minutes)}</strong>
          <small>Tempo acumulado na semana</small>
        </article>

        <article className="study-stat-card">
          <div className="study-stat-icon">
            <GraduationCap size={19} />
          </div>
          <span>Matérias ativas</span>
          <strong>{summary.subjects_count}</strong>
          <small>Disciplinas em andamento</small>
        </article>
      </section>

      <section className="studies-content">
        <div className="studies-section-heading">
          <div>
            <h2>Minhas matérias</h2>
            <p>Organize os assuntos que você está aprendendo.</p>
          </div>

          <button
            className="study-secondary-button"
            onClick={openCreateSubject}
          >
            <Plus size={16} />
            Nova matéria
          </button>
        </div>

        {loading ? (
          <div className="studies-loading">
            <LoaderCircle size={24} className="study-spinner" />
            Carregando seus estudos...
          </div>
        ) : activeSubjects.length === 0 ? (
          <div className="studies-empty">
            <div className="studies-empty-icon">
              <BookOpen size={27} />
            </div>
            <h3>Seu aprendizado começa aqui</h3>
            <p>
              Cadastre sua primeira matéria para começar a registrar suas
              sessões de estudo.
            </p>
            <button
              className="study-primary-button"
              onClick={openCreateSubject}
            >
              <Plus size={16} />
              Criar primeira matéria
            </button>
          </div>
        ) : (
          <div className="study-subjects-grid">
            {activeSubjects.map((subject) => {
              const subjectSessions = sessions.filter(
                (session) => session.subject_id === subject.id
              );

              const subjectMinutes = subjectSessions.reduce(
                (total, session) => total + session.duration_minutes,
                0
              );

              return (
                <article className="study-subject-card" key={subject.id}>
                  <div
                    className="study-subject-indicator"
                    style={{ backgroundColor: subject.color }}
                  />

                  <div className="study-subject-top">
                    <div className="study-subject-icon">
                      <BookMarked size={19} />
                    </div>

                    <div className="study-subject-actions">
                      <button
                        title="Editar matéria"
                        onClick={() => openEditSubject(subject)}
                      >
                        <Pencil size={15} />
                      </button>

                      <button
                        title="Excluir matéria"
                        onClick={() => handleDeleteSubject(subject)}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <h3>{subject.name}</h3>

                  <p>
                    {subject.description || "Nenhuma descrição adicionada."}
                  </p>

                  <div className="study-subject-footer">
                    <span>
                      <Clock3 size={14} />
                      {formatDuration(subjectMinutes)}
                    </span>

                    <span>
                      {subjectSessions.length} sessões
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section className="studies-content study-history-section">
        <div className="studies-section-heading">
          <div>
            <h2>Histórico de estudos</h2>
            <p>Acompanhe suas últimas sessões registradas.</p>
          </div>

          <History size={19} />
        </div>

        {loading ? (
          <div className="studies-loading">
            Carregando histórico...
          </div>
        ) : sessions.length === 0 ? (
          <div className="studies-history-empty">
            <PlayCircle size={23} />
            <span>Suas sessões de estudo aparecerão aqui.</span>
          </div>
        ) : (
          <div className="study-sessions-list">
            {sessions.map((session) => {
              const subject = subjectMap.get(session.subject_id);

              return (
                <article className="study-session-item" key={session.id}>
                  <div
                    className="study-session-indicator"
                    style={{
                      backgroundColor: subject?.color || "#A18A70",
                    }}
                  />

                  <div className="study-session-info">
                    <strong>{subject?.name || "Matéria removida"}</strong>

                    <span>
                      {formatDate(session.study_date)}
                      {session.notes ? ` · ${session.notes}` : ""}
                    </span>
                  </div>

                  <div className="study-session-duration">
                    <Clock3 size={15} />
                    {formatDuration(session.duration_minutes)}
                  </div>

                  <button
                    className="study-session-delete"
                    title="Excluir sessão"
                    onClick={() => handleDeleteSession(session)}
                  >
                    <Trash2 size={16} />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {subjectModalOpen && (
        <div
          className="study-modal-overlay"
          onMouseDown={() => setSubjectModalOpen(false)}
        >
          <div
            className="study-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="study-modal-header">
              <div>
                <span className="studies-eyebrow">VYKO · ESTUDOS</span>
                <h2>
                  {editingSubject ? "Editar matéria" : "Nova matéria"}
                </h2>
              </div>

              <button onClick={() => setSubjectModalOpen(false)}>
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubjectSubmit}>
              <label>
                Nome da matéria
                <input
                  autoFocus
                  maxLength={120}
                  placeholder="Ex.: Programação"
                  value={subjectForm.name}
                  onChange={(event) =>
                    setSubjectForm({
                      ...subjectForm,
                      name: event.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Descrição
                <textarea
                  rows={3}
                  placeholder="Descreva o que você está estudando..."
                  value={subjectForm.description || ""}
                  onChange={(event) =>
                    setSubjectForm({
                      ...subjectForm,
                      description: event.target.value,
                    })
                  }
                />
              </label>

              <label>
                Cor da matéria
                <input
                  type="color"
                  value={subjectForm.color || "#A18A70"}
                  onChange={(event) =>
                    setSubjectForm({
                      ...subjectForm,
                      color: event.target.value,
                    })
                  }
                />
              </label>

              <div className="study-modal-actions">
                <button
                  type="button"
                  className="study-cancel-button"
                  onClick={() => setSubjectModalOpen(false)}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="study-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Salvando..."
                    : editingSubject
                      ? "Salvar alterações"
                      : "Criar matéria"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {sessionModalOpen && (
        <div
          className="study-modal-overlay"
          onMouseDown={() => setSessionModalOpen(false)}
        >
          <div
            className="study-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="study-modal-header">
              <div>
                <span className="studies-eyebrow">VYKO · ESTUDOS</span>
                <h2>Registrar estudo</h2>
              </div>

              <button onClick={() => setSessionModalOpen(false)}>
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSessionSubmit}>
              <label>
                Matéria
                <select
                  value={sessionForm.subject_id}
                  onChange={(event) =>
                    setSessionForm({
                      ...sessionForm,
                      subject_id: event.target.value,
                    })
                  }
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

              <label>
                Duração (em minutos)
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={sessionForm.duration_minutes}
                  onChange={(event) =>
                    setSessionForm({
                      ...sessionForm,
                      duration_minutes: Number(event.target.value),
                    })
                  }
                  required
                />
              </label>

              <label>
                Data do estudo
                <input
                  type="date"
                  value={sessionForm.study_date}
                  onChange={(event) =>
                    setSessionForm({
                      ...sessionForm,
                      study_date: event.target.value,
                    })
                  }
                  required
                />
              </label>

              <label>
                Anotações
                <textarea
                  rows={3}
                  placeholder="O que você estudou nesta sessão?"
                  value={sessionForm.notes}
                  onChange={(event) =>
                    setSessionForm({
                      ...sessionForm,
                      notes: event.target.value,
                    })
                  }
                />
              </label>

              <div className="study-modal-actions">
                <button
                  type="button"
                  className="study-cancel-button"
                  onClick={() => setSessionModalOpen(false)}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="study-primary-button"
                  disabled={saving}
                >
                  {saving ? "Registrando..." : "Salvar sessão"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default Studies;
