import { useState } from "react";
import { Apple, CalendarDays, Check, Scale, Trash2 } from "lucide-react";
import { AreaChart } from "../../components/Charts/Charts";
import Questionnaire, { type Answers } from "./Questionnaire";
import { nutritionSteps, restrictionChoices } from "./wellnessQuestions";
import PhotoField from "./PhotoField";
import { dayKey, useWellness } from "./wellness";
import "./Wellness.css";

type Profile = { goal: string; rhythm: string; answers?: Answers };
type Meal = { id: string; day: string; type: string; notes: string; photo: string };
type Entry = { id: string; day: string; title: string; done: boolean; moment?: string };
type NutritionData = { profile: Profile | null; meals: Meal[]; plan: Entry[]; weights: Record<string, number> };
const initial: NutritionData = { profile: null, meals: [], plan: [], weights: {} };
const weightGoals = new Set(["Acompanhar meu peso", "Manter o peso", "Reduzir o peso", "Aumentar o peso"]);

function recommendedTab(profile: Profile | null) {
  if (profile && weightGoals.has(profile.goal)) return "Peso";
  if (profile?.goal === "Seguir meu plano nutricional" || profile?.rhythm === "Planejar com antecedência") return "Plano";
  return "Diário";
}
const mealTypes = ["Café da manhã", "Almoço", "Lanche", "Jantar", "Outra refeição"];
const kg = (value: number) => value.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " kg";

export default function Nutrition({ userId }: { userId: string }) {
  const { data, save, busy, error } = useWellness(`nutrition:${userId}`, initial);
  const [day, setDay] = useState(dayKey);
  const [selectedTab, setTab] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [photo, setPhoto] = useState("");
  const [feedback, setFeedback] = useState("");

  async function update(next: NutritionData, message: string) {
    if (!await save(next)) return false;
    setFeedback(message);
    return true;
  }

  if (!data) return <section className="well-page" role="status">{error || "Carregando seu diário…"}</section>;
  const tab = selectedTab ?? "Meu painel";
  const weights = Object.entries(data.weights).sort(([first], [second]) => first.localeCompare(second));
  const lastWeight = weights.at(-1)?.[1];
  const mealsForDay = data.meals.filter((meal) => meal.day === day);
  const planForDay = data.plan.filter((item) => item.day === day);
  const plannedDone = planForDay.filter((item) => item.done).length;

  async function submitProfile(answers: Answers) {
    if (!data) return;
    const weight = Number(answers.weight);
    const profile = { goal: answers.goal, rhythm: answers.rhythm, answers };
    const initialWeight = !data.profile?.answers && weight > 0;
    if (await update({ ...data, profile, weights: initialWeight ? { ...data.weights, [dayKey()]: data.weights[dayKey()] ?? weight } : data.weights }, "Perfil atualizado.")) {
      setEditingProfile(false);
      setTab("Meu painel");
    }
  }

  const preferences = data.profile?.answers;
  const focus = preferences?.restriction && preferences.restriction !== restrictionChoices[0] ? "Plano" :
    preferences?.barrier === "Lembrar de registrar" ? "Diário" :
    preferences?.barrier === "Planejar compras e refeições" ? "Plano" : recommendedTab(data.profile);
  const nextStep = focus === "Peso" ? "Registrar sua próxima pesagem" : focus === "Plano" ? "Planejar a próxima refeição" : "Registrar uma refeição hoje";
  const suggestion = focus === "Peso" ? "Use o histórico para comparar suas próprias medidas ao longo do tempo." :
    focus === "Plano" ? "Adicione uma refeição ao horário certo e registre as orientações que você já segue." :
    preferences?.source === "Como fora com frequência" ? "Tire uma foto da próxima refeição fora de casa e adicione uma nota no diário." :
    "Escolha uma refeição de hoje e salve uma foto ou uma descrição no diário.";

  return (
    <section className="well-page well-nutrition">
      <header className="well-hero">
        <div><Apple size={24} aria-hidden="true" /><h1>Nutrição</h1><p>Organize suas refeições e acompanhe sua própria trajetória.</p></div>
        {data.profile && <div className="nutrition-hero-goal"><span>Seu objetivo</span><strong>{data.profile.goal}</strong><button type="button" className="btn btn-ghost" onClick={() => setEditingProfile(!editingProfile)}>{editingProfile ? "Voltar aos registros" : "Editar objetivo"}</button></div>}
      </header>

      {error && <p className="well-error" role="alert">{error}</p>}
      <p role="status" className="well-feedback">{feedback}</p>
      {!data.profile || editingProfile ? (
        <Questionnaire title="Seu perfil de nutrição" steps={nutritionSteps}
          initial={data.profile?.answers ?? { goal: data.profile?.goal ?? "", rhythm: data.profile?.rhythm ?? "" }}
          busy={busy} onSave={submitProfile} />
      ) : (
        <>
          <section className="nutrition-overview" aria-label="Resumo da nutrição">
            <div><span>Diário da data selecionada</span><strong>{mealsForDay.length}</strong><small>{mealsForDay.length === 1 ? "refeição registrada" : "refeições registradas"}</small></div>
            <div><span>Plano da data selecionada</span><strong>{plannedDone}<small> / {planForDay.length}</small></strong><small>refeições marcadas</small></div>
            <div><span>Histórico</span><strong>{lastWeight === undefined ? "—" : kg(lastWeight)}</strong><small>último peso registrado</small></div>
          </section>
          <div className="well-toolbar">
            <div className="well-tabs" role="group" aria-label="Seções de Nutrição">
              {["Meu painel", "Diário", "Plano", "Peso"].map((item) => <button type="button" key={item} aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>)}
            </div>
            <label className="well-date"><CalendarDays size={17} aria-hidden="true" /> Data<input type="date" value={day} max={tab === "Plano" ? undefined : dayKey()} onChange={(e) => { if (e.target.value) setDay(e.target.value); }} /></label>
          </div>

          {tab === "Meu painel" && (
            <section className="well-panel well-advice">
              <Apple size={24} aria-hidden="true" />
              <div><h2>Próxima ação recomendada</h2><strong>{nextStep}</strong><p>{suggestion}</p>
                <button className="btn btn-primary" type="button" onClick={() => setTab(focus)}>Abrir {focus.toLowerCase()}</button>
                <p><a href="https://www.gov.br/saude/pt-br/composicao/saps/promocao-da-saude/guias-alimentares/guias-alimentares" target="_blank" rel="noreferrer">Guia Alimentar do Ministério da Saúde</a></p>
              </div>
            </section>
          )}
          {tab === "Diário" && (
            <div className="well-grid">
              <form className="well-panel well-form" onSubmit={async (event) => {
                event.preventDefault();
                const element = event.currentTarget;
                const form = new FormData(element);
                if (day > dayKey()) return;
                const notes = String(form.get("notes")).trim();
                if (!notes && !photo) { setFeedback("Adicione uma foto ou descreva a refeição."); return; }
                const meal = { id: crypto.randomUUID(), day, type: String(form.get("type")), notes, photo };
                if (await update({ ...data, meals: [...data.meals, meal] }, "Refeição registrada.")) { element.reset(); setPhoto(""); }
              }}>
                <h2>Registrar refeição</h2>
                <label>Momento<select name="type">{mealTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
                <label>O que você comeu?<textarea name="notes" maxLength={500} rows={3} placeholder="Ex.: arroz, feijão e legumes" /></label>
                <PhotoField photo={photo} onChange={setPhoto} label="Adicionar foto da refeição" />
                <button className="btn btn-primary" disabled={busy || day > dayKey()}>Salvar refeição</button>
              </form>
              <section className="well-panel">
                <h2>Refeições do dia</h2>
                {mealsForDay.length === 0 && <p>Nenhuma refeição registrada nesta data.</p>}
                <ul className="well-meals">
                  {mealsForDay.map((meal) => (
                    <li key={meal.id}>
                      {meal.photo && <img src={meal.photo} alt={`Registro de ${meal.type.toLowerCase()}`} />}
                      <div><strong>{meal.type}</strong><p>{meal.notes}</p></div>
                      <button type="button" className="icon-btn" aria-label={`Excluir ${meal.type.toLowerCase()}`} disabled={busy} onClick={() => {
                        if (window.confirm("Excluir este registro de refeição?")) void update({ ...data, meals: data.meals.filter((row) => row.id !== meal.id) }, "Refeição excluída.");
                      }}><Trash2 size={16} /></button>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
          {tab === "Plano" && (
            <section className="well-panel">
              <h2>Lista de refeições</h2>
              <p>Organize o que pretende comer ou registre as orientações do seu plano nutricional.</p>
              <form className="well-inline" onSubmit={async (event) => {
                event.preventDefault();
                const element = event.currentTarget;
                const fields = new FormData(element);
                const title = String(fields.get("title")).trim();
                const moment = String(fields.get("moment"));
                if (title && await update({ ...data, plan: [...data.plan, { id: crypto.randomUUID(), day, title, moment, done: false }] }, "Refeição adicionada ao plano.")) element.reset();
              }}>
                <label>Momento<select name="moment">{mealTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
                <label>O que você pretende comer?<input name="title" required maxLength={180} placeholder="Ex.: arroz, feijão e legumes" /></label>
                <button className="btn btn-primary" disabled={busy}>Adicionar ao plano</button>
              </form>
              <div className="nutrition-meal-grid">
                {mealTypes.map((moment) => {
                  const entries = planForDay.filter((item) => (item.moment ?? "Outra refeição") === moment);
                  return <article key={moment} className="nutrition-meal-slot"><h3>{moment}</h3>
                    {entries.length === 0 && <p>Sem itens planejados</p>}
                    <ul className="well-list">{entries.map((item) => <li key={item.id}>
                      <button type="button" className="well-check" aria-pressed={item.done} disabled={busy} onClick={() => void update({ ...data, plan: data.plan.map((row) => row.id === item.id ? { ...row, done: !row.done } : row) }, item.done ? "Item desmarcado." : "Item concluído.")}><Check size={16} aria-hidden="true" />{item.title}</button>
                      <button type="button" className="icon-btn" aria-label={`Remover ${item.title}`} disabled={busy} onClick={() => void update({ ...data, plan: data.plan.filter((row) => row.id !== item.id) }, "Item removido.")}><Trash2 size={16} /></button>
                    </li>)}</ul>
                  </article>;
                })}
              </div>
            </section>
          )}
          {tab === "Peso" && (
            <section className="well-panel">
              <h2><Scale size={19} aria-hidden="true" /> Trajetória de peso</h2>
              {lastWeight !== undefined && <strong className="well-metric">{kg(lastWeight)} <small>Último registro</small></strong>}
              <form className="well-inline" onSubmit={(event) => {
                event.preventDefault();
                const value = Number(new FormData(event.currentTarget).get("weight"));
                if (day <= dayKey() && Number.isFinite(value) && value >= 1 && value <= 650) void update({ ...data, weights: { ...data.weights, [day]: value } }, "Peso salvo para a data selecionada.");
              }}>
                <label>Peso na data selecionada em kg<input key={day} name="weight" type="number" inputMode="decimal" required min="1" max="650" step=".01" defaultValue={data.weights[day] ?? ""} /></label>
                <button className="btn btn-primary" disabled={busy || day > dayKey()}>Salvar peso</button>
              </form>
              {weights.length > 1 ? <AreaChart data={weights.slice(-14).map(([date, value]) => ({ label: date.slice(8) + "/" + date.slice(5, 7), value }))} format={kg} /> : <p>Com pelo menos dois registros, você vê a evolução ao longo do tempo.</p>}
              <ul className="well-list">
                {weights.slice().reverse().map(([date, value]) => <li key={date}>
                  <span>{date.split("-").reverse().join("/")}</span><strong>{kg(value)}</strong>
                  <button type="button" className="icon-btn" aria-label={`Excluir peso de ${date.split("-").reverse().join("/")}`} disabled={busy} onClick={() => {
                    if (!window.confirm("Excluir este registro de peso?")) return;
                    const weights = { ...data.weights };
                    delete weights[date];
                    void update({ ...data, weights }, "Peso excluído.");
                  }}><Trash2 size={16} /></button>
                </li>)}
              </ul>
            </section>
          )}
        </>
      )}
      <small className="well-muted">Registros e fotos ficam neste navegador.</small>
    </section>
  );
}
