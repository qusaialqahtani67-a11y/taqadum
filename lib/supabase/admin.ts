import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-only Supabase client authenticated with the service-role key.
// NEVER import this file from a client component or expose SUPABASE_SERVICE_ROLE_KEY
// to the browser. It backs every /api/internal/* route that reads or writes the
// knowledge-base tables (video_sources, knowledge_units, processing_jobs,
// import_runs, workflow_events, knowledge_embeddings).

let cachedClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  // New Supabase projects expose an `sb_secret_…` server key. Older projects
  // use a JWT service-role key. Prefer the current secret key while retaining
  // backwards compatibility; neither value is ever sent to the browser.
  const serverKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serverKey) {
    throw new Error(
      "Supabase admin client is not configured. Set SUPABASE_URL/NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY or SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  cachedClient = createClient(url, serverKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return cachedClient;
}
