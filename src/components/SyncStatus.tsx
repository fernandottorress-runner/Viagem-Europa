"use client";
import { useEffect, useState } from "react";
import { onSyncStatus } from "@/lib/sync";

export default function SyncStatus() {
  const [status, setStatus] = useState<"idle" | "syncing" | "offline" | "error">("idle");
  useEffect(() => {
    const unsubscribe = onSyncStatus(setStatus);
    return unsubscribe;
  }, []);

  const color = {
    idle: "text-emerald-600",
    syncing: "text-amber-600",
    offline: "text-neutral-500",
    error: "text-red-600"
  }[status];

  const label = {
    idle: "Sincronizado",
    syncing: "Sincronizando…",
    offline: "Offline — salvando local",
    error: "Erro ao sincronizar"
  }[status];

  return (
    <div
      className={`text-[11px] font-medium ${color} flex items-center gap-1`}
      role="status"
      aria-live="polite"
    >
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-current" aria-hidden />
      {label}
    </div>
  );
}
