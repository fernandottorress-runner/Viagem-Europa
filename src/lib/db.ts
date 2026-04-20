import Dexie, { Table } from "dexie";
import type { Trip, Destination, Day, PackingCategory, PackingItem } from "./types";

/**
 * Banco local (IndexedDB via Dexie). É a fonte de verdade enquanto offline.
 * A sincronização com o Supabase é feita em /lib/sync.ts.
 */
class RoteiroDB extends Dexie {
  trips!: Table<Trip, string>;
  destinations!: Table<Destination, string>;
  days!: Table<Day, string>;
  packingCategories!: Table<PackingCategory, string>;
  packingItems!: Table<PackingItem, string>;
  meta!: Table<{ key: string; value: string }, string>;

  constructor() {
    super("roteiro-v1");
    this.version(1).stores({
      trips: "id, updatedAt, deletedAt",
      destinations: "id, tripId, order, updatedAt, deletedAt",
      days: "id, destinationId, date, updatedAt, deletedAt",
      packingCategories: "id, tripId, order, updatedAt, deletedAt",
      packingItems: "id, categoryId, order, updatedAt, deletedAt",
      meta: "key"
    });
  }
}

export const db = new RoteiroDB();

export async function getCurrentTripId(): Promise<string | null> {
  const row = await db.meta.get("currentTripId");
  return row?.value ?? null;
}
export async function setCurrentTripId(id: string | null) {
  if (id === null) {
    await db.meta.delete("currentTripId");
  } else {
    await db.meta.put({ key: "currentTripId", value: id });
  }
}
