import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import {
  Bell,
  UserRound,
  Monitor,
  Moon,
  Sun,
  ShieldCheck,
  Save,
  RotateCcw,
  RefreshCw,
  Check,
  Info,
} from "lucide-react";
import { api } from "../../services/api";
import WorkspaceReset from "./WorkspaceReset";
import "./Settings.css";

interface Preferences {
  notifications: boolean;
  email_notifications: boolean;
  compact_mode: boolean;
  confirm_actions: boolean;
}

const defaultPreferences: Preferences = {
  notifications: true,
  email_notifications: false,
  compact_mode: false,
  confirm_actions: true,
};

export type SettingsSection = "profile" | "notifications" | "appearance" | "privacy";

interface PreferenceItem {
  key: keyof Preferences;
  title: string;
  description: string;
}

interface Section {
  id: SettingsSection;
  navLabel: string;
  title: string;
  description: string;
  icon: ComponentType<{ size?: number }>;
  items: PreferenceItem[];
}

const sections: Section[] = [
  {
    id: "profile",
    navLabel: "Meu perfil",
    title: "Meu perfil",
    description: "",
    icon: UserRound,
    items: [],
  },
  {
    id: "notifications",
    navLabel: "Notificações",
    title: "Notificações",
    description: "Escolha como você quer ser avisado sobre atividades e metas.",
    icon: Bell,
    items: [
      {
        key: "notifications",
        title: "Notificações no aplicativo",
        description: "Receba avisos sobre suas atividades e metas dentro do VYKO.",
      },
      {
        key: "email_notifications",
        title: "Notificações por e-mail",
        description: "Receba atualizações importantes na sua caixa de entrada.",
      },
    ],
  },
  {
    id: "appearance",
    navLabel: "Aparência",
    title: "Aparência e experiência",
    description: "Ajuste a forma como você utiliza o VYKO.",
    icon: Monitor,
    items: [
      {
        key: "compact_mode",
        title: "Modo compacto",
        description: "Usa espaçamentos menores para mostrar mais conteúdo na tela.",
      },
      {
        key: "confirm_actions",
        title: "Confirmar ações importantes",
        description: "Pede confirmação antes de ações que não podem ser desfeitas.",
      },
    ],
  },
  {
    id: "privacy",
    navLabel: "Privacidade",
    title: "Privacidade e segurança",
    description: "Informações sobre a proteção da sua conta.",
    icon: ShieldCheck,
    items: [],
  },
];

const preferenceKeys = Object.keys(defaultPreferences) as (keyof Preferences)[];

interface SwitchProps {
  checked: boolean;
  disabled: boolean;
  labelId: string;
  onChange: () => void;
}

function Switch({ checked, disabled, labelId, onChange }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelId}
      className={`settings-switch ${checked ? "on" : ""}`}
      onClick={onChange}
      disabled={disabled}
    >
      <span className="settings-switch-thumb" />
    </button>
  );
}

export type SiteTheme = "light" | "dark";

interface SettingsProps {
  userId: string;
  onWorkspaceReset: () => void;
  theme: SiteTheme;
  onThemeChange: (theme: SiteTheme) => void;
  profile: ReactNode;
  activeSection: SettingsSection;
  onSectionChange: (section: SettingsSection) => void;
}

export default function Settings({ profile, activeSection, onSectionChange, theme, onThemeChange, userId, onWorkspaceReset }: SettingsProps) {
  const [saved, setSaved] = useState<Preferences | null>(null);
  const [preferences, setPreferences] =
    useState<Preferences>(defaultPreferences);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);

  const loadPreferences = useCallback(async () => {
    try {
      const data = await api.get<Preferences>("/profile/preferences");
      setSaved(data);
      setPreferences(data);
    } catch (error) {
      setLoadError(
        error instanceof Error
          ? error.message
          : "Não foi possível carregar suas preferências."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void loadPreferences(), 0);
    return () => window.clearTimeout(timer);
  }, [loadPreferences]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const changedKeys = useMemo(() => {
    if (!saved) return [];
    return preferenceKeys.filter((key) => preferences[key] !== saved[key]);
  }, [preferences, saved]);

  const isDirty = changedKeys.length > 0;

  useEffect(() => {
    if (!isDirty) return;

    function warnBeforeLeaving(event: BeforeUnloadEvent) {
      event.preventDefault();
    }

    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [isDirty]);

  function togglePreference(key: keyof Preferences) {
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
    setSaveError("");
  }

  function discardChanges() {
    if (!saved) return;
    setPreferences(saved);
    setSaveError("");
  }

  async function savePreferences() {
    if (!isDirty) return;

    setSaving(true);
    setSaveError("");

    try {
      const result = await api.patch<Preferences>(
        "/profile/preferences",
        preferences
      );

      setSaved(result);
      setPreferences(result);
      document.documentElement.dataset.compact = String(result.compact_mode);
      setToast({ id: Date.now(), text: "Preferências salvas com sucesso." });
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Não foi possível salvar as preferências."
      );
    } finally {
      setSaving(false);
    }
  }

  const currentSection = sections.find((section) => section.id === activeSection)!;
  const CurrentIcon = currentSection.icon;

  function sectionHasChanges(section: Section) {
    return section.items.some((item) => changedKeys.includes(item.key));
  }

  return (
    <main className="settings-page">
      <header className="settings-header">
        <h1>Configurações</h1>
        <p>Gerencie suas preferências e personalize sua experiência.</p>
      </header>

      <div className="settings-layout">
          <nav className="settings-navigation" aria-label="Seções de configurações">
            {sections.map((section) => {
              const Icon = section.icon;
              const isActive = section.id === activeSection;

              return (
                <button
                  type="button"
                  key={section.id}
                  className={`settings-nav-item ${isActive ? "active" : ""}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => onSectionChange(section.id)}
                >
                  <Icon size={17} />
                  <span>{section.navLabel}</span>
                  {sectionHasChanges(section) && (
                    <span
                      className="settings-nav-dot"
                      title="Alterações não salvas"
                    />
                  )}
                </button>
              );
            })}
          </nav>

        <div className="settings-content">
          {activeSection === "appearance" && (
            <section className="settings-panel settings-theme-panel" aria-labelledby="settings-theme-title">
              <div className="settings-panel-heading">
                <div className="settings-panel-icon"><Monitor size={19} aria-hidden="true" /></div>
                <div>
                  <h2 id="settings-theme-title">Tema do site</h2>
                  <p>Escolha uma aparência. A preferência é salva neste navegador.</p>
                </div>
              </div>
              <div className="settings-theme-options" role="group" aria-labelledby="settings-theme-title">
                <button type="button" aria-pressed={theme === "light"} onClick={() => onThemeChange("light")}>
                  <Sun size={18} aria-hidden="true" /> Claro
                </button>
                <button type="button" aria-pressed={theme === "dark"} onClick={() => onThemeChange("dark")}>
                  <Moon size={18} aria-hidden="true" /> Escuro
                </button>
              </div>
            </section>
          )}
          {activeSection === "privacy" && <WorkspaceReset userId={userId} onReset={onWorkspaceReset} />}
          {activeSection === "profile" ? profile : loading ? (
            <div aria-busy="true">
              <div className="settings-panel">
                <div className="settings-skeleton settings-skeleton-title" />
                <div className="settings-skeleton settings-skeleton-row" />
                <div className="settings-skeleton settings-skeleton-row" />
              </div>
              <span className="settings-sr-only">Carregando preferências...</span>
            </div>
          ) : loadError || !saved ? (
            <div className="settings-load-error" role="alert">
              <div className="settings-load-error-icon">
                <Info size={22} />
              </div>
              <h2>Não foi possível carregar suas preferências</h2>
              <p>{loadError || "Verifique sua conexão e tente novamente."}</p>
              <button
                type="button"
                className="settings-button primary"
                onClick={() => { setLoading(true); setLoadError(""); void loadPreferences(); }}
              >
                <RefreshCw size={16} />
                Tentar novamente
              </button>
            </div>
          ) : (
            <>
                <section className="settings-panel" aria-labelledby="settings-section-title">
                  <div className="settings-panel-heading">
                    <div className="settings-panel-icon">
                      <CurrentIcon size={19} />
                    </div>
                    <div>
                      <h2 id="settings-section-title">{currentSection.title}</h2>
                      <p>{currentSection.description}</p>
                    </div>
                  </div>

                  {currentSection.id === "privacy" ? (
                    <div className="settings-security">
                      <div className="settings-security-status">
                        <span className="settings-security-icon">
                          <ShieldCheck size={20} />
                        </span>
                        <div>
                          <strong>Sua conta está protegida</strong>
                          <p>O VYKO utiliza autenticação para proteger seus dados.</p>
                        </div>
                      </div>
                      <p className="settings-security-hint">
                        Para alterar sua senha ou atualizar seus dados, abra{" "}
                        <button type="button" className="settings-profile-link" onClick={() => onSectionChange("profile")}>Meu perfil</button>.
                      </p>
                    </div>
                  ) : (
                    <ul className="settings-options">
                      {currentSection.items.map((item) => {
                        const labelId = `pref-${item.key}-label`;
                        const descId = `pref-${item.key}-desc`;

                        return (
                          <li className="settings-option" key={item.key}>
                            <div className="settings-option-text">
                              <strong id={labelId}>{item.title}</strong>
                              <p id={descId}>{item.description}</p>
                            </div>
                            <Switch
                              checked={preferences[item.key]}
                              disabled={saving}
                              labelId={labelId}
                              onChange={() => togglePreference(item.key)}
                            />
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>

                {saveError && (
                  <div className="settings-alert" role="alert">
                    <Info size={16} />
                    <span>{saveError}</span>
                  </div>
                )}

                <div
                  className={`settings-savebar ${isDirty ? "visible" : ""}`}
                  aria-live="polite"
                >
                  <span className="settings-savebar-text">
                    {isDirty
                      ? `${changedKeys.length} ${
                          changedKeys.length === 1
                            ? "alteração não salva"
                            : "alterações não salvas"
                        }`
                      : "Suas preferências são vinculadas à sua conta."}
                  </span>

                  {isDirty && (
                    <div className="settings-savebar-actions">
                      <button
                        type="button"
                        className="settings-button ghost"
                        onClick={discardChanges}
                        disabled={saving}
                      >
                        <RotateCcw size={15} />
                        Descartar
                      </button>
                      <button
                        type="button"
                        className="settings-button primary"
                        onClick={savePreferences}
                        disabled={saving}
                      >
                        <Save size={16} />
                        {saving ? "Salvando..." : "Salvar preferências"}
                      </button>
                    </div>
                  )}
                </div>
            </>
          )}
        </div>
      </div>

      {toast && (
        <div className="settings-toast" role="status" key={toast.id}>
          <span className="settings-toast-icon">
            <Check size={14} />
          </span>
          {toast.text}
        </div>
      )}
    </main>
  );
}