
import { useEffect, useState, type FormEvent } from "react";
import { UserRound, Mail, LockKeyhole, Save, ShieldCheck } from "lucide-react";
import { api } from "../../services/api";
import "./Profile.css";

interface ProfileData {
  id: string;
  name: string;
  email: string;
  is_active: boolean;
}

export default function Profile() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [profileMessage, setProfileMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await api.get<ProfileData>("/profile/me");
        setProfile(data);
        setName(data.name);
        setEmail(data.email);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar seu perfil."
        );
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setProfileMessage("");
    setSavingProfile(true);

    try {
      const updatedProfile = await api.patch<ProfileData>("/profile/me", {
        name: name.trim(),
        email: email.trim(),
      });

      setProfile(updatedProfile);
      setName(updatedProfile.name);
      setEmail(updatedProfile.email);
      setProfileMessage("Perfil atualizado com sucesso!");
    } catch (err) {
      setError(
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
    setError("");
    setPasswordMessage("");

    if (newPassword !== confirmPassword) {
      setError("As novas senhas não coincidem.");
      return;
    }

    if (newPassword.length < 8) {
      setError("A nova senha precisa ter pelo menos 8 caracteres.");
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
      setPasswordMessage("Senha alterada com sucesso!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível alterar sua senha."
      );
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading) {
    return <div className="profile-loading">Carregando perfil...</div>;
  }

  if (!profile) {
    return (
      <div className="profile-error">
        {error || "Não foi possível carregar seu perfil."}
      </div>
    );
  }

  return (
    <main className="profile-page">
      <div className="profile-header">
        <div>
          <span className="profile-eyebrow">SUA CONTA</span>
          <h1>Meu perfil</h1>
          <p>Gerencie suas informações pessoais e sua segurança.</p>
        </div>
        <div className="profile-avatar">
          <UserRound size={28} />
        </div>
      </div>

      {error && <div className="profile-alert error">{error}</div>}

      <section className="profile-card">
        <div className="profile-card-heading">
          <div className="profile-icon">
            <UserRound size={19} />
          </div>
          <div>
            <h2>Informações pessoais</h2>
            <p>Atualize os dados da sua conta.</p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit}>
          <div className="profile-form-grid">
            <div className="profile-field">
              <label htmlFor="profile-name">Nome completo</label>
              <div className="profile-input">
                <UserRound size={17} />
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  minLength={2}
                  maxLength={120}
                  required
                />
              </div>
            </div>

            <div className="profile-field">
              <label htmlFor="profile-email">E-mail</label>
              <div className="profile-input">
                <Mail size={17} />
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
            </div>
          </div>

          {profileMessage && (
            <p className="profile-success">{profileMessage}</p>
          )}

          <div className="profile-form-actions">
            <button
              className="profile-save-button"
              type="submit"
              disabled={savingProfile}
            >
              <Save size={17} />
              {savingProfile ? "Salvando..." : "Salvar alterações"}
            </button>
          </div>
        </form>
      </section>

      <section className="profile-card">
        <div className="profile-card-heading">
          <div className="profile-icon">
            <LockKeyhole size={19} />
          </div>
          <div>
            <h2>Segurança</h2>
            <p>Altere sua senha para manter sua conta protegida.</p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit}>
          <div className="profile-password-fields">
            <div className="profile-field">
              <label htmlFor="current-password">Senha atual</label>
              <input
                id="current-password"
                className="profile-password-input"
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="new-password">Nova senha</label>
              <input
                id="new-password"
                className="profile-password-input"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                minLength={8}
                maxLength={128}
                autoComplete="new-password"
                required
              />
            </div>

            <div className="profile-field">
              <label htmlFor="confirm-password">Confirmar nova senha</label>
              <input
                id="confirm-password"
                className="profile-password-input"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                required
              />
            </div>
          </div>

          {passwordMessage && (
            <p className="profile-success">{passwordMessage}</p>
          )}

          <div className="profile-form-actions">
            <button
              className="profile-save-button"
              type="submit"
              disabled={savingPassword}
            >
              <ShieldCheck size={17} />
              {savingPassword ? "Atualizando..." : "Alterar senha"}
            </button>
          </div>
        </form>
      </section>

      <div className="profile-account-status">
        <ShieldCheck size={18} />
        <span>
          Conta {profile.is_active ? "ativa" : "inativa"}
        </span>
      </div>
    </main>
  );
}
