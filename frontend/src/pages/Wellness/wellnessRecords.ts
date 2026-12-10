import type { Answers } from "./Questionnaire";

export type Exercise = { id: string; name: string; dose: string; equipmentIndex?: number; photo?: string };
export type Plan = { id: string; name: string; exercises: Exercise[] };
export type Visit = { day: string; planId: string; title: string; photo: string; done: Record<string, boolean>; loads: Record<string, string> };
export type CardioRecord = { id?: string; date: string; equipment: string; intensity: "Leve" | "Moderado" | "Elevado"; minutes: number };
export type TrainingData = { plans: Plan[]; visits: Record<string, Visit>; profile?: Answers; cardio?: CardioRecord[] };

type Profile = { goal: string; rhythm: string; answers?: Answers };
type Meal = { id: string; day: string; type: string; notes: string; photo: string };
type Entry = { id: string; day: string; title: string; done: boolean; moment?: string };
export type NutritionData = { profile: Profile | null; meals: Meal[]; plan: Entry[]; weights: Record<string, number> };

type Value = object | number;
export type StoredRecord = { key: string; revision: number; created: number; value: Value | null };
export type WellnessCodec<T> = {
  area: "nutrition" | "training";
  encode: (data: T) => Map<string, Value>;
  decode: (records: StoredRecord[]) => T;
};

function entries(records: StoredRecord[]) {
  return records.filter((record) => record.value !== null).sort((a, b) => a.created - b.created);
}

export const trainingRecords: WellnessCodec<TrainingData> = {
  area: "training",
  encode(data) {
    const records = new Map<string, Value>();
    if (data.profile) records.set("profile", data.profile);
    for (const { id, name, exercises } of data.plans) {
      records.set(`plan:${id}`, { id, name });
      for (const exercise of exercises) records.set(`exercise:${id}:${exercise.id}`, exercise);
    }
    for (const [key, visit] of Object.entries(data.visits)) records.set(`visit:${key}`, visit);
    const seen = new Map<string, number>();
    for (const cardio of data.cardio ?? []) {
      const label = `${cardio.date}:${cardio.equipment}:${cardio.intensity}:${cardio.minutes}`;
      const occurrence = seen.get(label) ?? 0;
      if (!cardio.id) seen.set(label, occurrence + 1);
      records.set(cardio.id ? `cardio:${cardio.id}` : `cardio:legacy:${label}:${occurrence}`, cardio);
    }
    return records;
  },
  decode(records) {
    const data: TrainingData = { plans: [], visits: {}, cardio: [] };
    const exercises = new Map<string, Exercise[]>();
    for (const { key, value } of entries(records)) {
      if (key === "profile") data.profile = value as Answers;
      else if (key.startsWith("plan:")) data.plans.push({ ...value as Omit<Plan, "exercises">, exercises: [] });
      else if (key.startsWith("visit:")) data.visits[key.slice(6)] = value as Visit;
      else if (key.startsWith("cardio:")) data.cardio?.push(value as CardioRecord);
      else if (key.startsWith("exercise:")) {
        const planId = key.split(":")[1];
        const list = exercises.get(planId) ?? [];
        list.push(value as Exercise);
        exercises.set(planId, list);
      }
    }
    for (const plan of data.plans) plan.exercises = exercises.get(plan.id) ?? [];
    data.cardio?.sort((a, b) => a.date.localeCompare(b.date));
    return data;
  },
};

export const nutritionRecords: WellnessCodec<NutritionData> = {
  area: "nutrition",
  encode(data) {
    const records = new Map<string, Value>();
    if (data.profile) records.set("profile", data.profile);
    for (const meal of data.meals) records.set(`meal:${meal.id}`, meal);
    for (const item of data.plan) records.set(`plan:${item.id}`, item);
    for (const [day, weight] of Object.entries(data.weights)) records.set(`weight:${day}`, weight);
    return records;
  },
  decode(records) {
    const data: NutritionData = { profile: null, meals: [], plan: [], weights: {} };
    for (const { key, value } of entries(records)) {
      if (key === "profile") data.profile = value as Profile;
      else if (key.startsWith("meal:")) data.meals.push(value as Meal);
      else if (key.startsWith("plan:")) data.plan.push(value as Entry);
      else if (key.startsWith("weight:")) data.weights[key.slice(7)] = value as number;
    }
    return data;
  },
};

export type WorkoutResume = { planId: string; day: string; title: string; completed: number; total: number };

export function unfinishedWorkout(data: TrainingData, today: string): WorkoutResume | undefined {
  const latest = new Map<string, Visit>();
  for (const visit of Object.values(data.visits)) {
    if (visit.day <= today && visit.day >= (latest.get(visit.planId)?.day ?? "")) latest.set(visit.planId, visit);
  }
  return data.plans.flatMap((plan) => {
    const visit = latest.get(plan.id);
    if (!visit) return [];
    const completed = plan.exercises.filter((exercise) => visit.done[exercise.id]).length;
    const total = plan.exercises.length;
    return completed > 0 && completed < total
      ? [{ planId: plan.id, day: visit.day, title: plan.name, completed, total }]
      : [];
  }).sort((a, b) => b.day.localeCompare(a.day))[0];
}
