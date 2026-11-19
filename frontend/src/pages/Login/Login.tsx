
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  LockKeyhole,
  Mail,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import Register from "../Register/Register";
import "./Login.css";

export default function Login() {
  const { login } = useAuth();
  const [showRegister, setShowRegister] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível entrar na sua conta.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  if (showRegister) {
    return (
      <Register onBackToLogin={() => setShowRegister(false)} />
    );
  }

  return (
    <main className="login-page">
      <section className="login-container">
        <div className="login-brand">
          <span className="login-brand-mark">V</span>
          <span>VYKO</span>
        </div>

        <div className="login-heading">
          <span className="login-eyebrow">SEU ESPAÇO PESSOAL</span>
          <h1>Bem-vindo de volta.</h1>
          <p>Entre na sua conta e continue de onde parou.</p>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <label htmlFor="email">E-mail</label>

          <div className="login-input-wrapper">
            <Mail size={18} />
            <input
              id="email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <label htmlFor="password">Senha</label>

          <div className="login-input-wrapper">
            <LockKeyhole size={18} />
            <input
              id="password"
              type="password"
              placeholder="Digite sua senha"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="login-submit"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Entrando..." : "Entrar na minha conta"}
            {!isSubmitting && <ArrowRight size={18} />}
          </button>
        </form>

        <p className="login-switch">
          Ainda não tem uma conta?{" "}
          <button
            type="button"
            onClick={() => setShowRegister(true)}
          >
            Criar conta
          </button>
        </p>

        <p className="login-footer">
          Organize sua vida. Do seu jeito.
        </p>
      </section>

      <aside className="login-decoration">
        <div className="login-decoration-content">
          <span>CLAREZA PARA O QUE IMPORTA</span>
          <h2>
            Uma vida mais organizada começa com pequenas decisões.
          </h2>
          <p>
            Seu espaço para acompanhar objetivos, cuidar das finanças
            e construir uma rotina com mais intenção.
          </p>
        </div>

        <span className="login-decoration-number">01 / VYKO</span>
      </aside>
    </main>
  );
}
