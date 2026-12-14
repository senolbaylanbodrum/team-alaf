// TEAM ALAF — sosyal sistem veri katmanı.
// Hepsi ÇEVRİMİÇİDİR: çevrimdışı kuyruğa yazılmaz; yetki kontrolü veritabanında (RLS + SECURITY DEFINER RPC) yapılır.
import type { SupabaseClient } from "@supabase/supabase-js";
import { todayIso, uuid } from "@/lib/dates";
import type {
  ChatMessage, ChatRoom, DiscoverGroup, FoundUser, FriendOverview, FriendRelation,
  FriendRequestRow, GroupInfo, LeaderboardRow, PersonLite,
} from "@/lib/types";

type Row = Record<string, unknown>;

const s = (v: unknown, d = ""): string => (typeof v === "string" ? v : d);
const n = (v: unknown, d = 0): number => {
  const x = typeof v === "number" ? v : typeof v === "string" ? parseFloat(v) : NaN;
  return Number.isFinite(x) ? x : d;
};
const nOrNull = (v: unknown): number | null => (v === null || v === undefined ? null : n(v, 0));

/** Supabase/PostgREST/ağ hatasını kullanıcıya gösterilebilir Türkçe metne çevirir */
export function socialError(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e ?? "");
  if (/failed to fetch|networkerror|load failed|network request failed/i.test(msg)) {
    return "İnternet bağlantısı kurulamadı. Sosyal özellikler çevrimiçi olmayı gerektirir.";
  }
  if (/row-level security/i.test(msg)) return "Bu işlem için yetkiniz yok.";
  if (/duplicate key/i.test(msg)) return "Bu kayıt zaten mevcut.";
  if (/check constraint/i.test(msg)) return "Girilen değer geçersiz.";
  return msg || "Bilinmeyen bir hata oluştu.";
}

function fail(error: { message: string } | null): void {
  if (error) throw new Error(socialError(error));
}

const personFromRow = (r: Row): PersonLite => ({
  id: s(r.id), username: s(r.username), fullName: s(r.full_name), avatarUrl: s(r.avatar_url),
});

/** Görebildiğin profilleri (RLS izin verdiği kadarıyla) toplu çek */
export async function loadPeople(supabase: SupabaseClient, ids: string[]): Promise<Map<string, PersonLite>> {
  const out = new Map<string, PersonLite>();
  const uniq = Array.from(new Set(ids.filter(Boolean)));
  if (uniq.length === 0) return out;
  const { data, error } = await supabase.from("profiles").select("id, username, full_name, avatar_url").in("id", uniq);
  fail(error);
  for (const r of (data ?? []) as Row[]) out.set(s(r.id), personFromRow(r));
  return out;
}

const unknownPerson = (id: string): PersonLite => ({ id, username: "kullanici", fullName: "Kullanıcı", avatarUrl: "" });

// ------------------------------------------------------------------ arkadaşlık
export async function findUser(supabase: SupabaseClient, username: string): Promise<FoundUser | null> {
  const clean = username.trim().replace(/^@/, "").toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(clean)) throw new Error("Kullanıcı adı 3-20 karakter olmalı (a-z, 0-9, _).");
  const { data, error } = await supabase.rpc("find_user", { p_username: clean });
  fail(error);
  const r = ((data ?? []) as Row[])[0];
  if (!r) return null;
  return {
    id: s(r.id), username: s(r.username), fullName: s(r.full_name), avatarUrl: s(r.avatar_url),
    relation: s(r.relation, "none") as FriendRelation,
  };
}

export async function sendFriendRequest(supabase: SupabaseClient, userId: string): Promise<"sent" | "accepted"> {
  const { data, error } = await supabase.rpc("send_friend_request", { p_user: userId });
  fail(error);
  return data === "accepted" ? "accepted" : "sent";
}

export async function respondRequest(supabase: SupabaseClient, friendshipId: string, accept: boolean): Promise<void> {
  const { error } = await supabase.rpc("respond_friend_request", { p_friendship: friendshipId, p_accept: accept });
  fail(error);
}

/** Arkadaşlığı kaldırır veya gönderilen isteği iptal eder (satır silme) */
export async function removeFriend(supabase: SupabaseClient, friendshipId: string): Promise<void> {
  const { error } = await supabase.from("friendships").delete().eq("id", friendshipId);
  fail(error);
}

export async function blockUser(supabase: SupabaseClient, userId: string): Promise<void> {
  const { error } = await supabase.rpc("block_user", { p_user: userId });
  fail(error);
}

export async function unblockUser(supabase: SupabaseClient, userId: string): Promise<void> {
  const { error } = await supabase.from("blocks").delete().eq("blocked_id", userId);
  fail(error);
}

export async function listBlocked(supabase: SupabaseClient): Promise<PersonLite[]> {
  const { data, error } = await supabase.from("blocks").select("blocked_id, created_at").order("created_at", { ascending: false });
  fail(error);
  const rows = (data ?? []) as Row[];
  const people = await loadPeople(supabase, rows.map((r) => s(r.blocked_id)));
  return rows.map((r) => people.get(s(r.blocked_id)) ?? unknownPerson(s(r.blocked_id)));
}

export async function listRequests(supabase: SupabaseClient, me: string): Promise<FriendRequestRow[]> {
  const { data, error } = await supabase
    .from("friendships").select("id, requester_id, addressee_id, created_at")
    .eq("status", "pending").order("created_at", { ascending: false });
  fail(error);
  const rows = (data ?? []) as Row[];
  const otherId = (r: Row) => (s(r.addressee_id) === me ? s(r.requester_id) : s(r.addressee_id));
  const people = await loadPeople(supabase, rows.map(otherId));
  return rows.map((r) => ({
    id: s(r.id),
    direction: s(r.addressee_id) === me ? "incoming" : "outgoing",
    createdAt: s(r.created_at),
    person: people.get(otherId(r)) ?? unknownPerson(otherId(r)),
  }));
}

export async function friendsOverview(supabase: SupabaseClient): Promise<FriendOverview[]> {
  const { data, error } = await supabase.rpc("friends_overview", { p_today: todayIso() });
  fail(error);
  return ((data ?? []) as Row[]).map((r) => ({
    friendshipId: s(r.friendship_id),
    person: { id: s(r.user_id), username: s(r.username), fullName: s(r.full_name), avatarUrl: s(r.avatar_url), bio: s(r.bio) },
    statsVisible: Boolean(r.stats_visible),
    weekWorkouts: nOrNull(r.week_workouts),
    weekVolume: nOrNull(r.week_volume),
    monthWorkouts: nOrNull(r.month_workouts),
    totalWorkouts: nOrNull(r.total_workouts),
    nutritionVisible: Boolean(r.nutrition_visible),
    todayCalories: nOrNull(r.today_calories),
    todayProtein: nOrNull(r.today_protein),
  }));
}

// ------------------------------------------------------------------ gruplar
export async function createGroup(supabase: SupabaseClient, name: string, description: string, isPublic: boolean): Promise<string> {
  const { data, error } = await supabase.rpc("create_group", { p_name: name.trim(), p_description: description.trim(), p_public: isPublic });
  fail(error);
  return s(data);
}

/** Herkese açık gruba id ile, özel gruba davet koduyla katıl */
export async function joinGroup(supabase: SupabaseClient, target: { groupId?: string; code?: string }): Promise<string> {
  const { data, error } = await supabase.rpc("join_group", {
    p_group: target.groupId ?? null,
    p_code: target.code ? target.code.trim() : null,
  });
  fail(error);
  return s(data);
}

export async function leaveGroup(supabase: SupabaseClient, groupId: string, me: string): Promise<void> {
  const { error } = await supabase.from("group_members").delete().eq("group_id", groupId).eq("user_id", me);
  fail(error);
}

export async function deleteGroup(supabase: SupabaseClient, groupId: string): Promise<void> {
  const { error } = await supabase.from("groups").delete().eq("id", groupId);
  fail(error);
}

export async function kickMember(supabase: SupabaseClient, groupId: string, userId: string): Promise<void> {
  const { data, error } = await supabase.from("group_members").delete().eq("group_id", groupId).eq("user_id", userId).select("user_id");
  fail(error);
  if (!data || data.length === 0) throw new Error("Üye çıkarılamadı (yetkiniz yok veya üye zaten ayrılmış).");
}

export async function myGroups(supabase: SupabaseClient, me: string): Promise<GroupInfo[]> {
  const { data: mem, error: e1 } = await supabase.from("group_members").select("group_id").eq("user_id", me);
  fail(e1);
  const ids = ((mem ?? []) as Row[]).map((r) => s(r.group_id));
  if (ids.length === 0) return [];
  const [{ data: groups, error: e2 }, { data: counts, error: e3 }] = await Promise.all([
    supabase.from("groups").select("*").in("id", ids).order("created_at", { ascending: false }),
    supabase.from("group_members").select("group_id").in("group_id", ids),
  ]);
  fail(e2);
  fail(e3);
  const countMap = new Map<string, number>();
  for (const r of (counts ?? []) as Row[]) countMap.set(s(r.group_id), (countMap.get(s(r.group_id)) ?? 0) + 1);
  return ((groups ?? []) as Row[]).map((g) => ({
    id: s(g.id), ownerId: s(g.owner_id), name: s(g.name), description: s(g.description),
    isPublic: Boolean(g.is_public), inviteCode: s(g.invite_code),
    memberCount: countMap.get(s(g.id)) ?? 1, isOwner: s(g.owner_id) === me,
  }));
}

export interface GroupMemberRow { person: PersonLite; role: "owner" | "member" }

export async function groupMembers(supabase: SupabaseClient, groupId: string): Promise<GroupMemberRow[]> {
  const { data, error } = await supabase.from("group_members").select("user_id, role").eq("group_id", groupId);
  fail(error);
  const rows = (data ?? []) as Row[];
  const people = await loadPeople(supabase, rows.map((r) => s(r.user_id)));
  return rows.map((r) => ({
    person: people.get(s(r.user_id)) ?? unknownPerson(s(r.user_id)),
    role: s(r.role) === "owner" ? "owner" : "member",
  }));
}

export async function discoverGroups(supabase: SupabaseClient, query: string): Promise<DiscoverGroup[]> {
  const { data, error } = await supabase.rpc("discover_groups", { p_query: query.trim() });
  fail(error);
  return ((data ?? []) as Row[]).map((r) => ({ id: s(r.id), name: s(r.name), description: s(r.description), memberCount: n(r.member_count) }));
}

export async function groupLeaderboard(supabase: SupabaseClient, groupId: string): Promise<LeaderboardRow[]> {
  const { data, error } = await supabase.rpc("group_leaderboard", { p_group: groupId, p_today: todayIso() });
  fail(error);
  return ((data ?? []) as Row[]).map((r) => ({
    person: { id: s(r.user_id), username: s(r.username), fullName: s(r.full_name), avatarUrl: s(r.avatar_url) },
    isMe: Boolean(r.is_me),
    ranked: Boolean(r.ranked),
    weekWorkouts: nOrNull(r.week_workouts),
    weekVolume: nOrNull(r.week_volume),
  }));
}

// ------------------------------------------------------------------ mesajlar
export const messageFromRow = (r: Row): ChatMessage => ({
  id: s(r.id),
  senderId: s(r.sender_id),
  recipientId: r.recipient_id ? s(r.recipient_id) : null,
  groupId: r.group_id ? s(r.group_id) : null,
  body: s(r.body),
  createdAt: s(r.created_at),
});

export const roomKey = (room: ChatRoom): string => (room.kind === "dm" ? `dm:${room.peerId}` : `group:${room.groupId}`);

/** Bir mesajın "bana göre" oda anahtarı */
export function messageRoomKey(m: ChatMessage, me: string): string {
  if (m.groupId) return `group:${m.groupId}`;
  const peer = m.senderId === me ? m.recipientId : m.senderId;
  return `dm:${peer}`;
}

/** Odanın son `limit` mesajı, eskiden yeniye sıralı */
export async function fetchMessages(supabase: SupabaseClient, room: ChatRoom, me: string, limit = 100): Promise<ChatMessage[]> {
  let q = supabase.from("messages").select("*");
  if (room.kind === "group") q = q.eq("group_id", room.groupId);
  else q = q.is("group_id", null).or(`and(sender_id.eq.${me},recipient_id.eq.${room.peerId}),and(sender_id.eq.${room.peerId},recipient_id.eq.${me})`);
  const { data, error } = await q.order("created_at", { ascending: false }).limit(limit);
  fail(error);
  return ((data ?? []) as Row[]).map(messageFromRow).reverse();
}

/** Tüm odalardan en yeni mesajlar (okunmamış tespiti + polling yedeği). RLS yalnızca yetkili olduklarını döndürür. */
export async function fetchRecentMessages(supabase: SupabaseClient, limit = 100): Promise<ChatMessage[]> {
  const { data, error } = await supabase.from("messages").select("*").order("created_at", { ascending: false }).limit(limit);
  fail(error);
  return ((data ?? []) as Row[]).map(messageFromRow).reverse();
}

export async function sendMessage(supabase: SupabaseClient, room: ChatRoom, me: string, body: string, id: string = uuid()): Promise<ChatMessage> {
  const row: Row = { id, sender_id: me, body: body.trim() };
  if (room.kind === "dm") row.recipient_id = room.peerId;
  else row.group_id = room.groupId;
  const { data, error } = await supabase.from("messages").insert(row).select("*").single();
  fail(error);
  return messageFromRow(data as Row);
}

export async function deleteMessage(supabase: SupabaseClient, id: string): Promise<void> {
  const { error } = await supabase.from("messages").delete().eq("id", id);
  fail(error);
}

// ------------------------------------------------------------------ şikâyet
export async function reportUser(supabase: SupabaseClient, me: string, reportedId: string, reason: string, messageId?: string): Promise<void> {
  const clean = reason.trim();
  if (clean.length < 3 || clean.length > 500) throw new Error("Şikâyet sebebi 3-500 karakter olmalı.");
  const row: Row = { reporter_id: me, reported_id: reportedId, reason: clean };
  if (messageId) row.message_id = messageId;
  const { error } = await supabase.from("user_reports").insert(row);
  fail(error);
}
