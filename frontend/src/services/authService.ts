
import { api } from "./api";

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
    return api.post<User>("/auth/register", data);
  },

  async login(data: LoginData): Promise<User> {
    const formData = new URLSearchParams();

    formData.append("username", data.email);
    formData.append("password", data.password);

    const token = await api.post<TokenResponse>(
      "/auth/login",
      formData,
    );

    localStorage.setItem(
      "vyko_access_token",
      token.access_token,
    );

    return this.getCurrentUser();
  },

  async getCurrentUser(signal = AbortSignal.timeout(12000)): Promise<User> {
    return api.get<User>("/auth/me", signal);
  },

  logout(): void {
    localStorage.removeItem("vyko_access_token");
  },
};
