import { GoogleGenAI } from '@google/genai';
import { config } from '../config/index.js';

let client = null;

const TEXT_MODELS = [
  'gemini-flash-lite-latest',
  'gemini-2.0-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
];

const NATIVE_IMAGE_MODELS = ['gemini-2.5-flash-image'];

const IMAGEN_MODELS = ['imagen-4.0-fast-generate-001'];

export function isQuotaOrBillingError(err) {
  const msg = String(err?.message || err || '');
  return /429|quota|rate.?limit|paid plans|RESOURCE_EXHAUSTED/i.test(msg);
}

export function isGeminiConfigured() {
  return Boolean(config.geminiApiKey);
}

export function getGeminiClient() {
  if (!client && config.geminiApiKey) {
    client = new GoogleGenAI({ apiKey: config.geminiApiKey });
  }
  return client;
}

async function tryModels(models, fn) {
  let lastError = null;
  for (const model of models) {
    try {
      return await fn(model);
    } catch (err) {
      console.error(`✗ Gemini ${model}: ${err.message?.slice(0, 120)}`);
      lastError = err;
      if (isQuotaOrBillingError(err)) break;
    }
  }
  throw lastError || new Error('All Gemini models failed');
}

/**
 * Generate text with Gemini (prompt interpretation, captions, translation)
 */
export async function geminiGenerateText(systemPrompt, userPrompt) {
  const ai = getGeminiClient();
  if (!ai) throw new Error('Gemini not configured');

  return tryModels(TEXT_MODELS, async (model) => {
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: 'user',
          parts: [{ text: `${systemPrompt}\n\n---\n\n${userPrompt}` }],
        },
      ],
      config: {
        temperature: 0.7,
        maxOutputTokens: 512,
      },
    });

    const text = response.text?.trim();
    if (!text) throw new Error('Empty Gemini response');
    return text;
  });
}

async function generateWithNativeImage(model, prompt) {
  const ai = getGeminiClient();

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `Generate a photorealistic image. ${prompt}. Pure visual scene only — absolutely NO text, words, letters, typography, captions, or watermarks anywhere in the image.`,
          },
        ],
      },
    ],
    config: {
      responseModalities: ['IMAGE'],
    },
  });

  const parts = response.candidates?.[0]?.content?.parts || [];
  const imagePart = parts.find((p) => p.inlineData?.data);

  if (!imagePart) throw new Error('No image in Gemini response');

  const mime = imagePart.inlineData.mimeType || 'image/png';
  return {
    url: `data:${mime};base64,${imagePart.inlineData.data}`,
    provider: 'google',
    model,
  };
}

async function generateWithImagen(model, prompt) {
  const ai = getGeminiClient();

  const response = await ai.models.generateImages({
    model,
    prompt: `${prompt}. Pure visual artwork only, no text, no words, no typography, no captions, no watermarks.`,
    config: {
      numberOfImages: 1,
      aspectRatio: '1:1',
      personGeneration: 'allow_adult',
    },
  });

  const imageBytes = response.generatedImages?.[0]?.image?.imageBytes;
  if (!imageBytes) throw new Error('No image bytes from Imagen');

  return {
    url: `data:image/png;base64,${imageBytes}`,
    provider: 'google',
    model,
  };
}

/**
 * Generate image — tries Gemini native image models, then Imagen 4
 */
export async function geminiGenerateImage(prompt) {
  if (!getGeminiClient()) throw new Error('Gemini not configured');

  try {
    return await tryModels(NATIVE_IMAGE_MODELS, (model) => generateWithNativeImage(model, prompt));
  } catch (nativeErr) {
    if (isQuotaOrBillingError(nativeErr)) throw nativeErr;
    console.warn('Native Gemini image unavailable, trying Imagen...');
  }

  return tryModels(IMAGEN_MODELS, (model) => generateWithImagen(model, prompt));
}

/**
 * Ensure visual prompt is in English for image models
 */
export async function ensureEnglishVisualPrompt(visualScene, originalLanguage) {
  if (originalLanguage === 'en') return visualScene;

  try {
    return await geminiGenerateText(
      'Translate this visual scene description to English for an AI image generator. Output ONLY the English visual description. Keep all visual details, camera terms, and styling.',
      visualScene
    );
  } catch {
    return visualScene;
  }
}
