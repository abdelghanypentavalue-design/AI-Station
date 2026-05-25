/**
 * Detect primary language from prompt text (Arabic, English, or mixed)
 */
export function detectLanguage(text) {
  const arabicPattern = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const englishPattern = /[a-zA-Z]/;

  const hasArabic = arabicPattern.test(text);
  const hasEnglish = englishPattern.test(text);

  if (hasArabic && hasEnglish) return 'mixed';
  if (hasArabic) return 'ar';
  return 'en';
}

/**
 * Auto-detect best visual style from prompt content
 */
export function detectStyle(prompt) {
  const lower = prompt.toLowerCase();

  const styleMap = {
    portrait: ['portrait', 'face', 'person', 'selfie', 'man', 'woman', 'people', 'صورة', 'وجه', 'شخص', 'بورتريه', 'رجل', 'امرأة'],
    landscape: ['landscape', 'nature', 'mountain', 'ocean', 'forest', 'sunset', 'desert', 'منظر', 'طبيعة', 'جبل', 'بحر', 'غروب'],
    abstract: ['abstract', 'surreal', 'dream', 'fantasy', 'تجريدي', 'خيالي', 'حلم'],
    architectural: ['building', 'architecture', 'city', 'urban', 'street', 'مبنى', 'عمارة', 'مدينة', 'شارع'],
    anime: ['anime', 'manga', 'cartoon', 'أنمي', 'كرتون'],
    photorealistic: ['photo', 'realistic', 'real', 'photograph', 'hyperrealistic', 'واقعي', 'صورة حقيقية'],
    cinematic: ['cinematic', 'movie', 'film', 'epic', 'dramatic', 'سينمائي', 'فيلم', 'درامي'],
    futuristic: ['futuristic', 'cyber', 'cyberpunk', 'neon', 'tech', 'ai', 'robot', 'مستقبل', 'تقني', 'روبوت', 'سايب'],
    artistic: ['painting', 'art', 'watercolor', 'oil', 'رسم', 'فن', 'لوحة'],
  };

  const automotive = ['bmw', 'mercedes', 'ferrari', 'lamborghini', 'porsche', 'car', 'automobile', 'سيارة'];
  if (automotive.some((kw) => lower.includes(kw))) return 'photorealistic';

  for (const [style, keywords] of Object.entries(styleMap)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return style;
    }
  }

  return 'cinematic';
}

const STYLE_DESCRIPTORS = {
  portrait: 'professional portrait photography, studio lighting, shallow depth of field, lifelike skin texture',
  landscape: 'breathtaking landscape photography, golden hour, ultra wide angle, atmospheric depth',
  abstract: 'abstract digital art, flowing organic forms, vibrant colors, ethereal luminous atmosphere',
  architectural: 'architectural photography, dramatic perspective, modern design, environmental context',
  anime: 'anime art style, detailed illustration, vibrant colors, dynamic composition',
  photorealistic:
    'photorealistic, hyperdetailed, 8K UHD, professional photography, physically accurate lighting, sharp focus, natural skin and material textures',
  cinematic:
    'cinematic composition, dramatic lighting, film grain, anamorphic lens flare, movie still quality, professional color grading',
  futuristic: 'futuristic sci-fi environment, neon glow, holographic atmosphere, cyberpunk aesthetic',
  artistic: 'fine art painting, masterful brushwork, gallery quality, rich texture',
};

const ANTI_TEXT_DIRECTIVE = `
Pure visual artwork only. Absolutely NO text, NO words, NO letters, NO typography, NO captions, NO titles, NO watermarks, NO logos as text, NO signs with readable writing, NO posters, NO banners, NO subtitles, NO labels, NO written language anywhere in the image.
`.trim();

/**
 * Build the final image generation prompt from an interpreted visual scene
 */
/** Shorter prompt for fast event mode — less latency on free image APIs */
export function buildFastImagePrompt(visualScene, style) {
  const styleDesc = STYLE_DESCRIPTORS[style] || STYLE_DESCRIPTORS.cinematic;
  return [
    visualScene,
    styleDesc,
    'photorealistic, cinematic, sharp focus, highly detailed',
    ANTI_TEXT_DIRECTIVE,
  ].join('. ');
}

export function buildImagePrompt(visualScene, style, language) {
  const styleDesc = STYLE_DESCRIPTORS[style] || STYLE_DESCRIPTORS.cinematic;

  const langNote =
    language === 'ar'
      ? 'Middle Eastern cultural and environmental context where appropriate'
      : language === 'mixed'
        ? 'blend of Arabic and Middle Eastern visual cultural elements where appropriate'
        : '';

  return [
    visualScene,
    styleDesc,
    'ultra realistic, cinematic, masterpiece, highly detailed, sharp focus, professional color grading, HDR, award winning exhibition quality',
    'rich contrast, deep shadows, luminous highlights, dark purple ambient tones where natural',
    langNote,
    ANTI_TEXT_DIRECTIVE,
  ]
    .filter(Boolean)
    .join('. ');
}

export const NEGATIVE_PROMPT =
  'text, words, letters, typography, writing, font, caption, title, subtitle, watermark, logo text, signage, poster, banner, label, stamp, signature, readable text, alphabet, numbers, UI text, meme text, quote, speech bubble, book pages, newspaper, screen text, blurry, bad quality, distorted, ugly, deformed, disfigured, low quality, jpeg artifacts';
