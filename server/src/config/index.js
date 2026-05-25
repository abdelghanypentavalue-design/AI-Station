function env(key, fallback = '') {
  return process.env[key] || fallback;
}

export const config = {
  get port() {
    return parseInt(env('PORT', '3001'), 10);
  },
  get nodeEnv() {
    return env('NODE_ENV', 'development');
  },
  get clientUrl() {
    return env('CLIENT_URL', 'http://localhost:5173');
  },
  get geminiApiKey() {
    return env('GEMINI_API_KEY');
  },
  get openaiApiKey() {
    return env('OPENAI_API_KEY');
  },
  get stabilityApiKey() {
    return env('STABILITY_API_KEY');
  },
  get adminPassword() {
    return env('ADMIN_PASSWORD', 'admin123');
  },
  get jwtSecret() {
    return env('JWT_SECRET', 'shutter-studio-secret-change-me');
  },
  get pollinationsEnabled() {
    return env('POLLINATIONS_ENABLED', 'true') !== 'false';
  },
  get preferPollinations() {
    return env('PREFER_POLLINATIONS', 'true') !== 'false';
  },
  get skipGeminiImage() {
    return env('SKIP_GEMINI_IMAGE', 'false') === 'true';
  },
  get pollinationsModel() {
    return env('POLLINATIONS_MODEL', 'flux');
  },
  get pollinationsWidth() {
    return parseInt(env('POLLINATIONS_WIDTH', '1024'), 10);
  },
  get pollinationsHeight() {
    return parseInt(env('POLLINATIONS_HEIGHT', '1024'), 10);
  },
  get fastCaptions() {
    return env('FAST_CAPTIONS', 'true') !== 'false';
  },
  /** Event mode: skip slow LLM calls, smaller/faster images, show preview ASAP */
  get fastMode() {
    return env('FAST_MODE', 'true') !== 'false';
  },
  get pollinationsFastModel() {
    return env('POLLINATIONS_FAST_MODEL', 'turbo');
  },
  get pollinationsEnhance() {
    return env('POLLINATIONS_ENHANCE', 'false') === 'true';
  },
  get imageTimeoutMs() {
    return parseInt(env('IMAGE_TIMEOUT_MS', '55000'), 10);
  },
  maxQueueSize: 100,
  generationTimeout: parseInt(env('GENERATION_TIMEOUT_MS', '90000'), 10),
};
