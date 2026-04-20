"use client";
import { useEffect } from "react";
import { getCurrentTripId } from "@/lib/db";
import { pullTripFull, subscribeTrip } from "@/lib/sync";

/**
 * Sobe o PWA: registra service worker, carrega trip atual, inicia sync.
 */
export default function SyncBoot() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    (async () => {
      // Suporta entrar por URL com ?trip=UUID
      const params = new URLSearchParams(window.location.search);
      const tripFromUrl = params.get("trip");
      if (tripFromUrl) {
        const { setCurrentTripId } = await import("@/lib/db");
        await setCurrentTripId(tripFromUrl);
        // Remove o param da URL pra ficar limpa
        const url = new URL(window.location.href);
        url.searchParams.delete("trip");
        window.history.replaceState({}, "", url.toString());
      }

      const id = await getCurrentTripId();
      if (!id) return;
      await pullTripFull(id);
      subscribeTrip(id);
    })();
  }, []);

  return null;
}
