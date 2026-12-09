import { useEffect, useState } from "react";
import { Activity, Pause, Play, RotateCcw } from "lucide-react";

const cardioEquipment = ["Esteira", "Bicicleta ergométrica", "Elíptico", "Remo ergométrico", "Simulador de escada", "Caminhada ao ar livre"];
const durations = [5, 10, 15, 20, 30];
const intensities = ["Leve", "Moderado", "Elevado"] as const;
type Intensity = typeof intensities[number];
type Phase = { title: string; seconds: number; hint: string };
export type CardioRecord = { date: string; equipment: string; intensity: Intensity; minutes: number };
const easy = "Ritmo confortável. Você consegue conversar normalmente.";
const moderate = "Você consegue falar uma frase, mas cantar fica difícil.";
const strong = "Você só consegue falar poucas palavras sem pausar para respirar.";

function makeProgram(minutes: number, intensity: Intensity): Phase[] {
  const main = minutes * 60;
  const phases: Phase[] = [{ title: "Aquecimento", seconds: 300, hint: easy }];
  if (intensity === "Elevado") {
    for (let remaining = main; remaining > 0; remaining -= 120) {
      phases.push({ title: "Intervalo elevado", seconds: Math.min(60, remaining), hint: strong });
      if (remaining > 60) phases.push({ title: "Recuperação leve", seconds: Math.min(60, remaining - 60), hint: easy });
    }
  } else {
    phases.push({ title: `Ritmo ${intensity.toLowerCase()}`, seconds: main, hint: intensity === "Moderado" ? moderate : easy });
  }
  return [...phases, { title: "Desaceleração", seconds: 300, hint: easy }];
}

const time = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
export default function CardioStudio({ limited, advanced, initialMinutes, initialEquipment, busy, onSave }: {
  limited: boolean; advanced: boolean; initialMinutes: number; initialEquipment: string; busy: boolean;
  onSave: (record: Omit<CardioRecord, "date">) => Promise<boolean>;
}) {
  const [equipment, setEquipment] = useState(initialEquipment);
  const [intensity, setIntensity] = useState<Intensity>("Leve");
  const [minutes, setMinutes] = useState(initialMinutes);
  const [started, setStarted] = useState(false);
  const [runningSince, setRunningSince] = useState<number | null>(null);
  const [carried, setCarried] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [saved, setSaved] = useState(false);
  const phases = makeProgram(minutes, intensity);
  const total = phases.reduce((sum, phase) => sum + phase.seconds, 0);
  let currentIndex = 0;
  let ending = phases[0].seconds;
  while (currentIndex < phases.length - 1 && elapsed >= ending) ending += phases[++currentIndex].seconds;
  const finished = elapsed >= total;
  const available = limited ? intensities.slice(0, 1) : advanced ? intensities : intensities.slice(0, 2);

  useEffect(() => {
    if (runningSince === null) return;
    const interval = window.setInterval(() => {
      const seconds = Math.min(total, Math.floor((carried + Date.now() - runningSince) / 1000));
      setElapsed(seconds);
      if (seconds >= total) setRunningSince(null);
    }, 200);
    return () => window.clearInterval(interval);
  }, [carried, runningSince, total]);

  function toggle() {
    if (runningSince !== null) {
      const accumulated = carried + Date.now() - runningSince;
      setCarried(accumulated);
      setElapsed(Math.min(total, Math.floor(accumulated / 1000)));
      setRunningSince(null);
    } else {
      setStarted(true);
      setRunningSince(Date.now());
    }
  }

  function reset() {
    setRunningSince(null);
    setCarried(0);
    setElapsed(0);
    setStarted(false);
    setSaved(false);
  }

  return (
    <section className="well-panel cardio-studio" aria-labelledby="cardio-title">
      <div className="well-section-header">
        <div><h2 id="cardio-title"><Activity size={24} aria-hidden="true" /> Cardio programado</h2><p>Escolha o aparelho e o tempo do bloco principal. O relógio guia cada etapa.</p></div>
      </div>
      <div className="well-grid cardio-grid">
        <div className="well-form">
          <label>Aparelho ou percurso<select value={equipment} disabled={started} onChange={(event) => setEquipment(event.target.value)}>
            {cardioEquipment.map((item) => <option key={item}>{item}</option>)}
          </select></label>
          <div><strong>Intensidade</strong><div className="well-tabs" role="group" aria-label="Intensidade">
            {available.map((item) => <button type="button" key={item} aria-pressed={item === intensity} disabled={started} onClick={() => setIntensity(item)}>{item}</button>)}
          </div></div>
          {limited ? <p>Com as informações atuais, o painel oferece apenas ritmo leve. Siga a orientação que você recebeu para escolher o que pode fazer com segurança.</p> : !advanced && <p>O modo elevado fica disponível para quem treina regularmente e informou que não tem limitações conhecidas.</p>}
          <div><strong>Tempo do bloco principal</strong><div className="well-tabs" role="group" aria-label="Duração">
            {durations.map((item) => <button type="button" key={item} aria-pressed={item === minutes} disabled={started} onClick={() => setMinutes(item)}>{item} min</button>)}
          </div></div>
          <p>Sessão completa de {total / 60} minutos com aquecimento e desaceleração.</p>
          <ol className="cardio-phases">
            {phases.map((phase, index) => <li key={`${phase.title}-${index}`} aria-current={currentIndex === index && started && !finished ? "step" : undefined}><span>{phase.title}</span><strong>{time(phase.seconds)}</strong></li>)}
          </ol>
        </div>
        <div className="cardio-clock">
          <span role="status">{finished ? "Sessão concluída" : started ? phases[currentIndex].title : "Pronto para começar"}</span>
          <strong role="timer">{time(finished ? 0 : ending - elapsed)}</strong>
          <p>{finished ? "Salve a sessão para atualizar seu painel." : phases[currentIndex].hint}</p>
          <progress value={elapsed} max={total} aria-label="Progresso do cardio" />
          <div className="well-actions">
            {!finished && <button className="btn btn-primary" type="button" onClick={toggle}>{runningSince === null ? <Play size={17} aria-hidden="true" /> : <Pause size={17} aria-hidden="true" />}{runningSince !== null ? "Pausar" : started ? "Retomar" : "Iniciar programa"}</button>}
            {finished && <button className="btn btn-primary" type="button" disabled={busy || saved} onClick={async () => {
              if (await onSave({ equipment, intensity, minutes })) setSaved(true);
            }}>{saved ? "Sessão salva" : "Salvar cardio"}</button>}
            {started && <button className="btn btn-ghost" type="button" onClick={reset}><RotateCcw size={16} aria-hidden="true" /> Reiniciar</button>}
          </div>
        </div>
      </div>
      <small><a href="https://www.cdc.gov/physical-activity-basics/measuring/" target="_blank" rel="noreferrer">Teste da fala · CDC</a> · <a href="https://www.heart.org/en/healthy-living/exercise-and-physical-activity/fitness-basics/warm-up-cool-down" target="_blank" rel="noreferrer">Aquecimento e recuperação · American Heart Association</a></small>
    </section>
  );
}
