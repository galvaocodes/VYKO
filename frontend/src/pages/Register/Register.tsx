import {
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import "./Register.css";

interface RegisterProps {
  onBackToLogin: () => void;
  onRegistered: (email: string) => void;
}

/* Curvas de nível do "relevo" — a distorção orgânica vem do filtro SVG. */
const peakRings = Array.from({ length: 30 }, (_, i) => 36 + i * 34);
const ridgeRings = Array.from({ length: 16 }, (_, i) => 30 + i * 36);

const steps = [
  { title: "Crie sua conta", text: "Leva menos de um minuto." },
  { title: "Defina suas metas", text: "Do financeiro à rotina, do seu jeito." },
  { title: "Acompanhe a evolução", text: "Veja o progresso crescer dia após dia." },
];

const strengthLabels = ["", "Fraca", "Razoável", "Boa", "Forte"];

function getStrength(password: string) {
  let level = 0;
  if (password.length >= 8) level++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) level++;
  if (/\d/.test(password)) level++;
  if (/[^A-Za-z0-9]/.test(password)) level++;
  return level;
}

export default function Register({ onBackToLogin, onRegistered }: RegisterProps) {
  const { register } = useAuth();
  const pageRef = useRef<HTMLElement>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const strength = getStrength(password);
  const hasConfirm = confirmPassword.length > 0;
  const passwordsMatch = hasConfirm && password === confirmPassword;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setError("");

    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    setIsSubmitting(true);

    try {
      const account = await register(name.trim(), email.trim(), password);
      onRegistered(account.email);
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

  function handleMove(event: MouseEvent<HTMLElement>) {
    const el = pageRef.current;
    if (!el) return;
    const x = event.clientX / window.innerWidth - 0.5;
    const y = event.clientY / window.innerHeight - 0.5;
    el.style.setProperty("--mx", x.toFixed(3));
    el.style.setProperty("--my", y.toFixed(3));
  }

  return (
    <main className="register-page" ref={pageRef} onMouseMove={handleMove}>
      {/* ---------- MAPA TOPOGRÁFICO ---------- */}
      <div className="register-map" aria-hidden="true">
        <div className="register-map-inner">
          <svg
            viewBox="0 0 1600 1000"
            preserveAspectRatio="none"
            focusable="false"
          >
            <defs>
              <filter
                id="register-topo-warp"
                filterUnits="userSpaceOnUse"
                x="-500"
                y="-500"
                width="2600"
                height="2000"
              >
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.0036 0.0048"
                  numOctaves="3"
                  seed="23"
                  result="noise"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="noise"
                  scale="280"
                  xChannelSelector="R"
                  yChannelSelector="G"
                />
              </filter>
            </defs>

            <g filter="url(#register-topo-warp)" fill="none">
              {peakRings.map((r, i) => (
                <ellipse
                  key={`p${r}`}
                  cx="480"
                  cy="360"
                  rx={r * 1.3}
                  ry={r}
                  className={i % 5 === 0 ? "topo-index" : "topo-line"}
                />
              ))}
              {ridgeRings.map((r, i) => (
                <ellipse
                  key={`r${r}`}
                  cx="1400"
                  cy="840"
                  rx={r * 1.4}
                  ry={r}
                  className={i % 5 === 0 ? "topo-index" : "topo-line"}
                />
              ))}
            </g>
          </svg>

          <div className="register-pin">
            <span className="pin-dot" />
            <span className="pin-stem" />
            <div className="pin-card">
              <small>Ponto de partida</small>
              <strong>Seu primeiro objetivo</strong>
              <div className="pin-row">
                <div className="pin-track">
                  <div />
                </div>
                <em>Dia 1</em>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="register-veil" aria-hidden="true" />

      {/* ---------- FORMULÁRIO ---------- */}
      <section className="register-side">
        <div className="register-card">
          <button
            type="button"
            className="register-back"
            onClick={onBackToLogin}
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Voltar para o login
          </button>

          <div className="register-heading">
            
            <span className="register-eyebrow">Um novo começo</span>
            <h1>
              Crie seu <em>espaço.</em>
            </h1>
            <p>Comece a organizar sua vida de um jeito mais intencional.</p>
          </div>

          <form className="register-form" onSubmit={handleSubmit}>
            <div className="register-field">
              <label htmlFor="register-name">Nome completo</label>
              <div className="register-input-wrapper">
                <UserRound size={18} aria-hidden="true" />
                <input
                  id="register-name"
                  type="text"
                  placeholder="Como podemos chamar você?"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="name"
                  minLength={2}
                  maxLength={120}
                  autoFocus={window.matchMedia("(min-width: 651px) and (pointer: fine)").matches}
                  required
                />
              </div>
            </div>

            <div className="register-field">
              <label htmlFor="register-email">E-mail</label>
              <div className="register-input-wrapper">
                <Mail size={18} aria-hidden="true" />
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
            </div>

            <div className="register-field">
              <label htmlFor="register-password">Senha</label>
              <div className="register-input-wrapper">
                <LockKeyhole size={18} aria-hidden="true" />
                <input
                  id="register-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Mínimo de 8 caracteres"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                  aria-describedby="register-password-help"
                  minLength={8}
                  maxLength={128}
                  required
                />
                <button
                  type="button"
                  className="register-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              <div id="register-password-help" aria-live="polite">
                {password.length === 0 ? (
                  <p className="register-hint">
                    Misture letras, números e símbolos para uma senha mais forte.
                  </p>
                ) : (
                  <div className="register-strength" data-level={strength}>
                    <div className="register-strength-bars">
                      {[1, 2, 3, 4].map((bar) => (
                        <span key={bar} className={bar <= strength ? "on" : ""} />
                      ))}
                    </div>
                    <span className="register-strength-label">
                      {strengthLabels[strength] || "Muito fraca"}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="register-field">
              <label htmlFor="confirm-password">Confirmar senha</label>
              <div className="register-input-wrapper">
                <LockKeyhole size={18} aria-hidden="true" />
                <input
                  id="confirm-password"
                  type={showConfirm ? "text" : "password"}
                  placeholder="Digite sua senha novamente"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="register-toggle"
                  onClick={() => setShowConfirm((value) => !value)}
                  aria-label={showConfirm ? "Ocultar senha" : "Mostrar senha"}
                  aria-pressed={showConfirm}
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {hasConfirm && (
                <p
                  className={`register-match ${passwordsMatch ? "ok" : "warn"}`}
                  aria-live="polite"
                >
                  {passwordsMatch ? (
                    <>
                      <Check size={14} aria-hidden="true" />
                      As senhas coincidem
                    </>
                  ) : (
                    "As senhas ainda não coincidem"
                  )}
                </p>
              )}
            </div>

            {error && (
              <div className="register-error" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              className="register-submit"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <LoaderCircle
                    className="register-spinner"
                    size={18}
                    aria-hidden="true"
                  />
                  Criando conta...
                </>
              ) : (
                <>
                  Criar minha conta
                  <ArrowRight
                    className="register-arrow"
                    size={18}
                    aria-hidden="true"
                  />
                </>
              )}
            </button>
          </form>

          <p className="register-switch">
            Já tem uma conta?{" "}
            <button type="button" onClick={onBackToLogin}>
              Entrar
            </button>
          </p>
        </div>
      </section>

      {/* ---------- EDITORIAL ---------- */}
      <aside className="register-editorial">
        <div className="register-statement">
          <span className="register-eyebrow light">Organize sua vida</span>
          <h2>
            Todo grande caminho começa <em>no primeiro passo.</em>
          </h2>
          <p>
            Crie sua conta e transforme intenções em metas claras, com
            tudo o que importa em um só lugar.
          </p>
        </div>

        <ol className="register-steps">
          {steps.map((step, index) => (
            <li key={step.title} className={index === 0 ? "current" : ""}>
              <strong>{step.title}</strong>
              <span>{step.text}</span>
            </li>
          ))}
        </ol>

        <div className="register-legal">
          <span>Do seu jeito.</span>
          <span>© {new Date().getFullYear()} Vyko</span>
        </div>
      </aside>
    </main>
  );
}
