
import { useState } from "react";
import {
  UserRound,
  Bell,
  Palette,
  ShieldCheck,
  Save,
  Monitor,
} from "lucide-react";
import "./Settings.css";

export default function Settings() {
  const [preferences, setPreferences] = useState({
    notifications: true,
    emailNotifications: false,
    compactMode: false,
    confirmActions: true,
  });

  function togglePreference(key: keyof typeof preferences) {
    setPreferences((current) => ({
      ...current,
      [key]: !current[key],
    }));
  }

  const sections = [
    {
      title: "Conta",
      description: "Gerencie suas informações pessoais e de acesso.",
      icon: UserRound,
      items: ["Perfil", "Segurança e senha"],
    },
    {
      title: "Notificações",
      description: "Escolha como deseja receber atualizações.",
      icon: Bell,
      items: [],
    },
    {
      title: "Aparência",
      description: "Personalize a experiência visual do VYKO.",
      icon: Palette,
      items: [],
    },
    {
      title: "Privacidade",
      description: "Controle sua experiência e suas preferências.",
      icon: ShieldCheck,
      items: [],
    },
  ];

  return (
    <main className="settings-page">
      <header className="settings-header">
        <div>
          <span className="settings-eyebrow">PERSONALIZAÇÃO</span>
          <h1>Configurações</h1>
          <p>Gerencie suas preferências e personalize sua experiência.</p>
        </div>
      </header>

      <div className="settings-layout">
        <aside className="settings-navigation">
          {sections.map((section) => {
            const Icon = section.icon;

            return (
              <div className="settings-nav-item" key={section.title}>
                <Icon size={18} />
                <span>{section.title}</span>
              </div>
            );
          })}
        </aside>

        <div className="settings-content">
          <section className="settings-section">
            <div className="settings-section-heading">
              <div className="settings-section-icon">
                <Bell size={19} />
              </div>
              <div>
                <h2>Notificações</h2>
                <p>Controle os avisos e atualizações do sistema.</p>
              </div>
            </div>

            <div className="settings-options">
              <div className="settings-option">
                <div>
                  <strong>Notificações no aplicativo</strong>
                  <p>Receba avisos sobre suas atividades e metas.</p>
                </div>
                <button
                  className={`settings-switch ${preferences.notifications ? "active" : ""}`}
                  onClick={() => togglePreference("notifications")}
                  aria-label="Alternar notificações no aplicativo"
                  aria-pressed={preferences.notifications}
                >
                  <span />
                </button>
              </div>

              <div className="settings-option">
                <div>
                  <strong>Notificações por e-mail</strong>
                  <p>Receba atualizações importantes por e-mail.</p>
                </div>
                <button
                  className={`settings-switch ${preferences.emailNotifications ? "active" : ""}`}
                  onClick={() => togglePreference("emailNotifications")}
                  aria-label="Alternar notificações por e-mail"
                  aria-pressed={preferences.emailNotifications}
                >
                  <span />
                </button>
              </div>
            </div>
          </section>

          <section className="settings-section">
            <div className="settings-section-heading">
              <div className="settings-section-icon">
                <Monitor size={19} />
              </div>
              <div>
                <h2>Aparência e experiência</h2>
                <p>Ajuste a forma como você utiliza o VYKO.</p>
              </div>
            </div>

            <div className="settings-options">
              <div className="settings-option">
                <div>
                  <strong>Modo compacto</strong>
                  <p>Utilize espaçamentos menores na interface.</p>
                </div>
                <button
                  className={`settings-switch ${preferences.compactMode ? "active" : ""}`}
                  onClick={() => togglePreference("compactMode")}
                  aria-label="Alternar modo compacto"
                  aria-pressed={preferences.compactMode}
                >
                  <span />
                </button>
              </div>

              <div className="settings-option">
                <div>
                  <strong>Confirmar ações importantes</strong>
                  <p>Solicite confirmação antes de ações importantes.</p>
                </div>
                <button
                  className={`settings-switch ${preferences.confirmActions ? "active" : ""}`}
                  onClick={() => togglePreference("confirmActions")}
                  aria-label="Alternar confirmação de ações"
                  aria-pressed={preferences.confirmActions}
                >
                  <span />
                </button>
              </div>
            </div>
          </section>

          <section className="settings-section account-settings">
            <div className="settings-section-heading">
              <div className="settings-section-icon">
                <ShieldCheck size={19} />
              </div>
              <div>
                <h2>Privacidade e segurança</h2>
                <p>Informações sobre a proteção da sua conta.</p>
              </div>
            </div>

            <div className="settings-security-info">
              <ShieldCheck size={20} />
              <div>
                <strong>Sua conta está protegida</strong>
                <p>O VYKO utiliza autenticação para proteger seus dados.</p>
              </div>
            </div>
          </section>

          <div className="settings-footer">
            <span>As preferências desta tela são temporárias nesta versão.</span>
            <button
              className="settings-save-button"
              onClick={() =>
                alert("As configurações serão salvas permanentemente em uma próxima etapa.")
              }
            >
              <Save size={16} />
              Salvar preferências
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
