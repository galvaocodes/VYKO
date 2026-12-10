import { useState, type FormEvent } from "react";
import { Download, Trash2 } from "lucide-react";
import { api } from "../../services/api";
import { clearWellness, exportWellness } from "../Wellness/wellness";

import { financeService } from "../../services/financeService";
import habitService from "../../services/habitService";
import goalService from "../../services/goalService";
import studyService from "../../services/studyService";
import taskService from "../../services/taskService";

interface WorkspaceResetProps {
  userId: string;
  onReset: () => void;
}

function clearLocalWorkspaceData(userId: string) {
  const keys = ["vyko.studies.timer", "vyko.studies.weeklyGoalMinutes"];

  if (userId) {
    keys.push(`vyko_day_plan:${userId}`);
    keys.push(`vyko_task_focus:${userId}`);
    const budgetPrefix = `vyko_budget:${userId}:`;
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (key?.startsWith(budgetPrefix)) keys.push(key);
    }
  }

  for (const key of keys) localStorage.removeItem(key);
}

export default function WorkspaceReset({ userId, onReset }: WorkspaceResetProps) {
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState("");

  const [exportError, setExportError] = useState("");

  async function exportRecords() {
    setBusy(true);
    setExportError("");
    try {
      const [transactions, tasks, goals, habits, subjects, sessions, wellness] = await Promise.all([
        financeService.getTransactions(), taskService.getTasks(), goalService.getGoals(),
        habitService.getHabits(), studyService.getSubjects(), studyService.getSessions(), exportWellness(userId),
      ]);
      const completions = await Promise.all(habits.map((habit) => habitService.getCompletions(habit.id)));
      const records = {
        exportedAt: new Date().toISOString(),
        transactions, tasks, goals, habits, completions: completions.flat(), subjects, sessions, wellness,
      };
      const file = new Blob([JSON.stringify(records, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = `VYKO-${records.exportedAt.slice(0, 10)}.json`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch {
      setExportError("Não foi possível reunir todos os registros. Tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  function closeConfirmation() {
    setConfirming(false);
    setPassword("");
    setError("");
  }

  async function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !password) return;
    setBusy(true);
    setError("");

    try {
      await api.post<void>("/profile/reset-workspace", { current_password: password });
      closeConfirmation();

      try {
        clearLocalWorkspaceData(userId);
        await clearWellness(userId);
        setResult("Seus registros foram apagados.");
      } catch {
        setResult("Os registros da conta foram apagados. O navegador impediu a limpeza dos dados locais.");
      }
      onReset();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível apagar os registros.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
    <section className="settings-panel">
      <div className="settings-panel-heading">
        <div className="settings-panel-icon"><Download size={19} aria-hidden="true" /></div>
        <div>
          <h2>Exportar registros</h2>
          <p>Baixe um arquivo JSON com tarefas, metas, movimentações, hábitos, conclusões, matérias, sessões de estudo e registros de Bem-estar.</p>
        </div>
      </div>
      <button type="button" className="settings-button primary" disabled={busy} onClick={exportRecords}>Baixar registros</button>
      {exportError && <p role="alert">{exportError}</p>}
    </section>
    <section className="settings-panel settings-reset-panel" aria-labelledby="settings-reset-title">
      <div className="settings-panel-heading">
        <div className="settings-panel-icon"><Trash2 size={19} aria-hidden="true" /></div>
        <div>
          <h2 id="settings-reset-title">Restaurar espaço de trabalho</h2>
          <p>Apaga metas, movimentações financeiras, hábitos, tarefas, matérias, sessões de estudo e registros de Bem-estar da conta. Sua conta e suas preferências de aparência são mantidas.</p>
        </div>
      </div>

      {result && <p role="status">{result}</p>}
      {confirming ? (
        <form className="settings-reset-form" onSubmit={handleReset}>
          <p>Esta ação é permanente. Confirme com sua senha atual.</p>
          <label htmlFor="workspace-reset-password">Senha atual</label>
          <input
            id="workspace-reset-password"
            type="password"
            autoComplete="current-password"
            maxLength={128}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={busy}
            required
          />
          {error && <p className="settings-reset-error" role="alert">{error}</p>}
          <div className="settings-reset-actions">
            <button type="button" className="settings-button ghost" disabled={busy} onClick={closeConfirmation}>Cancelar</button>
            <button type="submit" className="settings-button settings-reset-button" disabled={busy || !password}>
              {busy ? "Apagando registros..." : "Apagar todos os registros"}
            </button>
          </div>
        </form>
      ) : (
        <button type="button" className="settings-button settings-reset-button" onClick={() => {
          setResult("");
          setConfirming(true);
        }}>Restaurar espaço</button>
      )}
    </section>
    </>
  );
}
