import '../load-env.js';

const PLACEHOLDER_PATTERNS = [
  /^your-/i,
  /^sk-your-/i,
  /your-project\.supabase\.co/i,
  /change-this/i,
];

function isRealCredential(value) {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return !PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(trimmed));
}

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const configured = isRealCredential(supabaseUrl) && isRealCredential(supabaseKey);

let supabaseClient = null;
let initPromise = null;

async function getSupabaseClient() {
  if (!configured) return null;
  if (supabaseClient) return supabaseClient;
  if (!initPromise) {
    initPromise = (async () => {
      const { createClient } = await import('@supabase/supabase-js');
      supabaseClient = createClient(supabaseUrl.trim(), supabaseKey.trim(), {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      return supabaseClient;
    })();
  }
  return initPromise;
}

export function isSupabaseConfigured() {
  return configured;
}

/** @returns {import('@supabase/supabase-js').SupabaseClient | null} */
export async function getSupabase() {
  return getSupabaseClient();
}

if (!configured) {
  const hint =
    process.env.NODE_ENV === 'production'
      ? 'Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env for database persistence.'
      : 'Demo mode: in-memory storage (set SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env to enable Supabase).';
  console.log(`ℹ ${hint}`);
}
