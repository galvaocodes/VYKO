
const configuredApi = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");
const productionApi = "https://vyko-api.onrender.com";
const useVercelProxy = import.meta.env.PROD
  && window.location.hostname.endsWith(".vercel.app")
  && (!configuredApi || configuredApi === productionApi);
const API_URL = useVercelProxy ? "/api/vyko" : configuredApi || "http://localhost:8000";

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  if (options.body instanceof URLSearchParams) {
    headers.set("Content-Type", "application/x-www-form-urlencoded");
  } else if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new ApiError(error?.detail || "Erro na comunicação com o servidor.", response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const api = {
  get: <T>(endpoint: string, signal?: AbortSignal, options?: Pick<RequestInit, "keepalive">) =>
    request<T>(endpoint, { ...options, signal }),

  post: <T>(endpoint: string, data: unknown, signal?: AbortSignal) =>
    request<T>("/" + endpoint.replace(/^\/+/, ""), {
      method: "POST",
      body: data instanceof URLSearchParams ? data : JSON.stringify(data),
      signal,
    }),

  patch: <T>(endpoint: string, data: unknown, signal?: AbortSignal) =>
    request<T>(endpoint, {
      method: "PATCH",
      body: JSON.stringify(data),
      signal,
    }),

  delete: <T>(endpoint: string) =>
    request<T>(endpoint, {
      method: "DELETE",
    }),
};
