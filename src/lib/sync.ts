"use client";
import { supabase, SYNC_ENABLED } from "./supabase";
import { db } from "./db";
import type {
  Trip, Destination, Day, PackingCategory, PackingItem
} from "./types";

/**
 * Estratégia:
 *  - Dexie é a fonte de verdade local.
 *  - Escreve local e depois empurra pro Supabase (fire-and-forget, com retry leve).
 *  - Puxa remoto na inicialização e via realtime subscription.
 *  - Conflitos: last-writer-wins comparando updated_at.
 */

type SyncStatus = "idle" | "syncing" | "offline" | "error";

type Listener = (s: SyncStatus) => void;
const listeners = new Set<Listener>();
let currentStatus: SyncStatus = "idle";

export function onSyncStatus(fn: Listener) {
  listeners.add(fn);
  fn(currentStatus);
  return () => { listeners.delete(fn); };
}
function setStatus(s: SyncStatus) {
  currentStatus = s;
  listeners.forEach((l) => l(s));
}

// ------ Conversores camelCase ⇄ snake_case ------

const toDbTrip = (t: Trip) => ({
  id: t.id, title: t.title,
  start_date: t.startDate ?? null, end_date: t.endDate ?? null,
  updated_at: t.updatedAt, deleted_at: t.deletedAt ?? null
});
const fromDbTrip = (r: any): Trip => ({
  id: r.id, title: r.title,
  startDate: r.start_date ?? undefined, endDate: r.end_date ?? undefined,
  updatedAt: r.updated_at, deletedAt: r.deleted_at ?? null
});

const toDbDest = (d: Destination) => ({
  id: d.id, trip_id: d.tripId, name: d.name,
  subtitle: d.subtitle ?? null, order_: d.order,
  updated_at: d.updatedAt, deleted_at: d.deletedAt ?? null
});
const fromDbDest = (r: any): Destination => ({
  id: r.id, tripId: r.trip_id, name: r.name,
  subtitle: r.subtitle, order: r.order_,
  updatedAt: r.updated_at, deletedAt: r.deleted_at
});

const toDbDay = (d: Day) => ({
  id: d.id, destination_id: d.destinationId, date: d.date, title: d.title ?? null,
  morning: d.morning, afternoon: d.afternoon, evening: d.evening,
  hotel_name: d.hotelName ?? null, hotel_url: d.hotelUrl ?? null,
  hotel_cost_brl: d.hotelCostBRL ?? null,
  tickets: d.tickets ?? null, tips: d.tips ?? null,
  done: d.done, updated_at: d.updatedAt, deleted_at: d.deletedAt ?? null
});
const fromDbDay = (r: any): Day => ({
  id: r.id, destinationId: r.destination_id, date: r.date, title: r.title,
  morning: r.morning ?? "", afternoon: r.afternoon ?? "", evening: r.evening ?? "",
  hotelName: r.hotel_name, hotelUrl: r.hotel_url,
  hotelCostBRL: r.hotel_cost_brl == null ? null : Number(r.hotel_cost_brl),
  tickets: r.tickets, tips: r.tips,
  done: !!r.done, updatedAt: r.updated_at, deletedAt: r.deleted_at
});

const toDbCat = (c: PackingCategory) => ({
  id: c.id, trip_id: c.tripId, name: c.name, order_: c.order,
  updated_at: c.updatedAt, deleted_at: c.deletedAt ?? null
});
const fromDbCat = (r: any): PackingCategory => ({
  id: r.id, tripId: r.trip_id, name: r.name, order: r.order_,
  updatedAt: r.updated_at, deletedAt: r.deleted_at
});

const toDbItem = (i: PackingItem) => ({
  id: i.id, category_id: i.categoryId, name: i.name,
  packed: i.packed, order_: i.order,
  updated_at: i.updatedAt, deleted_at: i.deletedAt ?? null
});
const fromDbItem = (r: any): PackingItem => ({
  id: r.id, categoryId: r.category_id, name: r.name,
  packed: !!r.packed, order: r.order_,
  updatedAt: r.updated_at, deletedAt: r.deleted_at
});

// ------ Upsert local (aplica last-writer-wins) ------

async function localUpsertTrip(t: Trip) {
  const cur = await db.trips.get(t.id);
  if (!cur || cur.updatedAt < t.updatedAt) await db.trips.put(t);
}
async function localUpsertDest(d: Destination) {
  const cur = await db.destinations.get(d.id);
  if (!cur || cur.updatedAt < d.updatedAt) await db.destinations.put(d);
}
async function localUpsertDay(d: Day) {
  const cur = await db.days.get(d.id);
  if (!cur || cur.updatedAt < d.updatedAt) await db.days.put(d);
}
async function localUpsertCat(c: PackingCategory) {
  const cur = await db.packingCategories.get(c.id);
  if (!cur || cur.updatedAt < c.updatedAt) await db.packingCategories.put(c);
}
async function localUpsertItem(i: PackingItem) {
  const cur = await db.packingItems.get(i.id);
  if (!cur || cur.updatedAt < i.updatedAt) await db.packingItems.put(i);
}

// ------ Push ------

export async function pushTrip(t: Trip) {
  if (!SYNC_ENABLED) return;
  try { await supabase!.from("trips").upsert(toDbTrip(t)); } catch (e) { console.warn(e); }
}
export async function pushDestination(d: Destination) {
  if (!SYNC_ENABLED) return;
  try { await supabase!.from("destinations").upsert(toDbDest(d)); } catch (e) { console.warn(e); }
}
export async function pushDay(d: Day) {
  if (!SYNC_ENABLED) return;
  try { await supabase!.from("days").upsert(toDbDay(d)); } catch (e) { console.warn(e); }
}
export async function pushCategory(c: PackingCategory) {
  if (!SYNC_ENABLED) return;
  try { await supabase!.from("packing_categories").upsert(toDbCat(c)); } catch (e) { console.warn(e); }
}
export async function pushItem(i: PackingItem) {
  if (!SYNC_ENABLED) return;
  try { await supabase!.from("packing_items").upsert(toDbItem(i)); } catch (e) { console.warn(e); }
}

// ------ Pull inicial (baixa tudo da viagem) ------

export async function pullTripFull(tripId: string) {
  if (!SYNC_ENABLED) return;
  setStatus("syncing");
  try {
    const { data: trip, error: e1 } = await supabase!.from("trips").select("*").eq("id", tripId).maybeSingle();
    if (e1) throw e1;
    if (!trip) { setStatus("idle"); return; }
    await localUpsertTrip(fromDbTrip(trip));

    const { data: dests } = await supabase!.from("destinations").select("*").eq("trip_id", tripId);
    for (const d of dests ?? []) await localUpsertDest(fromDbDest(d));

    const destIds = (dests ?? []).map((d: any) => d.id);
    if (destIds.length > 0) {
      const { data: days } = await supabase!.from("days").select("*").in("destination_id", destIds);
      for (const d of days ?? []) await localUpsertDay(fromDbDay(d));
    }

    const { data: cats } = await supabase!.from("packing_categories").select("*").eq("trip_id", tripId);
    for (const c of cats ?? []) await localUpsertCat(fromDbCat(c));

    const catIds = (cats ?? []).map((c: any) => c.id);
    if (catIds.length > 0) {
      const { data: items } = await supabase!.from("packing_items").select("*").in("category_id", catIds);
      for (const i of items ?? []) await localUpsertItem(fromDbItem(i));
    }
    setStatus("idle");
  } catch (e) {
    console.warn(e);
    setStatus("error");
  }
}

/** Empurra tudo local do tripId pro remoto (ex.: após import do Excel). */
export async function pushTripFull(tripId: string) {
  if (!SYNC_ENABLED) return;
  setStatus("syncing");
  try {
    const trip = await db.trips.get(tripId);
    if (trip) await pushTrip(trip);
    const dests = await db.destinations.where({ tripId }).toArray();
    for (const d of dests) await pushDestination(d);
    for (const dest of dests) {
      const days = await db.days.where({ destinationId: dest.id }).toArray();
      for (const d of days) await pushDay(d);
    }
    const cats = await db.packingCategories.where({ tripId }).toArray();
    for (const c of cats) await pushCategory(c);
    for (const c of cats) {
      const items = await db.packingItems.where({ categoryId: c.id }).toArray();
      for (const i of items) await pushItem(i);
    }
    setStatus("idle");
  } catch (e) {
    console.warn(e);
    setStatus("error");
  }
}

// ------ Realtime subscription ------

let currentChannel: ReturnType<NonNullable<typeof supabase>["channel"]> | null = null;

export function subscribeTrip(tripId: string) {
  if (!SYNC_ENABLED || !supabase) return () => {};

  if (currentChannel) {
    supabase.removeChannel(currentChannel);
    currentChannel = null;
  }

  const channel = supabase.channel(`trip:${tripId}`);

  channel.on("postgres_changes",
    { event: "*", schema: "public", table: "trips", filter: `id=eq.${tripId}` },
    (p) => { if (p.new) localUpsertTrip(fromDbTrip(p.new)); });

  channel.on("postgres_changes",
    { event: "*", schema: "public", table: "destinations", filter: `trip_id=eq.${tripId}` },
    (p) => { if (p.new) localUpsertDest(fromDbDest(p.new)); });

  channel.on("postgres_changes",
    { event: "*", schema: "public", table: "days" },
    async (p) => {
      if (!p.new) return;
      const d = fromDbDay(p.new);
      const dest = await db.destinations.get(d.destinationId);
      if (dest?.tripId === tripId) localUpsertDay(d);
    });

  channel.on("postgres_changes",
    { event: "*", schema: "public", table: "packing_categories", filter: `trip_id=eq.${tripId}` },
    (p) => { if (p.new) localUpsertCat(fromDbCat(p.new)); });

  channel.on("postgres_changes",
    { event: "*", schema: "public", table: "packing_items" },
    async (p) => {
      if (!p.new) return;
      const i = fromDbItem(p.new);
      const cat = await db.packingCategories.get(i.categoryId);
      if (cat?.tripId === tripId) localUpsertItem(i);
    });

  channel.subscribe((status) => {
    if (status === "SUBSCRIBED") setStatus("idle");
    if (status === "CHANNEL_ERROR") setStatus("error");
  });

  currentChannel = channel;
  return () => { if (currentChannel) supabase.removeChannel(currentChannel); currentChannel = null; };
}

// ------ Status de rede ------

if (typeof window !== "undefined") {
  window.addEventListener("online", () => setStatus("idle"));
  window.addEventListener("offline", () => setStatus("offline"));
  if (!navigator.onLine) setStatus("offline");
}
