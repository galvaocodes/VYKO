import { useState, type ReactNode } from "react";
import { AuthContext } from "./AuthContext";
import { authService, type User } from "../services/authService";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  async function login(email: string, password: string) {
    setUser(await authService.login({ email, password }));
  }

  function logout() {
    authService.logout();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{
      user,
      isAuthenticated: user !== null,
      login,
      register: (name, email, password) => authService.register({ name, email, password }),
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
