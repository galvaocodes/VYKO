
import { ApiError, api } from "./api";

// The production API can take about a minute to start after being idle.
export const AUTH_TIMEOUT_MS = 70_000;

async function authRequest<T>(request: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), AUTH_TIMEOUT_MS);
  try {
    return await request(controller.signal);
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) throw error;
    throw new Error("O servidor do VYKO não respondeu. Tente novamente em instantes.");
  } finally {
    window.clearTimeout(timeout);
  }
}

export interface User {
  id: string;
  name: string;
  email: string;
  is_active: boolean;
}

interface TokenResponse {
  access_token: string;
  token_type: string;
}

interface RegisterData {
  name: string;
  email: string;
  password: string;
}

interface LoginData {
  email: string;
  password: string;
}

export const authService = {
  async register(data: RegisterData): Promise<User> {
    return authRequest((signal) => api.post<User>("/auth/register", data, signal));
  },

  async login(data: LoginData): Promise<User> {
    const formData = new URLSearchParams();

    formData.append("username", data.email);
    formData.append("password", data.password);

    const token = await authRequest((signal) => api.post<TokenResponse>("/auth/login", formData, signal));

    localStorage.setItem(
      "vyko_access_token",
      token.access_token,
    );

    return authRequest((signal) => this.getCurrentUser(signal));
  },

  async getCurrentUser(signal: AbortSignal): Promise<User> {
    return api.get<User>("/auth/me", signal);
  },

  logout(): void {
    localStorage.removeItem("vyko_access_token");
  },
};
