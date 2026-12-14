// TEAM ALAF — ortak alan tipleri (veritabanı satırlarının istemci karşılıkları)

export type NavSection = "home" | "workout" | "nutrition" | "ai" | "social" | "profile";
export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export type StatsVisibility = "private" | "friends";

export interface Profile {
  id: string;
  username: string;
  fullName: string;
  avatarUrl: string;
  bio: string;
}

export interface Settings {
  goalCalories: number;
  goalProtein: number;
  goalCarbs: number;
  goalFat: number;
  goalWaterMl: number;
  goalSleepHours: number;
  goalWorkoutsWeekly: number;
  heightCm: number | null;
  weightKg: number | null;
  targetWeightKg: number | null;
  age: number | null;
  statsVisibility: StatsVisibility;
  groupRankingsOptIn: boolean;
  shareNutritionSummary: boolean;
}

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD (yerel gün)
  waterMl: number;
  sleepHours: number;
  steps: number;
  bodyWeightKg: number | null;
  moodNote: string;
  todos: TodoItem[];
}

export interface ProgramExercise {
  exerciseId: string;
  name: string;
  muscle: string;
  sets: number;
  reps: number;
  restSeconds: number;
}

export interface WorkoutProgram {
  id: string;
  title: string;
  focusArea: string;
  exercises: ProgramExercise[];
  createdAt: string;
}

export interface WorkoutSet {
  weight: number;
  reps: number;
  done: boolean;
}

export interface WorkoutExercise {
  exerciseId: string;
  name: string;
  muscle: string;
  restSeconds: number;
  sets: WorkoutSet[];
}

export interface WorkoutSession {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  exercises: WorkoutExercise[];
  totalVolume: number; // sunucu hesaplar; çevrimdışıyken istemci tahmini
  completedSets: number;
  notes: string;
  createdAt: string;
}

export interface NutritionEntry {
  id: string;
  date: string;
  mealType: MealType;
  rawText: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  isEstimated: boolean;
  createdAt: string;
}

/** Buluttan çekilip cihazda önbelleğe alınan, kullanıcıya ait tüm veri */
export interface AppData {
  profile: Profile;
  settings: Settings;
  dailyLogs: DailyLog[];
  programs: WorkoutProgram[];
  sessions: WorkoutSession[];
  nutrition: NutritionEntry[];
}

// ---------------------------------------------------------------- çevrimdışı kuyruk
export type SyncTable =
  | "user_settings"
  | "daily_logs"
  | "workout_sessions"
  | "workout_programs"
  | "nutrition_logs";

export interface OutboxItem {
  id: string;
  userId: string;
  createdAt: string;
  table: SyncTable;
  op: "upsert" | "delete";
  /** upsert için tam satır; delete için yalnızca anahtar alanları */
  row: Record<string, unknown>;
  /** Aynı kaydın eski bekleyen işlemlerini birleştirmek için: tablo + birincil anahtar */
  key: string;
  attempts: number;
  failed?: boolean;
  lastError?: string;
}

export interface SyncStatus {
  online: boolean;
  syncing: boolean;
  pending: number;
  failed: number;
  lastError: string | null;
  lastSyncedAt: string | null;
}

// ---------------------------------------------------------------- sosyal (çevrimiçi)
export type FriendRelation = "self" | "friend" | "pending_out" | "pending_in" | "none" | "blocked";

export interface FoundUser {
  id: string;
  username: string;
  fullName: string;
  avatarUrl: string;
  relation: FriendRelation;
}

export interface PersonLite {
  id: string;
  username: string;
  fullName: string;
  avatarUrl: string;
}

export interface FriendRequestRow {
  id: string;
  direction: "incoming" | "outgoing";
  createdAt: string;
  person: PersonLite;
}

export interface FriendOverview {
  friendshipId: string;
  person: PersonLite & { bio: string };
  statsVisible: boolean;
  weekWorkouts: number | null;
  weekVolume: number | null;
  monthWorkouts: number | null;
  totalWorkouts: number | null;
  nutritionVisible: boolean;
  todayCalories: number | null;
  todayProtein: number | null;
}

export interface GroupInfo {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  isPublic: boolean;
  inviteCode: string;
  memberCount: number;
  isOwner: boolean;
}

export interface DiscoverGroup {
  id: string;
  name: string;
  description: string;
  memberCount: number;
}

export interface LeaderboardRow {
  person: PersonLite;
  isMe: boolean;
  ranked: boolean;
  weekWorkouts: number | null;
  weekVolume: number | null;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  recipientId: string | null;
  groupId: string | null;
  body: string;
  createdAt: string;
}

export type ChatRoom =
  | { kind: "dm"; peerId: string; title: string }
  | { kind: "group"; groupId: string; title: string };
