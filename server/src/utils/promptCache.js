const cache = new Map();
const MAX_ENTRIES = 150;

export function getPromptCache(key) {
  return cache.get(key);
}

export function setPromptCache(key, value) {
  if (cache.size >= MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }
  cache.set(key, value);
}
