
import { ApiError, api, setAccessToken } from "./api";

// The production API can take about a minute to start after being idle.
const AUTH_TIMEOUT_MS = 70_000;
let preparationStarted = false;

export function prepareAuth() {
  if (preparationStarted) return;
  preparationStarted = true;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), AUTH_TIMEOUT_MS);
  // Keep the probe running when the visitor opens the sign-in page.
  void api.get("/health/ready", controller.signal, { keepalive: true })
    .catch(() => undefined)
    .finally(() => window.clearTimeout(timeout));
}

async function authRequest<T>(request: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), AUTH_TIMEOUT_MS);
  try {
    return await request(controller.signal);
  } catch (error) {
    if (error instanceof ApiError && error.status < 500) throw error;
    throw new Error("O servidor do VYKO não respondeu. Tente novamente em instantes.", { cause: error });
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
  user?: User;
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

    return authRequest(async (signal) => {
      const token = await api.post<TokenResponse>("/auth/login", formData, signal);
      setAccessToken(token.access_token);
      try {
        // The previous backend version returns only the token.
        return token.user ?? await api.get<User>("/auth/me", signal);
      } catch (error) {
        setAccessToken(null);
        throw error;
      }
    });
  },

  logout(): void {
    setAccessToken(null);
  },
};
