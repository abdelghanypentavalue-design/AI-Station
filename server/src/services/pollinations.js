import { config } from '../config/index.js';

const BASE_URL = 'https://image.pollinations.ai/prompt';

async function fetchPollinationsImage(prompt, model) {
  const params = new URLSearchParams({
    width: String(config.pollinationsWidth),
    height: String(config.pollinationsHeight),
    model,
    nologo: 'true',
    enhance: config.pollinationsEnhance ? 'true' : 'false',
    private: 'true',
  });

  const url = `${BASE_URL}/${encodeURIComponent(prompt)}?${params}`;

  const response = await fetch(url, {
    signal: AbortSignal.timeout(config.imageTimeoutMs),
    headers: { Accept: 'image/*' },
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(
      `Pollinations error ${response.status}: ${detail.slice(0, 120) || response.statusText}`
    );
  }

  const contentType = response.headers.get('content-type') || 'image/jpeg';
  if (!contentType.startsWith('image/')) {
    throw new Error('Pollinations did not return an image');
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 1000) {
    throw new Error('Pollinations returned an empty or invalid image');
  }

  const mime = contentType.split(';')[0].trim();
  return {
    url: `data:${mime};base64,${buffer.toString('base64')}`,
    provider: 'pollinations',
    model,
  };
}

/**
 * Generate a real image via Pollinations (no API key required).
 */
export async function generateWithPollinations(imagePrompt) {
  const prompt = imagePrompt.slice(0, 600).trim();
  const models = config.fastMode
    ? [config.pollinationsFastModel, config.pollinationsModel].filter(
        (m, i, arr) => m && arr.indexOf(m) === i
      )
    : [config.pollinationsModel];

  let lastError = null;
  for (const model of models) {
    try {
      const result = await fetchPollinationsImage(prompt, model);
      return result;
    } catch (err) {
      console.error(`✗ Pollinations ${model}: ${err.message?.slice(0, 100)}`);
      lastError = err;
    }
  }

  throw lastError || new Error('Pollinations image generation failed');
}

export function isPollinationsEnabled() {
  return config.pollinationsEnabled;
}
