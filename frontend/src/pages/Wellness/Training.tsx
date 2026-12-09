import { useState } from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Dumbbell, LayoutDashboard, Library, ListChecks, Settings2, Timer, Trash2, Video } from "lucide-react";
import PhotoField from "./PhotoField";
import { dayKey, useWellness } from "./wellness";
import { equipment, templates, type WorkoutModel } from "./trainingLibrary";
import Questionnaire, { type Answers } from "./Questionnaire";
import CardioStudio, { type CardioRecord } from "./CardioStudio";
import { experience, restrictionChoices, trainingSteps } from "./wellnessQuestions";
import { TrainingModels, TrainingModalities } from "./TrainingLibraryView";
import TrainingDashboard from "./TrainingDashboard";
import "./Wellness.css";

type Exercise = { id: string; name: string; dose: string; equipmentIndex?: number; photo?: string };
type Plan = { id: string; name: string; exercises: Exercise[] };
type Visit = { day: string; planId: string; title: string; photo: string; done: Record<string, boolean>; loads: Record<string, string> };
type TrainingData = { plans: Plan[]; visits: Record<string, Visit>; profile?: Answers; cardio?: CardioRecord[] };
const initial: TrainingData = { plans: [], visits: {} };
const weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const fullDate = (date: string) => new Date(date + "T12:00").toLocaleDateString("pt-BR", { dateStyle: "long" });
const sections = [
  { name: "Meu painel", icon: LayoutDashboard }, { name: "Sessão", icon: Dumbbell },
  { name: "Cardio", icon: Timer }, { name: "Minhas fichas", icon: ListChecks },
  { name: "Modelos", icon: Library }, { name: "Modalidades", icon: Video },
  { name: "Calendário", icon: CalendarDays },
];

export default function Training({ userId }: { userId: string }) {
  const { data, save, busy, error } = useWellness(`training:${userId}`, initial);
  const [tab, setTab] = useState("Meu painel");
  const [cardioChoice, setCardioChoice] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [day, setDay] = useState(dayKey);
  const [month, setMonth] = useState(() => dayKey().slice(0, 7));
  const [planId, setPlanId] = useState("");
  const [photo, setPhoto] = useState("");
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [exercisePhoto, setExercisePhoto] = useState("");
  const [feedback, setFeedback] = useState("");

  async function update(next: TrainingData, message: string) {
    if (!await save(next)) return false;
    setFeedback(message);
    return true;
  }

  if (!data) return <section className="well-page well-training" role="status">{error || "Carregando seu treino…"}</section>;

  const plan = data.plans.find((item) => item.id === planId) ?? data.plans[0];
  const visitKey = `${day}:${plan?.id ?? "free"}`;
  const visit = data.visits[visitKey];
  const visits = Object.values(data.visits).filter((item) => item.photo);
  const monthVisits = visits.filter((item) => item.day.startsWith(month));
  const [year, monthNumber] = month.split("-").map(Number);
  const leading = new Date(year, monthNumber - 1, 1).getDay();
  const monthLength = new Date(year, monthNumber, 0).getDate();
  const calendar = Array.from({ length: leading + monthLength }, (_, index) =>
    index < leading ? null : `${month}-${String(index - leading + 1).padStart(2, "0")}`);

  function setSessionDay(next: string) {
    setDay(next);
    setPhoto("");
    setPhotoRemoved(false);
  }

  function setSessionPlan(next: string) {
    setPlanId(next);
    setPhoto("");
    setPhotoRemoved(false);
  }

  async function changeVisit(changes: Partial<Visit>, message: string) {
    if (!data || day > dayKey()) return false;
    const entry = visit ?? { day, planId: plan?.id ?? "free", title: plan?.name ?? "Treino livre", photo: "", done: {}, loads: {} };
    return update({ ...data, visits: { ...data.visits, [visitKey]: { ...entry, ...changes } } }, message);
  }

  const profile = data.profile;
  const limited = profile?.restriction !== restrictionChoices[0];
  const advanced = profile?.experience === experience[2] && !limited;
  const short = profile?.time === "Até 15 minutos";
  const preferredCardio = profile?.place === "Em casa" ? "Caminhada ao ar livre" : "Esteira";
  const wantsCardio = profile?.goal === "Melhorar condicionamento" || profile?.goal === "Acompanhar o peso";
  const suggested = templates.find((model) => model.name === (
    profile?.place === "Em casa" ? "Força sem aparelhos" :
    profile?.goal === "Ganhar massa muscular" && !short && profile?.experience !== experience[0]
      ? "Parte superior" : "Corpo inteiro"));
  const savedCardio = data.cardio ?? [];

  async function copyModel(model: WorkoutModel, openSession = false) {
    if (!data) return;
    const created = { id: crypto.randomUUID(), name: model.name, exercises: model.items.map((item) => ({ ...item, id: crypto.randomUUID() })) };
    if (await update({ ...data, plans: [...data.plans, created] }, "Modelo adicionado às suas fichas.")) {
      setSessionPlan(created.id);
      if (openSession) setSessionDay(dayKey());
      setTab(openSession ? "Sessão" : "Minhas fichas");
    }
  }

  if (!profile || editingProfile) return (
    <section className="well-page well-training">
      <header className="well-hero well-hero-training"><div><Dumbbell size={24} aria-hidden="true" /><h1>Treino</h1><p>Configure seu espaço de treino.</p></div>
        {profile && <button type="button" className="btn btn-ghost" onClick={() => setEditingProfile(false)}>Voltar ao painel</button>}
      </header>
      {error && <p className="well-error" role="alert">{error}</p>}
      <Questionnaire title="Seu perfil de treino" steps={trainingSteps} initial={profile ?? {}} busy={busy} onSave={async (answers) => {
        if (await update({ ...data, profile: answers }, "Painel de treino atualizado.")) { setEditingProfile(false); setTab("Meu painel"); }
      }} />
    </section>
  );

  function openCardio() {
    setCardioChoice(preferredCardio);
    setTab("Cardio");
  }

  function openToday() {
    setSessionDay(dayKey());
    setTab("Sessão");
  }

  const recommendation = limited ? {
    title: "Organize o treino que você já tem",
    description: "Monte uma ficha com os exercícios e limites combinados com quem acompanha você.",
    action: "Organizar minha ficha", open: () => setTab("Minhas fichas"),
  } : wantsCardio ? {
    title: preferredCardio + " · Ritmo leve",
    description: `Para seu objetivo de ${profile.goal.toLowerCase()}, abra um programa de ${short ? 5 : 15} minutos de cardio, com aquecimento e desaceleração à parte.`,
    action: "Abrir programa", open: openCardio,
  } : {
    title: suggested?.name ?? "Escolha uma ficha",
    description: `${profile.place} · ${profile.experience} · ${profile.time} por sessão. Abra a ficha para marcar os exercícios e registrar suas cargas.`,
    action: suggested ? "Treinar com este modelo" : "Explorar modelos",
    open: () => {
      const existing = data.plans.find((item) => item.name === suggested?.name && item.exercises.length > 0);
      if (existing) {
        setSessionPlan(existing.id);
        openToday();
      } else if (suggested) void copyModel(suggested, true);
      else setTab("Modelos");
    },
  };
  const today = dayKey();
  const todayVisit = data.visits[`${today}:${plan?.id ?? "free"}`];

  return (
    <section className="well-page train-workspace">
      <header className="train-top">
        <div><span className="train-top-icon"><Dumbbell size={22} aria-hidden="true" /></span><h1>Treino</h1></div>
        <button type="button" className="train-quiet" onClick={() => setEditingProfile(true)}><Settings2 size={17} aria-hidden="true" /> Perfil de treino</button>
      </header>
      <nav className="well-tabs train-nav" aria-label="Seções de Treino">
        {sections.map(({ name, icon: Icon }) => <button type="button" key={name} aria-pressed={tab === name} onClick={() => setTab(name)}><Icon size={17} aria-hidden="true" />{name}</button>)}
      </nav>
      {error && <p className="well-error" role="alert">{error}</p>}
      <p className="well-feedback" role="status">{feedback}</p>

      {tab === "Meu painel" && <TrainingDashboard visits={Object.values(data.visits)} cardio={savedCardio}
        goal={profile.goal} weeklyGoal={Number.parseInt(profile.days, 10) || 1} plan={plan}
        todayCompleted={plan?.exercises.filter((exercise) => todayVisit?.done[exercise.id]).length ?? 0}
        recommendation={recommendation} busy={busy} onSession={openToday} onCardio={openCardio}
        onCalendar={() => { setMonth(today.slice(0, 7)); setSessionDay(today); setTab("Calendário"); }} />}

      {tab === "Cardio" && <CardioStudio limited={limited} advanced={advanced} initialMinutes={short ? 5 : 15} initialEquipment={cardioChoice ?? preferredCardio} busy={busy} onSave={(entry) => update({ ...data, cardio: [...savedCardio, { ...entry, date: dayKey() }] }, "Cardio salvo no seu painel.")} />}

      {tab === "Sessão" && (
        <div className="well-grid">
          <section className="well-panel">
            <h2>{plan ? plan.name : "Escolha seu treino"}</h2>
            <div className="well-inline">
              <label>Data<input type="date" max={dayKey()} value={day} onChange={(event) => { if (event.target.value) setSessionDay(event.target.value); }} /></label>
              {plan && <label>Ficha<select value={plan.id} onChange={(event) => setSessionPlan(event.target.value)}>{data.plans.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
            </div>
            {!plan?.exercises.length ? (
              <div className="well-empty">
                <Dumbbell size={27} aria-hidden="true" />
                <p>{plan ? "Esta ficha está vazia. Adicione um exercício para começar." : "Escolha um modelo da biblioteca ou monte sua própria ficha. A lista para marcar cada exercício aparece aqui."}</p>
                <div className="well-actions">
                  <button type="button" className="btn btn-primary" onClick={() => setTab(plan ? "Minhas fichas" : "Modelos")}>{plan ? "Editar esta ficha" : "Explorar modelos"}</button>
                  {!plan && <button type="button" className="btn btn-ghost" onClick={() => setTab("Minhas fichas")}>Criar minha ficha</button>}
                </div>
              </div>
            ) : (
              <>
                <div className="well-session-progress">
                  <span>{plan.exercises.filter((item) => visit?.done[item.id]).length} de {plan.exercises.length} exercícios concluídos</span>
                  <progress value={plan.exercises.filter((item) => visit?.done[item.id]).length} max={plan.exercises.length} aria-label="Progresso da sessão" />
                </div>
                <ul className="well-exercises">
                  {plan.exercises.map((item) => {
                    const machine = item.equipmentIndex === undefined ? undefined : equipment[item.equipmentIndex];
                    const image = item.photo || machine?.photo;
                    const previous = Object.values(data.visits).filter((entry) => entry.planId === plan.id && entry.day < day && entry.loads[item.id]).sort((a, b) => b.day.localeCompare(a.day))[0]?.loads[item.id];
                    return <li key={item.id}>
                      {image && <img src={image} alt={machine?.machine ?? item.name} loading="lazy" />}
                      <div>
                        <button type="button" disabled={busy} className="well-check" aria-pressed={Boolean(visit?.done[item.id])} onClick={() => void changeVisit({ done: { ...visit?.done, [item.id]: !visit?.done[item.id] } }, "Lista de exercícios atualizada.")}><Check size={16} aria-hidden="true" />{item.name}</button>
                        <p>{item.dose}{machine && " · " + machine.machine}</p>
                        <form key={visitKey + item.id} className="well-load" onSubmit={(event) => {
                          event.preventDefault();
                          const load = String(new FormData(event.currentTarget).get("load")).trim();
                          void changeVisit({ loads: { ...visit?.loads, [item.id]: load } }, "Carga registrada.");
                        }}>
                          <input name="load" aria-label={`Carga de ${item.name}`} defaultValue={visit?.loads[item.id] ?? ""} maxLength={36} placeholder={previous ? `Anterior: ${previous}` : "Carga ou duração"} />
                          <button className="btn btn-ghost" disabled={busy}>Salvar</button>
                        </form>
                      </div>
                    </li>;
                  })}
                </ul>
              </>
            )}
          </section>
          <section className="well-panel well-form">
            <div><h2>Check-in com foto</h2><p>O check-in aparece no calendário depois que você salva uma foto da ida à academia.</p></div>
            <PhotoField key={visitKey} photo={photo || (photoRemoved ? "" : visit?.photo ?? "")} onChange={(next) => { setPhoto(next); setPhotoRemoved(!next); }} label="Adicionar foto do treino" />
            <button type="button" className="btn btn-primary" disabled={busy || !photo || day > dayKey()} onClick={async () => {
              if (await changeVisit({ photo }, "Check-in salvo no calendário.")) { setPhoto(""); setPhotoRemoved(false); }
            }}>{visit?.photo ? "Atualizar foto do check-in" : "Registrar ida à academia"}</button>
            {visit?.photo && <button type="button" className="btn btn-ghost" disabled={busy} onClick={async () => {
              if (window.confirm("Remover a foto do calendário? Os exercícios e cargas serão mantidos.") &&
                await changeVisit({ photo: "" }, "Check-in removido do calendário.")) { setPhoto(""); setPhotoRemoved(false); }
            }}>Remover check-in</button>}
          </section>
        </div>
      )}

      {tab === "Minhas fichas" && (
        <div className="well-grid">
          <section className="well-panel">
            <h2>Fichas salvas</h2>
            <p>Uma ficha é uma lista de exercícios que você pode reutilizar em vários dias.</p>
            <form className="well-inline" onSubmit={async (event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const name = String(new FormData(form).get("name")).trim();
              const created = { id: crypto.randomUUID(), name, exercises: [] };
              if (name && await update({ ...data, plans: [...data.plans, created] }, "Ficha criada.")) { setSessionPlan(created.id); form.reset(); }
            }}>
              <label>Nome da ficha<input name="name" required maxLength={60} placeholder="Ex.: Treino de pernas" /></label>
              <button className="btn btn-primary" disabled={busy}>Criar ficha</button>
            </form>
            {data.plans.length > 0 ? (
              <div className="well-saved" role="group" aria-label="Escolher ficha para editar">
                {data.plans.map((item) => <button type="button" key={item.id} aria-pressed={plan?.id === item.id} onClick={() => setSessionPlan(item.id)}>
                  <Dumbbell size={17} aria-hidden="true" /><span><strong>{item.name}</strong><small>{item.exercises.length} exercícios</small></span>
                </button>)}
              </div>
            ) : <button type="button" className="btn btn-ghost" onClick={() => setTab("Modelos")}>Começar com um modelo pronto</button>}
            {plan && <div className="well-section-header">
              <h3>Editar {plan.name}</h3>
              <button type="button" className="btn btn-primary" disabled={!plan.exercises.length} onClick={() => setTab("Sessão")}>Abrir sessão</button>
            </div>}
            {plan && <ul className="well-list">
              {plan.exercises.map((item) => <li key={item.id}>
                <div>
                  <strong>{item.name}</strong>
                  <form className="well-load" onSubmit={(event) => {
                    event.preventDefault();
                    const dose = String(new FormData(event.currentTarget).get("dose")).trim();
                    if (!dose) return;
                    const exercises = plan.exercises.map((row) => row.id === item.id ? { ...row, dose } : row);
                    void update({ ...data, plans: data.plans.map((row) => row.id === plan.id ? { ...row, exercises } : row) }, "Séries atualizadas.");
                  }}>
                    <input name="dose" aria-label={`Séries ou duração de ${item.name}`} defaultValue={item.dose} required maxLength={72} />
                    <button className="btn btn-ghost" disabled={busy}>Salvar</button>
                  </form>
                </div>
                <button type="button" className="icon-btn" aria-label={`Remover ${item.name}`} disabled={busy} onClick={() => void update({ ...data, plans: data.plans.map((row) => row.id === plan.id ? { ...row, exercises: row.exercises.filter((entry) => entry.id !== item.id) } : row) }, "Exercício retirado da ficha.")}><Trash2 size={16} /></button>
              </li>)}
            </ul>}
          </section>
          {plan && <form className="well-panel well-form" onSubmit={async (event) => {
            event.preventDefault();
            const form = event.currentTarget;
            const fields = new FormData(form);
            const selection = String(fields.get("equipment"));
            const equipmentIndex = selection === "" ? undefined : Number(selection);
            const name = equipmentIndex === undefined ? String(fields.get("exercise")).trim() : equipment[equipmentIndex].name;
            if (!name) { setFeedback("Selecione um aparelho ou escreva o nome do exercício."); return; }
            const item = { id: crypto.randomUUID(), name, dose: String(fields.get("dose")).trim(), equipmentIndex, photo: exercisePhoto };
            if (await update({ ...data, plans: data.plans.map((row) => row.id === plan.id ? { ...row, exercises: [...row.exercises, item] } : row) }, "Exercício adicionado.")) { form.reset(); setExercisePhoto(""); }
          }}>
            <h2>Adicionar à ficha {plan.name}</h2>
            <label>Aparelho do catálogo<select name="equipment"><option value="">Exercício personalizado</option>{equipment.map((item, index) => <option key={item.name} value={index}>{item.machine}</option>)}</select></label>
            <label>Nome para exercício personalizado<input name="exercise" maxLength={100} /></label>
            <label>Séries, repetições ou tempo<input name="dose" required maxLength={72} placeholder="Ex.: 3 séries de 10" /></label>
            <PhotoField photo={exercisePhoto} onChange={setExercisePhoto} label="Foto do aparelho (opcional)" />
            <button className="btn btn-primary" disabled={busy}>Adicionar exercício</button>
          </form>}
        </div>
      )}

      {tab === "Modelos" && <TrainingModels busy={busy} onUse={copyModel} onCardio={(name) => { setCardioChoice(name); setTab("Cardio"); }} />}
      {tab === "Modalidades" && <TrainingModalities />}

      {tab === "Calendário" && (
        <div className="well-grid">
          <section className="well-panel">
            <header className="well-calendar-heading">
              <button type="button" className="icon-btn" aria-label="Mês anterior" onClick={() => setMonth(dayKey(new Date(year, monthNumber - 2, 1)).slice(0, 7))}><ChevronLeft size={19} /></button>
              <h2>{new Date(year, monthNumber - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</h2>
              <button type="button" className="icon-btn" aria-label="Próximo mês" onClick={() => setMonth(dayKey(new Date(year, monthNumber, 1)).slice(0, 7))}><ChevronRight size={19} /></button>
            </header>
            <div className="well-calendar">
              {weekdays.map((item) => <span key={item}>{item}</span>)}
              {calendar.map((date, index) => {
                if (!date) return <span key={`offset-${index}`} />;
                const entry = monthVisits.find((item) => item.day === date);
                return <button type="button" key={date} aria-pressed={date === day} aria-label={fullDate(date) + (entry ? ", com foto de treino" : "")} onClick={() => setSessionDay(date)}>
                  {entry && <img src={entry.photo} alt="" loading="lazy" />}<span>{Number(date.slice(-2))}</span>
                </button>;
              })}
            </div>
          </section>
          <section className="well-panel">
            <h2><CalendarDays size={18} aria-hidden="true" /> {fullDate(day)}</h2>
            {visits.every((item) => item.day !== day) && <p>Nenhuma ida registrada neste dia.</p>}
            <div className="well-gallery">
              {visits.filter((item) => item.day === day).map((item) => <figure key={item.planId}><img src={item.photo} alt={`Foto de treino em ${fullDate(day)}`} /><figcaption>{item.title} · {Object.values(item.done).filter(Boolean).length} exercícios marcados</figcaption></figure>)}
            </div>
            {day <= dayKey() && <button type="button" className="btn btn-ghost" onClick={() => setTab("Sessão")}>Abrir sessão deste dia</button>}
          </section>
        </div>
      )}
      <p className="train-local">Fichas, cargas e fotos ficam neste navegador.</p>
    </section>
  );
}
