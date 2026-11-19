
import { api } from "./api";

import type {
  Task,
  TaskCreate,
  TaskUpdate,
  TaskSummary,
} from "../types/task";

const taskService = {
  async createTask(data: TaskCreate): Promise<Task> {
    return api.post<Task>("/tasks", data);
  },

  async getTasks(
    status?: string,
    priority?: string
  ): Promise<Task[]> {
    const params = new URLSearchParams();

    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);

    const query = params.toString();

   return api.get<Task[]>(`/tasks${query ? `?${query}` : ""}`);
  },

  async getTask(id: string): Promise<Task> {
    return api.get<Task>(`/tasks/${id}`);
  },

  async updateTask(
    id: string,
    data: TaskUpdate
  ): Promise<Task> {
    return api.patch<Task>(`/tasks/${id}`, data);
  },

  async deleteTask(id: string): Promise<void> {
    return api.delete<void>(`/tasks/${id}`);
  },

  async getSummary(): Promise<TaskSummary> {
    return api.get<TaskSummary>("/tasks/summary");
  },
};

export default taskService;
