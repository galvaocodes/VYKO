
import { useCallback, useEffect, useState } from "react";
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

function formatCurrency(value: string | number) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("pt-BR");
}

export default function Finance() {
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [summary, setSummary] = useState<FinanceSummary>(emptySummary);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [transactionType, setTransactionType] =
    useState<TransactionType>("expense");
  const [category, setCategory] = useState("Outros");
  const [transactionDate, setTransactionDate] = useState(
    new Date().toLocaleDateString("en-CA"),
  );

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

  async function handleCreateTransaction(
    event: React.FormEvent<HTMLFormElement>,
  ) {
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
      setTransactionDate(new Date().toLocaleDateString("en-CA"));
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
        <LoaderCircle size={24} className="finance-spinner" />
        <span>Carregando dados financeiros...</span>
      </div>
    );
  }

  return (
    <main className="finance-page">
      <header className="finance-header">
        <div>
          <span className="finance-eyebrow">CONTROLE FINANCEIRO</span>
          <h1>Finanças</h1>
          <p>Acompanhe suas receitas, despesas e seu saldo.</p>
        </div>

        <button
          className="finance-add-button"
          onClick={() => setShowForm(true)}
        >
          <Plus size={18} />
          Nova transação
        </button>
      </header>

      {error && (
        <div className="finance-error" role="alert">
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Fechar">
            <X size={17} />
          </button>
        </div>
      )}

      <section className="finance-summary">
        <article className="finance-card finance-balance-card">
          <div className="finance-card-top">
            <span>Saldo disponível</span>
            <div className="finance-icon">
              <Wallet size={20} />
            </div>
          </div>
          <strong>{formatCurrency(summary.balance)}</strong>
          <span className="finance-card-caption">
            Resultado das suas movimentações
          </span>
        </article>

        <article className="finance-card">
          <div className="finance-card-top">
            <span>Total de receitas</span>
            <div className="finance-icon income-icon">
              <TrendingUp size={20} />
            </div>
          </div>
          <strong>{formatCurrency(summary.total_income)}</strong>
          <span className="finance-card-caption">
            Entradas registradas
          </span>
        </article>

        <article className="finance-card">
          <div className="finance-card-top">
            <span>Total de despesas</span>
            <div className="finance-icon expense-icon">
              <TrendingDown size={20} />
            </div>
          </div>
          <strong>{formatCurrency(summary.total_expenses)}</strong>
          <span className="finance-card-caption">
            Saídas registradas
          </span>
        </article>
      </section>

      <section className="finance-transactions-section">
        <div className="finance-section-header">
          <div>
            <h2>Movimentações</h2>
            <p>Histórico das suas transações financeiras.</p>
          </div>
          <span className="finance-count">
            {transactions.length} registros
          </span>
        </div>

        {transactions.length === 0 ? (
          <div className="finance-empty">
            <div className="finance-empty-icon">
              <Wallet size={28} />
            </div>
            <h3>Nenhuma movimentação ainda</h3>
            <p>
              Comece registrando uma receita ou despesa para acompanhar
              sua vida financeira.
            </p>
            <button
              className="finance-add-button"
              onClick={() => setShowForm(true)}
            >
              <Plus size={17} />
              Adicionar transação
            </button>
          </div>
        ) : (
          <div className="finance-table-wrapper">
            <table className="finance-table">
              <thead>
                <tr>
                  <th>Descrição</th>
                  <th>Categoria</th>
                  <th>Data</th>
                  <th>Tipo</th>
                  <th>Valor</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((transaction) => {
                  const isIncome =
                    transaction.transaction_type === "income";

                  return (
                    <tr key={transaction.id}>
                      <td className="finance-description">
                        <div
                          className={`finance-transaction-icon ${
                            isIncome ? "income-icon" : "expense-icon"
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft size={17} />
                          ) : (
                            <ArrowUpRight size={17} />
                          )}
                        </div>
                        {transaction.description}
                      </td>
                      <td>{transaction.category}</td>
                      <td>{formatDate(transaction.transaction_date)}</td>
                      <td>
                        <span
                          className={`finance-type ${
                            isIncome ? "income-type" : "expense-type"
                          }`}
                        >
                          {isIncome ? "Receita" : "Despesa"}
                        </span>
                      </td>
                      <td
                        className={`finance-amount ${
                          isIncome ? "income-text" : "expense-text"
                        }`}
                      >
                        {isIncome ? "+" : "-"}
                        {formatCurrency(transaction.amount)}
                      </td>
                      <td>
                        <button
                          className="finance-delete-button"
                          onClick={() =>
                            handleDeleteTransaction(transaction.id)
                          }
                          aria-label={`Excluir ${transaction.description}`}
                          title="Excluir transação"
                        >
                          <Trash2 size={17} />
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
              <div>
                <span className="finance-eyebrow">NOVA MOVIMENTAÇÃO</span>
                <h2 id="finance-modal-title">Adicionar transação</h2>
              </div>
              <button
                className="finance-close-button"
                onClick={() => setShowForm(false)}
                disabled={submitting}
                aria-label="Fechar formulário"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreateTransaction}>
              <div className="finance-form-group">
                <label>Tipo de transação</label>
                <div className="finance-type-selector">
                  <button
                    type="button"
                    className={
                      transactionType === "expense" ? "selected-expense" : ""
                    }
                    onClick={() => setTransactionType("expense")}
                  >
                    <TrendingDown size={17} />
                    Despesa
                  </button>
                  <button
                    type="button"
                    className={
                      transactionType === "income" ? "selected-income" : ""
                    }
                    onClick={() => setTransactionType("income")}
                  >
                    <TrendingUp size={17} />
                    Receita
                  </button>
                </div>
              </div>

              <div className="finance-form-group">
                <label htmlFor="finance-description">Descrição</label>
                <input
                  id="finance-description"
                  type="text"
                  placeholder="Ex.: Salário, aluguel, mercado..."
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
                <label htmlFor="finance-date">Data da transação</label>
                <input
                  id="finance-date"
                  type="date"
                  value={transactionDate}
                  onChange={(event) =>
                    setTransactionDate(event.target.value)
                  }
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
                      <LoaderCircle size={17} className="finance-spinner" />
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
    </main>
  );
}
