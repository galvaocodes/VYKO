import { useEffect, useMemo, useState } from "react";
import {
  Search,
  X,
  Wallet,
  GraduationCap,
  Activity,
  ListTodo,
  Target,
  BookOpen,
  LoaderCircle,
} from "lucide-react";

import { financeService } from "../../services/financeService";
import habitService from "../../services/habitService";
import studyService from "../../services/studyService";
import taskService from "../../services/taskService";
import goalService from "../../services/goalService";

import type { FinanceTransaction } from "../../types/finance";
import type { Habit } from "../../types/habit";
import type { StudySubject, StudySession } from "../../types/study";
import type { Task } from "../../types/task";
import type { Goal } from "../../types/goal";

import "./GlobalSearch.css";

interface GlobalSearchProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (page: string) => void;
}

interface SearchResult {
  id: string;
  title: string;
  description: string;
  category: string;
  page: string;
  icon: typeof Wallet;
}

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function GlobalSearch({
  isOpen,
  onClose,
  onNavigate,
}: GlobalSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      return;
    }

    let cancelled = false;

    async function loadSearchData() {
      setLoading(true);
      setLoadError(false);

      const responses = await Promise.allSettled([
        taskService.getTasks(),
        goalService.getGoals(),
        habitService.getHabits(),
        studyService.getSubjects(),
        studyService.getSessions(),
        financeService.getTransactions(),
      ]);

      if (cancelled) return;

      const [
        tasksResponse,
        goalsResponse,
        habitsResponse,
        subjectsResponse,
        sessionsResponse,
        transactionsResponse,
      ] = responses;

      const tasks =
        tasksResponse.status === "fulfilled"
          ? tasksResponse.value
          : [];

      const goals =
        goalsResponse.status === "fulfilled"
          ? goalsResponse.value
          : [];

      const habits =
        habitsResponse.status === "fulfilled"
          ? habitsResponse.value
          : [];

      const subjects =
        subjectsResponse.status === "fulfilled"
          ? subjectsResponse.value
          : [];

      const sessions =
        sessionsResponse.status === "fulfilled"
          ? sessionsResponse.value
          : [];

      const transactions =
        transactionsResponse.status === "fulfilled"
          ? transactionsResponse.value
          : [];

      const allFailed = responses.every(
        (response) => response.status === "rejected"
      );

      setLoadError(allFailed);

      const subjectNames = new Map(
        subjects.map((subject) => [subject.id, subject.name])
      );

      const searchResults: SearchResult[] = [
        ...tasks.map((task: Task) => ({
          id: `task-${task.id}`,
          title: task.title,
          description: task.description || "Tarefa cadastrada",
          category: "Tarefa",
          page: "Produtividade",
          icon: ListTodo,
        })),

        ...goals.map((goal: Goal) => ({
          id: `goal-${goal.id}`,
          title: goal.title,
          description: goal.description || goal.category,
          category: "Meta",
          page: "Metas",
          icon: Target,
        })),

        ...habits.map((habit: Habit) => ({
          id: `habit-${habit.id}`,
          title: habit.title,
          description: habit.description || habit.category,
          category: "Hábito",
          page: "Hábitos",
          icon: Activity,
        })),

        ...subjects.map((subject: StudySubject) => ({
          id: `subject-${subject.id}`,
          title: subject.name,
          description: subject.description || "Matéria cadastrada",
          category: "Matéria",
          page: "Estudos",
          icon: GraduationCap,
        })),

        ...sessions.map((session: StudySession) => ({
          id: `session-${session.id}`,
          title:
            subjectNames.get(session.subject_id) || "Sessão de estudo",
          description: [
            session.notes,
            `${session.duration_minutes} minutos de estudo`,
            session.study_date,
          ]
            .filter(Boolean)
            .join(" · "),
          category: "Sessão de estudo",
          page: "Estudos",
          icon: BookOpen,
        })),

        ...transactions.map((transaction: FinanceTransaction) => ({
          id: `transaction-${transaction.id}`,
          title: transaction.description,
          description: `${transaction.category} · ${transaction.transaction_type === "income" ? "Receita" : "Despesa"}`,
          category: "Movimentação financeira",
          page: "Finanças",
          icon: Wallet,
        })),
      ];

      setResults(searchResults);
      setLoading(false);
    }

    loadSearchData();

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  const filteredResults = useMemo(() => {
    const normalizedQuery = normalize(query.trim());

    if (!normalizedQuery) return [];

    return results
      .filter((result) => {
        const searchableText = normalize(
          `${result.title} ${result.description} ${result.category}`
        );

        return searchableText.includes(normalizedQuery);
      })
      .slice(0, 30);
  }, [query, results]);

  function handleNavigate(page: string) {
    onNavigate(page);
    onClose();
  }

  if (!isOpen) return null;

  return (
    <div
      className="global-search-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        className="global-search-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Busca global"
      >
        <div className="global-search-input-area">
          <Search size={21} />

          <input
            type="text"
            placeholder="Pesquisar tarefas, metas, hábitos, estudos..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoFocus
          />

          <button
            type="button"
            className="global-search-close"
            onClick={onClose}
            aria-label="Fechar pesquisa"
          >
            <X size={19} />
          </button>
        </div>

        <div className="global-search-content">
          {loading ? (
            <div className="global-search-message">
              <LoaderCircle className="search-spinner" size={25} />
              <span>Buscando informações no VYKO...</span>
            </div>
          ) : loadError ? (
            <div className="global-search-message">
              <strong>Não foi possível carregar a busca.</strong>
              <span>Verifique sua conexão e tente novamente.</span>
            </div>
          ) : !query.trim() ? (
            <div className="global-search-message">
              <Search size={27} />
              <strong>O que você está procurando?</strong>
              <span>
                Pesquise em suas tarefas, metas, hábitos, estudos e finanças.
              </span>
            </div>
          ) : filteredResults.length === 0 ? (
            <div className="global-search-message">
              <Search size={27} />
              <strong>Nenhum resultado encontrado</strong>
              <span>
                Tente pesquisar por outro nome ou palavra-chave.
              </span>
            </div>
          ) : (
            <div className="global-search-results">
              <span className="global-search-count">
                {filteredResults.length} resultado(s) encontrado(s)
              </span>

              {filteredResults.map((result) => {
                const Icon = result.icon;

                return (
                  <button
                    type="button"
                    className="global-search-result"
                    key={result.id}
                    onClick={() => handleNavigate(result.page)}
                  >
                    <div className="global-search-result-icon">
                      <Icon size={19} />
                    </div>

                    <div className="global-search-result-info">
                      <strong>{result.title}</strong>
                      <span>{result.description}</span>
                    </div>

                    <span className="global-search-result-category">
                      {result.category}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <footer className="global-search-footer">
          <span>VYKO SEARCH</span>
          <span>ESC para fechar</span>
        </footer>
      </section>
    </div>
  );
}

export default GlobalSearch;