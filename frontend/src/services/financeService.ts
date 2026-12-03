
import { api } from "./api";

import type {
  FinanceTransaction,
  FinanceTransactionCreate,
  FinanceSummary,
} from "../types/finance";

export const financeService = {
  async createTransaction(
    data: FinanceTransactionCreate,
  ): Promise<FinanceTransaction> {
    return api.post<FinanceTransaction>("/finance/transactions", data);
  },

  async updateTransaction(id: string, data: FinanceTransactionCreate) {
    return api.patch<FinanceTransaction>(`/finance/transactions/${id}`, data);
  },

  async getTransactions(
    startDate?: string,
    endDate?: string,
  ): Promise<FinanceTransaction[]> {
    const params = new URLSearchParams();

    if (startDate) {
      params.append("start_date", startDate);
    }

    if (endDate) {
      params.append("end_date", endDate);
    }

    const query = params.toString();

    return api.get<FinanceTransaction[]>(
      `/finance/transactions${query ? `?${query}` : ""}`,
    );
  },

  async deleteTransaction(id: string): Promise<void> {
    return api.delete<void>(`/finance/transactions/${id}`);
  },

  async getSummary(
    startDate?: string,
    endDate?: string,
  ): Promise<FinanceSummary> {
    const params = new URLSearchParams();

    if (startDate) {
      params.append("start_date", startDate);
    }

    if (endDate) {
      params.append("end_date", endDate);
    }

    const query = params.toString();

    return api.get<FinanceSummary>(
      `/finance/summary${query ? `?${query}` : ""}`,
    );
  },
};
