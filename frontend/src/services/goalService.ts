
import { api } from "./api";

import type {
  Goal,
  GoalCreate,
  GoalUpdate,
  GoalSummary,
} from "../types/goal";

const goalService = {
  async createGoal(data: GoalCreate): Promise<Goal> {
    return api.post<Goal>("/goals", data);
  },

  async getGoals(
    status?: string,
    category?: string
  ): Promise<Goal[]> {
    const params = new URLSearchParams();

    if (status) params.append("status", status);
    if (category) params.append("category", category);

    const query = params.toString();

    return api.get<Goal[]>(
      `/goals${query ? `?${query}` : ""}`
    );
  },

  async getGoal(id: string): Promise<Goal> {
    return api.get<Goal>(`/goals/${id}`);
  },

  async updateGoal(
    id: string,
    data: GoalUpdate
  ): Promise<Goal> {
    return api.patch<Goal>(`/goals/${id}`, data);
  },

  async deleteGoal(id: string): Promise<void> {
    return api.delete<void>(`/goals/${id}`);
  },

  async getSummary(): Promise<GoalSummary> {
    return api.get<GoalSummary>("/goals/summary");
  },
};

export default goalService;
