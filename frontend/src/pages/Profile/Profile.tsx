import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  UserRound,
  Mail,
  LockKeyhole,
  Save,
  ShieldCheck,
  Eye,
  EyeOff,
  Check,
  X,
  Info,
  RotateCcw,
  RefreshCw,
} from "lucide-react";
import { api } from "../../services/api";
import "./Profile.css";

interface ProfileData {
  id: string;
  name: string;
  email: string;
  is_active: boolean;
  avatar_url?: string | null;
}

type Tab = "personal" | "security";

interface Toast {
  id: number;
  text: string;
}

const STRENGTH_LABELS = ["Muito fraca", "Fraca", "Razoável", "Boa", "Forte"];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getStrength(password: string) {
  if (password.length < 8) return 0;
  let score = 0;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return Math.min(score, 4);
}

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  minLength?: number;
  maxLength?: number;
  describedBy?: string;
  className?: string;
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  minLength,
  maxLength,
  describedBy,
  className = "",
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={`profile-field ${className}`}>
      <label htmlFor={id}>{label}</label>
      <div className="profile-input">
        <LockKeyhole size={16} aria-hidden="true" />
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          minLength={minLength}
          maxLength={maxLength}
          aria-describedby={describedBy}
          required
        />
        <button
          type="button"
          className="profile-input-toggle"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
}

type ProfileProps = {
  photo: string;
  displayName: string;
  tagline: string;
  onCustomize: () => void;
};

export default function Profile({ photo, displayName, tagline, onCustomize }: ProfileProps) {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>("personal");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [loadError, setLoadError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [toast, setToast] = useState<Toast | null>(null);
  const [failedAvatar, setFailedAvatar] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    try {
      const data = await api.get<ProfileData>("/profile/me");
      setProfile(data);
      setName(data.name);
      setEmail(data.email);
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar seu perfil."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadProfile(), 0);
    return () => window.clearTimeout(timer);
  }, [loadProfile]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  function showToast(text: string) {
    setToast({ id: Date.now(), text });
  }

  const isProfileDirty = useMemo(() => {
    if (!profile) return false;
    return name.trim() !== profile.name || email.trim() !== profile.email;
  }, [profile, name, email]);

  const strength = getStrength(newPassword);

  const requirements = useMemo(
    () => [
      { label: "Pelo menos 8 caracteres", met: newPassword.length >= 8 },
      {
        label: "Letras maiúsculas e minúsculas",
        met: /[a-z]/.test(newPassword) && /[A-Z]/.test(newPassword),
      },
      { label: "Pelo menos um número", met: /\d/.test(newPassword) },
      {
        label: "Diferente da senha atual",
        met: newPassword.length > 0 && newPassword !== currentPassword,
      },
    ],
    [newPassword, currentPassword]
  );

  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;
  const passwordsMismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword;

  const canSubmitPassword =
    currentPassword.length > 0 &&
    newPassword.length >= 8 &&
    confirmPassword.length > 0 &&
    !savingPassword;

  function handleDiscardProfile() {
    if (!profile) return;
    setName(profile.name);
    setEmail(profile.email);
    setProfileError("");
  }

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isProfileDirty) return;

    setProfileError("");
    setSavingProfile(true);

    try {
      const updatedProfile = await api.patch<ProfileData>("/profile/me", {
        name: name.trim(),
        email: email.trim(),
      });

      setProfile(updatedProfile);
      setName(updatedProfile.name);
      setEmail(updatedProfile.email);
      showToast("Perfil atualizado com sucesso.");
    } catch (err) {
      setProfileError(
        err instanceof Error
          ? err.message
          : "Não foi possível atualizar seu perfil."
      );
    } finally {
      setSavingProfile(false);
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError("");

    if (newPassword.length < 8) {
      setPasswordError("A nova senha precisa ter pelo menos 8 caracteres.");
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordError("A nova senha precisa ser diferente da senha atual.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("As novas senhas não coincidem.");
      return;
    }

    setSavingPassword(true);

    try {
      await api.patch<void>("/profile/password", {
        current_password: currentPassword,
        new_password: newPassword,
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast("Senha alterada com sucesso.");
    } catch (err) {
      setPasswordError(
        err instanceof Error
          ? err.message
          : "Não foi possível alterar sua senha."
      );
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading) {
    return (
      <div className="profile-page" aria-busy="true" aria-live="polite">
        <div className="profile-hero profile-skeleton-hero">
          <div className="skeleton skeleton-avatar" />
          <div className="skeleton-lines">
            <div className="skeleton skeleton-line w-40" />
            <div className="skeleton skeleton-line w-60" />
          </div>
        </div>
        <div className="profile-panel">
          <div className="skeleton skeleton-line w-30" />
          <div className="profile-form-grid">
            <div className="skeleton skeleton-input" />
            <div className="skeleton skeleton-input" />
          </div>
        </div>
        <span className="sr-only">Carregando perfil...</span>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="profile-page">
        <div className="profile-load-error" role="alert">
          <div className="profile-load-error-icon">
            <Info size={22} />
          </div>
          <h1>Não foi possível carregar seu perfil</h1>
          <p>{loadError || "Verifique sua conexão e tente novamente."}</p>
          <button
            type="button"
            className="profile-button primary"
            onClick={() => { setLoading(true); setLoadError(""); void loadProfile(); }}
          >
            <RefreshCw size={16} />
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  const avatarUrl = photo || profile.avatar_url;
  const shownName = displayName || profile.name;

  return (
    <div className="profile-page">
      <header className="profile-hero">
        <div className="profile-avatar">
          {avatarUrl && avatarUrl !== failedAvatar ? (
            <img
              src={avatarUrl}
              alt=""
              onError={() => setFailedAvatar(avatarUrl ?? null)}
            />
          ) : (
            <span aria-hidden="true">{getInitials(shownName)}</span>
          )}
        </div>

        <div className="profile-hero-info">
          <h2>{shownName}</h2>
          {tagline && <p>{tagline}</p>}
          <p>{profile.email}</p>
          <button type="button" className="profile-button ghost profile-customize" onClick={onCustomize}>
            Personalizar perfil
          </button>
        </div>

        <span
          className={`profile-badge ${profile.is_active ? "active" : "inactive"}`}
        >
          <span className="profile-badge-dot" aria-hidden="true" />
          Conta {profile.is_active ? "ativa" : "inativa"}
        </span>
      </header>

      <div className="profile-tabs" role="tablist" aria-label="Seções do perfil">
        <button
          type="button"
          role="tab"
          id="tab-personal"
          aria-selected={activeTab === "personal"}
          aria-controls="panel-personal"
          className={`profile-tab ${activeTab === "personal" ? "active" : ""}`}
          onClick={() => setActiveTab("personal")}
        >
          <UserRound size={16} />
          Dados da conta
          {isProfileDirty && (
            <span className="profile-tab-dot" title="Alterações não salvas" />
          )}
        </button>
        <button
          type="button"
          role="tab"
          id="tab-security"
          aria-selected={activeTab === "security"}
          aria-controls="panel-security"
          className={`profile-tab ${activeTab === "security" ? "active" : ""}`}
          onClick={() => setActiveTab("security")}
        >
          <ShieldCheck size={16} />
          Alterar senha
        </button>
      </div>

      {activeTab === "personal" && (
        <section
          className="profile-panel"
          role="tabpanel"
          id="panel-personal"
          aria-labelledby="tab-personal"
        >
          <div className="profile-panel-heading">
            <h2>Dados pessoais</h2>
            <p>Essas informações identificam você na plataforma.</p>
          </div>

          <form onSubmit={handleProfileSubmit} noValidate={false}>
            {profileError && (
              <div className="profile-alert error" role="alert">
                <Info size={16} />
                <span>{profileError}</span>
              </div>
            )}

            <div className="profile-form-grid">
              <div className="profile-field">
                <label htmlFor="profile-name">Nome completo</label>
                <div className="profile-input">
                  <UserRound size={16} aria-hidden="true" />
                  <input
                    id="profile-name"
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    autoComplete="name"
                    minLength={2}
                    maxLength={120}
                    required
                  />
                </div>
              </div>

              <div className="profile-field">
                <label htmlFor="profile-email">E-mail</label>
                <div className="profile-input">
                  <Mail size={16} aria-hidden="true" />
                  <input
                    id="profile-email"
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="profile-form-footer">
              <span
                className={`profile-dirty-hint ${isProfileDirty ? "visible" : ""}`}
                aria-live="polite"
              >
                {isProfileDirty ? "Você tem alterações não salvas." : ""}
              </span>

              <div className="profile-form-actions">
                <button
                  type="button"
                  className="profile-button ghost"
                  onClick={handleDiscardProfile}
                  disabled={!isProfileDirty || savingProfile}
                >
                  <RotateCcw size={15} />
                  Descartar
                </button>
                <button
                  type="submit"
                  className="profile-button primary"
                  disabled={!isProfileDirty || savingProfile}
                >
                  <Save size={16} />
                  {savingProfile ? "Salvando..." : "Salvar alterações"}
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {activeTab === "security" && (
        <section
          className="profile-panel"
          role="tabpanel"
          id="panel-security"
          aria-labelledby="tab-security"
        >
          <div className="profile-panel-heading">
            <h2>Alterar senha</h2>
            <p>Use uma senha única, que você não utilize em outros sites.</p>
          </div>

          <form onSubmit={handlePasswordSubmit}>
            {passwordError && (
              <div className="profile-alert error" role="alert">
                <Info size={16} />
                <span>{passwordError}</span>
              </div>
            )}

            <div className="profile-password-layout">
              <div className="profile-password-fields">
                <PasswordField
                  id="current-password"
                  label="Senha atual"
                  value={currentPassword}
                  onChange={setCurrentPassword}
                  autoComplete="current-password"
                  className="full"
                />

                <PasswordField
                  id="new-password"
                  label="Nova senha"
                  value={newPassword}
                  onChange={setNewPassword}
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={128}
                  describedBy="password-strength"
                />

                <div className="profile-field">
                  <PasswordField
                    id="confirm-password"
                    label="Confirmar nova senha"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    autoComplete="new-password"
                    describedBy="password-match"
                  />
                  <p
                    id="password-match"
                    className={`profile-match ${
                      passwordsMatch ? "ok" : passwordsMismatch ? "bad" : ""
                    }`}
                    aria-live="polite"
                  >
                    {passwordsMatch && (
                      <>
                        <Check size={13} /> As senhas coincidem
                      </>
                    )}
                    {passwordsMismatch && (
                      <>
                        <X size={13} /> As senhas ainda não coincidem
                      </>
                    )}
                  </p>
                </div>
              </div>

              <aside className="profile-requirements" aria-label="Requisitos da senha">
                <div id="password-strength" aria-live="polite">
                  <div className="profile-strength-header">
                    <span>Força da senha</span>
                    <strong>
                      {newPassword ? STRENGTH_LABELS[strength] : "—"}
                    </strong>
                  </div>
                  <div
                    className={`profile-strength-bar level-${
                      newPassword ? strength : "none"
                    }`}
                  >
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                </div>

                <ul className="profile-requirements-list">
                  {requirements.map((item) => (
                    <li key={item.label} className={item.met ? "met" : ""}>
                      <span className="profile-requirement-icon" aria-hidden="true">
                        {item.met ? <Check size={12} /> : null}
                      </span>
                      {item.label}
                      <span className="sr-only">
                        {item.met ? " (cumprido)" : " (pendente)"}
                      </span>
                    </li>
                  ))}
                </ul>
              </aside>
            </div>

            <div className="profile-form-footer">
              <span />
              <div className="profile-form-actions">
                <button
                  type="submit"
                  className="profile-button primary"
                  disabled={!canSubmitPassword}
                >
                  <ShieldCheck size={16} />
                  {savingPassword ? "Atualizando..." : "Alterar senha"}
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {toast && (
        <div className="profile-toast" role="status" key={toast.id}>
          <span className="profile-toast-icon">
            <Check size={14} />
          </span>
          {toast.text}
        </div>
      )}
    </div>
  );
}