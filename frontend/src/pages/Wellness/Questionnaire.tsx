import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";

export type Answers = Record<string, string>;
type Field = { key: string; label: string; options?: readonly string[]; unit?: string; minimum?: number; maximum?: number; optional?: boolean };
type Step = { title: string; description: string; fields: Field[] };
export type QuestionnaireSteps = Step[];

export default function Questionnaire({ title, steps, initial, busy, onSave }: {
  title: string; steps: QuestionnaireSteps; initial: Answers; busy: boolean; onSave: (answers: Answers) => void;
}) {
  const [active, setActive] = useState(0);
  const [answers, setAnswers] = useState(initial);
  const step = steps[active];
  const last = active === steps.length - 1;

  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (last) onSave(answers);
    else setActive(active + 1);
  }

  return (
    <section className="well-questionnaire" aria-label={title}>
      <aside className="well-questionnaire-side">
        <h2>{title}</h2>
        <ol>{steps.map((item, index) => <li key={item.title} aria-current={index === active ? "step" : undefined}>
          <span>{index < active ? <Check size={15} aria-hidden="true" /> : index + 1}</span>{item.title}
        </li>)}</ol>
        <small>As respostas ficam neste navegador. Campos opcionais podem ser deixados em branco.</small>
      </aside>
      <form className="well-form well-questionnaire-form" onSubmit={advance}>
        <span className="well-questionnaire-count">Etapa {active + 1} de {steps.length}</span>
        <progress aria-label="Etapas do questionário" value={active + 1} max={steps.length} />
        <h3>{step.title}</h3>
        <p>{step.description}</p>
        {step.fields.map((field) => (
          <label key={field.key}>
            {field.label}{field.optional && <small>Opcional</small>}
            {field.options ? (
              <select required={!field.optional} value={answers[field.key] ?? ""} onChange={(event) => setAnswers({ ...answers, [field.key]: event.target.value })}>
                <option value="">Selecione uma opção</option>
                {field.options.map((option) => <option key={option}>{option}</option>)}
              </select>
            ) : (
              <span className="well-unit">
                <input type="number" inputMode="decimal" step="any" min={field.minimum} max={field.maximum} required={!field.optional} value={answers[field.key] ?? ""} onChange={(event) => setAnswers({ ...answers, [field.key]: event.target.value })} />
                {field.unit && <small>{field.unit}</small>}
              </span>
            )}
          </label>
        ))}
        <div className="well-actions">
          {active > 0 && <button type="button" className="btn btn-ghost" onClick={() => setActive(active - 1)}><ArrowLeft size={16} aria-hidden="true" /> Voltar</button>}
          <button className="btn btn-primary" disabled={busy}>{last ? "Montar meu painel" : "Continuar"}<ArrowRight size={16} aria-hidden="true" /></button>
        </div>
      </form>
    </section>
  );
}
