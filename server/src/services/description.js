const STYLE_LABELS = {
  en: {
    portrait: 'Portrait Photography',
    landscape: 'Landscape Photography',
    abstract: 'Abstract Digital Art',
    architectural: 'Architectural Photography',
    anime: 'Anime Illustration',
    photorealistic: 'Hyperrealistic Photography',
    cinematic: 'Cinematic Photography',
    futuristic: 'Futuristic Digital Art',
    artistic: 'Fine Art Painting',
  },
  ar: {
    portrait: 'تصوير بورتريه',
    landscape: 'تصوير مناظر طبيعية',
    abstract: 'فن رقمي تجريدي',
    architectural: 'تصوير معماري',
    anime: 'رسم أنمي',
    photorealistic: 'تصوير واقعي فائق',
    cinematic: 'تصوير سينمائي',
    futuristic: 'فن رقمي مستقبلي',
    artistic: 'لوحة فنية',
  },
};

function buildLocalDescription(userPrompt, style, language) {
  const lang = language === 'ar' ? 'ar' : 'en';
  const styleLabel = STYLE_LABELS[lang][style] || STYLE_LABELS[lang].cinematic;
  const theme = userPrompt.trim().replace(/\s+/g, ' ').slice(0, 72);

  if (language === 'ar') {
    return `${styleLabel} — «${theme}» بإضاءة سينمائية بنفسجية وتفاصيل واقعية فائقة.`;
  }

  if (language === 'mixed') {
    return `${styleLabel} — "${theme}" in cinematic purple light. | مشهد سينمائي فاخر بإضاءة بنفسجية.`;
  }

  return `${styleLabel} — "${theme}" rendered with cinematic lighting and rich purple exhibition glow.`;
}

/** Instant caption — never blocks on external APIs (event-safe). */
export async function generateDisplayDescription(userPrompt, style, language) {
  return buildLocalDescription(userPrompt, style, language);
}

export { buildLocalDescription };
