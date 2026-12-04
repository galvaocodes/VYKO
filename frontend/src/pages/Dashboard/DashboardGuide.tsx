import { useState, type ComponentType } from "react";
import { ArrowRight, BookOpen, Check, ChevronDown, Compass, X } from "lucide-react";
import "./DashboardGuide.css";

type GuideItem = {
  id: string;
  topic: string;
  instruction: string;
  action: string;
  done: boolean;
  icon: ComponentType<{ size: number; "aria-hidden": boolean }>;
  onSelect: () => void;
};

interface Props {
  userId: string;
  items: GuideItem[];
  startingOut: boolean;
}

function readDismissed(key: string) {
  try {
    return localStorage.getItem(key) === "yes";
  } catch {
    return false;
  }
}

export default function DashboardGuide({ userId, items, startingOut }: Props) {
  const key = `vyko:guide:dismissed:${userId}`;
  const [dismissed, setDismissed] = useState(() => readDismissed(key));
  const [opened, setOpened] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const completed = items.filter((item) => item.done).length;
  const current = items.find((item) => item.id === selected) ?? items.find((item) => !item.done) ?? items[0];
  const expanded = opened || (startingOut && !dismissed);

  function toggleGuide() {
    setOpened(!expanded);
    setDismissed(expanded);
    try {
      if (expanded) localStorage.setItem(key, "yes");
      else localStorage.removeItem(key);
    } catch {
      // The guide stays usable when local storage is unavailable.
    }
  }

  return (
    <section className={`card dashboard-guide${expanded ? " guide-expanded" : ""}`} aria-labelledby="guide-title">
      <header className="guide-header">
        <span className="guide-mark"><Compass size={22} aria-hidden="true" /></span>
        <div>
          <h2 id="guide-title">Primeiros passos</h2>
          {expanded && <p>Escolha o que você quer organizar. O guia mostra onde começar.</p>}
        </div>
        <button className="btn btn-ghost guide-toggle" type="button" onClick={toggleGuide} aria-expanded={expanded} aria-controls={expanded ? "guide-content" : undefined}>
          {expanded ? <><X size={16} aria-hidden="true" /> Fechar guia</> : <><BookOpen size={16} aria-hidden="true" /> Abrir guia <ChevronDown size={14} aria-hidden="true" /></>}
        </button>
      </header>

      {expanded && (
        <div className="guide-layout" id="guide-content">
          <div className="guide-topics" role="group" aria-label="Área que você quer organizar">
            {items.map((item) => (
              <button type="button" key={item.id} aria-pressed={item.id === current.id} onClick={() => setSelected(item.id)}>
                <item.icon size={17} aria-hidden={true} />
                {item.topic}
                {item.done && <><Check size={16} aria-hidden="true" /><span className="sr-only">Já tem registros</span></>}
              </button>
            ))}
          </div>
          <div className="guide-step">
            <span className="guide-step-count">{completed} de {items.length} áreas com registros</span>
            <progress value={completed} max={items.length} aria-label="Áreas com registros" />
            <h3>{current.topic}</h3>
            <p>{current.instruction}</p>
            <button className="btn btn-primary" type="button" onClick={current.onSelect}>
              {current.action} <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
