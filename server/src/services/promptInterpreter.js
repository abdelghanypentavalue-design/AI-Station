import OpenAI from 'openai';
import { config } from '../config/index.js';
import { getPromptCache, setPromptCache } from '../utils/promptCache.js';
import { geminiGenerateText, isGeminiConfigured } from './gemini.js';

let openai = null;

function getOpenAI() {
  if (!openai && config.openaiApiKey) {
    openai = new OpenAI({ apiKey: config.openaiApiKey });
  }
  return openai;
}

const SUBJECT_EXPANSIONS = {
  bmw: 'a luxury BMW sports car on a wet cinematic city street at night, headlights glowing, ultra realistic automotive photography',
  mercedes: 'a sleek Mercedes-Benz luxury sedan in a dramatic studio setting, ultra realistic automotive photography',
  ferrari: 'a red Ferrari supercar on a mountain road at golden hour, ultra realistic automotive photography',
  cairo: 'a breathtaking cinematic view of Cairo Egypt with pyramids and city skyline at sunset',
  dubai: 'a futuristic cinematic skyline of Dubai with Burj Khalifa and luxury architecture at blue hour',
  riyadh: 'a modern cinematic view of Riyadh Saudi Arabia with contemporary architecture and desert light',
  cat: 'a beautiful cat in a soft natural environment, ultra detailed fur, professional pet photography',
  dog: 'a majestic dog portrait in cinematic outdoor lighting, ultra detailed, professional photography',
  sunset: 'a breathtaking cinematic sunset over a dramatic landscape with rich golden and purple sky',
  ocean: 'a powerful cinematic ocean scene with waves and atmospheric light, ultra realistic seascape',
  space: 'a stunning cinematic deep space nebula scene with stars and cosmic light, ultra detailed',
  robot: 'a futuristic humanoid robot in a sci-fi environment with cinematic neon lighting',
  flower: 'an ultra macro cinematic photograph of beautiful flowers with soft bokeh and natural light',
};

const VISUAL_GUARDRAILS = `
CRITICAL RULES — MUST FOLLOW:
- Generate ONLY pure visual artwork: real scenes, objects, people, environments, and concepts
- NEVER include any text, words, letters, numbers, typography, captions, titles, logos as text, watermarks, signs, posters, banners, subtitles, or written language of any kind anywhere in the image
- NEVER create typography posters or prompt-text images
- Interpret the user's idea semantically and render it as a real photographic or cinematic visual scene
- Output in English (for the image generation model)
`.trim();

const INTERPRETER_SYSTEM = `You convert user prompts into detailed VISUAL-ONLY scene descriptions for a photorealistic AI image generator at a luxury art installation.

${VISUAL_GUARDRAILS}

Your output must:
- Describe ONLY what should be SEEN: subjects, environment, lighting, camera angle, mood, colors
- Expand short prompts semantically (e.g. "BMW" → cinematic BMW car scene, NOT the word BMW)
- Expand places (e.g. "Cyberpunk Cairo" → futuristic neon Cairo streets with real architecture)
- Use ultra realistic, cinematic, 8K, professional photography language
- Be 2-4 sentences, highly descriptive
- Output ONLY the English visual scene description, nothing else`;

/**
 * Gemini — primary interpreter (excellent Arabic/English understanding)
 */
async function interpretWithGemini(userPrompt, language) {
  if (!isGeminiConfigured()) return null;

  const langNote =
    language === 'ar'
      ? 'The user wrote in Arabic. Understand their meaning fully, output visual description in English.'
      : language === 'mixed'
        ? 'The user wrote mixed Arabic and English. Understand both, output visual description in English.'
        : '';

  const text = await geminiGenerateText(
    `${INTERPRETER_SYSTEM}\n${langNote}`,
    userPrompt
  );

  return text && text.length > 30 ? text : null;
}

/**
 * OpenAI — fallback interpreter
 */
async function interpretWithOpenAI(userPrompt, language) {
  const client = getOpenAI();
  if (!client) return null;

  const langNote =
    language === 'ar'
      ? 'The user wrote in Arabic — interpret their meaning and describe the visual scene in English.'
      : language === 'mixed'
        ? 'The user wrote mixed Arabic and English — interpret the full meaning visually in English.'
        : '';

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0.7,
    max_tokens: 250,
    messages: [
      { role: 'system', content: `${INTERPRETER_SYSTEM}\n${langNote}` },
      { role: 'user', content: userPrompt },
    ],
  });

  const text = response.choices[0]?.message?.content?.trim();
  return text && text.length > 30 ? text : null;
}

function interpretLocally(userPrompt) {
  const lower = userPrompt.toLowerCase().trim();
  const words = lower.split(/\s+/).filter(Boolean);

  if (/cyberpunk|cyber.?punk|ساiber|سايب/i.test(userPrompt)) {
    const placeWords = userPrompt
      .replace(/cyberpunk|cyber.?punk|futuristic|neon|ساiber|سايب/gi, '')
      .trim();
    if (placeWords.length > 1) {
      return `a futuristic cyberpunk version of ${placeWords}, neon-lit streets, holographic atmosphere, rain-slicked roads, towering architecture, cinematic sci-fi environment, ultra detailed, no readable text on signs`;
    }
    return 'a futuristic cyberpunk cityscape with neon streets, holographic atmosphere, rain and cinematic lighting, ultra detailed sci-fi environment';
  }

  for (const [key, expansion] of Object.entries(SUBJECT_EXPANSIONS)) {
    if (lower === key || (words.length <= 2 && lower.includes(key))) {
      return expansion;
    }
  }

  if (words.length === 1) {
    return `a ultra realistic cinematic photograph of ${userPrompt}, fully rendered visual subject in a dramatic environment with professional lighting and rich detail`;
  }

  if (words.length <= 3) {
    return `a ultra realistic cinematic visual scene of ${userPrompt}, fully rendered with dramatic environment, professional lighting, and photographic detail`;
  }

  return `a ultra realistic cinematic visual scene depicting ${userPrompt}, with dramatic environment, professional lighting, and photographic detail`;
}

export async function interpretPromptForVisuals(userPrompt, language) {
  const cacheKey = `interp:${language}:${userPrompt.trim().toLowerCase()}`;
  const cached = getPromptCache(cacheKey);
  if (cached) return cached;

  if (config.fastMode) {
    const local = interpretLocally(userPrompt);
    setPromptCache(cacheKey, local);
    return local;
  }

  const wordCount = userPrompt.trim().split(/\s+/).filter(Boolean).length;

  if (language === 'en' && wordCount <= 8) {
    const local = interpretLocally(userPrompt);
    setPromptCache(cacheKey, local);
    return local;
  }

  try {
    const geminiResult = await interpretWithGemini(userPrompt, language);
    if (geminiResult) {
      setPromptCache(cacheKey, geminiResult);
      return geminiResult;
    }
  } catch (err) {
    console.error('Gemini interpretation failed:', err.message);
  }

  try {
    const openaiResult = await interpretWithOpenAI(userPrompt, language);
    if (openaiResult) {
      setPromptCache(cacheKey, openaiResult);
      return openaiResult;
    }
  } catch (err) {
    console.error('OpenAI interpretation failed:', err.message);
  }

  const local = interpretLocally(userPrompt);
  setPromptCache(cacheKey, local);
  return local;
}

export { VISUAL_GUARDRAILS };
