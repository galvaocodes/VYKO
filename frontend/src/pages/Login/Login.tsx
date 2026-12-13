import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { ApiError } from "../../services/api";
import { prepareAuth } from "../../services/authService";
import Register from "../Register/Register";
import "./Login.css";

/* Curvas de nível do "relevo" — a distorção orgânica vem do filtro SVG. */
const peakRings = Array.from({ length: 30 }, (_, i) => 36 + i * 34);
const ridgeRings = Array.from({ length: 16 }, (_, i) => 30 + i * 36);

const pillars = [
  { title: "Metas", text: "Defina objetivos e acompanhe cada passo." },
  { title: "Finanças", text: "Entenda para onde o seu dinheiro vai." },
  { title: "Rotina", text: "Hábitos que cabem de verdade no seu dia." },
];

export default function Login({ startWithRegistration = false }: { startWithRegistration?: boolean }) {
  const { login } = useAuth();
  const pageRef = useRef<HTMLElement>(null);
  const [showRegister, setShowRegister] = useState(startWithRegistration);
  const [accountCreated, setAccountCreated] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [error, setError] = useState("");
  const [invalidCredentials, setInvalidCredentials] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [takingLonger, setTakingLonger] = useState(false);

  useEffect(prepareAuth, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setError("");
    setInvalidCredentials(false);
    setIsSubmitting(true);
    const slowRequest = window.setTimeout(() => setTakingLonger(true), 4_000);

    try {
      await login(email.trim(), password);
    } catch (err) {
      setInvalidCredentials(err instanceof ApiError && err.status === 401);
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível entrar na sua conta.",
      );
    } finally {
      window.clearTimeout(slowRequest);
      setTakingLonger(false);
      setIsSubmitting(false);
    }
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    setCapsLock(event.getModifierState("CapsLock"));
  }

  function handleMove(event: MouseEvent<HTMLElement>) {
    const el = pageRef.current;
    if (!el) return;
    const x = event.clientX / window.innerWidth - 0.5;
    const y = event.clientY / window.innerHeight - 0.5;
    el.style.setProperty("--mx", x.toFixed(3));
    el.style.setProperty("--my", y.toFixed(3));
  }

  if (showRegister) {
    return <Register onBackToLogin={() => setShowRegister(false)} onRegistered={(registeredEmail) => {
      setEmail(registeredEmail);
      setPassword("");
      setError("");
      setInvalidCredentials(false);
      setAccountCreated(true);
      setShowRegister(false);
    }} />;
  }

  return (
    <main className="login-page" ref={pageRef} onMouseMove={handleMove}>
      {/* ---------- MAPA TOPOGRÁFICO ---------- */}
      <div className="login-map" aria-hidden="true">
        <div className="login-map-inner">
          <svg
            viewBox="0 0 1600 1000"
            preserveAspectRatio="none"
            focusable="false"
          >
            <defs>
              <filter
                id="topo-warp"
                filterUnits="userSpaceOnUse"
                x="-500"
                y="-500"
                width="2600"
                height="2000"
              >
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.0034 0.0052"
                  numOctaves="3"
                  seed="11"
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

            <g filter="url(#topo-warp)" fill="none">
              {peakRings.map((r, i) => (
                <ellipse
                  key={`p${r}`}
                  cx="1150"
                  cy="380"
                  rx={r * 1.3}
                  ry={r}
                  className={i % 5 === 0 ? "topo-index" : "topo-line"}
                />
              ))}
              {ridgeRings.map((r, i) => (
                <ellipse
                  key={`r${r}`}
                  cx="240"
                  cy="860"
                  rx={r * 1.4}
                  ry={r}
                  className={i % 5 === 0 ? "topo-index" : "topo-line"}
                />
              ))}
            </g>
          </svg>

          <div className="login-pin">
            <span className="pin-dot" />
            <span className="pin-stem" />
            <div className="pin-card">
              <small>Meta em andamento</small>
              <strong>Reserva de emergência</strong>
              <div className="pin-row">
                <div className="pin-track">
                  <div />
                </div>
                <em>72%</em>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="login-veil" aria-hidden="true" />

      {/* ---------- FORMULÁRIO ---------- */}
      <section className="login-side">
        <div className="login-card">
          <div className="login-heading">
            <a className="auth-home-link" href="?">← Voltar à apresentação</a>
            <span className="login-eyebrow">Acesso</span>
            <h1>
              Bem-vindo <em>de volta.</em>
            </h1>
            <p>Entre na sua conta e continue de onde parou.</p>
            {accountCreated && <p role="status">Conta criada. Digite sua senha para entrar.</p>}
          </div>

          <form className="login-form" onSubmit={handleSubmit}>
            <div className="login-field">
              <label htmlFor="email">E-mail</label>
              <div className={`login-input-wrapper${invalidCredentials ? " has-error" : ""}`}>
                <Mail size={18} aria-hidden="true" />
                <input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  aria-invalid={invalidCredentials}
                  autoFocus={window.matchMedia("(min-width: 651px) and (pointer: fine)").matches}
                  required
                />
              </div>
            </div>

            <div className="login-field">
              <label htmlFor="password">Senha</label>
              <div className={`login-input-wrapper${invalidCredentials ? " has-error" : ""}`}>
                <LockKeyhole size={18} aria-hidden="true" />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Digite sua senha"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  onKeyUp={handleKey}
                  onKeyDown={handleKey}
                  onBlur={() => setCapsLock(false)}
                  autoComplete="current-password"
                  aria-invalid={invalidCredentials}
                  aria-describedby={capsLock ? "caps-hint" : undefined}
                  required
                />
                <button
                  type="button"
                  className="login-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {capsLock && (
                <p className="login-hint" id="caps-hint">
                  Caps Lock está ativado.
                </p>
              )}
            </div>

            {error && (
              <div className="login-error" role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button className="login-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <LoaderCircle className="login-spinner" size={18} aria-hidden="true" />
                  Entrando...
                </>
              ) : (
                <>
                  Entrar
                  <ArrowRight className="login-arrow" size={18} aria-hidden="true" />
                </>
              )}
            </button>
            <p className="login-wait" role="status">{takingLonger && "O servidor está demorando para responder. Você pode continuar nesta tela enquanto tentamos conectar."}</p>
          </form>

          <p className="login-switch">
            Ainda não tem uma conta?{" "}
            <button type="button" onClick={() => setShowRegister(true)}>
              Criar conta
            </button>
          </p>
        </div>
      </section>

      {/* ---------- EDITORIAL ---------- */}
      <aside className="login-editorial">
        <div className="login-statement">
          <span className="login-eyebrow light">Organize sua vida</span>
          <h2>
            Menos ruído.
            <br />
            <em>Mais direção.</em>
          </h2>
          <p>
            Metas, finanças e rotina em um só lugar, para você enxergar
            o caminho inteiro e dar o próximo passo com clareza.
          </p>
        </div>

        <ul className="login-pillars">
          {pillars.map((pillar) => (
            <li key={pillar.title}>
              <strong>{pillar.title}</strong>
              <span>{pillar.text}</span>
            </li>
          ))}
        </ul>

        <div className="login-legal">
          <span>Do seu jeito.</span>
          <span>© {new Date().getFullYear()} Vyko</span>
        </div>
      </aside>
    </main>
  );
}
