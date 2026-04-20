"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db, getCurrentTripId } from "@/lib/db";
import * as repo from "@/lib/repo";
import { useState } from "react";

export default function MalaPage() {
  const tripId = useLiveQuery(() => getCurrentTripId(), []);
  const categories = useLiveQuery(async () => {
    if (!tripId) return [];
    return (await db.packingCategories.where({ tripId }).toArray())
      .filter(c => !c.deletedAt)
      .sort((a, b) => a.order - b.order);
  }, [tripId]);

  const [newCatName, setNewCatName] = useState("");

  if (!tripId) {
    return <div className="p-6 text-neutral-500">Importe uma viagem em Ajustes primeiro.</div>;
  }

  return (
    <div className="px-4 pt-[calc(env(safe-area-inset-top)+12px)]">
      <h1 className="text-3xl font-serif font-semibold mb-4">Mala</h1>
      <div className="space-y-5 pb-6">
        {(categories ?? []).map((cat) => (
          <CategoryBlock key={cat.id} categoryId={cat.id} name={cat.name} />
        ))}

        <div className="rounded-card bg-white dark:bg-neutral-900 shadow-card p-4">
          <h3 className="text-sm font-semibold mb-2">Nova categoria</h3>
          <div className="flex gap-2">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Ex.: Eletrônicos"
              className="flex-1 p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800"
            />
            <button
              onClick={async () => {
                if (!newCatName.trim()) return;
                await repo.addCategory(tripId, newCatName.trim());
                setNewCatName("");
              }}
              className="px-3 py-2 rounded-lg bg-brand-600 text-white font-semibold"
            >
              Adicionar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CategoryBlock({ categoryId, name }: { categoryId: string; name: string }) {
  const items = useLiveQuery(async () => {
    return (await db.packingItems.where({ categoryId }).toArray())
      .filter(i => !i.deletedAt)
      .sort((a, b) => a.order - b.order);
  }, [categoryId]);

  const [newItem, setNewItem] = useState("");
  const packed = (items ?? []).filter((i) => i.packed).length;
  const total = (items ?? []).length;

  return (
    <section>
      <header className="flex items-baseline justify-between mb-2">
        <h2 className="text-lg font-bold">{name}</h2>
        <span className="text-xs text-neutral-500 tabular-nums">{packed}/{total}</span>
      </header>

      <ul className="rounded-card bg-white dark:bg-neutral-900 shadow-card divide-y divide-neutral-100 dark:divide-neutral-800">
        {(items ?? []).map((item) => (
          <li key={item.id}>
            <button
              onClick={() => repo.toggleItemPacked(item.id)}
              className="w-full flex items-center gap-3 p-3 text-left min-h-[48px]"
              aria-pressed={item.packed}
              aria-label={`${item.name}, ${item.packed ? "embalado" : "pendente"}`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-white text-sm ${
                  item.packed ? "bg-emerald-500" : "border border-neutral-300 dark:border-neutral-600"
                }`}
                aria-hidden
              >
                {item.packed ? "✓" : ""}
              </span>
              <span className={item.packed ? "line-through text-neutral-400" : ""}>{item.name}</span>
              <span
                role="button"
                aria-label={`Excluir ${item.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  if (confirm(`Excluir "${item.name}"?`)) repo.deleteItem(item.id);
                }}
                className="ml-auto text-xs text-neutral-400 hover:text-red-500 px-2"
              >
                ✕
              </span>
            </button>
          </li>
        ))}
        <li className="p-2 flex gap-2">
          <input
            type="text"
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="Novo item"
            className="flex-1 p-2 rounded-lg bg-neutral-50 dark:bg-neutral-800 border border-transparent focus:border-brand-500"
            onKeyDown={(e) => {
              if (e.key === "Enter" && newItem.trim()) {
                repo.addItem(categoryId, newItem.trim());
                setNewItem("");
              }
            }}
          />
          <button
            onClick={async () => {
              if (!newItem.trim()) return;
              await repo.addItem(categoryId, newItem.trim());
              setNewItem("");
            }}
            className="px-3 rounded-lg bg-brand-500/10 text-brand-600 font-semibold"
          >
            +
          </button>
        </li>
      </ul>
    </section>
  );
}
