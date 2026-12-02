
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import {
  authService,
  type User,
} from "../services/authService";
import { ApiError } from "../services/api";

interface AuthContextData {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  sessionError: boolean;
  retrySession: () => void;
  login: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string,
  ) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextData | undefined>(
  undefined,
);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [sessionError, setSessionError] = useState(false);
  const [sessionAttempt, setSessionAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function loadUser() {
      const token = localStorage.getItem("vyko_access_token");

      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]);
        const currentUser = await authService.getCurrentUser(signal);
        if (!controller.signal.aborted) setUser(currentUser);
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          authService.logout();
          setUser(null);
        } else {
          setSessionError(true);
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    loadUser();
    return () => controller.abort();
  }, [sessionAttempt]);

  function retrySession() {
    setSessionError(false);
    setIsLoading(true);
    setSessionAttempt((attempt) => attempt + 1);
  }

  async function login(email: string, password: string) {
    const authenticatedUser = await authService.login({
      email,
      password,
    });

    setUser(authenticatedUser);
  }

  async function register(
    name: string,
    email: string,
    password: string,
  ) {
    return authService.register({
      name,
      email,
      password,
    });
  }

  function logout() {
    authService.logout();
    setUser(null);
    setSessionError(false);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: user !== null,
        isLoading,
        sessionError,
        retrySession,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth deve ser utilizado dentro de AuthProvider.",
    );
  }

  return context;
}
