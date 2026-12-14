import { addDays, lastNDates, monthKey, parseIso, shortDateLabel, todayIso, weekStart } from "@/lib/dates";
import type { AppData, DailyLog, NutritionEntry, WorkoutExercise, WorkoutSession } from "@/lib/types";

// Tüm hesaplamalar yalnızca kullanıcının GERÇEK kayıtlarından yapılır; örnek/uydurma veri yoktur.

export function setVolume(s: { weight: number; reps: number }): number {
  return Math.max(0, s.weight) * Math.max(0, s.reps);
}

export function exerciseVolume(e: WorkoutExercise): number {
  return e.sets.reduce((sum, s) => (s.reps > 0 ? sum + setVolume(s) : sum), 0);
}

/** Sunucu totalVolume'u hesaplar; çevrimdışı kayıtlarda 0 olabilir, bu yüzden yeniden hesaplanır. */
export function sessionVolume(s: WorkoutSession): number {
  return Math.round(s.exercises.reduce((sum, e) => sum + exerciseVolume(e), 0) * 10) / 10;
}

export function sessionSetCount(s: WorkoutSession): number {
  return s.exercises.reduce((sum, e) => sum + e.sets.filter((x) => x.reps > 0).length, 0);
}

export function sumNutrition(entries: NutritionEntry[]) {
  return entries.reduce(
    (a, n) => ({
      calories: a.calories + n.calories,
      proteinG: a.proteinG + n.proteinG,
      carbsG: a.carbsG + n.carbsG,
      fatG: a.fatG + n.fatG,
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );
}

export function nutritionOn(nutrition: NutritionEntry[], date: string): NutritionEntry[] {
  return nutrition.filter((n) => n.date === date);
}

export interface DayPoint {
  date: string;
  label: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  volume: number;
  workouts: number;
  waterMl: number;
  hasNutrition: boolean;
}

export function dailySeries(data: AppData, dates: string[]): DayPoint[] {
  return dates.map((date) => {
    const n = nutritionOn(data.nutrition, date);
    const t = sumNutrition(n);
    const sess = data.sessions.filter((s) => s.date === date);
    const log = data.dailyLogs.find((l) => l.date === date);
    return {
      date,
      label: shortDateLabel(date),
      calories: Math.round(t.calories),
      proteinG: Math.round(t.proteinG),
      carbsG: Math.round(t.carbsG),
      fatG: Math.round(t.fatG),
      volume: Math.round(sess.reduce((s, x) => s + sessionVolume(x), 0)),
      workouts: sess.length,
      waterMl: log?.waterMl ?? 0,
      hasNutrition: n.length > 0,
    };
  });
}

export interface BucketPoint {
  key: string;
  label: string;
  workouts: number;
  volume: number;
}

/** Son n hafta (pazartesi başlangıçlı) antrenman sayısı + hacim */
export function weeklyWorkoutSeries(sessions: WorkoutSession[], weeks = 8, today = todayIso()): BucketPoint[] {
  const starts: string[] = [];
  const thisWeek = weekStart(today);
  for (let i = weeks - 1; i >= 0; i--) starts.push(addDays(thisWeek, -7 * i));
  return starts.map((start) => {
    const end = addDays(start, 6);
    const inWeek = sessions.filter((s) => s.date >= start && s.date <= end);
    return {
      key: start,
      label: shortDateLabel(start),
      workouts: inWeek.length,
      volume: Math.round(inWeek.reduce((sum, s) => sum + sessionVolume(s), 0)),
    };
  });
}

const TR_MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

export function monthlyWorkoutSeries(sessions: WorkoutSession[], months = 6, today = todayIso()): BucketPoint[] {
  const t = parseIso(today);
  const keys: string[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(t.getFullYear(), t.getMonth() - i, 1, 12);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }
  return keys.map((k) => {
    const inMonth = sessions.filter((s) => monthKey(s.date) === k);
    return {
      key: k,
      label: TR_MONTHS[parseInt(k.slice(5), 10) - 1],
      workouts: inMonth.length,
      volume: Math.round(inMonth.reduce((sum, s) => sum + sessionVolume(s), 0)),
    };
  });
}

export interface PersonalRecord {
  name: string;
  muscle: string;
  maxWeight: number;
  maxWeightDate: string;
  bestSetVolume: number; // tek setteki en yüksek ağırlık × tekrar
  bestEst1RM: number; // Epley tahmini (kesin ölçüm değildir)
  timesPerformed: number;
}

export function estimate1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

export function personalRecords(sessions: WorkoutSession[]): PersonalRecord[] {
  const map = new Map<string, PersonalRecord>();
  for (const s of sessions) {
    for (const e of s.exercises) {
      const valid = e.sets.filter((x) => x.reps > 0);
      if (valid.length === 0) continue;
      const cur =
        map.get(e.name) ??
        { name: e.name, muscle: e.muscle, maxWeight: 0, maxWeightDate: s.date, bestSetVolume: 0, bestEst1RM: 0, timesPerformed: 0 };
      cur.timesPerformed += 1;
      for (const st of valid) {
        if (st.weight > cur.maxWeight || (st.weight === cur.maxWeight && s.date > cur.maxWeightDate)) {
          cur.maxWeight = st.weight;
          cur.maxWeightDate = s.date;
        }
        cur.bestSetVolume = Math.max(cur.bestSetVolume, setVolume(st));
        cur.bestEst1RM = Math.max(cur.bestEst1RM, estimate1RM(st.weight, st.reps));
      }
      map.set(e.name, cur);
    }
  }
  return Array.from(map.values()).sort((a, b) => b.bestEst1RM - a.bestEst1RM);
}

export interface ExercisePoint {
  date: string;
  maxWeight: number;
  est1RM: number;
  volume: number;
}

export function exerciseProgress(sessions: WorkoutSession[], name: string): ExercisePoint[] {
  const pts: ExercisePoint[] = [];
  for (const s of [...sessions].sort((a, b) => a.date.localeCompare(b.date))) {
    for (const e of s.exercises) {
      if (e.name !== name) continue;
      const valid = e.sets.filter((x) => x.reps > 0);
      if (!valid.length) continue;
      pts.push({
        date: s.date,
        maxWeight: Math.max(...valid.map((x) => x.weight)),
        est1RM: Math.max(...valid.map((x) => estimate1RM(x.weight, x.reps))),
        volume: Math.round(exerciseVolume(e)),
      });
    }
  }
  return pts;
}

export interface PeriodSummary {
  days: number;
  workouts: number;
  totalVolume: number;
  avgCalories: number; // kayıt girilen günlerin ortalaması
  avgProtein: number;
  nutritionDays: number;
  avgSleep: number;
  sleepDays: number;
  waterLiters: number;
  avgWaterMl: number;
  startWeight: number | null;
  endWeight: number | null;
}

export function periodSummary(data: AppData, days: number, today = todayIso()): PeriodSummary {
  const dates = new Set(lastNDates(days, today));
  const sess = data.sessions.filter((s) => dates.has(s.date));
  const nut = data.nutrition.filter((n) => dates.has(n.date));
  const logs = data.dailyLogs.filter((l) => dates.has(l.date));
  const nDays = new Set(nut.map((n) => n.date)).size;
  const sleepLogs = logs.filter((l) => l.sleepHours > 0);
  const waterLogs = logs.filter((l) => l.waterMl > 0);
  const weights = logs.filter((l): l is DailyLog & { bodyWeightKg: number } => l.bodyWeightKg !== null).sort((a, b) => a.date.localeCompare(b.date));
  const t = sumNutrition(nut);
  return {
    days,
    workouts: sess.length,
    totalVolume: Math.round(sess.reduce((s, x) => s + sessionVolume(x), 0)),
    avgCalories: nDays ? Math.round(t.calories / nDays) : 0,
    avgProtein: nDays ? Math.round(t.proteinG / nDays) : 0,
    nutritionDays: nDays,
    avgSleep: sleepLogs.length ? Math.round((sleepLogs.reduce((s, l) => s + l.sleepHours, 0) / sleepLogs.length) * 10) / 10 : 0,
    sleepDays: sleepLogs.length,
    waterLiters: Math.round(waterLogs.reduce((s, l) => s + l.waterMl, 0) / 100) / 10,
    avgWaterMl: waterLogs.length ? Math.round(waterLogs.reduce((s, l) => s + l.waterMl, 0) / waterLogs.length) : 0,
    startWeight: weights.length ? weights[0].bodyWeightKg : null,
    endWeight: weights.length ? weights[weights.length - 1].bodyWeightKg : null,
  };
}

/** Bugün (dahil) geriye doğru ardışık antrenman yapılan gün sayısı. Bugün antrenman yoksa dünden sayar. */
export function workoutStreak(sessions: WorkoutSession[], today = todayIso()): number {
  const days = new Set(sessions.map((s) => s.date));
  let cursor = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(cursor)) {
    n++;
    cursor = addDays(cursor, -1);
  }
  return n;
}

export function weekWorkoutCount(sessions: WorkoutSession[], today = todayIso()): number {
  const start = weekStart(today);
  return sessions.filter((s) => s.date >= start && s.date <= today).length;
}
