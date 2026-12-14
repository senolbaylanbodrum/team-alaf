"use client";

import React from "react";
import { AlertTriangle, Bot, CloudOff, Dumbbell, Home, Pause, Play, RefreshCw, User, Users, Utensils, X } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { Avatar } from "@/components/ui";
import type { NavSection } from "@/lib/types";
import { AiView } from "@/components/views/AiView";
import { HomeView } from "@/components/views/HomeView";
import { NutritionView } from "@/components/views/NutritionView";
import { ProfileView } from "@/components/views/ProfileView";
import { SocialView } from "@/components/views/SocialView";
import { WorkoutView } from "@/components/views/WorkoutView";

const NAV: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "home", label: "Ana Sayfa", icon: Home },
  { id: "workout", label: "Antrenman", icon: Dumbbell },
  { id: "nutrition", label: "Beslenme", icon: Utensils },
  { id: "ai", label: "AI Asistan", icon: Bot },
  { id: "social", label: "Sosyal", icon: Users },
  { id: "profile", label: "Profil", icon: User },
];

function SyncBadge() {
  const { sync, retrySync } = useApp();
  if (!sync.online) {
    return <span className="inline-flex items-center gap-1.5 text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-full px-2.5 py-1"><CloudOff className="w-3 h-3" /> Çevrimdışı{sync.pending ? ` · ${sync.pending} bekliyor` : ""}</span>;
  }
  if (sync.failed > 0) {
    return <button type="button" onClick={retrySync} className="inline-flex items-center gap-1.5 text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-full px-2.5 py-1"><AlertTriangle className="w-3 h-3" /> {sync.failed} kayıt eşitlenemedi · Profil’e bak</button>;
  }
  if (sync.syncing || sync.pending > 0) {
    return <span className="inline-flex items-center gap-1.5 text-[11px] text-mute bg-surface border border-line rounded-full px-2.5 py-1"><RefreshCw className="w-3 h-3 animate-spin" /> Eşitleniyor{sync.pending ? ` (${sync.pending})` : ""}</span>;
  }
  return <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-300/90"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Eşitlendi</span>;
}

function MiniTimer() {
  const { timer, toggleTimer, resetTimer, section, navigate } = useApp();
  const active = timer.running || (timer.seconds < timer.total && timer.seconds > 0);
  if (!active) return null;
  const m = Math.floor(timer.seconds / 60), s = String(timer.seconds % 60).padStart(2, "0");
  return (
    <div className="fixed z-40 right-3 bottom-24 lg:bottom-6 lg:right-6 glass-gold rounded-2xl pl-4 pr-2 py-2 flex items-center gap-2 shadow-xl">
      <button type="button" className="text-left" onClick={() => section !== "workout" && navigate("workout")} aria-label="Dinlenme sayacı">
        <span className="block text-[10px] text-mute leading-none">Dinlenme</span>
        <span className="block text-lg font-extrabold text-gold-400 leading-tight">{m}:{s}</span>
      </button>
      <button type="button" className="p-2 text-ink" onClick={toggleTimer} aria-label={timer.running ? "Duraklat" : "Devam"}>{timer.running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}</button>
      <button type="button" className="p-2 text-mute" onClick={() => resetTimer()} aria-label="Sayacı kapat"><X className="w-4 h-4" /></button>
    </div>
  );
}

export function AppShell() {
  const { section, navigate, data, incomingRequests, toasts, dismissToast } = useApp();
  const view =
    section === "home" ? <HomeView />
    : section === "workout" ? <WorkoutView />
    : section === "nutrition" ? <NutritionView />
    : section === "ai" ? <AiView />
    : section === "social" ? <SocialView />
    : <ProfileView />;

  return (
    <div className="min-h-screen bg-base text-ink flex">
      {/* masaüstü kenar çubuğu */}
      <aside className="hidden lg:flex w-72 shrink-0 flex-col border-r border-line bg-panel/80 p-5 sticky top-0 h-screen">
        <div className="flex items-center gap-3 mb-8 px-1">
          <div className="w-10 h-10 rounded-xl btn-gold flex items-center justify-center font-black" aria-hidden>A</div>
          <div><p className="text-sm font-extrabold tracking-wide">TEAM <span className="text-gold-400">ALAF</span></p><p className="text-[10px] text-dim">Spor · Beslenme · AI</p></div>
        </div>
        <nav className="space-y-1 flex-1" aria-label="Ana menü">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => navigate(id)} aria-current={section === id ? "page" : undefined}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition ${section === id ? "glass-gold text-gold-400 font-bold" : "text-mute hover:text-ink hover:bg-surface"}`}>
              <Icon className="w-4 h-4" /> {label}
              {id === "social" && incomingRequests > 0 && <span className="ml-auto text-[10px] font-bold bg-gold-500 text-black rounded-full px-1.5">{incomingRequests}</span>}
            </button>
          ))}
        </nav>
        <button type="button" onClick={() => navigate("profile")} className="flex items-center gap-3 p-3 rounded-2xl glass text-left">
          <Avatar url={data.profile.avatarUrl} name={data.profile.fullName || data.profile.username} size={36} />
          <span className="min-w-0"><span className="block text-xs font-semibold truncate">{data.profile.fullName || data.profile.username}</span><span className="block text-[10px] text-dim truncate">@{data.profile.username}</span></span>
        </button>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-base/85 backdrop-blur border-b border-line safe-top">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-12 flex items-center justify-between">
            <span className="lg:hidden text-sm font-extrabold tracking-wide">TEAM <span className="text-gold-400">ALAF</span></span>
            <span className="hidden lg:block" />
            <SyncBadge />
          </div>
        </header>
        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 pb-28 lg:pb-10">{view}</main>
      </div>

      <MiniTimer />

      {/* mobil alt gezinme */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-panel/95 backdrop-blur border-t border-line safe-bottom" aria-label="Ana menü">
        <ul className="grid grid-cols-6 max-w-lg mx-auto">
          {NAV.map(({ id, label, icon: Icon }) => (
            <li key={id}>
              <button type="button" onClick={() => navigate(id)} aria-current={section === id ? "page" : undefined}
                className={`relative w-full flex flex-col items-center gap-0.5 py-2 text-[10px] ${section === id ? "text-gold-400 font-bold" : "text-dim"}`}>
                <Icon className="w-5 h-5" />{label.split(" ")[0]}
                {id === "social" && incomingRequests > 0 && <span className="absolute top-1 right-3 w-2 h-2 rounded-full bg-gold-500" />}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* bildirimler */}
      <div className="fixed z-[90] left-0 right-0 top-14 flex flex-col items-center gap-2 px-4 pointer-events-none" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} role={t.kind === "error" ? "alert" : "status"} className={`pointer-events-auto max-w-md w-full rounded-2xl px-4 py-3 text-xs shadow-xl border fade-in flex items-start gap-3 ${
            t.kind === "error" ? "bg-rose-950/95 border-rose-500/40 text-rose-100" : t.kind === "info" ? "bg-panel border-line text-ink" : "bg-panel border-gold-500/40 text-ink"}`}>
            <span className="flex-1 leading-relaxed">{t.msg}</span>
            <button type="button" onClick={() => dismissToast(t.id)} aria-label="Kapat" className="text-mute"><X className="w-3.5 h-3.5" /></button>
          </div>
        ))}
      </div>
    </div>
  );
}
