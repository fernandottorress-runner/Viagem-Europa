"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db, getCurrentTripId, setCurrentTripId } from "@/lib/db";
import { useState } from "react";
import { parseExcel } from "@/lib/excel-import";
import * as repo from "@/lib/repo";
import { pullTripFull, subscribeTrip } from "@/lib/sync";
import SyncStatus from "@/components/SyncStatus";

export default function AjustesPage() {
  const tripId = useLiveQuery(() => getCurrentTripId(), []);
  const trip = useLiveQuery(async () => tripId ? db.trips.get(tripId) : undefined, [tripId]);

  const [preview, setPreview] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joinId, setJoinId] = useState("");
  const [shareOpen, setShareOpen] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      const payload = await parseExcel(f);
      setPreview(payload);
    } catch (err: any) {
      setError(err?.message ?? "Falha ao ler o Excel.");
    } finally {
      e.target.value = "";
    }
  }

  async function confirmImport() {
    if (!preview) return;
    await repo.importPayload(preview, "replace");
    setPreview(null);
  }

  async function joinTrip() {
    const id = joinId.trim();
    if (!id) return;
    await setCurrentTripId(id);
    await pullTripFull(id);
    subscribeTrip(id);
    setJoinId("");
    alert("Viagem carregada!");
  }

  const shareUrl = tripId && typeof window !== "undefined"
    ? `${window.location.origin}/?trip=${tripId}`
    : "";

  return (
    <div className="px-4 pt-[calc(env(safe-area-inset-top)+12px)] space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-serif font-semibold">Ajustes</h1>
        <SyncStatus />
      </div>

      <Card title="Dados">
        <label className="block">
          <span className="sr-only">Importar Excel</span>
          <input
            type="file"
            accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={onFile}
            className="hidden"
            id="file-input"
          />
          <label
            htmlFor="file-input"
            className="inline-block px-4 py-2 rounded-lg bg-brand-600 text-white font-semibold cursor-pointer"
          >
            📥 Importar Excel
          </label>
        </label>
        {trip && (
          <button
            onClick={async () => {
              if (confirm("Apagar viagem atual localmente?")) {
                await db.delete();
                await db.open();
                await setCurrentTripId(null);
                location.reload();
              }
            }}
            className="block mt-3 text-sm text-red-600"
          >
            Apagar viagem local
          </button>
        )}
      </Card>

      {trip && (
        <Card title="Compartilhar com outro iPhone">
          <p className="text-sm text-neutral-500 mb-3">
            Envie esse link para a outra pessoa. Ela abre no iPhone e toca em
            "Adicionar à Tela de Início" — aparece o mesmo roteiro, sincronizado.
          </p>
          <button
            onClick={() => setShareOpen(true)}
            className="px-4 py-2 rounded-lg bg-brand-500/10 text-brand-600 font-semibold"
          >
            📤 Ver link
          </button>
          {shareOpen && (
            <div className="mt-3 p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800 break-all text-sm">
              <code>{shareUrl}</code>
              <button
                onClick={() => navigator.clipboard?.writeText(shareUrl)}
                className="ml-2 text-xs font-semibold text-brand-600"
              >
                Copiar
              </button>
              {(navigator as any).share && (
                <button
                  onClick={() => (navigator as any).share({ title: "Roteiro", url: shareUrl })}
                  className="ml-2 text-xs font-semibold text-brand-600"
                >
                  Compartilhar…
                </button>
              )}
            </div>
          )}
        </Card>
      )}

      <Card title="Entrar numa viagem existente">
        <p className="text-sm text-neutral-500 mb-3">
          Se você recebeu um link, abra ele direto. Ou cole o ID abaixo.
        </p>
        <div className="flex gap-2">
          <input
            type="text"
            value={joinId}
            onChange={(e) => setJoinId(e.target.value)}
            placeholder="cole o ID da viagem"
            className="flex-1 p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800"
          />
          <button
            onClick={joinTrip}
            className="px-3 py-2 rounded-lg bg-brand-600 text-white font-semibold"
          >
            Entrar
          </button>
        </div>
      </Card>

      <Card title="Sobre">
        <p className="text-xs text-neutral-500">
          Roteiro v1.0 — app pessoal, funciona offline, sincroniza via Supabase entre 2 iPhones.
          Os dados ficam no IndexedDB do seu navegador e espelhados no seu projeto Supabase.
        </p>
      </Card>

      {preview && (
        <Modal onClose={() => setPreview(null)}>
          <h2 className="text-xl font-semibold mb-2">Pré-visualização da importação</h2>
          <dl className="space-y-1 text-sm">
            <Row label="Destinos" value={preview.destinations.length} />
            <Row label="Dias" value={preview.days.length} />
            <Row label="Categorias da mala" value={preview.categories.length} />
            <Row label="Itens da mala" value={preview.items.length} />
            {preview.trip.startDate && preview.trip.endDate && (
              <Row label="Período" value={`${preview.trip.startDate} → ${preview.trip.endDate}`} />
            )}
          </dl>
          <p className="text-xs text-neutral-500 mt-3">Isso substitui a viagem atual.</p>
          <div className="mt-5 flex flex-col gap-2">
            <button onClick={confirmImport} className="w-full py-3 rounded-lg bg-brand-600 text-white font-semibold">Importar agora</button>
            <button onClick={() => setPreview(null)} className="w-full py-3 rounded-lg bg-neutral-100 dark:bg-neutral-800">Cancelar</button>
          </div>
        </Modal>
      )}

      {error && (
        <Modal onClose={() => setError(null)}>
          <h2 className="text-xl font-semibold mb-2">Erro na importação</h2>
          <p className="text-sm text-red-600">{error}</p>
          <button onClick={() => setError(null)} className="mt-4 w-full py-3 rounded-lg bg-neutral-100 dark:bg-neutral-800">Ok</button>
        </Modal>
      )}
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-card bg-white dark:bg-neutral-900 shadow-card p-4">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-neutral-500 mb-3">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, value }: { label: string; value: any }) {
  return (
    <div className="flex justify-between">
      <dt className="text-neutral-500">{label}</dt>
      <dd className="font-semibold tabular-nums">{String(value)}</dd>
    </div>
  );
}

function Modal({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div
      role="dialog" aria-modal="true"
      className="fixed inset-0 bg-black/50 z-50 flex items-end sm:items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-neutral-900 w-full max-w-md rounded-2xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}
