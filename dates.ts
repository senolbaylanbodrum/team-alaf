// Yerel (cihazın saat dilimine göre) tarih yardımcıları.
// NOT: toISOString() UTC verir; Türkiye'de gece 00:00-03:00 arası "dün"ü gösterirdi. Bu yüzden yerel hesaplanır.

export function localIso(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function todayIso(): string {
  return localIso(new Date());
}

/** YYYY-MM-DD → yerel öğle saatli Date (DST sınırlarında güvenli) */
export function parseIso(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(iso: string, delta: number): string {
  const d = parseIso(iso);
  d.setDate(d.getDate() + delta);
  return localIso(d);
}

/** Bugün dahil son n gün, eskiden yeniye */
export function lastNDates(n: number, endIso: string = todayIso()): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(addDays(endIso, -i));
  return out;
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

/** Pazartesi başlangıçlı hafta anahtarı (haftanın pazartesi günü YYYY-MM-DD) */
export function weekStart(iso: string): string {
  const d = parseIso(iso);
  const dow = (d.getDay() + 6) % 7; // pazartesi=0
  d.setDate(d.getDate() - dow);
  return localIso(d);
}

const TR_DAYS = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
export function shortDayLabel(iso: string): string {
  return TR_DAYS[parseIso(iso).getDay()];
}

export function shortDateLabel(iso: string): string {
  const d = parseIso(iso);
  return `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function longDateLabel(iso: string): string {
  return parseIso(iso).toLocaleDateString("tr-TR", { weekday: "long", day: "numeric", month: "long" });
}

export function formatClock(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

export function formatDateTime(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  // Eski tarayıcılar için RFC4122 v4
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}
