import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { ChangeEvent, ReactNode } from "react";
import {
  LayoutDashboard,
  Apple,
  Dumbbell,
  Wallet,
  GraduationCap,
  Activity,
  ListTodo,
  Target,
  CalendarDays,
  Search,
  Bell,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronRight,
  ChevronsUpDown,
  LogOut,
  Settings,
  TrendingUp,
  TrendingDown,
  Plus,
  Palette,
  Camera,
  Check,
  X,
  RotateCcw,
} from "lucide-react";

import { useAuth } from "./contexts/AuthContext";
import DashboardGuide from "./pages/Dashboard/DashboardGuide";
import TodayAttention from "./pages/Dashboard/TodayAttention";
import TrainingResume from "./pages/Dashboard/TrainingResume";
import Landing from "./pages/Landing/Landing";
import Login from "./pages/Login/Login";
import Profile from "./pages/Profile/Profile";
import Finance from "./pages/Finance/Finance";
import Goals from "./pages/Goals/Goals";
import Habits from "./pages/Habits/Habits";
import Productivity from "./pages/Productivity/Productivity";
import Studies from "./pages/Studies/Studies";
import Nutrition from "./pages/Wellness/Nutrition";
import Training from "./pages/Wellness/Training";
import type { WorkoutResume } from "./pages/Wellness/wellnessRecords";
import Calendar from "./pages/Calendar/Calendar";
import SettingsPage, { type SettingsSection, type SiteTheme } from "./pages/Settings/Settings";

import GlobalSearch from "./components/GlobalSearch/GlobalSearch";
import MobileNavigation from "./components/MobileNavigation/MobileNavigation";
import NotificationCenter from "./components/NotificationCenter/NotificationCenter";
import {
  Surface,
  AreaChart,
  Donut,
  Sparkline,
  Ring,
} from "./components/Charts/Charts";
import type { Point } from "./components/Charts/Charts";

import { api } from "./services/api";
import { prepareAuth } from "./services/authService";
import { financeService } from "./services/financeService";
import habitService from "./services/habitService";
import studyService from "./services/studyService";
import taskService from "./services/taskService";
import goalService from "./services/goalService";

import type { FinanceSummary, FinanceTransaction } from "./types/finance";
import type { HabitSummary } from "./types/habit";
import type { StudySummary } from "./types/study";
import type { TaskSummary } from "./types/task";
import type { Goal, GoalSummary } from "./types/goal";
import type { StudySession } from "./types/study";

import "./App.css";
import "./App.polish.css";

const mobileViewport = "(max-width: 650px)";
function subscribeMobile(onChange: () => void) {
  const query = window.matchMedia(mobileViewport);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const isMobileViewport = () => window.matchMedia(mobileViewport).matches;

/* =========================================================
   Dados base
========================================================= */

const navigation = [
  { label: "Dashboard", icon: LayoutDashboard },
  { label: "Calendário", icon: CalendarDays },
  { label: "Finanças", icon: Wallet },
  { label: "Estudos", icon: GraduationCap },
  { label: "Hábitos", icon: Activity },
  { label: "Produtividade", icon: ListTodo },
  { label: "Metas", icon: Target },
  { label: "Nutrição", icon: Apple },
  { label: "Treino", icon: Dumbbell },
];

const emptySummary: FinanceSummary = {
  total_income: "0",
  total_expenses: "0",
  balance: "0",
};

const emptyHabitSummary: HabitSummary = {
  total: 0,
  active: 0,
  completed_today: 0,
  total_completions: 0,
};

const emptyStudySummary: StudySummary = {
  total_minutes: 0,
  total_hours: 0,
  total_sessions: 0,
  subjects_count: 0,
  today_minutes: 0,
  week_minutes: 0,
  month_minutes: 0,
};

const emptyTaskSummary: TaskSummary = {
  total: 0,
  pending: 0,
  in_progress: 0,
  completed: 0,
  overdue: 0,
};

const emptyGoalSummary: GoalSummary = {
  total: 0,
  completed: 0,
  in_progress: 0,
  pending: 0,
  cancelled: 0,
  average_progress: 0,
  overdue: 0,
};

/* =========================================================
   Preferências de perfil (cor, avatar, nome, foto)
========================================================= */

type AccentId = "brass" | "sapphire" | "emerald" | "amethyst" | "coral" | "graphite";
type ToneId = "accent" | "dusk" | "forest" | "ember" | "ink";
type AvatarShape = "round" | "squircle";

type Prefs = {
  accent: AccentId;
  tone: ToneId;
  shape: AvatarShape;
  displayName: string;
  tagline: string;
  photo: string;
};

const ACCENTS: { id: AccentId; label: string; base: string; hi: string; lo: string }[] = [
  { id: "brass", label: "Latão", base: "#b98d5b", hi: "#d9c19a", lo: "#86623f" },
  { id: "sapphire", label: "Safira", base: "#6f9ae0", hi: "#a9c6f5", lo: "#40639e" },
  { id: "emerald", label: "Esmeralda", base: "#5fae8b", hi: "#9bd6bb", lo: "#37795d" },
  { id: "amethyst", label: "Ametista", base: "#9c85d6", hi: "#c6b6f0", lo: "#6652a3" },
  { id: "coral", label: "Coral", base: "#d9826b", hi: "#f0b3a1", lo: "#a2513d" },
  { id: "graphite", label: "Grafite", base: "#a3a7ad", hi: "#d6d9dd", lo: "#6b6f75" },
];

const TONES: { id: ToneId; label: string; css: string }[] = [
  { id: "accent", label: "Cor de destaque", css: "linear-gradient(145deg, var(--bronze-hi), var(--bronze-lo))" },
  { id: "dusk", label: "Crepúsculo", css: "linear-gradient(145deg, #9aa5e0, #4a3f8f)" },
  { id: "forest", label: "Floresta", css: "linear-gradient(145deg, #8fc7a5, #2f6b52)" },
  { id: "ember", label: "Brasa", css: "linear-gradient(145deg, #f0a07a, #a8412f)" },
  { id: "ink", label: "Grafite", css: "linear-gradient(145deg, #7b8087, #24262a)" },
];

const defaultPrefs: Prefs = {
  accent: "brass",
  tone: "accent",
  shape: "squircle",
  displayName: "",
  tagline: "",
  photo: "",
};

const PREFS_KEY = "vyko:prefs:v1";

function loadPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return defaultPrefs;
    return { ...defaultPrefs, ...(JSON.parse(raw) as Partial<Prefs>) };
  } catch {
    return defaultPrefs;
  }
}

function hexToRgb(hex: string) {
  const value = hex.replace("#", "");
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

/* Recorta a foto no centro e reduz para 256px antes de salvar */
function fileToAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    reader.onload = () => {
      const img = new Image();

      img.onerror = () => reject(new Error("Esse arquivo não parece ser uma imagem válida."));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Seu navegador não conseguiu processar a imagem."));
          return;
        }

        const min = Math.min(img.width, img.height);
        const sx = (img.width - min) / 2;
        const sy = (img.height - min) / 2;

        ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };

      img.src = String(reader.result);
    };

    reader.readAsDataURL(file);
  });
}

/* =========================================================
   Formatação
========================================================= */

function formatCurrency(value: string | number) {
  return Number(value).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatSigned(value: number) {
  return `${value >= 0 ? "+" : "−"}${formatCurrency(Math.abs(value))}`;
}

function formatDate(value: string) {
  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString("pt-BR");
}

function formatShortDate(key: string) {
  return new Date(`${key}T00:00:00`)
    .toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })
    .replace(".", "");
}

function formatStudyTime(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${remainingMinutes}min`;
  if (remainingMinutes === 0) return `${hours}h`;

  return `${hours}h ${remainingMinutes}min`;
}

function getPercentage(value: number, total: number) {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((value / total) * 100)));
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
}

function getCurrentDateLabel() {
  const label = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return label.charAt(0).toUpperCase() + label.slice(1);
}

function getCurrentMonthRange() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const lastDay = new Date(year, now.getMonth() + 1, 0).getDate();

  return {
    startDate: `${year}-${month}-01`,
    endDate: `${year}-${month}-${String(lastDay).padStart(2, "0")}`,
  };
}

/* =========================================================
   Séries para os gráficos (calculadas dos dados reais)
========================================================= */

function toKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function lastDaysKeys(days: number) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - (days - 1 - i));
    return toKey(d);
  });
}

function buildBalanceSeries(
  transactions: FinanceTransaction[],
  currentBalance: number,
  days = 30
): Point[] {
  const keys = lastDaysKeys(days);
  const inWindow = new Set(keys);
  const net = new Map<string, number>();
  let windowNet = 0;

  for (const t of transactions) {
    const key = t.transaction_date.slice(0, 10);
    if (!inWindow.has(key)) continue;

    const amount = Number(t.amount) * (t.transaction_type === "income" ? 1 : -1);
    net.set(key, (net.get(key) ?? 0) + amount);
    windowNet += amount;
  }

  let running = currentBalance - windowNet;

  return keys.map((key) => {
    running += net.get(key) ?? 0;
    return { label: formatShortDate(key), value: running };
  });
}

function buildDailyTotals(
  transactions: FinanceTransaction[],
  type: "income" | "expense",
  days = 14
) {
  const keys = lastDaysKeys(days);
  const totals = new Map<string, number>(keys.map((k) => [k, 0] as [string, number]));

  for (const t of transactions) {
    if (t.transaction_type !== type) continue;
    const key = t.transaction_date.slice(0, 10);
    if (totals.has(key)) totals.set(key, (totals.get(key) ?? 0) + Number(t.amount));
  }

  return keys.map((k) => totals.get(k) ?? 0);
}

/* =========================================================
   Identidade visual
========================================================= */

/* Monograma: um V dobrado em duas faces, como uma peça de metal. */
function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" className="logo-mark">
      <path d="M4 8h8.5L21 26l-4.2 8H15z" fill="var(--bronze-hi)" />
      <path d="M28 8h8L23 34h-5.7z" fill="var(--bronze)" />
    </svg>
  );
}

function Brand({ onClick }: { onClick: () => void }) {
  return (
    <button className="vyko-brand" onClick={onClick} aria-label="Ir para o Dashboard">
      <LogoMark size={34} />
      <span className="brand-name">VYKO</span>
    </button>
  );
}
/* =========================================================
   Avatar, menu de perfil e estúdio de personalização
========================================================= */

function Avatar({ prefs, name, size = 36 }: { prefs: Prefs; name: string; size?: number }) {
  const tone = TONES.find((t) => t.id === prefs.tone) ?? TONES[0];

  return (
    <span
      className={`avatar ${prefs.shape}`}
      style={{
        width: size,
        height: size,
        flexBasis: size,
        fontSize: Math.round(size * 0.38),
        background: prefs.photo ? "var(--panel-3)" : tone.css,
      }}
    >
      {prefs.photo ? <img src={prefs.photo} alt="" /> : getInitials(name)}
    </span>
  );
}

type ProfileMenuProps = {
  variant: "sidebar" | "topbar";
  name: string;
  tagline: string;
  prefs: Prefs;
  onCustomize: () => void;
  onNavigate: (page: string) => void;
  onLogout: () => void;
};

function ProfileMenu({
  variant,
  name,
  tagline,
  prefs,
  onCustomize,
  onNavigate,
  onLogout,
}: ProfileMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onDown(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const run = (fn: () => void) => () => {
    setOpen(false);
    fn();
  };

  return (
    <div className={`menu-wrap ${variant}`} ref={ref}>
      {variant === "sidebar" ? (
        <button
          className="account-trigger"
          aria-label={`Abrir menu do perfil de ${name}`}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <Avatar prefs={prefs} name={name} size={36} />
          <span className="profile-info">
            <strong>{name}</strong>
            <span>{tagline || "Conta pessoal"}</span>
          </span>
          <ChevronsUpDown size={15} className="account-chevron" />
        </button>
      ) : (
        <button
          className="avatar-trigger"
          aria-label="Abrir menu do perfil"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <Avatar prefs={prefs} name={name} size={34} />
        </button>
      )}

      {open && (
        <div className={`menu ${variant === "sidebar" ? "up" : "down"}`} role="menu">
          <div className="menu-head">
            <Avatar prefs={prefs} name={name} size={42} />
            <div>
              <strong>{name}</strong>
              <span>{tagline || "Conta pessoal"}</span>
            </div>
          </div>

          <button className="menu-item" role="menuitem" onClick={run(onCustomize)}>
            <Palette size={16} /> Personalizar perfil
          </button>
          <button className="menu-item" role="menuitem" onClick={run(() => onNavigate("Configurações"))}>
            <Settings size={16} /> Configurações
          </button>

          <div className="menu-sep" />

          <button className="menu-item danger" role="menuitem" onClick={run(onLogout)}>
            <LogOut size={16} /> Sair da conta
          </button>
        </div>
      )}
    </div>
  );
}

type ProfileStudioProps = {
  isOpen: boolean;
  onClose: () => void;
  prefs: Prefs;
  userName: string;
  onChange: (patch: Partial<Prefs>) => void;
  onReset: () => void;
};

function ProfileStudio({ isOpen, onClose, prefs, userName, onChange, onReset }: ProfileStudioProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [photoError, setPhotoError] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const shownName = prefs.displayName.trim() || userName;

  async function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setPhotoError("Escolha um arquivo de imagem (JPG, PNG ou WebP).");
      return;
    }

    try {
      setPhotoError("");
      onChange({ photo: await fileToAvatar(file) });
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Não foi possível usar essa imagem.");
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="modal studio"
        role="dialog"
        aria-modal="true"
        aria-labelledby="studio-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="modal-head">
          <div>
            <h2 id="studio-title">Personalizar perfil</h2>
            <p>Escolha como você aparece no Vyko. As mudanças valem na hora.</p>
          </div>
          <button className="icon-btn" aria-label="Fechar" onClick={onClose}>
            <X size={16} />
          </button>
        </header>

        <div className="studio-body">
          <aside className="studio-preview" aria-label="Pré-visualização">
            <div className="preview-banner" />
            <div className="preview-body">
              <Avatar prefs={prefs} name={shownName} size={84} />
              <strong>{shownName}</strong>
              <span>{prefs.tagline.trim() || "Adicione uma frase sobre você"}</span>

              <div className="preview-meter">
                <i style={{ width: "68%" }} />
              </div>
              <div className="preview-actions">
                <span className="btn btn-primary" aria-hidden="true">Botão</span>
                <span className="pill" aria-hidden="true">
                  <i className="pill-dot" /> Etiqueta
                </span>
              </div>
            </div>
          </aside>

          <div className="studio-controls">
            <div className="field">
              <span className="field-label">Foto</span>
              <div className="photo-row">
                <Avatar prefs={prefs} name={shownName} size={52} />
                <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
                  <Camera size={16} /> {prefs.photo ? "Trocar foto" : "Enviar foto"}
                </button>
                {prefs.photo && (
                  <button className="btn btn-quiet" onClick={() => onChange({ photo: "" })}>
                    Remover
                  </button>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handlePhoto}
                />
              </div>
              {photoError && (
                <p role="alert" className="field-error">
                  {photoError}
                </p>
              )}
            </div>

            <label className="field">
              <span className="field-label">Nome de exibição</span>
              <input
                className="input"
                value={prefs.displayName}
                maxLength={40}
                placeholder={userName}
                onChange={(e) => onChange({ displayName: e.target.value })}
              />
            </label>

            <label className="field">
              <span className="field-label">Frase de perfil</span>
              <input
                className="input"
                value={prefs.tagline}
                maxLength={60}
                placeholder="Ex.: Foco em 2026"
                onChange={(e) => onChange({ tagline: e.target.value })}
              />
            </label>

            <div className="field">
              <span className="field-label">Cor do aplicativo</span>
              <div className="swatches" role="radiogroup" aria-label="Cor do aplicativo">
                {ACCENTS.map((a) => (
                  <button
                    key={a.id}
                    role="radio"
                    aria-checked={prefs.accent === a.id}
                    aria-label={a.label}
                    title={a.label}
                    className="swatch"
                    style={{ background: `linear-gradient(145deg, ${a.hi}, ${a.lo})` }}
                    onClick={() => onChange({ accent: a.id })}
                  >
                    {prefs.accent === a.id && <Check size={15} strokeWidth={3} />}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">Cor do avatar</span>
              <div className="swatches" role="radiogroup" aria-label="Cor do avatar">
                {TONES.map((t) => (
                  <button
                    key={t.id}
                    role="radio"
                    aria-checked={prefs.tone === t.id}
                    aria-label={t.label}
                    title={t.label}
                    className="swatch"
                    style={{ background: t.css }}
                    onClick={() => onChange({ tone: t.id })}
                  >
                    {prefs.tone === t.id && <Check size={15} strokeWidth={3} />}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">Formato do avatar</span>
              <div className="segmented" role="group" aria-label="Formato do avatar">
                <button aria-pressed={prefs.shape === "squircle"} onClick={() => onChange({ shape: "squircle" })}>
                  Arredondado
                </button>
                <button aria-pressed={prefs.shape === "round"} onClick={() => onChange({ shape: "round" })}>
                  Círculo
                </button>
              </div>
            </div>
          </div>
        </div>

        <footer className="modal-foot">
          <button className="btn btn-quiet" onClick={onReset}>
            <RotateCcw size={15} /> Restaurar padrão
          </button>
          <button className="btn btn-primary" onClick={onClose}>
            Concluir
          </button>
        </footer>
      </div>
    </div>
  );
}

/* =========================================================
   Componentes pequenos
========================================================= */

type KpiProps = {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  onOpen: () => void;
  children?: ReactNode;
};

function Kpi({ label, value, hint, icon, onOpen, children }: KpiProps) {

  return (
    <Surface className="card kpi">
      <div className="card-head">
        <span className="label">{label}</span>
        <span className="tile" aria-hidden="true">{icon}</span>
      </div>

      <div className="kpi-main">
        <strong className="kpi-value">{value}</strong>
      </div>
      <span className="sub">{hint}</span>

      <div className="kpi-visual">{children}</div>

      <button className="kpi-open" onClick={onOpen} aria-label={`Abrir ${label}`}>
        <ArrowUpRight size={16} aria-hidden="true" />
      </button>
    </Surface>
  );
}

function Empty({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <strong>{title}</strong>
      <span>{text}</span>
      {action}
    </div>
  );
}

/* =========================================================
   App
========================================================= */

const quickActions = [
  { page: "Produtividade", create: "task", label: "Nova tarefa", icon: ListTodo },
  { page: "Hábitos", create: "habit", label: "Novo hábito", icon: Activity },
  { page: "Finanças", create: "transaction", label: "Nova movimentação", icon: Wallet },
  { page: "Estudos", create: "subject", label: "Nova matéria", icon: GraduationCap },
  { page: "Metas", create: "goal", label: "Nova meta", icon: Target },
] as const;

type QuickAction = (typeof quickActions)[number];

function App() {
  useEffect(prepareAuth, []);
  const mobile = useSyncExternalStore(subscribeMobile, isMobileViewport);
  const quickDialog = useRef<HTMLDialogElement>(null);
  const [dayKey, setDayKey] = useState(() => toKey(new Date()));
  useEffect(() => {
    const refreshDay = () => setDayKey(toKey(new Date()));
    const interval = window.setInterval(refreshDay, 30000);
    window.addEventListener("focus", refreshDay);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshDay);
    };
  }, []);

  const [{ activePage, create, target, workout }, setNavigation] = useState<{
    activePage: string;
    create: QuickAction["create"] | null;
    target?: string;
    workout?: WorkoutResume;
  }>({
    activePage: "Dashboard",
    create: null,
  });
  const [settingsSection, setSettingsSection] = useState<SettingsSection>("profile");
  const setActivePage = useCallback((page: string) => {
    if (page === "Perfil" || page === "Configurações") setSettingsSection("profile");
    setNavigation({ activePage: page === "Perfil" ? "Configurações" : page, create: null });
  }, []);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [theme, setTheme] = useState<SiteTheme>(() => {
    try {
      return localStorage.getItem("vyko:theme") === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });
  const [range, setRange] = useState<7 | 30 | 90>(30);

  const [balanceSummary, setBalanceSummary] = useState<FinanceSummary>(emptySummary);
  const [monthlySummary, setMonthlySummary] = useState<FinanceSummary>(emptySummary);
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [habitSummary, setHabitSummary] = useState<HabitSummary>(emptyHabitSummary);
  const [studySummary, setStudySummary] = useState<StudySummary>(emptyStudySummary);
  const [guideDataOwner, setGuideDataOwner] = useState<string | null>(null);
  const [summaryRevision, setSummaryRevision] = useState(0);
  const [taskSummary, setTaskSummary] = useState<TaskSummary>(emptyTaskSummary);
  const [goalSummary, setGoalSummary] = useState<GoalSummary>(emptyGoalSummary);
  const [dashboardGoals, setDashboardGoals] = useState<Goal[] | null>(null);
  const [dashboardSessions, setDashboardSessions] = useState<StudySession[] | null>(null);

  const [financeLoading, setFinanceLoading] = useState(false);
  const [financeError, setFinanceError] = useState("");

  const { user, isAuthenticated, logout } = useAuth();
  const access = new URLSearchParams(window.location.search).get("acesso");
  const requestedAccountAccess = access === "entrar" || access === "cadastro";
  const workspaceReady = requestedAccountAccess && isAuthenticated;

  useEffect(() => {
    if (workspaceReady && mobile) {
      window.scrollTo(0, 0);
    }
  }, [activePage, mobile, workspaceReady]);

  useEffect(() => {
    let cancelled = false;
    document.documentElement.dataset.compact = "false";
    if (!workspaceReady) return;
    void api.get<{ compact_mode: boolean }>("/profile/preferences").then((preferences) => {
      if (!cancelled) document.documentElement.dataset.compact = String(preferences.compact_mode);
    }).catch(() => {
      // As demais áreas continuam disponíveis se as preferências falharem.
    });
    return () => { cancelled = true; };
  }, [workspaceReady, user?.id]);


  const updatePrefs = useCallback((patch: Partial<Prefs>) => {
    setPrefs((current) => ({ ...current, ...patch }));
  }, []);

  const resetPrefs = useCallback(() => setPrefs(defaultPrefs), []);
  const closeStudio = useCallback(() => setIsStudioOpen(false), []);

  const accent = ACCENTS.find((a) => a.id === prefs.accent) ?? ACCENTS[0];

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("vyko:theme", theme);
    } catch {
      // A escolha ainda funciona durante a sessão.
    }
  }, [theme]);

  /* Aplica a cor escolhida em todo o app e guarda as preferências */
  useEffect(() => {
    const root = document.documentElement;
    const rgb = hexToRgb(accent.base);

    root.style.setProperty("--bronze", accent.base);
    root.style.setProperty("--bronze-hi", theme === "light"
      ? `color-mix(in srgb, ${accent.lo} 80%, #21180e)`
      : accent.hi);
    root.style.setProperty("--bronze-lo", accent.lo);
    root.style.setProperty("--bronze-rgb", rgb);
    root.style.setProperty("--accent-rgb", rgb);
    root.style.setProperty("--accent-soft", `rgba(${rgb}, .12)`);

    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* armazenamento cheio ou indisponível: segue sem persistir */
    }
  }, [accent, prefs, theme]);

  /* Atalho Ctrl/⌘ + K abre a busca */
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsSearchOpen(true);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  /* Finanças */
  useEffect(() => {
    if (!workspaceReady || activePage !== "Dashboard") return;

    let cancelled = false;

    async function loadDashboardData() {
      try {
        setFinanceLoading(true);
        setFinanceError("");

        const { startDate, endDate } = getCurrentMonthRange();

        const [generalSummary, monthSummary, allTransactions] = await Promise.all([
          financeService.getSummary(),
          financeService.getSummary(startDate, endDate),
          financeService.getTransactions(),
        ]);

        if (!cancelled) {
          setBalanceSummary(generalSummary);
          setMonthlySummary(monthSummary);
          setTransactions(allTransactions);
        }
      } catch (error) {
        if (!cancelled) {
          setFinanceError(
            error instanceof Error
              ? error.message
              : "Não foi possível carregar os dados financeiros."
          );
        }
      } finally {
        if (!cancelled) setFinanceLoading(false);
      }
    }

    loadDashboardData();

    return () => {
      cancelled = true;
    };
  }, [activePage, workspaceReady, dayKey, user?.id]);

  /* Demais módulos */
  useEffect(() => {
    if (!workspaceReady || activePage !== "Dashboard") return;

    let cancelled = false;

    async function loadDashboardModules() {
      const [habits, studies, tasks, goals] = await Promise.allSettled([
        habitService.getSummary(),
        studyService.getSummary(),
        taskService.getSummary(),
        goalService.getSummary(),
      ]);

      if (cancelled) return;

      setGuideDataOwner([habits, studies, tasks, goals].every((result) => result.status === "fulfilled")
        ? String(user?.id ?? "")
        : null);

      if (habits.status === "fulfilled") setHabitSummary(habits.value);
      else console.error("Erro ao carregar hábitos:", habits.reason);

      if (studies.status === "fulfilled") setStudySummary(studies.value);
      else console.error("Erro ao carregar estudos:", studies.reason);

      if (tasks.status === "fulfilled") setTaskSummary(tasks.value);
      else console.error("Erro ao carregar tarefas:", tasks.reason);

      if (goals.status === "fulfilled") setGoalSummary(goals.value);
      else console.error("Erro ao carregar metas:", goals.reason);
    }

    loadDashboardModules();

    return () => {
      cancelled = true;
    };
  }, [activePage, workspaceReady, summaryRevision, dayKey, user?.id]);

  useEffect(() => {
    if (!workspaceReady || activePage !== "Dashboard") return;
    let cancelled = false;
    const days = lastDaysKeys(7);

    void Promise.allSettled([
      goalService.getGoals(),
      studyService.getSessions(undefined, days[0], days[days.length - 1]),
    ]).then(([goals, sessions]) => {
      if (cancelled) return;
      setDashboardGoals(goals.status === "fulfilled" ? goals.value : null);
      setDashboardSessions(sessions.status === "fulfilled" ? sessions.value : null);
    });

    return () => { cancelled = true; };
  }, [activePage, workspaceReady, user?.id, dayKey, summaryRevision]);

  const currentBalance = Number(balanceSummary.balance);
  const hasTransactions = transactions.length > 0;

  const balanceSeries = useMemo(
    () => (hasTransactions ? buildBalanceSeries(transactions, currentBalance, range) : []),
    [transactions, currentBalance, hasTransactions, range]
  );
  const incomeSpark = useMemo(() => buildDailyTotals(transactions, "income"), [transactions]);
  const expenseSpark = useMemo(() => buildDailyTotals(transactions, "expense"), [transactions]);
  if (!requestedAccountAccess) return <Landing logo={<LogoMark size={28} />} />;
  if (!workspaceReady) return <Login startWithRegistration={access === "cadastro"} />;

  const isMac = /Mac|iPhone|iPad/i.test(navigator.platform);
  const accountName = user?.name || "Usuário";
  const displayName = prefs.displayName.trim() || accountName;
  const tagline = prefs.tagline.trim();
  const firstName = displayName.split(" ")[0] || "por aqui";
  const todayLabel = getCurrentDateLabel();
  const today = new Date();
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const now = new Date();

  const habitCompletionRate = getPercentage(habitSummary.completed_today, habitSummary.active);
  const monthlyIncome = Number(monthlySummary.total_income);
  const monthlyExpenses = Number(monthlySummary.total_expenses);
  const monthlyResult = monthlyIncome - monthlyExpenses;
  const focusGoal = dashboardGoals?.filter((goal) => goal.status === "in_progress" || goal.status === "pending")
    .sort((a, b) => (a.target_date ?? "9999").localeCompare(b.target_date ?? "9999") || b.progress - a.progress)[0];

  const balanceDelta =
    balanceSeries.length > 1 ? balanceSeries[balanceSeries.length - 1].value - balanceSeries[0].value : 0;

  const studyDays = lastDaysKeys(7).map((date) => ({
    date,
    minutes: dashboardSessions?.reduce((total, session) => total + (session.study_date === date ? session.duration_minutes : 0), 0) ?? 0,
  }));
  const studyMax = Math.max(1, ...studyDays.map((day) => day.minutes));


  const taskSegments = [
    { label: "Concluídas", value: taskSummary.completed, color: "#9bb38a" },
    { label: "Em andamento", value: taskSummary.in_progress, color: accent.base },
    { label: "Pendentes", value: taskSummary.pending, color: "#c9c5ba" },
  ];

  const insights: { tone: "pos" | "neg" | "neutral"; text: string }[] = [];

  if (monthlyIncome > 0) {
    const rate = Math.round((monthlyResult / monthlyIncome) * 100);
    insights.push({ tone: rate >= 0 ? "pos" : "neg", text: `Poupança do mês: ${rate}%` });
  }
  if (habitSummary.active > 0) {
    insights.push({
      tone: habitCompletionRate === 100 ? "pos" : "neutral",
      text: `Hábitos de hoje: ${habitSummary.completed_today} de ${habitSummary.active}`,
    });
  }
  if (taskSummary.overdue > 0) {
    insights.push({
      tone: "neg",
      text: `${taskSummary.overdue} ${taskSummary.overdue === 1 ? "tarefa atrasada" : "tarefas atrasadas"}`,
    });
  }

  const openFinance = () => setActivePage("Finanças");
  function openQuickAction(action: QuickAction) {
    if (activePage === action.page) {
      document.getElementById("module-create")?.click();
      return;
    }
    setNavigation({ activePage: action.page, create: action.create });
  }

  const weekDates = new Set(studyDays.map((day) => day.date));
  const weekExpenses = transactions.reduce((sum, entry) =>
    entry.transaction_type === "expense" && weekDates.has(entry.transaction_date.slice(0, 10))
      ? sum + Number(entry.amount) : sum, 0);
  const weekMinutes = studyDays.reduce((sum, day) => sum + day.minutes, 0);
  const inactiveGoal = dashboardGoals?.find((goal) =>
    (goal.status === "pending" || goal.status === "in_progress") && goal.updated_at &&
    now.getTime() - new Date(goal.updated_at).getTime() >= 14 * 86400000);
  const recommendations: { page: string; target?: string; title: string; detail: string; icon: typeof Target }[] = [];
  const goalDate = focusGoal?.target_date;
  const goalDeadline = goalDate ? Math.round((Date.parse(goalDate) - Date.parse(dayKey)) / 86400000) : null;
  if (focusGoal && goalDate && goalDeadline !== null && goalDeadline <= 3) {
    recommendations.push({
      page: "Metas", target: focusGoal.id, title: goalDeadline < 0 ? "Revise uma meta atrasada" : "Veja uma meta com prazo próximo",
      detail: `“${focusGoal.title}” tem prazo em ${formatShortDate(goalDate)} e está em ${focusGoal.progress}%.`, icon: Target,
    });
  }
  if (dashboardSessions && studySummary.subjects_count > 0 && weekMinutes === 0) {
    recommendations.push({
      page: "Estudos", target: "focus-15", title: "Reserve 15 minutos para estudar",
      detail: "Nenhuma sessão registrada nos últimos 7 dias. Abra Estudos com o cronômetro de 15 minutos selecionado.", icon: GraduationCap,
    });
  }
  if (!financeLoading && !financeError && monthlyIncome > 0 && monthlyExpenses > monthlyIncome) {
    recommendations.push({
      page: "Finanças", target: "expenses", title: "Revise as despesas do mês",
      detail: `As despesas registradas superam as receitas em ${formatCurrency(monthlyExpenses - monthlyIncome)}.`, icon: Wallet,
    });
  }
  if (inactiveGoal && !recommendations.some((item) => item.page === "Metas")) {
    recommendations.push({
      page: "Metas", target: inactiveGoal.id, title: "Defina o próximo passo de uma meta",
      detail: `“${inactiveGoal.title}” está há pelo menos 14 dias sem atualização.`, icon: Target,
    });
  }
  const startingOut = guideDataOwner === String(user?.id ?? "") && !hasTransactions && !financeLoading && !financeError &&
    taskSummary.total === 0 && habitSummary.active === 0 && studySummary.subjects_count === 0 &&
    dashboardGoals?.length === 0;

  const guideTopics = {
    task: { topic: "Minha rotina", instruction: "Anote uma tarefa que precisa fazer e escolha um prazo, se houver. Depois veja quando ela aparece nas prioridades.", done: taskSummary.total > 0 },
    habit: { topic: "Meus hábitos", instruction: "Comece com um hábito simples, como ler 10 páginas. Marque a conclusão quando fizer a atividade.", done: habitSummary.total > 0 },
    transaction: { topic: "Meu dinheiro", instruction: "Registre uma receita ou despesa com valor e categoria para começar a montar o retrato do mês.", done: hasTransactions },
    subject: { topic: "Meus estudos", instruction: "Cadastre uma matéria. Em seguida, escolha um objetivo e uma duração para sua primeira sessão de foco.", done: studySummary.subjects_count > 0 },
    goal: { topic: "Minhas metas", instruction: "Escolha algo que queira alcançar. Você pode definir um prazo e atualizar o progresso ao longo do caminho.", done: Boolean(dashboardGoals?.length) },
  };

  function resumeWorkout(workout: WorkoutResume) {
    setNavigation({ activePage: "Treino", create: null, workout });
  }

  const renderDashboard = () => (
    <div className="dashboard">
      {/* CABEÇALHO */}
      <header className="page-head dashboard-greeting">
        <div>
          <p className="page-sub">{todayLabel}</p>
          <h1>
            {getGreeting()}, <span>{firstName}</span>
          </h1>

          {insights.length > 0 && (
            <ul className="pills" aria-label="Destaques de hoje">
              {insights.map((item) => (
                <li key={item.text} className="pill">
                  <i className={`pill-dot ${item.tone}`} />
                  {item.text}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="page-actions">
          <a className="btn btn-ghost" href="#attention-title">Ver prioridades <ArrowDownLeft size={16} aria-hidden="true" /></a>
          <button className="btn btn-ghost" onClick={() => setActivePage("Calendário")}>
            <CalendarDays size={16} /> Calendário
          </button>
          <button className="btn btn-primary" onClick={() => quickDialog.current?.showModal()}>
            <Plus size={16} /> Adicionar
          </button>
        </div>
      </header>

      {financeError && (
        <p role="alert" className="finance-error">
          Não foi possível atualizar os dados financeiros: {financeError}
        </p>
      )}

      <TodayAttention
        key={`${user?.id}:${toKey(today)}`}
        today={toKey(today)}
        tomorrow={toKey(tomorrow)}
        userId={String(user?.id)}
        startingOut={startingOut}
        onNavigate={setActivePage}
        onCreateTask={() => setNavigation({ activePage: "Produtividade", create: "task" })}
        onComplete={() => setSummaryRevision((revision) => revision + 1)}
      />

      <DashboardGuide key={`dashboard-guide:${user?.id}`} items={quickActions.map((action) => ({
        id: action.create,
        action: action.label,
        icon: action.icon,
        ...guideTopics[action.create],
        onSelect: () => openQuickAction(action),
      }))} />

      {user && !mobile && <TrainingResume key={`dashboard-training:${user.id}`} userId={String(user.id)} today={toKey(today)} onResume={resumeWorkout} />}

      {recommendations.length > 0 && (
        <section className="card dashboard-recommendations" aria-labelledby="dashboard-recommendations-title">
          <h2 id="dashboard-recommendations-title">Próximos passos</h2>
          <div className="recommendation-grid">
            {recommendations.map((item) => (
              <button className="recommendation" key={item.page} onClick={() => setNavigation({ activePage: item.page, create: null, target: item.target })}>
                <item.icon size={19} aria-hidden="true" />
                <span><strong>{item.title}</strong><small>{item.detail}</small></span>
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      )}

      {!startingOut && (
        <details className="card weekly-review">
          <summary>Revisão da semana e próximos passos</summary>
          <div className="review-grid">
            <button onClick={() => setActivePage("Estudos")}>
              <GraduationCap size={20} /> Estudos · 7 dias
              <strong>{dashboardSessions ? `${Math.floor(weekMinutes / 60)}h ${weekMinutes % 60}min` : "—"}</strong>
              <small>{dashboardSessions ? `${studyDays.filter((day) => day.minutes > 0).length} de 7 dias com estudo` : "Histórico indisponível"}</small>
            </button>
            <button onClick={() => setActivePage("Finanças")}>
              <Wallet size={20} /> Despesas · 7 dias
              <strong>{financeLoading || financeError ? "—" : formatCurrency(weekExpenses)}</strong>
              <small>Consultar movimentações</small>
            </button>
            <button onClick={() => setActivePage("Produtividade")}>
              <ListTodo size={20} /> Tarefas atrasadas
              <strong>{taskSummary.overdue}</strong>
              <small>Com prazo vencido até agora</small>
            </button>
            {focusGoal && <button onClick={() => setActivePage("Metas")}>
              <Target size={20} /> Meta em aberto
              <strong>{focusGoal.progress}%</strong>
              <small>{focusGoal.title}</small>
            </button>}
          </div>
        </details>
      )}

      <section className="dashboard-metrics" aria-label="Indicadores principais">
        {/* INDICADORES */}
        <Kpi
          label="Receitas do mês"
          value={financeLoading ? "—" : formatCurrency(monthlySummary.total_income)}
          hint="Tendência de 14 dias"
          icon={<ArrowDownLeft size={17} />}
          onOpen={openFinance}
        >
          <Sparkline values={incomeSpark} color="#9bb38a" />
        </Kpi>

        <Kpi
          label="Despesas do mês"
          value={financeLoading ? "—" : formatCurrency(monthlySummary.total_expenses)}
          hint="Tendência de 14 dias"
          icon={<ArrowUpRight size={17} />}
          onOpen={openFinance}
        >
          <Sparkline values={expenseSpark} color="#d9876f" />
        </Kpi>

        <Kpi
          label="Hábitos de hoje"
          value={`${habitCompletionRate}%`}
          hint={`${habitSummary.completed_today} de ${habitSummary.active} concluídos`}
          icon={<Activity size={17} />}
          onOpen={() => setActivePage("Hábitos")}
        >
          <div className="meter">
            <i style={{ width: `${habitCompletionRate}%` }} />
          </div>
        </Kpi>

        <Kpi
          label="Tarefas pendentes"
          value={String(taskSummary.pending)}
          hint={`${taskSummary.overdue} atrasadas, ${taskSummary.in_progress} em andamento`}
          icon={<ListTodo size={17} />}
          onOpen={() => setActivePage("Produtividade")}
        >
          <div className="segments">
            {taskSegments.map((s) => (
              <i
                key={s.label}
                title={`${s.label}: ${s.value}`}
                style={{ flexGrow: s.value, background: s.color }}
              />
            ))}
          </div>
        </Kpi>
      </section>

      <div className="bento">
        {/* SALDO + EVOLUÇÃO */}
        <Surface className="card hero span-12">
          <div className="card-head">
            <div>
              <span className="label">Saldo disponível</span>

              <div className="hero-value">
                <strong>{financeLoading ? "—" : formatCurrency(balanceSummary.balance)}</strong>

                {balanceSeries.length > 1 && (
                  <span className={`delta ${balanceDelta >= 0 ? "pos" : "neg"}`}>
                    {balanceDelta >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                    {formatSigned(balanceDelta)}
                  </span>
                )}
              </div>

              <span className="sub">Evolução nos últimos {range} dias</span>
            </div>

            <div className="head-tools">
              <div className="segmented" role="group" aria-label="Período do gráfico">
                {([7, 30, 90] as const).map((d) => (
                  <button key={d} aria-pressed={range === d} onClick={() => setRange(d)}>
                    {d} dias
                  </button>
                ))}
              </div>
              <button className="link" onClick={openFinance}>
                Abrir finanças <ArrowUpRight size={15} />
              </button>
            </div>
          </div>

          <AreaChart data={balanceSeries} format={formatCurrency} height={230} />
          {balanceSeries.length > 1 && (
            <div className="card-foot balance-comparison">
              <div><span>Saldo no início do período</span><strong>{formatCurrency(balanceSeries[0].value)}</strong></div>
              <div><span>Saldo no fim do período</span><strong>{formatCurrency(balanceSeries[balanceSeries.length - 1].value)}</strong></div>
            </div>
          )}
          <div className="card-foot dashboard-month-result"><span>Resultado do mês <small>Receitas menos despesas</small></span><strong className={monthlyResult < 0 ? "neg-text" : "pos-text"}>{financeLoading ? "—" : formatSigned(monthlyResult)}</strong></div>
        </Surface>

        <Surface as="section" className="card dashboard-tasks-card" aria-labelledby="dashboard-tasks-title">
          <div className="card-head">
            <div>
              <h3 className="card-title" id="dashboard-tasks-title">Tarefas</h3>
              <p className="sub">Distribuição por status</p>
            </div>
            <button type="button" className="icon-btn" aria-label="Abrir tarefas" onClick={() => setActivePage("Produtividade")}>
              <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          </div>
          <Donut segments={taskSegments} centerLabel="no total" />
          <div className="card-foot">
            <span>Prazos vencidos</span>
            <strong className={taskSummary.overdue > 0 ? "neg-text" : undefined}>{taskSummary.overdue}</strong>
          </div>
        </Surface>

        {/* METAS */}
        <Surface className="card dashboard-goals-card">
          <div className="card-head">
            <div>
              <h3 className="card-title">Metas</h3>
              <p className="sub">Objetivo em destaque</p>
            </div>
            <button className="icon-btn" aria-label="Abrir metas" onClick={() => setActivePage("Metas")}>
              <ArrowUpRight size={16} />
            </button>
          </div>

          {focusGoal ? (
            <div className="dashboard-goal">
              <Ring value={focusGoal.progress} size={112} label="concluído" />
              <div>
                <span className="sub">Categoria · {focusGoal.category}</span>
                <strong>{focusGoal.title}</strong>
                <span className="sub">{focusGoal.target_date ? "Prazo " + formatShortDate(focusGoal.target_date) : "Sem prazo definido"}</span>
              </div>
            </div>
          ) : (
            <p className="sub dashboard-card-note">{dashboardGoals ? "Nenhuma meta aberta no momento." : "A meta em destaque aparece aqui quando os dados estiverem disponíveis."}</p>
          )}
          <div className="card-foot">
            <span>{goalSummary.completed} {goalSummary.completed === 1 ? "concluída" : "concluídas"}</span>
            <strong className={goalSummary.overdue > 0 ? "neg-text" : undefined}>{goalSummary.overdue} {goalSummary.overdue === 1 ? "atrasada" : "atrasadas"}</strong>
          </div>
        </Surface>

        {/* ESTUDOS */}
        <Surface className="card span-12">
          <div className="card-head">
            <div>
              <h3 className="card-title">Estudos</h3>
              <p className="sub">Tempo dedicado</p>
            </div>
            <button className="icon-btn" aria-label="Abrir estudos" onClick={() => setActivePage("Estudos")}>
              <ArrowUpRight size={16} />
            </button>
          </div>

          {dashboardSessions && (
            <div className="dashboard-study">
              <div className="dashboard-study-total">
                <strong>{formatStudyTime(studyDays.reduce((total, day) => total + day.minutes, 0))}</strong>
                <span className="sub">nos últimos 7 dias</span>
              </div>
              <ul className="dashboard-study-bars" aria-label="Tempo estudado por dia">
                {studyDays.map(({ date, minutes }) => (
                  <li key={date}>
                    <span className="dashboard-study-duration">{minutes > 0 ? formatStudyTime(minutes) : "—"}</span>
                    <div className="dashboard-study-track" aria-hidden="true"><i style={{ height: (minutes / studyMax) * 100 + "%" }} /></div>
                    <time dateTime={date}>{formatShortDate(date)}</time>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!dashboardSessions && <p className="sub dashboard-card-note">O histórico diário aparece aqui quando os dados estiverem disponíveis.</p>}
          <div className="card-foot">
            <span>{studySummary.total_sessions} {studySummary.total_sessions === 1 ? "sessão registrada" : "sessões registradas"}</span>
            <strong>{studySummary.subjects_count} {studySummary.subjects_count === 1 ? "matéria" : "matérias"}</strong>
          </div>
        </Surface>

        {/* ATIVIDADE RECENTE */}
        <Surface className="card span-12">
          <div className="card-head">
            <div>
              <h3 className="card-title">Atividade recente</h3>
              <p className="sub">Suas últimas movimentações financeiras</p>
            </div>
            <button className="link" onClick={openFinance}>
              Ver todas <ArrowUpRight size={15} />
            </button>
          </div>

          {financeLoading ? (
            <Empty title="Carregando movimentações..." text="Só um instante." />
          ) : transactions.length === 0 ? (
            <Empty
              title="Nenhuma movimentação por enquanto"
              text="Quando você registrar receitas ou despesas, elas aparecem aqui."
              action={
                <button className="btn btn-ghost" onClick={openFinance}>
                  <Plus size={15} /> Registrar movimentação
                </button>
              }
            />
          ) : (
            <ul className="activity">
              {transactions.slice(0, 6).map((t) => {
                const isIncome = t.transaction_type === "income";

                return (
                  <li key={t.id}>
                    <span className={`activity-icon ${isIncome ? "inc" : "exp"}`}>
                      {isIncome ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}
                    </span>

                    <div className="activity-info">
                      <strong>{t.description}</strong>
                      <span>{t.category}</span>
                    </div>

                    <span className="activity-date">{formatDate(t.transaction_date)}</span>

                    <strong className={`activity-amount ${isIncome ? "pos-text" : "neg-text"}`}>
                      {isIncome ? "+" : "−"}
                      {formatCurrency(t.amount)}
                    </strong>
                  </li>
                );
              })}
            </ul>
          )}
        </Surface>
      </div>

      <p className="foot-note">
        Atualizado às {now.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
      </p>
    </div>
  );

  const menuProps = {
    name: displayName,
    tagline,
    prefs,
    onCustomize: () => setIsStudioOpen(true),
    onNavigate: setActivePage,
    onLogout: logout,
  };

  return (
    <div className="vyko-shell">
      <aside className="vyko-sidebar">
        <Brand onClick={() => setActivePage("Dashboard")} />

        <div className="sidebar-scroll">
          <p className="nav-group">Espaço de trabalho</p>

          <nav className="vyko-navigation" aria-label="Navegação principal">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.label;
              const badge = item.label === "Produtividade" ? taskSummary.pending : 0;

              return (
                <button
                  key={item.label}
                  className={`vyko-nav-item ${isActive ? "active" : ""}`}
                  aria-label={badge > 0 ? `${item.label}, ${badge} tarefas pendentes` : item.label}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setActivePage(item.label)}
                >
                  <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
                  <span>{item.label}</span>
                  {badge > 0 && <em className="nav-badge">{badge > 99 ? "99+" : badge}</em>}
                </button>
              );
            })}
          </nav>

          <p className="nav-group nav-group-second">Conta</p>

          <button
            className={`vyko-nav-item ${activePage === "Configurações" ? "active" : ""}`}
            aria-label="Configurações"
            onClick={() => setActivePage("Configurações")}
          >
            <Settings size={18} strokeWidth={1.7} aria-hidden="true" />
            <span>Configurações</span>
          </button>
        </div>

        <div className="sidebar-account">
          <ProfileMenu variant="sidebar" {...menuProps} />
        </div>
      </aside>

      <MobileNavigation destinations={navigation} activePage={activePage} onNavigate={setActivePage}
        resume={user && mobile && activePage !== "Treino" ? (
          <TrainingResume key={user.id} userId={String(user.id)} today={toKey(today)} onResume={resumeWorkout} compact />
        ) : null} />

      <div className="vyko-workspace">
        <header className="vyko-topbar">
          <div className="workspace-breadcrumb">
            <span>Espaço de trabalho</span>
            <ChevronRight size={14} />
            <strong>{activePage}</strong>
          </div>

          <div className="vyko-topbar-actions">
            <button className="icon-btn" aria-label="Adicionar registro" title="Adicionar registro" onClick={() => quickDialog.current?.showModal()}>
              <Plus size={18} />
            </button>
            <button
              className="topbar-search"
              aria-label="Pesquisar"
              title="Pesquisar"
              onClick={() => setIsSearchOpen(true)}
            >
              <Search size={16} />
              <span>Pesquisar</span>
              <kbd>{isMac ? "⌘" : "Ctrl"} K</kbd>
            </button>

            <button
              className="icon-btn notification"
              aria-label="Notificações"
              title="Notificações"
              onClick={() => setIsNotificationOpen(true)}
            >
              <Bell size={17} />
              {unreadNotificationCount > 0 && <i />}
            </button>

            <ProfileMenu variant="topbar" {...menuProps} />
          </div>
        </header>

        <main id="main-content" className="vyko-main">
          {activePage === "Dashboard" ? (
            renderDashboard()
          ) : activePage === "Calendário" ? (
            <Calendar />
          ) : activePage === "Finanças" ? (
            <Finance startWithTransactionForm={create === "transaction"} reviewExpenses={target === "expenses"} />
          ) : activePage === "Estudos" ? (
            <Studies startWithForm={create === "subject"} initialFocusLength={target === "focus-15" ? 15 : 25} />
          ) : activePage === "Metas" ? (
            <Goals startWithForm={create === "goal"} highlightedGoal={target} />
          ) : activePage === "Hábitos" ? (
            <Habits startWithForm={create === "habit"} />
          ) : activePage === "Produtividade" ? (
            <Productivity startWithTaskForm={create === "task"} />
          ) : activePage === "Nutrição" && user ? (
            <Nutrition key={user.id} userId={String(user.id)} />
          ) : activePage === "Treino" && user ? (
            <Training key={user.id} userId={String(user.id)} resume={workout} />
          ) : activePage === "Configurações" ? (
            <SettingsPage
              userId={String(user?.id ?? "")}
              onWorkspaceReset={() => setSummaryRevision((revision) => revision + 1)}
              activeSection={settingsSection}
              theme={theme}
              onThemeChange={setTheme}
              onSectionChange={setSettingsSection}
              profile={
                <Profile
                  photo={prefs.photo ?? ""}
                  displayName={prefs.displayName.trim()}
                  tagline={tagline}
                  onCustomize={menuProps.onCustomize}
                />
              }
            />
          ) : (
            <section className="module-placeholder">
              <h1>{activePage}</h1>
              <p>Este espaço será desenvolvido na etapa do módulo correspondente.</p>
            </section>
          )}
        </main>
      </div>

      <dialog ref={quickDialog} className="quick-dialog" aria-labelledby="quick-title">
        <header>
          <h2 id="quick-title">Adicionar</h2>
          <button className="icon-btn" aria-label="Fechar" onClick={() => quickDialog.current?.close()}><X size={18} /></button>
        </header>
        {quickActions.map((action) => (
          <button key={action.create} className="quick-row" onClick={() => {
            quickDialog.current?.close();
            openQuickAction(action);
          }}>
            <action.icon size={19} /> {action.label} <ChevronRight size={16} />
          </button>
        ))}
      </dialog>

      {isSearchOpen && <GlobalSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={setActivePage}
      />}

      <NotificationCenter
        isOpen={isNotificationOpen}
        onClose={() => setIsNotificationOpen(false)}
        onNavigate={setActivePage}
        onUnreadCountChange={setUnreadNotificationCount}
      />

      <ProfileStudio
        isOpen={isStudioOpen}
        onClose={closeStudio}
        prefs={prefs}
        userName={accountName}
        onChange={updatePrefs}
        onReset={resetPrefs}
      />
    </div>
  );
}

export default App;
