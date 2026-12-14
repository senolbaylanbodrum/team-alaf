"use client";

import React, { useEffect, useState } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { AppProvider } from "@/components/AppProvider";
import { AppShell } from "@/components/AppShell";
import { AuthScreen } from "@/components/auth/AuthScreen";
import { SetupScreen } from "@/components/auth/SetupScreen";

function readTheme(): "dark" | "light" {
  try { return localStorage.getItem("alaf-theme") === "light" ? "light" : "dark"; } catch { return "dark"; }
}

export function TeamAlafApp() {
  const [supabase, setSupabase] = useState<SupabaseClient | null>(null);
  const [session, setSession] = useState<Session | null | undefined>(undefined); // undefined = yükleniyor
  const [authError, setAuthError] = useState<string | null>(null);
  const configured = isSupabaseConfigured();

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    setSupabase(sb);
    const params = new URLSearchParams(window.location.search);
    const err = params.get("auth_error");
    if (err) { setAuthError(err); window.history.replaceState({}, "", window.location.pathname); }
    // getSession çevrimdışıyken de yerel oturumu döndürür (token yenilemesi çevrimiçi olunca yapılır)
    sb.auth.getSession().then(({ data }) => setSession(data.session)).catch(() => setSession(null));
    const { data: sub } = sb.auth.onAuthStateChange((_evt, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (!configured) return <SetupScreen />;
  if (!supabase || session === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base">
        <span className="w-5 h-5 rounded-full border-2 border-gold-500 border-t-transparent animate-spin" aria-label="Yükleniyor" />
      </div>
    );
  }
  if (!session) return <AuthScreen supabase={supabase} initialError={authError} />;

  return (
    <AppProvider key={session.user.id} supabase={supabase} user={{ id: session.user.id, email: session.user.email ?? "" }} initialTheme={readTheme()}>
      <AppShell />
    </AppProvider>
  );
}
