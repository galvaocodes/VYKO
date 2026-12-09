import { useState } from "react";
import { Activity, ArrowUpRight, Dumbbell, Play, Search } from "lucide-react";
import { equipment, modalities, templates, type WorkoutModel } from "./trainingLibrary";

const filters = ["Todos", "Força", "Cardio", "Em casa"];

export function TrainingModels({ busy, onUse, onCardio }: { busy: boolean; onUse: (model: WorkoutModel) => void; onCardio: (name: string) => void }) {
  const [category, setCategory] = useState("Todos");
  const [query, setQuery] = useState("");
  const [openModel, setOpenModel] = useState<string | null>(null);
  const normalize = (text: string) => text.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/\p{Diacritic}/gu, "");
  const models = templates.filter((model) =>
    (category === "Todos" || model.category === category) &&
    normalize([model.name, ...model.items.map((item) => item.name)].join(" ")).includes(normalize(query.trim())));

  return <section className="well-catalog" aria-labelledby="model-title">
    <div className="well-section-header">
      <div><h2 id="model-title">Biblioteca de treinos</h2><p>Veja os exercícios e copie o modelo para ajustar a sua ficha.</p></div>
      <label className="well-search"><Search size={17} aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar treino ou exercício" aria-label="Buscar treino ou exercício" /></label>
    </div>
    <div className="well-tabs" role="group" aria-label="Filtrar modelos">
      {filters.map((filter) => <button type="button" key={filter} aria-pressed={category === filter} onClick={() => setCategory(filter)}>{filter}</button>)}
    </div>
    {models.length === 0 && <p role="status">Nenhum modelo encontrado para esse filtro.</p>}
    <div className="well-catalog-grid">
      {models.map((model) => {
        const lead = model.items.find((item) => item.equipmentIndex !== undefined)?.equipmentIndex;
        const Icon = model.category === "Cardio" ? Activity : Dumbbell;
        const expanded = openModel === model.name;
        return <article className="well-model" key={model.name} data-category={model.category}>
          <div className="well-model-cover">
            {lead === undefined ? <Icon size={48} aria-hidden="true" /> : <img src={equipment[lead].photo} alt={equipment[lead].machine} loading="lazy" />}
            <span>{model.category}</span>
          </div>
          <div className="well-model-body">
            <small>{model.items.length} {model.items.length === 1 ? "atividade" : "exercícios"}</small>
            <h3>{model.name}</h3><p>{model.description}</p>
            <button type="button" className="btn btn-ghost" aria-expanded={expanded} onClick={() => setOpenModel(expanded ? null : model.name)}>{expanded ? "Fechar detalhes" : "Ver exercícios"}</button>
            {expanded && <ul className="well-library">
              {model.items.map((item) => <li key={item.name}>
                {item.equipmentIndex !== undefined && <img src={equipment[item.equipmentIndex].photo} alt={equipment[item.equipmentIndex].machine} loading="lazy" />}
                <div><strong>{item.name}</strong><p>{item.dose}</p></div>
              </li>)}
            </ul>}
            {model.category === "Cardio"
              ? <button type="button" className="btn btn-primary" onClick={() => onCardio(model.name)}>Abrir Cardio programado</button>
              : <button type="button" className="btn btn-primary" disabled={busy} onClick={() => onUse(model)}>Adicionar às minhas fichas</button>}
          </div>
        </article>;
      })}
    </div>
    <details className="well-credits"><summary>Referências e créditos dos aparelhos</summary>
      <p>Ajuste exercícios, séries e duração à sua rotina. <a href="https://www.cdc.gov/physical-activity-basics/adding-adults/what-counts.html" target="_blank" rel="noreferrer">Guia geral de atividade física</a>.</p>
      <ul>{equipment.map((item) => <li key={item.name}><a href={item.source} target="_blank" rel="noreferrer">{item.name}</a> · <a href={item.license} target="_blank" rel="noreferrer">{item.credit}</a></li>)}</ul>
    </details>
  </section>;
}

export function TrainingModalities() {
  const [selected, setSelected] = useState(0);
  return <section className="well-catalog" aria-labelledby="modality-title">
    <div className="well-section-header"><div><h2 id="modality-title">Modalidades</h2><p>Escolha uma modalidade para encontrar aulas e demonstrações.</p></div></div>
    <div className="well-tabs" role="group" aria-label="Escolher modalidade">
      {modalities.map((item, index) => <button type="button" key={item.name} aria-pressed={index === selected} onClick={() => setSelected(index)}>{item.name}</button>)}
    </div>
    <div className="well-video-grid">
      {modalities[selected].videos.map((video) => <a key={video.id} className="well-video" href={`https://www.youtube.com/watch?v=${video.id}`} target="_blank" rel="noreferrer">
        <span className="well-video-icon"><Play size={25} aria-hidden="true" /></span>
        <span><small>{video.author} · {video.language}</small><strong>{video.title}</strong><span>Assistir no YouTube</span></span>
        <ArrowUpRight size={19} aria-hidden="true" />
      </a>)}
    </div>
  </section>;
}
