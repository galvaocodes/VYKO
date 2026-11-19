
export type TransactionType = "income" | "expense";

export interface FinanceTransaction {
  id: string;
  user_id: string;
  description: string;
  amount: string;
  transaction_type: TransactionType;
  category: string;
  transaction_date: string;
  created_at: string;
}

export interface FinanceTransactionCreate {
  description: string;
  amount: number;
  transaction_type: TransactionType;
  category: string;
  transaction_date: string;
}

export interface FinanceSummary {
  total_income: string;
  total_expenses: string;
  balance: string;
}
