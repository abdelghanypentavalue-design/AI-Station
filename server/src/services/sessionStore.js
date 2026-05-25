import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { isSupabaseConfigured } from '../config/supabase.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STORE_FILE = path.join(__dirname, '../../data/session.json');

let saveTimer = null;

export async function loadSessionStore(memoryStore) {
  if (isSupabaseConfigured()) return;

  try {
    const raw = await fs.readFile(STORE_FILE, 'utf8');
    const data = JSON.parse(raw);
    if (Array.isArray(data.artworks)) memoryStore.artworks = data.artworks;
    if (Array.isArray(data.queue)) memoryStore.queue = data.queue;
    if (data.settings && typeof data.settings === 'object') {
      Object.assign(memoryStore.settings, data.settings);
    }
    console.log(`ℹ Restored ${memoryStore.artworks.length} artworks from session store`);
  } catch {
    /* no prior session */
  }
}

export function schedulePersistSession(memoryStore) {
  if (isSupabaseConfigured()) return;

  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(async () => {
    try {
      await fs.mkdir(path.dirname(STORE_FILE), { recursive: true });
      await fs.writeFile(
        STORE_FILE,
        JSON.stringify({
          artworks: memoryStore.artworks,
          queue: memoryStore.queue,
          settings: memoryStore.settings,
        }),
        'utf8'
      );
    } catch (err) {
      console.error('Session persist failed:', err.message);
    }
  }, 300);
}
