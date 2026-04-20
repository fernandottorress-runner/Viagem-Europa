export type ID = string;

export interface Trip {
  id: ID;
  title: string;
  startDate?: string; // ISO yyyy-mm-dd
  endDate?: string;
  updatedAt: string; // ISO
  deletedAt?: string | null;
}

export interface Destination {
  id: ID;
  tripId: ID;
  name: string;
  subtitle?: string | null;
  order: number;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface Day {
  id: ID;
  destinationId: ID;
  date: string; // yyyy-mm-dd
  title?: string | null;
  morning: string;
  afternoon: string;
  evening: string;
  hotelName?: string | null;
  hotelUrl?: string | null;
  hotelCostBRL?: number | null;
  tickets?: string | null;
  tips?: string | null;
  done: boolean;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface PackingCategory {
  id: ID;
  tripId: ID;
  name: string;
  order: number;
  updatedAt: string;
  deletedAt?: string | null;
}

export interface PackingItem {
  id: ID;
  categoryId: ID;
  name: string;
  packed: boolean;
  order: number;
  updatedAt: string;
  deletedAt?: string | null;
}

// Payload completo resultante do parse do Excel.
export interface ImportPayload {
  trip: Trip;
  destinations: Destination[];
  days: Day[];
  categories: PackingCategory[];
  items: PackingItem[];
}
