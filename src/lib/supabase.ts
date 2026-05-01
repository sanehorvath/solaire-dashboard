/* Supabase REST client — no SDK needed, uses fetch directly.
   Doc: https://postgrest.org/en/stable/api.html
*/

/* Reads from Vite env vars in production, falls back to hardcoded for local dev */
export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ||
  'https://ympdqinyeeaxibkeplbm.supabase.co';

export const SUPABASE_ANON =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InltcGRxaW55ZWVheGlia2VwbGJtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzY0MDY1MTYsImV4cCI6MjA5MTk4MjUxNn0.3cKunwC3oINwOqGDOcIHuXH_RAtvRFxQhugjhPUBp0c';

const baseHeaders = {
  apikey: SUPABASE_ANON,
  Authorization: `Bearer ${SUPABASE_ANON}`,
  'Content-Type': 'application/json',
};

const REST = `${SUPABASE_URL}/rest/v1`;

/* ─────────────────────── REST helpers ─────────────────────── */
export async function sbSelect<T = unknown>(table: string, query = ''): Promise<T[]> {
  const url = `${REST}/${table}${query ? `?${query}` : ''}`;
  const res = await fetch(url, { headers: baseHeaders });
  if (!res.ok) throw new Error(`Supabase GET ${table}: ${res.status} ${await res.text()}`);
  return res.json();
}

export async function sbInsert<T = unknown>(table: string, body: object | object[]): Promise<T[]> {
  const res = await fetch(`${REST}/${table}`, {
    method: 'POST',
    headers: { ...baseHeaders, Prefer: 'return=representation' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Supabase POST ${table}: ${res.status} ${await res.text()}`);
  return res.json();
}

export async function sbUpdate<T = unknown>(table: string, query: string, body: object): Promise<T[]> {
  const res = await fetch(`${REST}/${table}?${query}`, {
    method: 'PATCH',
    headers: { ...baseHeaders, Prefer: 'return=representation' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Supabase PATCH ${table}: ${res.status} ${await res.text()}`);
  return res.json();
}

export async function sbDelete(table: string, query: string): Promise<void> {
  const res = await fetch(`${REST}/${table}?${query}`, {
    method: 'DELETE',
    headers: baseHeaders,
  });
  if (!res.ok) throw new Error(`Supabase DELETE ${table}: ${res.status} ${await res.text()}`);
}

export async function sbUpsert<T = unknown>(table: string, body: object, onConflict = 'id'): Promise<T[]> {
  const res = await fetch(`${REST}/${table}?on_conflict=${onConflict}`, {
    method: 'POST',
    headers: { ...baseHeaders, Prefer: 'return=representation,resolution=merge-duplicates' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Supabase UPSERT ${table}: ${res.status} ${await res.text()}`);
  return res.json();
}

/* Storage upload */
export async function sbStorageUpload(bucket: string, path: string, file: File): Promise<string> {
  const url = `${SUPABASE_URL}/storage/v1/object/${bucket}/${path}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON, Authorization: `Bearer ${SUPABASE_ANON}` },
    body: file,
  });
  if (!res.ok) throw new Error(`Storage upload: ${res.status} ${await res.text()}`);
  return path;
}

export function sbStorageUrl(bucket: string, path: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}

/* Connectivity check — verifies that the contacts table has expected schema */
export async function sbHealth(): Promise<boolean> {
  try {
    // We probe with a column that exists in our schema but not the default Supabase contacts
    const res = await fetch(`${REST}/contacts?select=societe&limit=1`, { headers: baseHeaders });
    return res.ok; // 200 = our schema, 400/404 = old/missing schema
  } catch {
    return false;
  }
}

/* Cached health flag — set on first successful call */
let _ready: boolean | null = null;
export async function isSupabaseReady(): Promise<boolean> {
  if (_ready !== null) return _ready;
  _ready = await sbHealth();
  if (!_ready) {
    console.info(
      '%c[Solaire] Supabase: schema not migrated yet — using localStorage fallback. ' +
      'Run supabase/schema.sql in https://supabase.com/dashboard/project/ympdqinyeeaxibkeplbm/sql/new',
      'color:#C9A977;font-weight:bold'
    );
  } else {
    console.info('%c[Solaire] Connected to Supabase ✓', 'color:#7B9B6F;font-weight:bold');
  }
  return _ready;
}
