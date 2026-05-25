import OpenAI from 'openai';
import { config } from '../config/index.js';
import { buildImagePrompt, buildFastImagePrompt, NEGATIVE_PROMPT } from './language.js';
import { interpretPromptForVisuals } from './promptInterpreter.js';
import {
  geminiGenerateImage,
  ensureEnglishVisualPrompt,
  isGeminiConfigured,
  isQuotaOrBillingError,
} from './gemini.js';
import { generateWithPollinations, isPollinationsEnabled } from './pollinations.js';

let openai = null;

function getOpenAI() {
  if (!openai && config.openaiApiKey) {
    openai = new OpenAI({ apiKey: config.openaiApiKey });
  }
  return openai;
}

async function generateWithOpenAI(imagePrompt) {
  const client = getOpenAI();
  if (!client) throw new Error('OpenAI not configured');

  const response = await client.images.generate({
    model: 'gpt-image-1',
    prompt: imagePrompt,
    n: 1,
    size: '1024x1024',
    quality: 'high',
  });

  const imageData = response.data[0];

  if (imageData.b64_json) {
    return {
      url: `data:image/png;base64,${imageData.b64_json}`,
      provider: 'openai',
      model: 'gpt-image-1',
    };
  }

  if (imageData.url) {
    return { url: imageData.url, provider: 'openai', model: 'gpt-image-1' };
  }

  throw new Error('No image data returned from OpenAI');
}

async function generateWithSDXL(imagePrompt) {
  if (!config.stabilityApiKey) throw new Error('Stability AI not configured');

  const response = await fetch(
    'https://api.stability.ai/v1/generation/stable-diffusion-xl-1024-v1-0/text-to-image',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.stabilityApiKey}`,
        Accept: 'application/json',
      },
      body: JSON.stringify({
        text_prompts: [
          { text: imagePrompt, weight: 1 },
          { text: NEGATIVE_PROMPT, weight: -1.5 },
        ],
        cfg_scale: 8,
        height: 1024,
        width: 1024,
        samples: 1,
        steps: 35,
        style_preset: 'photographic',
      }),
    }
  );

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Stability AI error: ${err}`);
  }

  const data = await response.json();
  const artifact = data.artifacts?.[0];
  if (!artifact?.base64) throw new Error('No image data from Stability AI');

  return {
    url: `data:image/png;base64,${artifact.base64}`,
    provider: 'stability',
    model: 'sdxl-1024-v1-0',
  };
}

/** Legacy demo placeholder — must not be shown as a successful artwork. */
export function isPlaceholderImageUrl(url) {
  return (
    typeof url === 'string' &&
    (url.startsWith('data:image/svg+xml') || url.includes('provider=placeholder'))
  );
}

export async function generateImage(userPrompt, style, language) {
  let visualScene = await interpretPromptForVisuals(userPrompt, language);

  if (!config.fastMode && isGeminiConfigured() && language !== 'en') {
    visualScene = await ensureEnglishVisualPrompt(visualScene, language);
  }

  const imagePrompt = config.fastMode
    ? buildFastImagePrompt(visualScene, style)
    : buildImagePrompt(visualScene, style, 'en');

  console.log(`→ Visual scene: ${visualScene.slice(0, 120)}...`);

  if (config.fastMode && isPollinationsEnabled()) {
    const result = await generateWithPollinations(imagePrompt);
    if (isPlaceholderImageUrl(result.url)) {
      throw new Error('Provider returned a placeholder image');
    }
    console.log(`✓ Image generated via ${result.provider} (${result.model}) [fast]`);
    return result;
  }

  const providers = [];
  const useGeminiImage = isGeminiConfigured() && !config.skipGeminiImage;

  const addPollinations = () => {
    if (isPollinationsEnabled()) providers.push(() => generateWithPollinations(imagePrompt));
  };
  const addGemini = () => {
    if (useGeminiImage) providers.push(() => geminiGenerateImage(imagePrompt));
  };
  const addOpenAI = () => {
    if (config.openaiApiKey) providers.push(() => generateWithOpenAI(imagePrompt));
  };
  const addStability = () => {
    if (config.stabilityApiKey) providers.push(() => generateWithSDXL(imagePrompt));
  };

  if (config.preferPollinations) {
    addPollinations();
    addGemini();
    addOpenAI();
    addStability();
  } else {
    addGemini();
    addOpenAI();
    addStability();
    addPollinations();
  }

  if (providers.length === 0) {
    throw new Error(
      'No image generation providers available. Set GEMINI_API_KEY, OPENAI_API_KEY, STABILITY_API_KEY, or enable POLLINATIONS_ENABLED.'
    );
  }

  let lastError = null;

  for (const provider of providers) {
    try {
      const result = await provider();
      if (isPlaceholderImageUrl(result.url)) {
        throw new Error('Provider returned a placeholder image');
      }
      console.log(`✓ Image generated via ${result.provider} (${result.model})`);
      return result;
    } catch (err) {
      console.error(`✗ Provider failed: ${err.message?.slice(0, 200)}`);
      lastError = err;
      if (isQuotaOrBillingError(err) && !config.skipGeminiImage) {
        console.warn('→ Skipping remaining Gemini image attempts (quota/billing)');
      }
    }
  }

  const hint = lastError?.message?.includes('429')
    ? ' Gemini quota exceeded — add billing at https://ai.dev or wait for quota reset.'
    : lastError?.message?.includes('paid plans')
      ? ' Imagen requires a paid Google AI plan.'
      : '';

  throw new Error(
    `All image providers failed.${hint} Last error: ${lastError?.message || 'unknown'}`
  );
}
