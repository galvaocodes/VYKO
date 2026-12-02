import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Plus,
  Trash2,
  Wallet,
  TrendingUp,
  TrendingDown,
  X,
  LoaderCircle,
} from "lucide-react";

import { financeService } from "../../services/financeService";
import type {
  FinanceTransaction,
  FinanceSummary,
  TransactionType,
} from "../../types/finance";

import "./Finance.css";

const emptySummary: FinanceSummary = {
  total_income: "0",
  total_expenses: "0",
  balance: "0",
};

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
  return new Date().toLocaleDateString("en-CA");
}

export default function Finance({ startWithTransactionForm = false }: { startWithTransactionForm?: boolean } = {}) {
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [summary, setSummary] = useState<FinanceSummary>(emptySummary);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(startWithTransactionForm);
  const [filter, setFilter] = useState<Filter>("all");

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [transactionType, setTransactionType] =
    useState<TransactionType>("expense");
  const [category, setCategory] = useState("Outros");
  const [transactionDate, setTransactionDate] = useState(todayValue());

  const loadFinanceData = useCallback(async () => {
    try {
      setError("");

      const [transactionsData, summaryData] = await Promise.all([
        financeService.getTransactions(),
        financeService.getSummary(),
      ]);

      setTransactions(transactionsData);
      setSummary(summaryData);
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
    loadFinanceData();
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

  const income = Number(summary.total_income);
  const expenses = Number(summary.total_expenses);

  const expenseRatio = income > 0 ? Math.min(100, Math.round((expenses / income) * 100)) : null;
  const savingsRate = income > 0 ? Math.round(((income - expenses) / income) * 100) : null;

  const topCategories = useMemo(() => {
    const map = new Map<string, number>();

    for (const t of transactions) {
      if (t.transaction_type !== "expense") continue;
      const name = t.category || "Sem categoria";
      map.set(name, (map.get(name) ?? 0) + Number(t.amount));
    }

    const total = [...map.values()].reduce((sum, v) => sum + v, 0);

    return [...map.entries()]
      .map(([name, value]) => ({ name, value, share: total > 0 ? (value / total) * 100 : 0 }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [transactions]);

  const visibleTransactions = useMemo(
    () =>
      filter === "all"
        ? transactions
        : transactions.filter((t) => t.transaction_type === filter),
    [transactions, filter],
  );

  const incomeCount = transactions.filter((t) => t.transaction_type === "income").length;
  const expenseCount = transactions.length - incomeCount;

  function openForm() {
    setError("");
    setShowForm(true);
  }

  async function handleCreateTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const numericAmount = Number(amount.replace(",", "."));

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Informe um valor válido maior que zero.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      await financeService.createTransaction({
        description: description.trim(),
        amount: numericAmount,
        transaction_type: transactionType,
        category,
        transaction_date: transactionDate,
      });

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
          : "Não foi possível cadastrar a transação.",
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

  return (
    <section className="finance-page">
      <header className="finance-header">
        <div>
          <h1>Finanças</h1>
          <p>Receitas, despesas e saldo reunidos em uma única visão.</p>
        </div>

        <button className="finance-add-button" onClick={openForm}>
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

      {/* ---------- Visão geral ---------- */}
      <div className="finance-overview">
        <article className="finance-panel finance-hero">
          <span className="finance-label">Saldo disponível</span>
          <strong className="finance-balance">{formatCurrency(summary.balance)}</strong>
          <p className="finance-hero-note">
            Total de receitas menos total de despesas registradas.
          </p>

          <div className="finance-flows">
            <div className="finance-flow">
              <span className="finance-flow-icon income">
                <TrendingUp size={16} />
              </span>
              <div>
                <span className="finance-label">Receitas</span>
                <strong>{formatCurrency(income)}</strong>
              </div>
            </div>

            <div className="finance-flow">
              <span className="finance-flow-icon expense">
                <TrendingDown size={16} />
              </span>
              <div>
                <span className="finance-label">Despesas</span>
                <strong>{formatCurrency(expenses)}</strong>
              </div>
            </div>

            <div className="finance-flow">
              <span className="finance-flow-icon neutral">
                <Wallet size={16} />
              </span>
              <div>
                <span className="finance-label">Taxa de poupança</span>
                <strong className={savingsRate !== null && savingsRate < 0 ? "negative" : ""}>
                  {savingsRate === null ? "—" : `${savingsRate}%`}
                </strong>
              </div>
            </div>
          </div>

          <div className="finance-ratio">
            <div
              className="finance-ratio-track"
              role="img"
              aria-label={
                expenseRatio === null
                  ? "Sem receitas registradas"
                  : `Despesas equivalem a ${expenseRatio}% das receitas`
              }
            >
              <i style={{ width: `${expenseRatio ?? 0}%` }} />
            </div>
            <div className="finance-ratio-legend">
              <span>
                {expenseRatio === null
                  ? "Registre receitas para ver a proporção"
                  : `Despesas equivalem a ${expenseRatio}% das receitas`}
              </span>
            </div>
          </div>
        </article>

        <article className="finance-panel finance-categories">
          <div className="finance-panel-head">
            <h2>Despesas por categoria</h2>
            <p>Onde o dinheiro mais saiu.</p>
          </div>

          {topCategories.length === 0 ? (
            <p className="finance-muted">
              As categorias aparecem aqui assim que você registrar despesas.
            </p>
          ) : (
            <ul className="finance-rank">
              {topCategories.map((item) => (
                <li key={item.name}>
                  <div className="finance-rank-row">
                    <span>{item.name}</span>
                    <strong>{formatCurrency(item.value)}</strong>
                  </div>
                  <div className="finance-rank-track">
                    <i style={{ width: `${item.share}%` }} />
                  </div>
                  <small>{Math.round(item.share)}% das despesas</small>
                </li>
              ))}
            </ul>
          )}
        </article>
      </div>

      {/* ---------- Movimentações ---------- */}
      <section className="finance-panel finance-transactions-section">
        <div className="finance-section-header">
          <div>
            <h2>Movimentações</h2>
            <p>
              {visibleTransactions.length === 1
                ? "1 registro"
                : `${visibleTransactions.length} registros`}
            </p>
          </div>

          <div className="finance-filter" role="group" aria-label="Filtrar movimentações">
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
          </div>
        </div>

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
            <p>Não há movimentações deste tipo registradas.</p>
          </div>
        ) : (
          <div className="finance-table-wrapper">
            <table className="finance-table">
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
              <tbody>
                {visibleTransactions.map((transaction) => {
                  const isIncome = transaction.transaction_type === "income";

                  return (
                    <tr key={transaction.id}>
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
                      <td>{transaction.category}</td>
                      <td>{formatDate(transaction.transaction_date)}</td>
                      <td
                        className={`right finance-amount ${
                          isIncome ? "income" : "expense"
                        }`}
                      >
                        {isIncome ? "+" : "−"}
                        {formatCurrency(transaction.amount)}
                      </td>
                      <td className="right">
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
              <h2 id="finance-modal-title">Nova transação</h2>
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

            <form onSubmit={handleCreateTransaction}>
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
