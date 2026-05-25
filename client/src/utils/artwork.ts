import type { Artwork } from '@/types';
import { detectTextDirection } from './index';

const STYLE_LABELS: Record<string, string> = {
  portrait: 'Portrait Photography',
  landscape: 'Landscape Photography',
  abstract: 'Abstract Digital Art',
  architectural: 'Architectural Photography',
  anime: 'Anime Illustration',
  photorealistic: 'Hyperrealistic Photography',
  cinematic: 'Cinematic Photography',
  futuristic: 'Futuristic Digital Art',
  artistic: 'Fine Art Painting',
};

function buildFallbackCaption(artwork: Artwork): string {
  const style = STYLE_LABELS[artwork.detected_style] || 'Cinematic Photography';
  return `${style} — A visually captivating AI composition with dramatic lighting, rich purple tones, and premium exhibition-quality detail.`;
}

/** Returns the AI-styled gallery caption — never the raw user prompt. */
export function getArtworkCaption(artwork: Artwork): string {
  if (artwork.display_description?.trim()) {
    return artwork.display_description.trim();
  }
  return buildFallbackCaption(artwork);
}

export function getCaptionDirection(artwork: Artwork): 'rtl' | 'ltr' {
  if (artwork.display_description) {
    return detectTextDirection(artwork.display_description);
  }
  return artwork.prompt_language === 'ar' ? 'rtl' : 'ltr';
}

export function getStyleLabel(style: string): string {
  return STYLE_LABELS[style] || 'Cinematic';
}
