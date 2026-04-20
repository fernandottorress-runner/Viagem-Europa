"use client";
import * as XLSX from "xlsx";
import type {
  Trip, Destination, Day, PackingCategory, PackingItem, ImportPayload
} from "./types";

/**
 * Lê um arquivo .xlsx (File object ou ArrayBuffer) e monta um ImportPayload
 * no formato da planilha "Roteiro_Viagem_Preenchido".
 *
 * Regras principais (iguais ao importador Swift):
 *  - Aba "ROTEIRO COMPLETO": linha cuja col A é texto não-data (e B–D vazio/"travessia")
 *    vira Destination header. Linha cuja col A parsa como data vira Day.
 *  - Aba "o que levar": linha 1 = categorias, linhas 2+ = itens.
 */

const uuid = () => (globalThis.crypto?.randomUUID?.() ?? fallbackUuid());
function fallbackUuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const now = () => new Date().toISOString();

export async function parseExcel(file: File | ArrayBuffer): Promise<ImportPayload> {
  const data = file instanceof File ? await file.arrayBuffer() : file;
  const wb = XLSX.read(data, { cellDates: true });

  // --- Encontra aba do roteiro e da mala ---
  const roteiroName =
    wb.SheetNames.find((n) => n.toUpperCase().includes("ROTEIRO")) ?? wb.SheetNames[0];
  const packingName = wb.SheetNames.find((n) => {
    const s = n.toLowerCase();
    return s.includes("levar") || s.includes("mala") || s.includes("packing");
  });

  const tripId = uuid();
  const trip: Trip = {
    id: tripId,
    title: "Viagem",
    updatedAt: now()
  };

  const { destinations, days, startDate, endDate } = parseRoteiro(
    wb.Sheets[roteiroName],
    tripId
  );
  if (startDate) trip.startDate = startDate;
  if (endDate) trip.endDate = endDate;
  if (destinations[0]) {
    trip.title = `Viagem — ${cap(destinations[0].name)}`;
  }

  let categories: PackingCategory[] = [];
  let items: PackingItem[] = [];
  if (packingName) {
    const r = parsePacking(wb.Sheets[packingName], tripId);
    categories = r.categories;
    items = r.items;
  }

  return { trip, destinations, days, categories, items };
}

// --- Roteiro ---

interface Row {
  A?: any; B?: any; C?: any; D?: any;
  E?: any; F?: any; G?: any; H?: any;
}

function sheetToRows(sheet: XLSX.WorkSheet): Row[] {
  // raw:true mantém tipos (Date objects, números, strings com \n preservados).
  const arr = XLSX.utils.sheet_to_json<(string | number | Date | null)[]>(
    sheet,
    { header: 1, raw: true, defval: null, blankrows: true }
  ) as any[][];
  return arr.map((r) => ({
    A: r[0], B: r[1], C: r[2], D: r[3],
    E: r[4], F: r[5], G: r[6], H: r[7]
  }));
}

function parseRoteiro(sheet: XLSX.WorkSheet, tripId: string): {
  destinations: Destination[]; days: Day[];
  startDate?: string; endDate?: string;
} {
  const rows = sheetToRows(sheet);
  const destinations: Destination[] = [];
  const days: Day[] = [];
  let current: Destination | null = null;
  let order = 0;

  // Pula até passar o cabeçalho que contém "MANHÃ"
  let startIdx = 0;
  for (let i = 0; i < rows.length; i++) {
    const joined = `${rows[i].A ?? ""} ${rows[i].B ?? ""} ${rows[i].C ?? ""} ${rows[i].D ?? ""}`.toUpperCase();
    if (joined.includes("MANHÃ") && joined.includes("TARDE")) {
      startIdx = i + 1;
      break;
    }
  }

  let minDate: Date | null = null;
  let maxDate: Date | null = null;

  for (let i = startIdx; i < rows.length; i++) {
    const row = rows[i];
    const a = cellStr(row.A).trim();
    const b = cellStr(row.B);
    const c = cellStr(row.C);
    const d = cellStr(row.D);
    const e = row.E;
    const f = cellStr(row.F);
    const g = cellStr(row.G);
    const h = cellStr(row.H);

    if (!a && !b && !c && !d && !e && !f && !g && !h) continue;

    const date = parseDate(row.A);
    if (date) {
      if (!current) {
        current = {
          id: uuid(), tripId, name: "Geral",
          subtitle: null, order: order++, updatedAt: now()
        };
        destinations.push(current);
      }
      const title = titleFrom(a);
      const { name: hotelName, url: hotelUrl } = splitHotel(f);
      const day: Day = {
        id: uuid(),
        destinationId: current.id,
        date: toISODate(date),
        title: title || null,
        morning: b, afternoon: c, evening: d,
        hotelName: hotelName || null,
        hotelUrl: hotelUrl || null,
        hotelCostBRL: parseNumber(e),
        tickets: g || null,
        tips: h || null,
        done: false,
        updatedAt: now()
      };
      days.push(day);

      if (!minDate || date < minDate) minDate = date;
      if (!maxDate || date > maxDate) maxDate = date;
    } else if (a) {
      const name = a.split("\n")[0];
      const subtitle = b || null;
      current = {
        id: uuid(), tripId,
        name, subtitle, order: order++,
        updatedAt: now()
      };
      destinations.push(current);
    }
  }

  return {
    destinations, days,
    startDate: minDate ? toISODate(minDate) : undefined,
    endDate: maxDate ? toISODate(maxDate) : undefined
  };
}

// --- Packing ---

function parsePacking(sheet: XLSX.WorkSheet, tripId: string): {
  categories: PackingCategory[]; items: PackingItem[];
} {
  const rows = XLSX.utils.sheet_to_json<(string | null)[]>(
    sheet,
    { header: 1, raw: true, defval: null }
  ) as any[][];
  if (rows.length === 0) return { categories: [], items: [] };

  const header = rows[0] ?? [];
  const categories: PackingCategory[] = [];
  const itemsByCol: Record<number, PackingCategory> = {};
  header.forEach((h: any, idx: number) => {
    const name = cellStr(h).trim();
    if (!name) return;
    const cat: PackingCategory = {
      id: uuid(), tripId, name,
      order: categories.length, updatedAt: now()
    };
    categories.push(cat);
    itemsByCol[idx] = cat;
  });

  const items: PackingItem[] = [];
  const counters: Record<string, number> = {};
  for (let r = 1; r < rows.length; r++) {
    const row = rows[r] ?? [];
    for (let col = 0; col < row.length; col++) {
      const cat = itemsByCol[col];
      const text = cellStr(row[col]).trim();
      if (!cat || !text) continue;
      const order = counters[cat.id] ?? 0;
      counters[cat.id] = order + 1;
      items.push({
        id: uuid(), categoryId: cat.id, name: text,
        packed: false, order, updatedAt: now()
      });
    }
  }

  return { categories, items };
}

// --- Helpers ---

function cellStr(v: any): string {
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return ""; // datas são tratadas à parte
  if (typeof v === "number") return String(v);
  return String(v);
}

function parseDate(v: any): Date | null {
  if (v instanceof Date && !isNaN(v.getTime())) return v;
  if (typeof v === "number" && isFinite(v)) {
    // Serial Excel
    const epoch = new Date(Date.UTC(1899, 11, 30));
    const d = new Date(epoch.getTime() + v * 86_400_000);
    const y = d.getUTCFullYear();
    return y >= 2000 && y <= 2100 ? d : null;
  }
  if (typeof v === "string") {
    const first = v.split("\n")[0].trim();
    // dd/mm/yyyy ou dd/mm/yy
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/.exec(first);
    if (m) {
      let [_, dd, mm, yy] = m;
      const y = yy.length === 2 ? 2000 + parseInt(yy, 10) : parseInt(yy, 10);
      const d = new Date(y, parseInt(mm, 10) - 1, parseInt(dd, 10));
      return isNaN(d.getTime()) ? null : d;
    }
    // yyyy-mm-dd
    const m2 = /^(\d{4})-(\d{2})-(\d{2})/.exec(first);
    if (m2) {
      const d = new Date(first);
      return isNaN(d.getTime()) ? null : d;
    }
  }
  return null;
}

function titleFrom(text: string): string {
  const parts = text.split("\n").slice(1).map((s) => s.trim()).filter(Boolean);
  return parts.join(" — ");
}

function splitHotel(raw: string): { name: string; url: string } {
  if (!raw) return { name: "", url: "" };
  const lines = raw.split("\n").map((l) => l.trim()).filter(Boolean);
  const url = lines.find((l) => /^https?:\/\//i.test(l)) ?? "";
  const name = lines.find((l) => !/^https?:\/\//i.test(l)) ?? "";
  return { name, url };
}

function parseNumber(v: any): number | null {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number" && isFinite(v)) return v;
  const s = String(v).replace(/\./g, "").replace(",", ".");
  const n = Number(s);
  return isFinite(n) ? n : null;
}

function toISODate(d: Date): string {
  const yyyy = d.getFullYear().toString().padStart(4, "0");
  const mm = (d.getMonth() + 1).toString().padStart(2, "0");
  const dd = d.getDate().toString().padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}
