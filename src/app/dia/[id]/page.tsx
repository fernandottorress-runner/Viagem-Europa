"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/db";
import * as repo from "@/lib/repo";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DayDetail({ params }: { params: { id: string } }) {
  const { id } = params;
  const router = useRouter();
  const day = useLiveQuery(() => db.days.get(id), [id]);
  const [editing, setEditing] = useState(false);

  if (!day || day.deletedAt) {
    return (
      <div className="p-6">
        <Link href="/" className="text-brand-600">← Voltar</Link>
        <p className="mt-4 text-neutral-500">Dia não encontrado.</p>
      </div>
    );
  }

  if (editing) {
    return <DayEditor day={day} onDone={() => setEditing(false)} />;
  }

  return (
    <div className="px-4 pt-[calc(env(safe-area-inset-top)+12px)]">
      <div className="flex items-center justify-between mb-4">
        <Link href="/" className="text-brand-600 text-sm font-medium">← Roteiro</Link>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setEditing(true)}
            className="text-brand-600 text-sm font-semibold"
            aria-label="Editar dia"
          >
            Editar
          </button>
          <button
            onClick={async () => {
              if (confirm("Excluir este dia?")) {
                await repo.deleteDay(day.id);
                router.push("/");
              }
            }}
            className="text-red-600 text-sm"
            aria-label="Excluir dia"
          >
            Excluir
          </button>
        </div>
      </div>

      <header className="mb-6">
        <h1 className="text-3xl font-serif font-semibold">{formatFull(day.date)}</h1>
        {day.title && <p className="text-sm text-neutral-500 mt-1">{day.title}</p>}
      </header>

      <div className="space-y-4">
        <Block title="Manhã" icon="🌅" text={day.morning} tone="text-amber-700" />
        <Block title="Tarde" icon="☀️" text={day.afternoon} tone="text-orange-700" />
        <Block title="Noite" icon="🌙" text={day.evening} tone="text-indigo-700" />

        {day.hotelName && (
          <Card>
            <h3 className="font-semibold mb-1">🛏️ Hotel</h3>
            <p>{day.hotelName}</p>
            {day.hotelCostBRL != null && (
              <p className="text-sm text-neutral-500 mt-1">
                {day.hotelCostBRL.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </p>
            )}
            {day.hotelUrl && (
              <a href={day.hotelUrl} target="_blank" rel="noreferrer"
                 className="inline-block mt-3 px-3 py-2 rounded-lg bg-brand-500/10 text-brand-600 text-sm font-semibold">
                Abrir reserva ↗
              </a>
            )}
          </Card>
        )}

        {day.tickets && <Card><h3 className="font-semibold mb-1">🎟️ Ingressos</h3><p className="preserve-lines">{day.tickets}</p></Card>}
        {day.tips && <Card><h3 className="font-semibold mb-1">💡 Dicas</h3><p className="preserve-lines">{day.tips}</p></Card>}

        <button
          onClick={async () => { await repo.updateDay({ ...day, done: !day.done }); }}
          className={`w-full py-3 rounded-card font-semibold transition ${
            day.done
              ? "bg-emerald-100 text-emerald-800"
              : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"
          }`}
          aria-pressed={day.done}
        >
          {day.done ? "✓ Dia concluído" : "Marcar como concluído"}
        </button>
      </div>
    </div>
  );
}

function Block({ title, icon, text, tone }: { title: string; icon: string; text: string; tone: string; }) {
  if (!text) return null;
  return (
    <Card>
      <h3 className={`font-semibold mb-2 ${tone}`}><span aria-hidden>{icon} </span>{title}</h3>
      <p className="preserve-lines text-[15px]">{text}</p>
    </Card>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="rounded-card bg-white dark:bg-neutral-900 shadow-card p-4">{children}</div>;
}

function DayEditor({ day, onDone }: { day: any; onDone: () => void }) {
  const [local, setLocal] = useState({ ...day });
  return (
    <div className="px-4 pt-[calc(env(safe-area-inset-top)+12px)] pb-10">
      <div className="flex items-center justify-between mb-4">
        <button onClick={onDone} className="text-neutral-500">Cancelar</button>
        <button
          onClick={async () => { await repo.updateDay(local); onDone(); }}
          className="text-brand-600 font-bold"
        >
          Salvar
        </button>
      </div>
      <h1 className="text-2xl font-serif font-semibold mb-4">Editar dia</h1>

      <div className="space-y-4">
        <Field label="Data" >
          <input
            type="date" value={local.date}
            onChange={(e) => setLocal({ ...local, date: e.target.value })}
            className="input"
          />
        </Field>
        <Field label="Título">
          <input
            type="text" value={local.title ?? ""}
            onChange={(e) => setLocal({ ...local, title: e.target.value })}
            placeholder="Ex.: Niver Isabel"
            className="input"
          />
        </Field>
        <Field label="Manhã"><TextArea value={local.morning} onChange={(v) => setLocal({ ...local, morning: v })} /></Field>
        <Field label="Tarde"><TextArea value={local.afternoon} onChange={(v) => setLocal({ ...local, afternoon: v })} /></Field>
        <Field label="Noite"><TextArea value={local.evening} onChange={(v) => setLocal({ ...local, evening: v })} /></Field>
        <Field label="Hotel">
          <input type="text" value={local.hotelName ?? ""} onChange={(e) => setLocal({ ...local, hotelName: e.target.value })} className="input" />
        </Field>
        <Field label="Link do hotel">
          <input type="url" value={local.hotelUrl ?? ""} onChange={(e) => setLocal({ ...local, hotelUrl: e.target.value })} className="input" />
        </Field>
        <Field label="Valor (BRL)">
          <input
            type="number" inputMode="decimal"
            value={local.hotelCostBRL ?? ""}
            onChange={(e) => setLocal({ ...local, hotelCostBRL: e.target.value ? Number(e.target.value) : null })}
            className="input"
          />
        </Field>
        <Field label="Ingressos"><TextArea value={local.tickets ?? ""} onChange={(v) => setLocal({ ...local, tickets: v })} /></Field>
        <Field label="Dicas"><TextArea value={local.tips ?? ""} onChange={(v) => setLocal({ ...local, tips: v })} /></Field>
      </div>

      <style jsx>{`
        .input {
          width: 100%;
          padding: 10px 12px;
          border-radius: 10px;
          border: 1px solid rgb(229 229 229);
          background: white;
          font-size: 16px;
        }
        :global(.dark) .input { background: rgb(23 23 23); border-color: rgb(64 64 64); color: white; }
      `}</style>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-wide text-neutral-500 font-semibold">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function TextArea({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={5}
      className="w-full p-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-[15px]"
    />
  );
}

function formatFull(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return cap(date.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" }));
}
function cap(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }
