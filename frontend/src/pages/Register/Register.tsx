
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  UserRound,
  Mail,
  LockKeyhole,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import "./Register.css";

interface RegisterProps {
  onBackToLogin: () => void;
}

export default function Register({ onBackToLogin }: RegisterProps) {
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    setIsSubmitting(true);

    try {
      await register(name.trim(), email.trim(), password);

      onBackToLogin();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível criar sua conta.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="register-page">
      <section className="register-container">
        <div className="login-brand">
          <span className="login-brand-mark">V</span>
          <span>VYKO</span>
        </div>

        <div className="register-heading">
          <span className="login-eyebrow">UM NOVO COMEÇO</span>
          <h1>Crie seu espaço.</h1>
          <p>
            Comece a organizar sua vida de um jeito mais intencional.
          </p>
        </div>

        <form className="register-form" onSubmit={handleSubmit}>
          <label htmlFor="register-name">Nome completo</label>
          <div className="login-input-wrapper">
            <UserRound size={18} />
            <input
              id="register-name"
              type="text"
              placeholder="Como podemos chamar você?"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="name"
              minLength={2}
              maxLength={120}
              required
            />
          </div>

          <label htmlFor="register-email">E-mail</label>
          <div className="login-input-wrapper">
            <Mail size={18} />
            <input
              id="register-email"
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <label htmlFor="register-password">Senha</label>
          <div className="login-input-wrapper">
            <LockKeyhole size={18} />
            <input
              id="register-password"
              type="password"
              placeholder="Mínimo de 8 caracteres"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
            />
          </div>

          <label htmlFor="confirm-password">Confirmar senha</label>
          <div className="login-input-wrapper">
            <LockKeyhole size={18} />
            <input
              id="confirm-password"
              type="password"
              placeholder="Digite sua senha novamente"
              value={confirmPassword}
              onChange={(event) =>
                setConfirmPassword(event.target.value)
              }
              autoComplete="new-password"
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
            {isSubmitting ? "Criando conta..." : "Criar minha conta"}
            {!isSubmitting && <ArrowRight size={18} />}
          </button>
        </form>

        <p className="register-switch">
          Já tem uma conta?{" "}
          <button type="button" onClick={onBackToLogin}>
            Entrar
          </button>
        </p>

        <p className="login-footer">
          Organize sua vida. Do seu jeito.
        </p>
      </section>
    </main>
  );
}
