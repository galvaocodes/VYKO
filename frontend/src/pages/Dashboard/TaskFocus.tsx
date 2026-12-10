import { useEffect, useRef, useState } from "react";
import { Focus, Pause, Play, X } from "lucide-react";
import type { Task } from "../../types/task";

type Timer = { taskId: string; title: string; endAt: number | null; remainingMs: number };
const sessionLength = 25 * 60_000;

function readTimer(key: string): Timer | null {
  try {
    const timer = JSON.parse(localStorage.getItem(key) ?? "null") as Timer | null;
    return timer && typeof timer.taskId === "string" && typeof timer.title === "string"
      && Number.isFinite(timer.remainingMs) && (timer.endAt === null || Number.isFinite(timer.endAt))
      ? timer : null;
  } catch {
    return null;
  }
}

export default function TaskFocus({ userId, task }: { userId: string; task?: Task }) {
  const key = `vyko_task_focus:${userId}`;
  const dialog = useRef<HTMLDialogElement>(null);
  const [timer, setTimer] = useState(() => readTimer(key));
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!timer?.endAt) return;
    const endAt = timer.endAt;
    const interval = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= endAt) window.clearInterval(interval);
    }, 250);
    return () => window.clearInterval(interval);
  }, [timer?.endAt]);

  function persist(value: Timer | null) {
    setTimer(value);
    try {
      if (value) localStorage.setItem(key, JSON.stringify(value));
      else localStorage.removeItem(key);
    } catch {
      // The countdown can still run in the current view.
    }
  }

  function open() {
    const time = Date.now();
    setNow(time);
    if (!timer && task) persist({ taskId: task.id, title: task.title, endAt: time + sessionLength, remainingMs: sessionLength });
    dialog.current?.showModal();
  }

  function togglePause() {
    if (!timer) return;
    const time = Date.now();
    setNow(time);
    persist(timer.endAt === null
      ? { ...timer, endAt: time + timer.remainingMs }
      : { ...timer, endAt: null, remainingMs: Math.max(0, timer.endAt - time) });
  }

  if (!timer && !task) return null;
  const remaining = timer ? Math.max(0, Math.ceil((timer.endAt === null ? timer.remainingMs : timer.endAt - now) / 1000)) : 0;
  const clock = `${Math.floor(remaining / 60).toString().padStart(2, "0")}:${(remaining % 60).toString().padStart(2, "0")}`;

  return (
    <>
      <button className="btn btn-ghost focus-task-action" type="button" onClick={open}>
        <Focus size={16} aria-hidden="true" />
        {timer ? "Ver meu foco" : "Começar foco desta tarefa"}
        <span>{timer?.title ?? task?.title}</span>
      </button>
      <dialog ref={dialog} className="quick-dialog task-focus-dialog" aria-labelledby="task-focus-title"
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
        <header>
          <h2 id="task-focus-title">Foco na tarefa</h2>
          <button type="button" className="icon-btn" aria-label="Fechar cronômetro" onClick={() => dialog.current?.close()}><X size={18} /></button>
        </header>
        {timer && <>
          <p>{timer.title}</p>
          <strong className="task-focus-time" role="timer">{clock}</strong>
          {remaining === 0 && <p role="status">Tempo de foco concluído.</p>}
          <div className="task-focus-actions">
            {remaining > 0 && <button type="button" className="btn btn-primary" onClick={togglePause}>
              {timer.endAt === null ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
              {timer.endAt === null ? "Retomar" : "Pausar"}
            </button>}
            <button type="button" className="btn btn-ghost" onClick={() => { dialog.current?.close(); persist(null); }}>
              {remaining ? "Encerrar foco" : "Concluir foco"}
            </button>
          </div>
        </>}
      </dialog>
    </>
  );
}
