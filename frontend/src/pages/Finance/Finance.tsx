import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Trash2,
  Pencil,
  Wallet,
  TrendingUp,
  TrendingDown,
  X,
  LoaderCircle,
} from "lucide-react";

import { financeService } from "../../services/financeService";
import { AreaChart, GroupedBars } from "../../components/Charts/Charts";
import { useAuth } from "../../contexts/AuthContext";
import type {
  FinanceTransaction,
  TransactionType,
} from "../../types/finance";

import "./Finance.css";

const categories = [
  "Salário",
  "Freelance",
  "Investimentos",
  "Alimentação",
  "Transporte",
  "Moradia",
  "Saúde",
  "Educação",
  "Lazer",
  "Compras",
  "Contas",
  "Outros",
];

type Filter = "all" | TransactionType;
const PERIODS = [7, 30, 90] as const;
type Period = (typeof PERIODS)[number];

function formatCurrency(value: string | number) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatDate(value: string) {
  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function todayValue() {
  return dateKey(new Date());
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function expenseCategory(transaction: FinanceTransaction) {
  return transaction.category || "Sem categoria";
}

function MonthlyBudget({ storageKey, transactions, today }: { storageKey: string; transactions: FinanceTransaction[]; today: string }) {
  const [limit, setLimit] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(storageKey));
      return Number.isSafeInteger(saved) && saved > 0 ? saved : 0;
    } catch { return 0; }
  });
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const spent = transactions.reduce((total, item) => {
    const day = item.transaction_date.slice(0, 10);
    return item.transaction_type === "expense" && day >= today.slice(0, 7) + "-01" && day <= today
      ? total + Math.round(Number(item.amount) * 100) : total;
  }, 0);
  const remaining = limit - spent;

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cents = Math.round(Number(draft.trim().replace(",", ".")) * 100);
    if (!/^\d+(?:[.,]\d{1,2})?$/.test(draft.trim()) || !Number.isSafeInteger(cents) || cents <= 0) {
      setError("Informe um valor maior que zero, como 1500,00.");
      return;
    }
    try {
      localStorage.setItem(storageKey, String(cents));
      setLimit(cents);
      setEditing(false);
      setError("");
    } catch { setError("Não foi possível salvar o limite neste navegador."); }
  }

  return (
    <section className="finance-panel finance-budget" aria-labelledby="finance-budget-title">
      <div className="finance-terminal-head">
        <div className="finance-panel-head">
          <h2 id="finance-budget-title">Orçamento do mês</h2>
          <p>{new Date(today + "T12:00:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" })} · Despesas registradas até hoje</p>
        </div>
        {!editing && <button type="button" className="btn btn-ghost" onClick={() => { setDraft(limit ? (limit / 100).toFixed(2).replace(".", ",") : ""); setEditing(true); }}>{limit ? "Editar limite" : "Definir limite"}</button>}
      </div>
      {editing && <form className="finance-budget-form" onSubmit={save}>
        <label htmlFor="finance-budget-limit">Limite mensal em reais</label>
        <input id="finance-budget-limit" inputMode="decimal" placeholder="1500,00" value={draft} onChange={(event) => setDraft(event.target.value)} required />
        <button className="btn btn-primary" type="submit">Salvar limite</button>
        <button className="btn btn-ghost" type="button" onClick={() => { setEditing(false); setError(""); }}>Cancelar</button>
        {error && <p className="neg-text" role="alert">{error}</p>}
      </form>}
      {limit > 0 ? <>
        <dl className="finance-budget-values" aria-live="polite">
          <div><dt>Limite</dt><dd>{formatCurrency(limit / 100)}</dd></div>
          <div><dt>Gasto até hoje</dt><dd>{formatCurrency(spent / 100)}</dd></div>
          <div><dt>{remaining < 0 ? "Acima do limite" : "Restante do orçamento"}</dt><dd className={remaining < 0 ? "neg-text" : "pos-text"}>{formatCurrency(Math.abs(remaining) / 100)}</dd></div>
        </dl>
        <progress className={remaining < 0 ? "over-budget" : undefined} aria-label="Parcela do orçamento usada" value={Math.min(spent, limit)} max={limit} />
      </> : <p className="finance-muted">Defina quanto quer gastar neste mês para acompanhar o que resta.</p>}
    </section>
  );
}

function analyzeTransactions(transactions: FinanceTransaction[], period: Period, endDate: string) {
  const end = new Date(`${endDate}T12:00:00`);
  const dates = Array.from({ length: period }, (_, index) => new Date(end.getFullYear(), end.getMonth(), end.getDate() - period + index + 1, 12));
  const labels = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit" });
  const daily = new Map(dates.map((date) => [dateKey(date), { income: 0, expense: 0 }]));
  const start = dateKey(dates[0]);
  const spending = new Map<string, number>();
  let opening = 0;
  let income = 0;
  let expenses = 0;

  for (const transaction of transactions) {
    const date = transaction.transaction_date.slice(0, 10);
    const cents = Math.round(Number(transaction.amount) * 100);
    const isIncome = transaction.transaction_type === "income";
    if (date < start) {
      opening += isIncome ? cents : -cents;
      continue;
    }
    const day = daily.get(date);
    if (!day) continue;
    if (isIncome) {
      day.income += cents;
      income += cents;
    } else {
      day.expense += cents;
      expenses += cents;
      const category = expenseCategory(transaction);
      spending.set(category, (spending.get(category) ?? 0) + cents);
    }
  }

  let running = opening;
  const points = dates.map((date) => {
    const day = daily.get(dateKey(date))!;
    running += day.income - day.expense;
    return { label: labels.format(date), value: running / 100 };
  });
  const buckets = new Map<string, { first: Date; last: Date; income: number; expenses: number }>();
  for (const date of dates) {
    const key = dateKey(date);
    const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - (date.getDay() + 6) % 7, 12);
    const bucketKey = period === 90 ? key.slice(0, 7) : period === 30 ? dateKey(monday) : key;
    const bucket = buckets.get(bucketKey) ?? { first: date, last: date, income: 0, expenses: 0 };
    const day = daily.get(key)!;
    bucket.last = date;
    bucket.income += day.income;
    bucket.expenses += day.expense;
    buckets.set(bucketKey, bucket);
  }
  const shortMonth = new Intl.DateTimeFormat("pt-BR", { month: "short" });
  const flows = [...buckets.values()].map(({ first, last, income, expenses }) => {
    const startLabel = labels.format(first);
    const endLabel = labels.format(last);
    return {
      label: period === 90 ? shortMonth.format(first).replace(".", "") : startLabel,
      detail: startLabel === endLabel ? startLabel : `${startLabel} a ${endLabel}`,
      a: income / 100,
      b: expenses / 100,
    };
  });
  return {
    start,
    opening: opening / 100,
    balance: running / 100,
    income: income / 100,
    expenses: expenses / 100,
    net: (income - expenses) / 100,
    points,
    flows,
    topCategories: [...spending].sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([name, amount]) => ({ name, value: amount / 100, share: expenses > 0 ? amount / expenses * 100 : 0 })),
  };
}

export default function Finance({ startWithTransactionForm = false, reviewExpenses = false }: { startWithTransactionForm?: boolean; reviewExpenses?: boolean } = {}) {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [period, setPeriod] = useState<Period>(30);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(startWithTransactionForm);
  const [filter, setFilter] = useState<Filter>(reviewExpenses ? "expense" : "all");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const historyHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (reviewExpenses && hasLoaded) historyHeading.current?.focus();
  }, [reviewExpenses, hasLoaded]);

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [transactionType, setTransactionType] =
    useState<TransactionType>("expense");
  const [category, setCategory] = useState("Outros");
  const [transactionDate, setTransactionDate] = useState(todayValue());

  const loadFinanceData = useCallback(async () => {
    try {
      setTransactions(await financeService.getTransactions());
      setError("");
      setHasLoaded(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar os dados financeiros.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadFinanceData(), 0);
    return () => window.clearTimeout(timer);
  }, [loadFinanceData]);

  /* Fecha o modal com Esc */
  useEffect(() => {
    if (!showForm) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting) setShowForm(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showForm, submitting]);

  const analysisDate = todayValue();
  const analysis = useMemo(() => analyzeTransactions(transactions, period, analysisDate), [transactions, period, analysisDate]);
  const { start, income, expenses, net, opening, balance, points, flows, topCategories } = analysis;
  const hasPeriodActivity = income > 0 || expenses > 0;
  const expenseRatio = income > 0 ? Math.round(expenses / income * 100) : null;

  const visibleTransactions = useMemo(
    () => transactions.filter((transaction) => {
      if (selectedCategory === null) return filter === "all" || transaction.transaction_type === filter;
      const date = transaction.transaction_date.slice(0, 10);
      return transaction.transaction_type === "expense" && expenseCategory(transaction) === selectedCategory && date >= start && date <= analysisDate;
    }),
    [transactions, filter, selectedCategory, start, analysisDate],
  );
  const categoryTotal = selectedCategory === null ? 0 : visibleTransactions.reduce((total, transaction) => total + Math.round(Number(transaction.amount) * 100), 0) / 100;

  function inspectCategory(category: string) {
    setSelectedCategory(category);
    historyHeading.current?.focus();
  }

  const incomeCount = transactions.filter((t) => t.transaction_type === "income").length;
  const expenseCount = transactions.length - incomeCount;

  function editTransaction(transaction: FinanceTransaction) {
    setEditingId(transaction.id);
    setDescription(transaction.description);
    setAmount(String(transaction.amount));
    setTransactionType(transaction.transaction_type);
    setCategory(transaction.category);
    setTransactionDate(transaction.transaction_date.slice(0, 10));
    setError("");
    setShowForm(true);
  }

  function openForm() {
    if (editingId) {
      setEditingId(null);
      setDescription("");
      setAmount("");
      setTransactionType("expense");
      setCategory("Outros");
      setTransactionDate(todayValue());
    }
    setError("");
    setShowForm(true);
  }

  async function handleSaveTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const numericAmount = Number(amount.replace(",", "."));

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Informe um valor válido maior que zero.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const data = {
        description: description.trim(),
        amount: numericAmount,
        transaction_type: transactionType,
        category,
        transaction_date: transactionDate,
      };
      if (editingId) await financeService.updateTransaction(editingId, data);
      else await financeService.createTransaction(data);
      setEditingId(null);

      setDescription("");
      setAmount("");
      setTransactionType("expense");
      setCategory("Outros");
      setTransactionDate(todayValue());
      setShowForm(false);

      await loadFinanceData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar a transação.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteTransaction(id: string) {
    const confirmed = window.confirm(
      "Tem certeza que deseja excluir esta transação?",
    );

    if (!confirmed) return;

    try {
      setError("");
      await financeService.deleteTransaction(id);
      await loadFinanceData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível excluir a transação.",
      );
    }
  }

  if (loading) {
    return (
      <div className="finance-loading">
        <LoaderCircle size={22} className="finance-spinner" />
        <span>Carregando dados financeiros...</span>
      </div>
    );
  }

  if (!hasLoaded && !showForm) {
    return (
      <section className="finance-page">
        <header className="finance-header"><h1>Finanças</h1></header>
        <div className="finance-panel finance-empty">
          <h2>Não foi possível carregar as movimentações</h2>
          {error && <p role="alert">{error}</p>}
          <button type="button" className="finance-add-button" onClick={() => { setLoading(true); void loadFinanceData(); }}>Tentar novamente</button>
        </div>
      </section>
    );
  }

  return (
    <section className="finance-page">
      <header className="finance-header">
        <div>
          <h1>Finanças</h1>
          <p>Acompanhe o saldo e entenda os movimentos do seu dinheiro.</p>
        </div>

        <button className="finance-add-button" id="module-create" onClick={openForm}>
          <Plus size={17} />
          Nova transação
        </button>
      </header>

      {error && !showForm && (
        <div className="finance-error" role="alert">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Fechar aviso">
            <X size={16} />
          </button>
        </div>
      )}

      <section className="finance-panel finance-terminal" aria-labelledby="finance-balance-title">
        <div className="finance-terminal-head">
          <div>
            <h2 id="finance-balance-title" className="finance-label">Saldo registrado até hoje</h2>
            <strong className="finance-balance">{formatCurrency(balance)}</strong>
            <span className="finance-hero-note">Saldo em {formatDate(analysisDate)}</span>
          </div>
          <div className="segmented finance-period" role="group" aria-label="Período da análise">
            {PERIODS.map((days) => (
              <button key={days} type="button" aria-pressed={period === days} onClick={() => setPeriod(days)}>{days} dias</button>
            ))}
          </div>
        </div>

        <AreaChart key={period} data={transactions.some((item) => item.transaction_date.slice(0, 10) <= analysisDate) ? points : []} format={formatCurrency} height={238} />

        <dl className="finance-terminal-metrics">
          <div><dt>Saldo inicial</dt><dd>{formatCurrency(opening)}</dd></div>
          <div><dt><TrendingUp size={15} aria-hidden="true" /> Receitas</dt><dd className="pos-text">{formatCurrency(income)}</dd></div>
          <div><dt><TrendingDown size={15} aria-hidden="true" /> Despesas</dt><dd className="neg-text">{formatCurrency(expenses)}</dd></div>
          <div><dt>Resultado do período</dt><dd className={net < 0 ? "neg-text" : undefined}>{net > 0 ? "+" : ""}{formatCurrency(net)}</dd></div>
        </dl>
      </section>

      {hasLoaded && user && <MonthlyBudget key={`${user.id}:${analysisDate.slice(0, 7)}`} storageKey={`vyko_budget:${user.id}:${analysisDate.slice(0, 7)}`} transactions={transactions} today={analysisDate} />}

      <div className="finance-overview finance-analysis">
        <article className="finance-panel finance-cash-flow">
          <div className="finance-panel-head">
            <h2>Entradas e saídas</h2>
            <p>{period === 7 ? "Totais por dia" : period === 30 ? "Totais por semana" : "Totais por mês"} · últimos {period} dias</p>
          </div>
          {hasPeriodActivity ? (
            <>
              <div className="finance-flow-legend"><span><i className="dot inc" /> Receitas</span><span><i className="dot exp" /> Despesas</span></div>
              <GroupedBars data={flows} format={formatCurrency} aLabel="Receitas" bLabel="Despesas" />
              <p className="finance-period-insight">
                {expenseRatio === null ? "O período tem despesas e nenhuma receita registrada." : "As despesas representam " + expenseRatio + "% das receitas do período."}
              </p>
            </>
          ) : <p className="finance-muted">Nenhuma entrada ou saída neste período.</p>}
        </article>

        <article className="finance-panel finance-categories">
          <div className="finance-panel-head">
            <h2>Maiores despesas</h2>
            <p>Selecione uma categoria para ver os lançamentos.</p>
          </div>
          {topCategories.length === 0 ? <p className="finance-muted">Nenhuma despesa neste período.</p> : (
            <ul className="finance-rank">
              {topCategories.map((item) => (
                <li key={item.name}>
                  <button type="button" className="finance-category-drill" aria-controls="finance-history" aria-pressed={selectedCategory === item.name} onClick={() => inspectCategory(item.name)}>
                    <span className="finance-rank-row"><span>{item.name}</span><strong>{formatCurrency(item.value)}</strong></span>
                    <span className="finance-rank-track" aria-hidden="true"><i style={{ width: item.share + "%" }} /></span>
                    <span className="finance-rank-detail"><small>{Math.round(item.share)}% das despesas</small><ArrowUpRight size={14} aria-hidden="true" /></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>

      {/* ---------- Movimentações ---------- */}
      <section className="finance-panel finance-transactions-section" id="finance-history" aria-labelledby="finance-history-title">
        <div className="finance-section-header">
          <div>
            <h2 id="finance-history-title" tabIndex={-1} ref={historyHeading}>Movimentações</h2>
            <p>
              {visibleTransactions.length === 1 ? "1 registro" : `${visibleTransactions.length} registros`}{selectedCategory === null ? " no histórico" : " neste recorte"}
            </p>
          </div>

          {selectedCategory === null && <div className="finance-filter" role="group" aria-label="Filtrar movimentações">
            {(
              [
                { value: "all", label: "Todas", count: transactions.length },
                { value: "income", label: "Receitas", count: incomeCount },
                { value: "expense", label: "Despesas", count: expenseCount },
              ] as { value: Filter; label: string; count: number }[]
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                className={filter === option.value ? "active" : ""}
                aria-pressed={filter === option.value}
                onClick={() => setFilter(option.value)}
              >
                {option.label}
                <span>{option.count}</span>
              </button>
            ))}
          </div>}
        </div>

        {selectedCategory !== null && (
          <div className="finance-history-scope">
            <div><span>Despesas em</span><strong>{selectedCategory}</strong><small>{formatDate(start)} a {formatDate(analysisDate)}</small></div>
            <div><span>Total da categoria</span><strong>{formatCurrency(categoryTotal)}</strong></div>
            <button type="button" className="btn btn-ghost" onClick={() => { setSelectedCategory(null); historyHeading.current?.focus(); }}><X size={15} aria-hidden="true" /> Limpar categoria</button>
          </div>
        )}

        {transactions.length === 0 ? (
          <div className="finance-empty">
            <div className="finance-empty-icon">
              <Wallet size={24} />
            </div>
            <h3>Nenhuma movimentação ainda</h3>
            <p>
              Registre sua primeira receita ou despesa para começar a
              acompanhar o saldo.
            </p>
            <button className="finance-add-button" onClick={openForm}>
              <Plus size={16} />
              Registrar transação
            </button>
          </div>
        ) : visibleTransactions.length === 0 ? (
          <div className="finance-empty">
            <h3>Nada neste filtro</h3>
            <p>{selectedCategory === null ? "Não há movimentações deste tipo registradas." : "Não há despesas desta categoria no período selecionado."}</p>
          </div>
        ) : (
          <div className="finance-table-wrapper">
            <table className="finance-table" role="table">
              <thead>
                <tr>
                  <th>Descrição</th>
                  <th>Categoria</th>
                  <th>Data</th>
                  <th className="right">Valor</th>
                  <th>
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                {visibleTransactions.map((transaction) => {
                  const isIncome = transaction.transaction_type === "income";

                  return (
                    <tr key={transaction.id} role="row">
                      <td className="finance-description">
                        <span
                          className={`finance-transaction-icon ${
                            isIncome ? "income" : "expense"
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft size={16} />
                          ) : (
                            <ArrowUpRight size={16} />
                          )}
                        </span>
                        <span className="finance-description-text">
                          {transaction.description}
                          <small>{isIncome ? "Receita" : "Despesa"}</small>
                        </span>
                      </td>
                      <td className="finance-transaction-category">{transaction.category}</td>
                      <td className="finance-transaction-date">{formatDate(transaction.transaction_date)}</td>
                      <td
                        className={`right finance-amount ${
                          isIncome ? "income" : "expense"
                        }`}
                      >
                        {isIncome ? "+" : "−"}
                        {formatCurrency(transaction.amount)}
                      </td>
                      <td className="right finance-transaction-actions">
                        <button className="icon-btn" onClick={() => editTransaction(transaction)} aria-label={`Editar ${transaction.description}`} title="Editar transação">
                          <Pencil size={16} />
                        </button>
                        <button
                          className="finance-delete-button"
                          onClick={() => handleDeleteTransaction(transaction.id)}
                          aria-label={`Excluir ${transaction.description}`}
                          title="Excluir transação"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ---------- Modal ---------- */}
      {showForm && (
        <div
          className="finance-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !submitting) {
              setShowForm(false);
            }
          }}
        >
          <section
            className="finance-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="finance-modal-title"
          >
            <div className="finance-modal-header">
              <h2 id="finance-modal-title">{editingId ? "Editar transação" : "Nova transação"}</h2>
              <button
                className="finance-close-button"
                onClick={() => setShowForm(false)}
                disabled={submitting}
                aria-label="Fechar formulário"
              >
                <X size={18} />
              </button>
            </div>

            {error && (
              <div className="finance-error" role="alert">
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSaveTransaction}>
              <div className="finance-form-group">
                <span className="finance-field-label" id="finance-type-label">
                  Tipo
                </span>
                <div
                  className="finance-type-selector"
                  role="group"
                  aria-labelledby="finance-type-label"
                >
                  <button
                    type="button"
                    className={transactionType === "expense" ? "selected-expense" : ""}
                    aria-pressed={transactionType === "expense"}
                    onClick={() => setTransactionType("expense")}
                  >
                    <TrendingDown size={16} />
                    Despesa
                  </button>
                  <button
                    type="button"
                    className={transactionType === "income" ? "selected-income" : ""}
                    aria-pressed={transactionType === "income"}
                    onClick={() => setTransactionType("income")}
                  >
                    <TrendingUp size={16} />
                    Receita
                  </button>
                </div>
              </div>

              <div className="finance-form-group">
                <label htmlFor="finance-description">Descrição</label>
                <input
                  id="finance-description"
                  type="text"
                  placeholder="Ex.: Salário, aluguel, mercado"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={255}
                  required
                />
              </div>

              <div className="finance-form-row">
                <div className="finance-form-group">
                  <label htmlFor="finance-amount">Valor (R$)</label>
                  <input
                    id="finance-amount"
                    type="text"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={amount}
                    onChange={(event) => setAmount(event.target.value)}
                    required
                  />
                </div>

                <div className="finance-form-group">
                  <label htmlFor="finance-category">Categoria</label>
                  <select
                    id="finance-category"
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                  >
                    {categories.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="finance-form-group">
                <label htmlFor="finance-date">Data</label>
                <input
                  id="finance-date"
                  type="date"
                  value={transactionDate}
                  onChange={(event) => setTransactionDate(event.target.value)}
                  required
                />
              </div>

              <div className="finance-modal-actions">
                <button
                  type="button"
                  className="finance-cancel-button"
                  onClick={() => setShowForm(false)}
                  disabled={submitting}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="finance-submit-button"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <LoaderCircle size={16} className="finance-spinner" />
                      Salvando...
                    </>
                  ) : (
                    "Salvar transação"
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </section>
  );
}
