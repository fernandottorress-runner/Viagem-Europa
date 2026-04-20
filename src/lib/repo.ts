"use client";
import { db, setCurrentTripId } from "./db";
import * as sync from "./sync";
import type {
  Trip, Destination, Day, PackingCategory, PackingItem, ImportPayload
} from "./types";

const now = () => new Date().toISOString();

// ---------- Import ----------

export async function importPayload(p: ImportPayload, strategy: "replace" | "append" = "replace") {
  if (strategy === "replace") {
    await db.transaction("rw",
      [db.trips, db.destinations, db.days, db.packingCategories, db.packingItems],
      async () => {
        await db.days.clear();
        await db.destinations.clear();
        await db.packingItems.clear();
        await db.packingCategories.clear();
        await db.trips.clear();
      }
    );
  }
  await db.transaction("rw",
    [db.trips, db.destinations, db.days, db.packingCategories, db.packingItems],
    async () => {
      await db.trips.put(p.trip);
      await db.destinations.bulkPut(p.destinations);
      await db.days.bulkPut(p.days);
      await db.packingCategories.bulkPut(p.categories);
      await db.packingItems.bulkPut(p.items);
    }
  );
  await setCurrentTripId(p.trip.id);
  // Push remoto em background.
  sync.pushTripFull(p.trip.id).catch(console.warn);
}

// ---------- Trip ----------

export async function loadTrip(id: string) {
  await setCurrentTripId(id);
  await sync.pullTripFull(id);
}

export async function updateTrip(t: Trip) {
  const next = { ...t, updatedAt: now() };
  await db.trips.put(next);
  sync.pushTrip(next);
}

// ---------- Destination ----------

export async function addDestination(tripId: string, name = "Novo destino") {
  const ds = await db.destinations.where({ tripId }).toArray();
  const dest: Destination = {
    id: crypto.randomUUID(), tripId, name,
    subtitle: null, order: ds.length, updatedAt: now()
  };
  await db.destinations.put(dest);
  sync.pushDestination(dest);
  return dest;
}

export async function updateDestination(d: Destination) {
  const next = { ...d, updatedAt: now() };
  await db.destinations.put(next);
  sync.pushDestination(next);
}

export async function deleteDestination(id: string) {
  const d = await db.destinations.get(id);
  if (!d) return;
  const next: Destination = { ...d, deletedAt: now(), updatedAt: now() };
  await db.destinations.put(next);
  sync.pushDestination(next);
}

// ---------- Day ----------

export async function addDay(destinationId: string, date: string) {
  const day: Day = {
    id: crypto.randomUUID(), destinationId, date,
    morning: "", afternoon: "", evening: "",
    done: false, updatedAt: now()
  };
  await db.days.put(day);
  sync.pushDay(day);
  return day;
}

export async function updateDay(d: Day) {
  const next = { ...d, updatedAt: now() };
  await db.days.put(next);
  sync.pushDay(next);
}

export async function deleteDay(id: string) {
  const d = await db.days.get(id);
  if (!d) return;
  const next: Day = { ...d, deletedAt: now(), updatedAt: now() };
  await db.days.put(next);
  sync.pushDay(next);
}

// ---------- Packing ----------

export async function addCategory(tripId: string, name: string) {
  const cats = await db.packingCategories.where({ tripId }).toArray();
  const cat: PackingCategory = {
    id: crypto.randomUUID(), tripId, name,
    order: cats.length, updatedAt: now()
  };
  await db.packingCategories.put(cat);
  sync.pushCategory(cat);
  return cat;
}

export async function updateCategory(c: PackingCategory) {
  const next = { ...c, updatedAt: now() };
  await db.packingCategories.put(next);
  sync.pushCategory(next);
}

export async function deleteCategory(id: string) {
  const c = await db.packingCategories.get(id);
  if (!c) return;
  const next: PackingCategory = { ...c, deletedAt: now(), updatedAt: now() };
  await db.packingCategories.put(next);
  sync.pushCategory(next);
}

export async function addItem(categoryId: string, name: string) {
  const items = await db.packingItems.where({ categoryId }).toArray();
  const item: PackingItem = {
    id: crypto.randomUUID(), categoryId, name,
    packed: false, order: items.length, updatedAt: now()
  };
  await db.packingItems.put(item);
  sync.pushItem(item);
  return item;
}

export async function toggleItemPacked(id: string) {
  const it = await db.packingItems.get(id);
  if (!it) return;
  const next: PackingItem = { ...it, packed: !it.packed, updatedAt: now() };
  await db.packingItems.put(next);
  sync.pushItem(next);
}

export async function updateItem(i: PackingItem) {
  const next = { ...i, updatedAt: now() };
  await db.packingItems.put(next);
  sync.pushItem(next);
}

export async function deleteItem(id: string) {
  const i = await db.packingItems.get(id);
  if (!i) return;
  const next: PackingItem = { ...i, deletedAt: now(), updatedAt: now() };
  await db.packingItems.put(next);
  sync.pushItem(next);
}
