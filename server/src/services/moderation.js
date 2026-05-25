import OpenAI from 'openai';
import { config } from '../config/index.js';

let openai = null;

function getOpenAI() {
  if (!openai && config.openaiApiKey) {
    openai = new OpenAI({ apiKey: config.openaiApiKey });
  }
  return openai;
}

const BLOCKED_CATEGORIES = new Set([
  'sexual/minors',
  'hate',
  'hate/threatening',
  'harassment/threatening',
  'self-harm/intent',
  'self-harm/instructions',
  'violence/graphic',
]);

/**
 * Moderate user prompt using OpenAI Moderation API
 */
export async function moderatePrompt(prompt) {
  if (config.fastMode) {
    return moderateLocally(prompt);
  }

  const client = getOpenAI();

  if (!client) {
    return moderateLocally(prompt);
  }

  try {
    const result = await client.moderations.create({
      model: 'omni-moderation-latest',
      input: prompt,
    });

    const flagged = result.results[0]?.flagged;
    const categories = result.results[0]?.categories || {};

    const blockedReasons = Object.entries(categories)
      .filter(([cat, isFlagged]) => isFlagged && BLOCKED_CATEGORIES.has(cat))
      .map(([cat]) => cat);

    if (flagged && blockedReasons.length > 0) {
      return {
        allowed: false,
        reason: blockedReasons[0],
        message: getModerationMessage(blockedReasons[0]),
      };
    }

    return { allowed: true };
  } catch (err) {
    console.error('Moderation API error, falling back to local:', err.message);
    return moderateLocally(prompt);
  }
}

function moderateLocally(prompt) {
  const lower = prompt.toLowerCase();

  const nsfwPatterns = [
    /\b(nude|naked|nsfw|porn|xxx|sexual)\b/i,
    /\b(عري|عار|جنس)\b/,
  ];

  const hatePatterns = [
    /\b(kill all|genocide|nazi|terrorist)\b/i,
  ];

  for (const pattern of nsfwPatterns) {
    if (pattern.test(lower)) {
      return {
        allowed: false,
        reason: 'sexual',
        message: getModerationMessage('sexual'),
      };
    }
  }

  for (const pattern of hatePatterns) {
    if (pattern.test(lower)) {
      return {
        allowed: false,
        reason: 'hate',
        message: getModerationMessage('hate'),
      };
    }
  }

  return { allowed: true };
}

function getModerationMessage(reason) {
  const messages = {
    sexual: {
      en: 'Your prompt contains content that cannot be generated. Please try a different creative idea.',
      ar: 'يحتوي طلبك على محتوى لا يمكن إنشاؤه. يرجى تجربة فكرة إبداعية مختلفة.',
    },
    hate: {
      en: 'Your prompt was flagged for inappropriate content. Please share something positive and creative.',
      ar: 'تم رفض طلبك لاحتوائه على محتوى غير مناسب. يرجى مشاركة شيء إيجابي وإبداعي.',
    },
    default: {
      en: 'This content cannot be processed. Please try a different prompt.',
      ar: 'لا يمكن معالجة هذا المحتوى. يرجى تجربة طلب مختلف.',
    },
  };

  const msg = messages[reason] || messages.default;
  return { en: msg.en, ar: msg.ar };
}
