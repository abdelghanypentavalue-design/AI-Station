/** Detect legacy demo placeholder SVGs (purple circles) — not real AI output. */
export function isPlaceholderImageUrl(url: string | undefined | null): boolean {
  return typeof url === 'string' && url.startsWith('data:image/svg+xml');
}
