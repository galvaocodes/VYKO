import { Dumbbell } from "lucide-react";
import { useWellness } from "../Wellness/wellness";
import { trainingRecords, unfinishedWorkout, type WorkoutResume } from "../Wellness/wellnessRecords";

export default function TrainingResume({ userId, today, onResume, compact = false }: {
  userId: string;
  today: string;
  onResume: (workout: WorkoutResume) => void;
  compact?: boolean;
}) {
  const { data } = useWellness(userId, trainingRecords);
  const workout = data && unfinishedWorkout(data, today);
  if (!workout) return null;

  if (compact) return (
    <div className="mobile-training-resume">
      <span title={workout.title}>{workout.title}<small>{workout.completed} de {workout.total} exercícios</small></span>
      <button type="button" className="btn btn-primary" onClick={() => onResume(workout)}>
        <Dumbbell size={16} aria-hidden="true" /> Retomar sessão<span className="sr-only"> de treino</span>
      </button>
    </div>
  );

  return (
    <section className="card dashboard-training-resume" aria-labelledby="training-resume-title">
      <div>
        <h2 id="training-resume-title">Treino em andamento</h2>
        <p>{workout.title} · {workout.completed} de {workout.total} exercícios</p>
      </div>
      <button type="button" className="btn btn-primary" onClick={() => onResume(workout)}>
        <Dumbbell size={17} aria-hidden="true" /> Retomar treino
      </button>
    </section>
  );
}
