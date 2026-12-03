import { api } from "./api";

import type {
  Habit,
  HabitCreate,
  HabitUpdate,
  HabitCompletion,
  HabitSummary,
} from "../types/habit";

const habitService = {
  async createHabit(data: HabitCreate): Promise<Habit> {
    return api.post<Habit>("/habits", data);
  },

  async getHabits(activeOnly = false): Promise<Habit[]> {
    return api.get<Habit[]>(
      `/habits${activeOnly ? "?active_only=true" : ""}`
    );
  },

  async getHabit(id: string): Promise<Habit> {
    return api.get<Habit>(`/habits/${id}`);
  },

  async updateHabit(
    id: string,
    data: HabitUpdate
  ): Promise<Habit> {
    return api.patch<Habit>(`/habits/${id}`, data);
  },

  async deleteHabit(id: string): Promise<void> {
    return api.delete<void>(`/habits/${id}`);
  },

  async completeHabit(id: string): Promise<HabitCompletion> {
    return api.post<HabitCompletion>(`/habits/${id}/complete`, {});
  },

  async undoCompletion(id: string, day: string) {
    return api.delete<void>(`/habits/${id}/completions/${day}`);
  },

  async getCompletions(id: string): Promise<HabitCompletion[]> {
    return api.get<HabitCompletion[]>(`/habits/${id}/completions`);
  },

  async getSummary(): Promise<HabitSummary> {
    return api.get<HabitSummary>("/habits/summary");
  },
};

export default habitService;