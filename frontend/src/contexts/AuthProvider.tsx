import { AuthContext } from "./AuthContext";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  authService,
  AUTH_TIMEOUT_MS,
  type User,
} from "../services/authService";
import { ApiError } from "../services/api";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(() => Boolean(localStorage.getItem("vyko_access_token")));
  const [sessionError, setSessionError] = useState(false);
  const [sessionAttempt, setSessionAttempt] = useState(0);
  const restoration = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    restoration.current = controller;
    async function loadUser() {
      const token = localStorage.getItem("vyko_access_token");

      if (!token) {
        setIsLoading(false);
        return;
      }

      const timeout = window.setTimeout(() => {
        if (controller.signal.aborted) return;
        setSessionError(true);
        setIsLoading(false);
        controller.abort();
      }, AUTH_TIMEOUT_MS);
      try {
        const currentUser = await authService.getCurrentUser(controller.signal);
        if (!controller.signal.aborted) {
          setSessionError(false);
          setUser(currentUser);
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          authService.logout();
          setUser(null);
        } else {
          setSessionError(true);
        }
      } finally {
        window.clearTimeout(timeout);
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
    restoration.current?.abort();
    setIsLoading(false);
    setSessionError(false);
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
    restoration.current?.abort();
    authService.logout();
    setUser(null);
    setIsLoading(false);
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
