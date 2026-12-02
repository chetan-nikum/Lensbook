"use client";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseEnv } from "./env";

let client;

// Browser client: uses the public anon/publishable key only. RLS does the rest.
export function createClient() {
  if (!client) {
    const { url, key } = supabaseEnv();
    client = createBrowserClient(url, key);
  }
  return client;
}
