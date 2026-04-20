"use client";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db, getCurrentTripId } from "@/lib/db";
import SyncStatus from "@/components/SyncStatus";
import { useState } from "react";
import * as repo from "@/lib/repo";

export default function TripPage() {
  const tripId = useLiveQuery(() => getCurrentTripId(), []);
  const trip = useLiveQuery(async () => tripId ? db.trips.get(tripId) : undefined, [tripId]);
  const destinations = useLiveQuery(async () => {
    if (!tripId) return [];
    return (await db.destinations.where({ tripId }).toArray())
      .filter(d => !d.deletedAt)
      .sort((a, b) => a.order - b.order);
  }, [tripId]);

  if (!trip) return <EmptyState />;

  return (
    <div className="px-4 pt-[calc(env(safe-area-inset-top)+12px)]">
      <header className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-3xl font-serif font-semibold tracking-tight">{trip.title}</h1>
            <p className="text-sm text-neutral-500 mt-1">
              {formatRange(trip.startDate, trip.endDate)}
            </p>
          </div>
          <SyncStatus />
        </div>
      </header>

      <div className="space-y-5">
        {(destinations ?? []).map((dest) => (
          <DestinationBlock key={dest.id} destinationId={dest.id} name={dest.name} subtitle={dest.subtitle ?? null} />
        ))}
        <button
          onClick={async () => { if (tripId) await repo.addDestination(tripId); }}
          className="w-full py-3 rounded-card bg-brand-500/10 text-brand-600 font-semibold"
        >
          + Adicionar destino
        </button>
      </div>
    </div>
  );
}

function DestinationBlock({ destinationId, name, subtitle }: { destinationId: string; name: string; subtitle: string | null; }) {
  const [open, setOpen] = useState(true);
  const days = useLiveQuery(async () => {
    return (await db.days.where({ destinationId }).toArray())
      .filter(d => !d.deletedAt)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [destinationId]);

  return (
    <section aria-labelledby={`dest-${destinationId}`}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-baseline justify-between py-1"
        aria-expanded={open}
      >
        <div className="text-left">
          <h2 id={`dest-${destinationId}`} className="text-xl font-bold uppercase tracking-wide">{name}</h2>
          {subtitle && <p className="text-xs text-neutral-500 mt-0.5">{subtitle}</p>}
        </div>
        <span className="text-neutral-400" aria-hidden>{open ? "▾" : "▸"}</span>
      </button>
      {open && (
        <div className="mt-2 space-y-3">
          {(days ?? []).map((d) => (
            <Link
              key={d.id}
              href={`/dia/${d.id}`}
              className="block rounded-card bg-white dark:bg-neutral-900 shadow-card p-4 active:scale-[0.99] transition"
            >
              <div className="flex items-baseline justify-between gap-2">
                <div className="font-semibold">{formatDay(d.date)}</div>
                {d.done && <span className="text-emerald-600 text-sm" aria-label="Concluído">✓</span>}
              </div>
              {d.title && <div className="text-xs text-neutral-500">{d.title}</div>}
              {d.hotelName && (
                <div className="text-xs text-neutral-500 mt-1 truncate">🛏️ {d.hotelName}</div>
              )}
              {d.morning && (
                <p className="text-sm mt-2 line-clamp-2 text-neutral-700 dark:text-neutral-300">
                  {firstLine(d.morning)}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function EmptyState() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-8 text-center">
      <div className="text-5xl mb-4" aria-hidden>✈️</div>
      <h1 className="text-2xl font-semibold">Nenhuma viagem ainda</h1>
      <p className="text-neutral-500 mt-2">
        Vá em <Link className="text-brand-600 underline" href="/ajustes">Ajustes → Importar do Excel</Link> para começar.
      </p>
    </div>
  );
}

function formatDay(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return cap(date.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" }));
}
function formatRange(s?: string, e?: string) {
  if (!s || !e) return "";
  const f = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
  };
  return `${f(s)} → ${f(e)}`;
}
function firstLine(s: string) {
  return s.split("\n")[0].trim();
}
function cap(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }
