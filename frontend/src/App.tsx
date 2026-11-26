import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, ReactNode } from "react";
import {
  LayoutDashboard,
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
  UserRound,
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
import Login from "./pages/Login/Login";
import Profile from "./pages/Profile/Profile";
import Finance from "./pages/Finance/Finance";
import Goals from "./pages/Goals/Goals";
import Habits from "./pages/Habits/Habits";
import Productivity from "./pages/Productivity/Productivity";
import Studies from "./pages/Studies/Studies";
import Calendar from "./pages/Calendar/Calendar";
import SettingsPage from "./pages/Settings/Settings";

import GlobalSearch from "./components/GlobalSearch/GlobalSearch";
import NotificationCenter from "./components/NotificationCenter/NotificationCenter";
import {
  Surface,
  AreaChart,
  Sparkline,
  Donut,
  Ring,
  GroupedBars,
} from "./components/Charts/Charts";
import type { BarDatum, Point } from "./components/Charts/Charts";

import { financeService } from "./services/financeService";
import habitService from "./services/habitService";
import studyService from "./services/studyService";
import taskService from "./services/taskService";
import goalService from "./services/goalService";

import type { FinanceSummary, FinanceTransaction } from "./types/finance";
import type { HabitSummary } from "./types/habit";
import type { StudySummary } from "./types/study";
import type { TaskSummary } from "./types/task";
import type { GoalSummary } from "./types/goal";

import "./App.css";
import "./App.polish.css";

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

function pctChange(current: number, previous: number) {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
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

function buildMonthly(transactions: FinanceTransaction[], months = 6): BarDatum[] {
  const now = new Date();

  const buckets = Array.from({ length: months }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    return {
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
      a: 0,
      b: 0,
    };
  });

  for (const t of transactions) {
    const bucket = buckets.find((b) => t.transaction_date.startsWith(b.key));
    if (!bucket) continue;

    if (t.transaction_type === "income") bucket.a += Number(t.amount);
    else bucket.b += Number(t.amount);
  }

  return buckets.map(({ label, a, b }) => ({ label, a, b }));
}

function buildCategories(transactions: FinanceTransaction[], monthPrefix: string) {
  const map = new Map<string, number>();

  for (const t of transactions) {
    if (t.transaction_type !== "expense") continue;
    if (!t.transaction_date.startsWith(monthPrefix)) continue;

    const name = t.category || "Sem categoria";
    map.set(name, (map.get(name) ?? 0) + Number(t.amount));
  }

  return [...map.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
}

/* =========================================================
   Identidade visual
========================================================= */

/* Monograma: um V dobrado em duas faces, como uma peça de metal. */
function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" className="logo-mark">
      <defs>
        <linearGradient id="vk-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b2720" />
          <stop offset="1" stopColor="#12100c" />
        </linearGradient>
        <linearGradient id="vk-face" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--bronze-hi)" }} />
          <stop offset="1" style={{ stopColor: "var(--bronze)" }} />
        </linearGradient>
        <linearGradient id="vk-face-2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--bronze)" }} />
          <stop offset="1" style={{ stopColor: "var(--bronze-lo)" }} />
        </linearGradient>
        <linearGradient id="vk-gloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect x="0.5" y="0.5" width="39" height="39" rx="11" fill="url(#vk-bg)" />
      <rect x="0.5" y="0.5" width="39" height="39" rx="11" fill="url(#vk-gloss)" />
      <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="10.75" fill="none" stroke="#fff" strokeOpacity=".12" strokeWidth="1" />

      <g strokeLinejoin="round" strokeWidth="1.6">
        <path d="M9.5 11H15.7L20 19.8V31Z" fill="url(#vk-face)" stroke="url(#vk-face)" />
        <path d="M30.5 11H24.3L20 19.8V31Z" fill="url(#vk-face-2)" stroke="url(#vk-face-2)" />
      </g>
    </svg>
  );
}

function Wordmark() {
  return (
    <svg
      className="wordmark"
      viewBox="0 0 62 25"
      role="img"
      aria-label="Vyko"
      fill="none"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      stroke="currentColor"
    >
      {/* v */}
      <path d="M2 7 L7 18 L12 7" />
      {/* y */}
      <path d="M16 7 L21.6 17" />
      <path d="M26 7 L19 23" />
      {/* k */}
      <path d="M32 1 V18" />
      <path d="M41.5 7 L32 13.5" />
      <path d="M36 11 L42 18" />
      {/* o */}
      <circle className="wm-ring" cx="53" cy="12.5" r="5.5" />
    </svg>
  );
}

function Brand({ onClick }: { onClick: () => void }) {
  return (
    <button className="vyko-brand" onClick={onClick} aria-label="Ir para o Dashboard">
      <LogoMark size={34} />
      <Wordmark />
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
          <button className="menu-item" role="menuitem" onClick={run(() => onNavigate("Perfil"))}>
            <UserRound size={16} /> Meu perfil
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
  trend?: { pct: number; goodWhenUp: boolean } | null;
  children?: ReactNode;
};

function Kpi({ label, value, hint, icon, onOpen, trend, children }: KpiProps) {
  const isGood = trend ? (trend.pct >= 0) === trend.goodWhenUp : true;

  return (
    <Surface className="card kpi span-3">
      <div className="card-head">
        <span className="label">{label}</span>
        <span className="tile">{icon}</span>
      </div>

      <div className="kpi-main">
        <strong className="kpi-value">{value}</strong>
        {trend && (
          <span className={`trend ${isGood ? "good" : "bad"}`} title="Variação em relação ao mês anterior">
            {trend.pct >= 0 ? "▲" : "▼"} {Math.abs(trend.pct)}%
          </span>
        )}
      </div>
      <span className="sub">{hint}</span>

      <div className="kpi-visual">{children}</div>

      <button className="kpi-open" onClick={onOpen} aria-label={`Abrir ${label}`}>
        Ver detalhes <ArrowUpRight size={14} />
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

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isStudioOpen, setIsStudioOpen] = useState(false);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const [range, setRange] = useState<7 | 30 | 90>(30);

  const [balanceSummary, setBalanceSummary] = useState<FinanceSummary>(emptySummary);
  const [monthlySummary, setMonthlySummary] = useState<FinanceSummary>(emptySummary);
  const [transactions, setTransactions] = useState<FinanceTransaction[]>([]);
  const [habitSummary, setHabitSummary] = useState<HabitSummary>(emptyHabitSummary);
  const [studySummary, setStudySummary] = useState<StudySummary>(emptyStudySummary);
  const [taskSummary, setTaskSummary] = useState<TaskSummary>(emptyTaskSummary);
  const [goalSummary, setGoalSummary] = useState<GoalSummary>(emptyGoalSummary);

  const [financeLoading, setFinanceLoading] = useState(false);
  const [financeError, setFinanceError] = useState("");

  const { user, isAuthenticated, isLoading, logout } = useAuth();

  const updatePrefs = useCallback((patch: Partial<Prefs>) => {
    setPrefs((current) => ({ ...current, ...patch }));
  }, []);

  const resetPrefs = useCallback(() => setPrefs(defaultPrefs), []);
  const closeStudio = useCallback(() => setIsStudioOpen(false), []);

  const accent = ACCENTS.find((a) => a.id === prefs.accent) ?? ACCENTS[0];

  /* Aplica a cor escolhida em todo o app e guarda as preferências */
  useEffect(() => {
    const root = document.documentElement;
    const rgb = hexToRgb(accent.base);

    root.style.setProperty("--bronze", accent.base);
    root.style.setProperty("--bronze-hi", accent.hi);
    root.style.setProperty("--bronze-lo", accent.lo);
    root.style.setProperty("--bronze-rgb", rgb);
    root.style.setProperty("--accent-rgb", rgb);
    root.style.setProperty("--accent-soft", `rgba(${rgb}, .12)`);

    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* armazenamento cheio ou indisponível: segue sem persistir */
    }
  }, [accent, prefs]);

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
    if (!isAuthenticated || activePage !== "Dashboard") return;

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
  }, [activePage, isAuthenticated]);

  /* Demais módulos */
  useEffect(() => {
    if (!isAuthenticated || activePage !== "Dashboard") return;

    let cancelled = false;

    async function loadDashboardModules() {
      const [habits, studies, tasks, goals] = await Promise.allSettled([
        habitService.getSummary(),
        studyService.getSummary(),
        taskService.getSummary(),
        goalService.getSummary(),
      ]);

      if (cancelled) return;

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
  }, [activePage, isAuthenticated]);

  const currentBalance = Number(balanceSummary.balance);
  const monthPrefix = getCurrentMonthRange().startDate.slice(0, 7);
  const hasTransactions = transactions.length > 0;

  const balanceSeries = useMemo(
    () => (hasTransactions ? buildBalanceSeries(transactions, currentBalance, range) : []),
    [transactions, currentBalance, hasTransactions, range]
  );
  const incomeSpark = useMemo(() => buildDailyTotals(transactions, "income"), [transactions]);
  const expenseSpark = useMemo(() => buildDailyTotals(transactions, "expense"), [transactions]);
  const monthly = useMemo(() => buildMonthly(transactions), [transactions]);
  const categories = useMemo(
    () => buildCategories(transactions, monthPrefix),
    [transactions, monthPrefix]
  );

  if (isLoading) {
    return (
      <div className="app-loading">
        <LogoMark size={56} />
        <p>Preparando seu espaço...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  const isMac = /Mac|iPhone|iPad/i.test(navigator.platform);
  const accountName = user?.name || "Usuário";
  const displayName = prefs.displayName.trim() || accountName;
  const tagline = prefs.tagline.trim();
  const firstName = displayName.split(" ")[0] || "por aqui";
  const todayLabel = getCurrentDateLabel();
  const now = new Date();

  const habitCompletionRate = getPercentage(habitSummary.completed_today, habitSummary.active);
  const monthlyIncome = Number(monthlySummary.total_income);
  const monthlyExpenses = Number(monthlySummary.total_expenses);
  const monthlyResult = monthlyIncome - monthlyExpenses;
  const goalProgress = Math.min(100, Math.max(0, Math.round(goalSummary.average_progress)));

  const balanceDelta =
    balanceSeries.length > 1 ? balanceSeries[balanceSeries.length - 1].value - balanceSeries[0].value : 0;

  const categoryMax = Math.max(1, ...categories.map((c) => c.value));
  const studyMax = Math.max(1, studySummary.month_minutes, studySummary.week_minutes, studySummary.today_minutes);

  const currentMonth = monthly[monthly.length - 1];
  const previousMonth = monthly[monthly.length - 2];
  const incomeTrend = hasTransactions ? pctChange(currentMonth?.a ?? 0, previousMonth?.a ?? 0) : null;
  const expenseTrend = hasTransactions ? pctChange(currentMonth?.b ?? 0, previousMonth?.b ?? 0) : null;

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
  if (categories[0]) {
    insights.push({ tone: "neutral", text: `Maior gasto: ${categories[0].name}` });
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

  const renderDashboard = () => (
    <div className="dashboard">
      {/* CABEÇALHO */}
      <header className="page-head">
        <div>
          <h1>
            {getGreeting()}, {firstName}
          </h1>
          <p className="page-sub">{todayLabel}</p>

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
          <button className="btn btn-ghost" onClick={() => setActivePage("Calendário")}>
            <CalendarDays size={16} /> Calendário
          </button>
          <button className="btn btn-primary" onClick={openFinance}>
            <Plus size={16} /> Nova movimentação
          </button>
        </div>
      </header>

      {financeError && (
        <p role="alert" className="finance-error">
          Não foi possível atualizar os dados financeiros: {financeError}
        </p>
      )}

      <div className="bento">
        {/* SALDO + EVOLUÇÃO */}
        <Surface className="card hero span-8">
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
        </Surface>

        {/* SEU DIA */}
        <Surface className="card today span-4">
          <div className="card-head">
            <div>
              <h3 className="card-title">Seu dia</h3>
              <p className="sub">Consistência de hoje</p>
            </div>

            <button
              className="icon-btn"
              aria-label="Abrir produtividade"
              onClick={() => setActivePage("Produtividade")}
            >
              <ArrowUpRight size={16} />
            </button>
          </div>

          <div className="today-body">
            <Ring value={habitCompletionRate} label="dos hábitos" />

            <div className="today-stats">
              <div>
                <strong>{taskSummary.completed}</strong>
                <span>tarefas concluídas</span>
              </div>
              <div>
                <strong>{taskSummary.pending}</strong>
                <span>pendentes</span>
              </div>
              <div>
                <strong className={taskSummary.overdue > 0 ? "neg-text" : ""}>
                  {taskSummary.overdue}
                </strong>
                <span>atrasadas</span>
              </div>
            </div>
          </div>

          <p className="today-foot">
            {habitSummary.completed_today} de {habitSummary.active} hábitos concluídos hoje
          </p>
        </Surface>

        {/* INDICADORES */}
        <Kpi
          label="Receitas do mês"
          value={financeLoading ? "—" : formatCurrency(monthlySummary.total_income)}
          hint="Tendência de 14 dias"
          icon={<ArrowDownLeft size={17} />}
          onOpen={openFinance}
          trend={incomeTrend === null ? null : { pct: incomeTrend, goodWhenUp: true }}
        >
          <Sparkline values={incomeSpark} color="#9bb38a" />
        </Kpi>

        <Kpi
          label="Despesas do mês"
          value={financeLoading ? "—" : formatCurrency(monthlySummary.total_expenses)}
          hint="Tendência de 14 dias"
          icon={<ArrowUpRight size={17} />}
          onOpen={openFinance}
          trend={expenseTrend === null ? null : { pct: expenseTrend, goodWhenUp: false }}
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

        {/* FLUXO MENSAL */}
        <Surface className="card span-7">
          <div className="card-head">
            <div>
              <h3 className="card-title">Fluxo mensal</h3>
              <p className="sub">Receitas e despesas dos últimos 6 meses</p>
            </div>

            <div className="legend">
              <span>
                <i className="dot inc" />
                Receitas
              </span>
              <span>
                <i className="dot exp" />
                Despesas
              </span>
            </div>
          </div>

          {hasTransactions ? (
            <GroupedBars data={monthly} format={formatCurrency} aLabel="Receitas" bLabel="Despesas" />
          ) : (
            <Empty
              title="Sem dados para o gráfico"
              text="Registre suas primeiras movimentações para acompanhar o fluxo mês a mês."
            />
          )}

          <div className="card-foot">
            <span>Resultado do mês</span>
            <strong className={monthlyResult >= 0 ? "pos-text" : "neg-text"}>
              {financeLoading ? "—" : formatSigned(monthlyResult)}
            </strong>
          </div>
        </Surface>

        {/* CATEGORIAS */}
        <Surface className="card span-5">
          <div className="card-head">
            <div>
              <h3 className="card-title">Despesas por categoria</h3>
              <p className="sub">Onde seu dinheiro foi neste mês</p>
            </div>
          </div>

          {categories.length === 0 ? (
            <Empty title="Nenhuma despesa neste mês" text="As categorias aparecem aqui assim que você registrar gastos." />
          ) : (
            <ul className="rank">
              {categories.map((c) => (
                <li key={c.name}>
                  <div className="rank-row">
                    <span>{c.name}</span>
                    <strong>{formatCurrency(c.value)}</strong>
                  </div>
                  <div className="meter">
                    <i style={{ width: `${(c.value / categoryMax) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Surface>

        {/* TAREFAS */}
        <Surface className="card span-4">
          <div className="card-head">
            <div>
              <h3 className="card-title">Tarefas</h3>
              <p className="sub">Distribuição atual</p>
            </div>
            <button
              className="icon-btn"
              aria-label="Abrir produtividade"
              onClick={() => setActivePage("Produtividade")}
            >
              <ArrowUpRight size={16} />
            </button>
          </div>

          <Donut segments={taskSegments} centerLabel="no total" />
        </Surface>

        {/* METAS */}
        <Surface className="card span-4">
          <div className="card-head">
            <div>
              <h3 className="card-title">Metas</h3>
              <p className="sub">Progresso médio dos objetivos</p>
            </div>
            <button className="icon-btn" aria-label="Abrir metas" onClick={() => setActivePage("Metas")}>
              <ArrowUpRight size={16} />
            </button>
          </div>

          <div className="goal-body">
            <Ring value={goalProgress} size={140} label="média" />

            <ul className="stat-list">
              <li>
                <span>Em andamento</span>
                <strong>{goalSummary.in_progress}</strong>
              </li>
              <li>
                <span>Concluídas</span>
                <strong>{goalSummary.completed}</strong>
              </li>
              <li>
                <span>Atrasadas</span>
                <strong className={goalSummary.overdue > 0 ? "neg-text" : ""}>{goalSummary.overdue}</strong>
              </li>
            </ul>
          </div>
        </Surface>

        {/* ESTUDOS */}
        <Surface className="card span-4">
          <div className="card-head">
            <div>
              <h3 className="card-title">Estudos</h3>
              <p className="sub">Tempo dedicado</p>
            </div>
            <button className="icon-btn" aria-label="Abrir estudos" onClick={() => setActivePage("Estudos")}>
              <ArrowUpRight size={16} />
            </button>
          </div>

          <ul className="rank">
            {[
              { label: "Hoje", value: studySummary.today_minutes },
              { label: "Esta semana", value: studySummary.week_minutes },
              { label: "Este mês", value: studySummary.month_minutes },
            ].map((row) => (
              <li key={row.label}>
                <div className="rank-row">
                  <span>{row.label}</span>
                  <strong>{formatStudyTime(row.value)}</strong>
                </div>
                <div className="meter">
                  <i style={{ width: `${(row.value / studyMax) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>

          <div className="card-foot">
            <span>{studySummary.total_sessions} sessões</span>
            <strong>{studySummary.subjects_count} matérias</strong>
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
                aria-current={isActive ? "page" : undefined}
                onClick={() => setActivePage(item.label)}
              >
                <Icon size={18} strokeWidth={1.7} />
                <span>{item.label}</span>
                {badge > 0 && <em className="nav-badge">{badge > 99 ? "99+" : badge}</em>}
              </button>
            );
          })}
        </nav>

        <p className="nav-group nav-group-second">Conta</p>

        <button
          className={`vyko-nav-item ${activePage === "Perfil" ? "active" : ""}`}
          onClick={() => setActivePage("Perfil")}
        >
          <UserRound size={18} strokeWidth={1.7} />
          <span>Meu perfil</span>
        </button>

        <button
          className={`vyko-nav-item ${activePage === "Configurações" ? "active" : ""}`}
          onClick={() => setActivePage("Configurações")}
        >
          <Settings size={18} strokeWidth={1.7} />
          <span>Configurações</span>
        </button>

        <div className="sidebar-spacer" />

        <div className="sidebar-account">
          <ProfileMenu variant="sidebar" {...menuProps} />
        </div>
      </aside>

      <div className="vyko-workspace">
        <header className="vyko-topbar">
          <div className="workspace-breadcrumb">
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>{activePage}</strong>
          </div>

          <div className="vyko-topbar-actions">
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
            <Finance />
          ) : activePage === "Estudos" ? (
            <Studies />
          ) : activePage === "Metas" ? (
            <Goals />
          ) : activePage === "Hábitos" ? (
            <Habits />
          ) : activePage === "Produtividade" ? (
            <Productivity />
          ) : activePage === "Perfil" ? (
            <Profile />
          ) : activePage === "Configurações" ? (
            <SettingsPage />
          ) : (
            <section className="module-placeholder">
              <h1>{activePage}</h1>
              <p>Este espaço será desenvolvido na etapa do módulo correspondente.</p>
            </section>
          )}
        </main>
      </div>

      <GlobalSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={setActivePage}
      />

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