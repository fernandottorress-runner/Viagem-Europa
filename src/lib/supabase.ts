"use client";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anon) {
  // Não jogar erro em build — só avisar em runtime quando usar.
  // eslint-disable-next-line no-console
  console.warn("Supabase env vars ausentes. Sync desativado.");
}

export const supabase = url && anon
  ? createClient(url, anon, {
      realtime: { params: { eventsPerSecond: 5 } },
      auth: { persistSession: false }
    })
  : null;

export const SYNC_ENABLED = !!supabase;
