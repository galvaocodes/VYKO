import { useEffect, useRef, type ReactNode } from "react";
import { Ellipsis, Settings, X, type LucideIcon } from "lucide-react";

type Destination = { label: string; icon: LucideIcon };
type Props = {
  destinations: Destination[];
  activePage: string;
  onNavigate: (page: string) => void;
  resume: ReactNode;
};

const shortcuts = [
  { page: "Dashboard", label: "Início" },
  { page: "Calendário", label: "Calendário" },
  { page: "Hábitos", label: "Hábitos" },
  { page: "Treino", label: "Treino" },
];

export default function MobileNavigation({ destinations, activePage, onNavigate, resume }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pages = [...destinations, { label: "Configurações", icon: Settings }];
  const activeShortcut = shortcuts.some(({ page }) => page === activePage);

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 650px)");
    const closeOnDesktop = () => { if (!mobile.matches) dialog.current?.close(); };
    mobile.addEventListener("change", closeOnDesktop);
    return () => mobile.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <>
      <div className="mobile-dock">
        {resume}
        <nav className="mobile-navigation" aria-label="Navegação móvel">
          {shortcuts.map(({ page, label }) => {
            const Icon = pages.find((item) => item.label === page)?.icon;
            return (
              <button key={page} type="button" aria-current={activePage === page ? "page" : undefined} onClick={() => onNavigate(page)}>
                {Icon && <Icon size={20} aria-hidden="true" />}
                <span>{label}</span>
              </button>
            );
          })}
          <button type="button" aria-haspopup="dialog" aria-controls="mobile-modules" data-active={!activeShortcut}
            onClick={() => dialog.current?.showModal()}>
            <Ellipsis size={20} aria-hidden="true" />
            <span>Mais</span>
          </button>
        </nav>
      </div>

      <dialog id="mobile-modules" className="mobile-modules" ref={dialog} aria-labelledby="mobile-modules-title"
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <section>
          <header>
            <h2 id="mobile-modules-title">Todas as abas</h2>
            <button autoFocus type="button" aria-label="Fechar menu" onClick={() => dialog.current?.close()}>
              <X size={20} aria-hidden="true" />
            </button>
          </header>
          <div className="mobile-module-grid">
            {pages.map(({ label, icon: Icon }) => (
              <button type="button" key={label} aria-current={activePage === label ? "page" : undefined}
                onClick={() => { dialog.current?.close(); onNavigate(label); }}>
                <Icon size={19} aria-hidden="true" />
                <span>{label === "Dashboard" ? "Início" : label}</span>
              </button>
            ))}
          </div>
        </section>
      </dialog>
    </>
  );
}
