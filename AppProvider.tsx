"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { todayIso, uuid } from "@/lib/dates";
import { applyOutbox, pullAll } from "@/lib/db/pull";
import { dailyToRow, nutritionToRow, programToRow, sessionToRow, settingsToRow } from "@/lib/db/mappers";
import {
  loadCache, outboxDelete, outboxList, outboxPut, saveCache, wipeUser,
} from "@/lib/offline/idb";
import { coalesce, flushOutbox, makeSupabaseExecutor, pkOf } from "@/lib/offline/sync";
import type {
  AppData, DailyLog, NavSection, NutritionEntry, OutboxItem, Profile, Settings, SyncStatus,
  SyncTable, WorkoutProgram, WorkoutSession,
} from "@/lib/types";

export type ToastKind = "success" | "error" | "info";
interface ToastItem { id: number; msg: string; kind: ToastKind }

export interface AiSeed { id: number; mode?: string; text?: string }

export interface TimerState { seconds: number; total: number; running: boolean }

export interface AppContextValue {
  supabase: SupabaseClient;
  user: { id: string; email: string };
  data: AppData;
  online: boolean;
  sync: SyncStatus;
  failedItems: OutboxItem[];
  toast: (msg: string, kind?: ToastKind) => void;
  toasts: ToastItem[];
  dismissToast: (id: number) => void;

  section: NavSection;
  navigate: (s: NavSection) => void;
  aiSeed: AiSeed | null;
  openAi: (seed: { mode?: string; text?: string }) => void;
  incomingRequests: number;
  refreshSocialBadge: () => void;

  getDaily: (date: string) => DailyLog;
  saveDaily: (date: string, mutator: (prev: DailyLog) => DailyLog) => void;
  saveSettings: (patch: Partial<Settings>) => void;
  saveSession: (s: WorkoutSession) => void;
  deleteSession: (id: string) => void;
  saveProgram: (p: WorkoutProgram) => void;
  deleteProgram: (id: string) => void;
  saveNutrition: (n: NutritionEntry) => void;
  deleteNutrition: (id: string) => void;
  updateProfile: (patch: Partial<Pick<Profile, "fullName" | "username" | "bio" | "avatarUrl">>) => Promise<{ error?: string }>;

  retrySync: () => void;
  discardFailed: () => void;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<{ error?: string }>;

  theme: "dark" | "light";
  setTheme: (t: "dark" | "light") => void;

  timer: TimerState;
  startTimer: (seconds: number) => void;
  toggleTimer: () => void;
  resetTimer: (seconds?: number) => void;
}

const Ctx = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useApp yalnızca AppProvider içinde kullanılabilir");
  return v;
}

function emptyLog(date: string): DailyLog {
  return { date, waterMl: 0, sleepHours: 0, steps: 0, bodyWeightKg: null, moodNote: "", todos: [] };
}

function beep() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.value = 0.15;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => { osc.stop(); void ctx.close(); }, 350);
  } catch { /* ses desteklenmiyor */ }
  try { navigator.vibrate?.([200, 100, 200]); } catch { /* yoksay */ }
}

export function AppProvider({
  supabase, user, initialTheme, children,
}: {
  supabase: SupabaseClient;
  user: { id: string; email: string };
  initialTheme: "dark" | "light";
  children: React.ReactNode;
}) {
  const uid = user.id;
  const [data, setData] = useState<AppData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [outbox, setOutbox] = useState<OutboxItem[]>([]);
  const [lastError, setLastError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [section, setSection] = useState<NavSection>("home");
  const [aiSeed, setAiSeed] = useState<AiSeed | null>(null);
  const [incomingRequests, setIncomingRequests] = useState(0);
  const [theme, setThemeState] = useState<"dark" | "light">(initialTheme);
  const [timer, setTimer] = useState<TimerState>({ seconds: 90, total: 90, running: false });

  const dataRef = useRef<AppData | null>(null);
  const outboxRef = useRef<OutboxItem[]>([]);
  const flushingRef = useRef(false);
  const flushTimer = useRef<number | null>(null);
  const lastPullRef = useRef(0);
  const toastSeq = useRef(0);
  const failedToastShown = useRef(false);

  // ------------------------------------------------------------ bildirimler
  const toast = useCallback((msg: string, kind: ToastKind = "success") => {
    const id = ++toastSeq.current;
    setToasts((t) => [...t.slice(-3), { id, msg, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 6000 : 3500);
  }, []);
  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  // ------------------------------------------------------------ ağ durumu
  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  // ------------------------------------------------------------ senkronizasyon
  const setOutboxBoth = useCallback((items: OutboxItem[]) => {
    outboxRef.current = items;
    setOutbox(items);
  }, []);

  const flush = useCallback(async () => {
    if (flushingRef.current || !navigator.onLine) return;
    const pending = outboxRef.current.filter((i) => !i.failed);
    if (pending.length === 0) return;
    flushingRef.current = true;
    setSyncing(true);
    try {
      const exec = makeSupabaseExecutor(supabase as unknown as Parameters<typeof makeSupabaseExecutor>[0]);
      let result = await flushOutbox([...pending], exec, {
        onSynced: async (it) => { await outboxDelete(it.id); setOutboxBoth(outboxRef.current.filter((x) => x.id !== it.id)); },
        onFailed: async (it) => { await outboxPut(it); setOutboxBoth(outboxRef.current.map((x) => (x.id === it.id ? it : x))); },
      });
      if (result.stoppedBy === "auth") {
        // Erişim anahtarı süresi dolmuş olabilir: bir kez yenile, tekrar dene
        const { error } = await supabase.auth.refreshSession();
        if (!error) {
          const again = outboxRef.current.filter((i) => !i.failed);
          result = await flushOutbox([...again], exec, {
            onSynced: async (it) => { await outboxDelete(it.id); setOutboxBoth(outboxRef.current.filter((x) => x.id !== it.id)); },
            onFailed: async (it) => { await outboxPut(it); setOutboxBoth(outboxRef.current.map((x) => (x.id === it.id ? it : x))); },
          });
        }
      }
      if (result.synced > 0) setLastSyncedAt(new Date().toISOString());
      if (result.stoppedBy === "network") setLastError("Bağlantı kurulamadı; kayıtlar cihazda bekliyor.");
      else if (result.stoppedBy === "auth") setLastError("Oturum doğrulanamadı; lütfen yeniden giriş yapın.");
      else if (result.failed > 0) {
        setLastError(result.lastError);
        if (!failedToastShown.current) {
          failedToastShown.current = true;
          toast(`${result.failed} kayıt buluta yazılamadı: ${result.lastError ?? "bilinmeyen hata"}`, "error");
        }
      } else setLastError(null);
    } finally {
      flushingRef.current = false;
      setSyncing(false);
    }
  }, [supabase, setOutboxBoth, toast]);

  const scheduleFlush = useCallback(() => {
    if (flushTimer.current) window.clearTimeout(flushTimer.current);
    flushTimer.current = window.setTimeout(() => { void flush(); }, 350);
  }, [flush]);

  const enqueue = useCallback(async (table: SyncTable, op: "upsert" | "delete", row: Record<string, unknown>) => {
    const item: OutboxItem = {
      id: uuid(), userId: uid, createdAt: new Date().toISOString(), table, op, row,
      key: pkOf(table, row), attempts: 0,
    };
    const { drop, add } = coalesce(outboxRef.current, item);
    for (const id of drop) await outboxDelete(id);
    await outboxPut(add);
    setOutboxBoth([...outboxRef.current.filter((x) => !drop.includes(x.id)), add]);
  }, [uid, setOutboxBoth]);

  const commit = useCallback((updater: (d: AppData) => AppData, ops: Array<[SyncTable, "upsert" | "delete", Record<string, unknown>]>) => {
    const cur = dataRef.current;
    if (!cur) return;
    const next = updater(cur);
    dataRef.current = next;
    setData(next);
    void saveCache(uid, next);
    void (async () => {
      for (const [t, op, row] of ops) await enqueue(t, op, row);
      scheduleFlush();
    })();
  }, [uid, enqueue, scheduleFlush]);

  // ------------------------------------------------------------ ilk yükleme + yenileme
  const pullFromCloud = useCallback(async (silent: boolean) => {
    if (!navigator.onLine) return false;
    try {
      const fresh = await pullAll(supabase, uid);
      const merged = applyOutbox(fresh, outboxRef.current);
      dataRef.current = merged;
      setData(merged);
      setLoadError(null);
      lastPullRef.current = Date.now();
      void saveCache(uid, merged);
      return true;
    } catch (e) {
      if (!silent && !dataRef.current) {
        setLoadError(e instanceof Error && e.message === "PROFILE_MISSING"
          ? "Profil kaydınız bulunamadı. Lütfen çıkış yapıp tekrar giriş yapın."
          : "Veriler buluttan yüklenemedi. İnternet bağlantınızı kontrol edin.");
      }
      return false;
    }
  }, [supabase, uid]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [cache, items] = await Promise.all([loadCache(uid), outboxList(uid)]);
      if (cancelled) return;
      setOutboxBoth(items);
      if (cache) {
        dataRef.current = cache.data;
        setData(cache.data);
      }
      const ok = await pullFromCloud(false);
      if (cancelled) return;
      if (!ok && !cache) setLoadError((e) => e ?? "Çevrimdışısınız ve bu cihazda kayıtlı veri yok. İnternete bağlanıp tekrar deneyin.");
      void flush();
    })();
    return () => { cancelled = true; };
  }, [uid, pullFromCloud, flush, setOutboxBoth]);

  // Çevrimiçi olunca kuyruğu gönder; sekmeye dönünce (kuyruk boşsa) güncel veriyi çek
  useEffect(() => {
    if (online) void flush();
  }, [online, flush]);

  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      if (outboxRef.current.some((i) => !i.failed)) { void flush(); return; }
      if (Date.now() - lastPullRef.current > 30_000) void pullFromCloud(true);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [flush, pullFromCloud]);

  // ------------------------------------------------------------ sosyal rozet (bekleyen arkadaşlık istekleri)
  const refreshSocialBadge = useCallback(async () => {
    if (!navigator.onLine) return;
    const { count, error } = await supabase
      .from("friendships").select("id", { count: "exact", head: true })
      .eq("addressee_id", uid).eq("status", "pending");
    if (!error) setIncomingRequests(count ?? 0);
  }, [supabase, uid]);

  useEffect(() => {
    void refreshSocialBadge();
    const t = window.setInterval(() => { void refreshSocialBadge(); }, 60_000);
    const ch = supabase
      .channel(`friendships-badge-${uid}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "friendships" }, () => { void refreshSocialBadge(); })
      .subscribe();
    return () => { window.clearInterval(t); void supabase.removeChannel(ch); };
  }, [supabase, uid, refreshSocialBadge]);

  // ------------------------------------------------------------ tema
  const setTheme = useCallback((t: "dark" | "light") => {
    setThemeState(t);
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem("alaf-theme", t); } catch { /* özel mod */ }
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "light" ? "#f4f4f6" : "#09090b");
  }, []);

  // ------------------------------------------------------------ dinlenme sayacı
  useEffect(() => {
    if (!timer.running) return;
    if (timer.seconds <= 0) {
      setTimer((t) => ({ ...t, running: false }));
      beep();
      toast("Dinlenme süresi doldu. Yeni sete hazırsın!", "info");
      return;
    }
    const id = window.setTimeout(() => setTimer((t) => ({ ...t, seconds: Math.max(0, t.seconds - 1) })), 1000);
    return () => window.clearTimeout(id);
  }, [timer.running, timer.seconds, toast]);

  const startTimer = useCallback((seconds: number) => setTimer({ seconds, total: seconds, running: seconds > 0 }), []);
  const toggleTimer = useCallback(() => setTimer((t) => (t.seconds <= 0 ? { seconds: t.total, total: t.total, running: true } : { ...t, running: !t.running })), []);
  const resetTimer = useCallback((seconds?: number) => setTimer((t) => ({ seconds: seconds ?? t.total, total: seconds ?? t.total, running: false })), []);

  // ------------------------------------------------------------ veri işlemleri (iyimser + kuyruk)
  const getDaily = useCallback((date: string): DailyLog => {
    return dataRef.current?.dailyLogs.find((l) => l.date === date) ?? emptyLog(date);
  }, []);

  const saveDaily = useCallback((date: string, mutator: (prev: DailyLog) => DailyLog) => {
    const cur = dataRef.current;
    if (!cur) return;
    const prev = cur.dailyLogs.find((l) => l.date === date) ?? emptyLog(date);
    const nextLog = mutator({ ...prev, todos: [...prev.todos] });
    commit(
      (d) => ({ ...d, dailyLogs: [...d.dailyLogs.filter((l) => l.date !== date), nextLog] }),
      [["daily_logs", "upsert", dailyToRow(uid, nextLog)]]
    );
  }, [commit, uid]);

  const saveSettings = useCallback((patch: Partial<Settings>) => {
    const cur = dataRef.current;
    if (!cur) return;
    const next = { ...cur.settings, ...patch };
    commit((d) => ({ ...d, settings: next }), [["user_settings", "upsert", settingsToRow(uid, next)]]);
  }, [commit, uid]);

  const saveSession = useCallback((s: WorkoutSession) => {
    commit(
      (d) => ({ ...d, sessions: [s, ...d.sessions.filter((x) => x.id !== s.id)].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)) }),
      [["workout_sessions", "upsert", sessionToRow(uid, s)]]
    );
  }, [commit, uid]);

  const deleteSession = useCallback((id: string) => {
    commit((d) => ({ ...d, sessions: d.sessions.filter((x) => x.id !== id) }), [["workout_sessions", "delete", { id, user_id: uid }]]);
  }, [commit, uid]);

  const saveProgram = useCallback((p: WorkoutProgram) => {
    commit((d) => ({ ...d, programs: [p, ...d.programs.filter((x) => x.id !== p.id)] }), [["workout_programs", "upsert", programToRow(uid, p)]]);
  }, [commit, uid]);

  const deleteProgram = useCallback((id: string) => {
    commit((d) => ({ ...d, programs: d.programs.filter((x) => x.id !== id) }), [["workout_programs", "delete", { id, user_id: uid }]]);
  }, [commit, uid]);

  const saveNutrition = useCallback((n: NutritionEntry) => {
    commit(
      (d) => ({ ...d, nutrition: [n, ...d.nutrition.filter((x) => x.id !== n.id)] }),
      [["nutrition_logs", "upsert", nutritionToRow(uid, n)]]
    );
  }, [commit, uid]);

  const deleteNutrition = useCallback((id: string) => {
    commit((d) => ({ ...d, nutrition: d.nutrition.filter((x) => x.id !== id) }), [["nutrition_logs", "delete", { id, user_id: uid }]]);
  }, [commit, uid]);

  const updateProfile = useCallback(async (patch: Partial<Pick<Profile, "fullName" | "username" | "bio" | "avatarUrl">>) => {
    const cur = dataRef.current;
    if (!cur) return { error: "Veri yüklenmedi" };
    if (!navigator.onLine) return { error: "Profil değişikliği için internet bağlantısı gerekir." };
    const row: Record<string, unknown> = {};
    if (patch.fullName !== undefined) row.full_name = patch.fullName;
    if (patch.username !== undefined) row.username = patch.username;
    if (patch.bio !== undefined) row.bio = patch.bio;
    if (patch.avatarUrl !== undefined) row.avatar_url = patch.avatarUrl;
    const { error } = await supabase.from("profiles").update(row).eq("id", uid);
    if (error) {
      if (error.code === "23505") return { error: "Bu kullanıcı adı zaten alınmış." };
      if (error.code === "23514") return { error: "Geçersiz değer (kullanıcı adı 3-20 karakter: a-z, 0-9, _)." };
      return { error: error.message };
    }
    const next = { ...cur, profile: { ...cur.profile, ...patch } };
    dataRef.current = next;
    setData(next);
    void saveCache(uid, next);
    return {};
  }, [supabase, uid]);

  // ------------------------------------------------------------ senkron yönetimi / oturum
  const retrySync = useCallback(() => {
    const reset = outboxRef.current.map((i) => (i.failed ? { ...i, failed: false, lastError: undefined } : i));
    failedToastShown.current = false;
    setOutboxBoth(reset);
    void Promise.all(reset.map((i) => outboxPut(i))).then(() => flush());
  }, [flush, setOutboxBoth]);

  const discardFailed = useCallback(() => {
    const failed = outboxRef.current.filter((i) => i.failed);
    void Promise.all(failed.map((i) => outboxDelete(i.id))).then(() => {
      setOutboxBoth(outboxRef.current.filter((i) => !i.failed));
      failedToastShown.current = false;
      void pullFromCloud(true); // yerel iyimser değişikliği bulut gerçeğiyle değiştir
    });
  }, [setOutboxBoth, pullFromCloud]);

  const signOut = useCallback(async () => {
    await flush();
    await wipeUser(uid);
    await supabase.auth.signOut();
  }, [flush, supabase, uid]);

  const deleteAccount = useCallback(async () => {
    try {
      const res = await fetch("/api/account/delete", { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) return { error: (body as { error?: string }).error ?? "Hesap silinemedi." };
      await wipeUser(uid);
      await supabase.auth.signOut({ scope: "local" });
      return {};
    } catch {
      return { error: "Sunucuya ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin." };
    }
  }, [supabase, uid]);

  const openAi = useCallback((seed: { mode?: string; text?: string }) => {
    setAiSeed({ id: Date.now(), ...seed });
    setSection("ai");
  }, []);

  const failedItems = useMemo(() => outbox.filter((i) => i.failed), [outbox]);
  const sync: SyncStatus = useMemo(() => ({
    online, syncing,
    pending: outbox.filter((i) => !i.failed).length,
    failed: failedItems.length,
    lastError, lastSyncedAt,
  }), [online, syncing, outbox, failedItems, lastError, lastSyncedAt]);

  // ------------------------------------------------------------ yükleme / hata ekranları
  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-base">
        <div className="text-center max-w-sm">
          {loadError ? (
            <>
              <p className="text-sm text-ink mb-4">{loadError}</p>
              <div className="flex gap-2 justify-center">
                <button className="btn-gold rounded-xl px-4 py-2.5 text-xs" onClick={() => { setLoadError(null); void pullFromCloud(false); }}>Tekrar dene</button>
                <button className="glass rounded-xl px-4 py-2.5 text-xs text-ink" onClick={() => { void supabase.auth.signOut(); }}>Çıkış yap</button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-3 text-sm text-mute justify-center">
              <span className="w-4 h-4 rounded-full border-2 border-gold-500 border-t-transparent animate-spin" />
              <span>Verilerin yükleniyor…</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  const value: AppContextValue = {
    supabase, user, data, online, sync, failedItems, toast, toasts, dismissToast,
    section, navigate: setSection, aiSeed, openAi, incomingRequests, refreshSocialBadge,
    getDaily, saveDaily, saveSettings, saveSession, deleteSession, saveProgram, deleteProgram,
    saveNutrition, deleteNutrition, updateProfile, retrySync, discardFailed, signOut, deleteAccount,
    theme, setTheme, timer, startTimer, toggleTimer, resetTimer,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export { todayIso };
