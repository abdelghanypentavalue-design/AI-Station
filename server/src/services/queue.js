import { getSupabase, isSupabaseConfigured } from '../config/supabase.js';
import { isPlaceholderImageUrl } from './ai.js';
import { config } from '../config/index.js';
import { generateImage } from './ai.js';
import { moderatePrompt } from './moderation.js';
import { detectLanguage, detectStyle } from './language.js';
import { buildLocalDescription } from './description.js';
import { loadSessionStore, schedulePersistSession } from './sessionStore.js';
import { v4 as uuidv4 } from 'uuid';

const memoryStore = {
  artworks: [],
  queue: [],
  settings: {
    generations_paused: false,
    max_queue_size: 100,
  },
  processing: false,
};

let io = null;

export async function initSessionStore() {
  await loadSessionStore(memoryStore);
}

export function setSocketIO(socketIO) {
  io = socketIO;
}

function persist() {
  schedulePersistSession(memoryStore);
}

function emit(event, data) {
  if (io) io.emit(event, data);
}

function randomPosition() {
  return {
    position_x: (Math.random() - 0.5) * 20,
    position_y: (Math.random() - 0.5) * 12,
    position_z: (Math.random() - 0.5) * 10,
    scale: 0.8 + Math.random() * 0.6,
  };
}

export async function getSettings() {
  if (!isSupabaseConfigured()) return memoryStore.settings;

  const supabase = await getSupabase();
  const { data } = await supabase.from('event_settings').select('key, value');
  const settings = {};
  for (const row of data || []) {
    settings[row.key] = typeof row.value === 'string' ? JSON.parse(row.value) : row.value;
  }
  return settings;
}

export async function isPaused() {
  const settings = await getSettings();
  return settings.generations_paused === true || settings.generations_paused === 'true';
}

export async function submitGeneration(userName, prompt) {
  if (!userName?.trim() || !prompt?.trim()) {
    throw new Error('Name and prompt are required');
  }

  if (await isPaused()) {
    throw new Error('Generations are currently paused');
  }

  const moderation = await moderatePrompt(prompt);
  if (!moderation.allowed) {
    return {
      success: false,
      moderated: true,
      message: moderation.message,
    };
  }

  const language = detectLanguage(prompt);
  const style = detectStyle(prompt);
  const positions = randomPosition();
  const display_description = buildLocalDescription(prompt.trim(), style, language);

  const artwork = {
    id: uuidv4(),
    user_name: userName.trim(),
    prompt: prompt.trim(),
    display_description,
    prompt_language: language,
    detected_style: style,
    image_url: '',
    status: 'pending',
    is_pinned: false,
    is_hidden: false,
    ...positions,
    created_at: new Date().toISOString(),
  };

  const queueItem = {
    id: uuidv4(),
    artwork_id: artwork.id,
    user_name: artwork.user_name,
    prompt: artwork.prompt,
    status: 'queued',
    created_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured()) {
    const supabase = await getSupabase();
    const { count } = await supabase
      .from('generation_queue')
      .select('*', { count: 'exact', head: true })
      .in('status', ['queued', 'processing']);

    if (count >= config.maxQueueSize) {
      throw new Error('Queue is full. Please try again shortly.');
    }

    await supabase.from('artworks').insert(artwork);
    await supabase.from('generation_queue').insert(queueItem);
  } else {
    if (memoryStore.queue.filter((q) => q.status === 'queued' || q.status === 'processing').length >= config.maxQueueSize) {
      throw new Error('Queue is full. Please try again shortly.');
    }
    memoryStore.artworks.push(artwork);
    memoryStore.queue.push(queueItem);
    persist();
  }

  emit('queue:updated', { action: 'added', artworkId: artwork.id });

  processQueue();

  emit('generation:caption', {
    artworkId: artwork.id,
    displayDescription: display_description,
    style,
    language,
  });

  return {
    success: true,
    artworkId: artwork.id,
    queueId: queueItem.id,
    language,
    style,
    displayDescription: display_description,
    artwork,
  };
}

async function processQueue() {
  if (memoryStore.processing) return;
  memoryStore.processing = true;

  try {
    while (true) {
      let nextItem = null;

      if (isSupabaseConfigured()) {
        const supabase = await getSupabase();
        const { data } = await supabase
          .from('generation_queue')
          .select('*')
          .eq('status', 'queued')
          .order('created_at', { ascending: true })
          .limit(1);

        nextItem = data?.[0];
      } else {
        nextItem = memoryStore.queue.find((q) => q.status === 'queued');
      }

      if (!nextItem) break;

      await processItem(nextItem);
    }
  } finally {
    memoryStore.processing = false;
  }
}

async function processItem(queueItem) {
  const updateQueue = async (updates) => {
    if (isSupabaseConfigured()) {
      const supabase = await getSupabase();
      await supabase.from('generation_queue').update(updates).eq('id', queueItem.id);
    } else {
      const idx = memoryStore.queue.findIndex((q) => q.id === queueItem.id);
      if (idx >= 0) Object.assign(memoryStore.queue[idx], updates);
    }
  };

  const updateArtwork = async (updates) => {
    if (isSupabaseConfigured()) {
      const supabase = await getSupabase();
      await supabase.from('artworks').update(updates).eq('id', queueItem.artwork_id);
    } else {
      const idx = memoryStore.artworks.findIndex((a) => a.id === queueItem.artwork_id);
      if (idx >= 0) Object.assign(memoryStore.artworks[idx], updates);
    }
  };

  try {
    await updateQueue({ status: 'processing', started_at: new Date().toISOString() });
    await updateArtwork({ status: 'generating' });

    emit('generation:started', { artworkId: queueItem.artwork_id });

    let artwork;
    if (isSupabaseConfigured()) {
      const supabase = await getSupabase();
      const { data } = await supabase.from('artworks').select('*').eq('id', queueItem.artwork_id).single();
      artwork = data;
    } else {
      artwork = memoryStore.artworks.find((a) => a.id === queueItem.artwork_id);
    }

    const result = await generateImage(
      artwork.prompt,
      artwork.detected_style,
      artwork.prompt_language
    );

    if (isPlaceholderImageUrl(result.url)) {
      throw new Error('Generated image was invalid. Please try again.');
    }

    const previewArtwork = {
      ...artwork,
      image_url: result.url,
      status: 'generating',
      updated_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured()) {
      await updateArtwork({ image_url: result.url, status: 'generating' });
    } else {
      const idx = memoryStore.artworks.findIndex((a) => a.id === queueItem.artwork_id);
      if (idx >= 0) Object.assign(memoryStore.artworks[idx], previewArtwork);
    }

    emit('generation:preview', {
      artworkId: queueItem.artwork_id,
      artwork: previewArtwork,
    });

    const completedArtwork = {
      image_url: result.url,
      display_description: artwork.display_description,
      status: 'completed',
      updated_at: new Date().toISOString(),
    };

    await updateArtwork(completedArtwork);
    await updateQueue({
      status: 'completed',
      completed_at: new Date().toISOString(),
    });

    const fullArtwork = { ...artwork, ...completedArtwork };

    emit('artwork:created', fullArtwork);
    emit('generation:completed', { artworkId: queueItem.artwork_id, artwork: fullArtwork });
    persist();
  } catch (err) {
    console.error('Generation failed:', err.message);

    await updateArtwork({ status: 'failed' });
    await updateQueue({
      status: 'failed',
      error_message: err.message,
      completed_at: new Date().toISOString(),
    });

    emit('generation:failed', {
      artworkId: queueItem.artwork_id,
      error: err.message,
    });
    persist();
  }
}

export async function getArtworks({ includeHidden = false, limit = 200 } = {}) {
  if (isSupabaseConfigured()) {
    const supabase = await getSupabase();
    let query = supabase
      .from('artworks')
      .select('*')
      .eq('status', 'completed')
      .order('is_pinned', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(limit);

    if (!includeHidden) query = query.eq('is_hidden', false);

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).filter((a) => !isPlaceholderImageUrl(a.image_url));
  }

  return memoryStore.artworks
    .filter(
      (a) =>
        a.status === 'completed' &&
        (includeHidden || !a.is_hidden) &&
        !isPlaceholderImageUrl(a.image_url)
    )
    .sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return b.is_pinned ? 1 : -1;
      return new Date(b.created_at) - new Date(a.created_at);
    })
    .slice(0, limit);
}

export async function getArtwork(id) {
  if (isSupabaseConfigured()) {
    const supabase = await getSupabase();
    const { data, error } = await supabase.from('artworks').select('*').eq('id', id).single();
    if (error?.code === 'PGRST116') return null;
    if (error) throw error;
    return data;
  }

  const artwork = memoryStore.artworks.find((a) => a.id === id);
  if (artwork) return artwork;

  const queueItem = memoryStore.queue.find(
    (q) => q.artwork_id === id && (q.status === 'queued' || q.status === 'processing')
  );
  if (queueItem) {
    const existing = memoryStore.artworks.find((a) => a.id === id);
    if (existing) return existing;

    return {
      id,
      user_name: queueItem.user_name,
      prompt: queueItem.prompt,
      display_description: '',
      prompt_language: 'en',
      detected_style: 'cinematic',
      image_url: '',
      status: queueItem.status === 'processing' ? 'generating' : 'pending',
      is_pinned: false,
      is_hidden: false,
      position_x: 0,
      position_y: 0,
      position_z: 0,
      scale: 1,
      created_at: queueItem.created_at,
    };
  }

  return null;
}

export async function getQueueStatus() {
  if (isSupabaseConfigured()) {
    const supabase = await getSupabase();
    const { data } = await supabase
      .from('generation_queue')
      .select('*')
      .in('status', ['queued', 'processing'])
      .order('created_at', { ascending: true });

    return data || [];
  }
  return memoryStore.queue.filter((q) => q.status === 'queued' || q.status === 'processing');
}

export async function deleteArtwork(id) {
  if (isSupabaseConfigured()) {
    const supabase = await getSupabase();
    await supabase.from('artworks').delete().eq('id', id);
  } else {
    memoryStore.artworks = memoryStore.artworks.filter((a) => a.id !== id);
  }
  emit('artwork:deleted', { id });
}

export async function updateArtworkAdmin(id, updates) {
  if (isSupabaseConfigured()) {
    const supabase = await getSupabase();
    const { data, error } = await supabase.from('artworks').update(updates).eq('id', id).select().single();
    if (error) throw error;
    emit('artwork:updated', data);
    return data;
  }

  const idx = memoryStore.artworks.findIndex((a) => a.id === id);
  if (idx >= 0) {
    Object.assign(memoryStore.artworks[idx], updates);
    emit('artwork:updated', memoryStore.artworks[idx]);
    return memoryStore.artworks[idx];
  }
  throw new Error('Artwork not found');
}

export async function clearDisplayWall() {
  if (isSupabaseConfigured()) {
    const supabase = await getSupabase();
    await supabase.from('artworks').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('generation_queue').delete().neq('id', '00000000-0000-0000-0000-000000000000');
  } else {
    memoryStore.artworks = [];
    memoryStore.queue = [];
  }
  emit('display:cleared', {});
}

export async function updateSetting(key, value) {
  const jsonValue = typeof value === 'string' ? value : JSON.stringify(value);

  if (isSupabaseConfigured()) {
    const supabase = await getSupabase();
    await supabase.from('event_settings').upsert({ key, value: jsonValue });
  } else {
    memoryStore.settings[key] = value;
  }

  emit('settings:updated', { key, value });
}

export async function getActivityLog(limit = 50) {
  if (isSupabaseConfigured()) {
    const supabase = await getSupabase();
    const { data } = await supabase
      .from('activity_log')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);
    return data || [];
  }
  return [];
}

export async function logActivity(action, entityType, entityId, details = {}) {
  if (isSupabaseConfigured()) {
    const supabase = await getSupabase();
    await supabase.from('activity_log').insert({
      action,
      entity_type: entityType,
      entity_id: entityId,
      details,
    });
  }
}
