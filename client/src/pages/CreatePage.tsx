import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import ParticleField from '@/components/ParticleField';
import GlassCard from '@/components/GlassCard';
import Button from '@/components/Button';
import LoadingAnimation from '@/components/LoadingAnimation';
import ModerationMessage from '@/components/ModerationMessage';
import { api } from '@/lib/api';
import { connectUser } from '@/lib/socket';
import { useGenerationStore } from '@/stores';
import { detectTextDirection, downloadImage, shareImage } from '@/utils';
import { isPlaceholderImageUrl } from '@/utils/image';
import { getArtworkCaption, getCaptionDirection, getStyleLabel } from '@/utils/artwork';
import type { Artwork } from '@/types';
import { soundEngine } from '@/utils/sound';

export default function CreatePage() {
  const navigate = useNavigate();
  const [userName, setUserName] = useState('');
  const [prompt, setPrompt] = useState('');
  const [liveCaption, setLiveCaption] = useState('');
  const [liveStyle, setLiveStyle] = useState('');
  const [liveLanguage, setLiveLanguage] = useState('en');
  const {
    status,
    artworkId,
    artwork,
    error,
    moderationMessage,
    setStatus,
    setArtworkId,
    setArtwork,
    setError,
    setModerationMessage,
    reset,
  } = useGenerationStore();

  const promptDir = detectTextDirection(prompt);
  const isGenerating = ['submitting', 'queued', 'generating'].includes(status);

  useEffect(() => {
    soundEngine.resume();
    return () => {
      if (status === 'idle') reset();
    };
  }, []);

  const showResult = useCallback((art: Artwork, playSound = true) => {
    if (isPlaceholderImageUrl(art.image_url)) {
      setError('Image generation failed. Please try again.');
      setStatus('failed');
      soundEngine.playError();
      return;
    }
    setArtwork(art);
    setStatus('completed');
    if (playSound) soundEngine.playGenerationComplete();
  }, [setArtwork, setStatus, setError]);

  useEffect(() => {
    if (!artworkId || status === 'completed' || status === 'failed') return;

    const cleanup = connectUser(artworkId, {
      onStarted: () => {
        setStatus('generating');
        soundEngine.playGenerationStart();
      },
      onCaption: (caption, style, language) => {
        setLiveCaption(caption);
        setLiveStyle(style);
        setLiveLanguage(language);
      },
      onPreview: (art) => {
        showResult(art, true);
      },
      onCompleted: (art) => {
        showResult(art, false);
      },
      onFailed: (err) => {
        setError(err);
        setStatus('failed');
        soundEngine.playError();
      },
    });

    let missingPolls = 0;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const poll = async () => {
      try {
        const art = await api.getArtwork(artworkId);
        missingPolls = 0;

        if (art.image_url && (art.status === 'completed' || art.status === 'generating')) {
          showResult(art, art.status === 'completed');
          if (pollTimer) clearInterval(pollTimer);
        } else if (art.status === 'failed') {
          setError('Generation failed. Please try again.');
          setStatus('failed');
          if (pollTimer) clearInterval(pollTimer);
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : '';
        if (message.includes('not found') || message.includes('404')) {
          missingPolls += 1;
          if (missingPolls >= 5) {
            setError(
              'Lost connection to your artwork (server may have restarted). Please create again.'
            );
            setStatus('failed');
            if (pollTimer) clearInterval(pollTimer);
          }
        }
      }
    };

    const startDelay = setTimeout(() => {
      poll();
      pollTimer = setInterval(poll, 4000);
    }, 5000);

    return () => {
      cleanup();
      clearTimeout(startDelay);
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [artworkId, status, showResult]);

  const handleSubmit = useCallback(async () => {
    if (!userName.trim() || !prompt.trim()) return;

    setStatus('submitting');
    setError(null);
    setModerationMessage(null);
    soundEngine.playSubmit();

    try {
      const result = await api.generate(userName.trim(), prompt.trim());

      if (result.moderated && result.message) {
        setModerationMessage(result.message);
        setStatus('moderated');
        return;
      }

      if (result.artworkId) {
        setArtworkId(result.artworkId);
        if (result.displayDescription) {
          setLiveCaption(result.displayDescription);
          setLiveStyle(result.style || '');
          setLiveLanguage(result.language || 'en');
        }
        if (result.artwork) {
          setArtwork(result.artwork);
        }
        setStatus('queued');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setStatus('failed');
      soundEngine.playError();
    }
  }, [userName, prompt]);

  const handleDownload = () => {
    if (!artwork?.image_url) return;
    downloadImage(artwork.image_url, `shutter-studio-${artwork.user_name}.png`);
    soundEngine.playClick();
  };

  const handleShare = async () => {
    if (!artwork?.image_url) return;
    const shared = await shareImage(
      artwork.image_url,
      'Shutter Studio',
      `AI artwork by ${artwork.user_name}: ${getArtworkCaption(artwork)}`
    );
    if (!shared) handleDownload();
  };

  const handleReset = () => {
    reset();
    setUserName('');
    setPrompt('');
    setLiveCaption('');
    setLiveStyle('');
    setLiveLanguage('en');
  };

  return (
    <div className="relative min-h-dvh">
      <ParticleField count={300} />

      <div className="relative z-10 max-w-lg mx-auto px-5 py-8 min-h-dvh flex flex-col">
        <motion.header
          className="flex items-center justify-between mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <button
            onClick={() => navigate('/')}
            className="text-purple-400 hover:text-white transition-colors p-2"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <h1 className="font-display text-sm tracking-[0.3em] text-purple-300 uppercase">
            Shutter Studio
          </h1>
          <div className="w-10" />
        </motion.header>

        <AnimatePresence mode="wait">
          {status === 'idle' && (
            <motion.div
              key="form"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col gap-6"
            >
              <div className="text-center mb-2">
                <h2 className="font-display text-2xl tracking-wider glow-text mb-2">
                  Create Your Art
                </h2>
                <p className="text-purple-300/60 text-sm">
                  Share what's on your mind — in Arabic or English
                </p>
                <p className="font-arabic text-purple-300/60 text-sm mt-1" dir="rtl">
                  شاركنا ما يدور في ذهنك
                </p>
              </div>

              <GlassCard className="p-6 space-y-5">
                <div>
                  <label className="block text-purple-300/70 text-xs tracking-wider uppercase mb-2">
                    Your Name / اسمك
                  </label>
                  <input
                    type="text"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="Enter your name"
                    className="input-field"
                    maxLength={50}
                  />
                </div>

                <div>
                  <label className="block text-purple-300/70 text-xs tracking-wider uppercase mb-2">
                    Your Prompt / فكرتك
                  </label>
                  <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Describe your vision... / صف رؤيتك..."
                    className="input-field min-h-[120px] resize-none"
                    dir={promptDir}
                    maxLength={500}
                  />
                  <p className="text-purple-400/30 text-xs mt-1 text-right">
                    {prompt.length}/500
                  </p>
                </div>

                <Button
                  onClick={handleSubmit}
                  disabled={!userName.trim() || !prompt.trim()}
                  className="w-full"
                >
                  Generate Artwork
                </Button>
              </GlassCard>
            </motion.div>
          )}

          {isGenerating && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col gap-4"
            >
              {liveCaption && (
                <GlassCard className="p-5 space-y-2">
                  <p className="font-display text-purple-200 tracking-wider text-sm">
                    {userName || 'Your'} exhibition caption
                  </p>
                  <p
                    className="text-purple-100/90 text-sm leading-relaxed"
                    dir={liveLanguage === 'ar' ? 'rtl' : liveLanguage === 'mixed' ? 'auto' : 'ltr'}
                  >
                    {liveCaption}
                  </p>
                  {liveStyle && (
                    <p className="text-purple-400/40 text-xs uppercase tracking-wider">
                      {getStyleLabel(liveStyle)}
                    </p>
                  )}
                </GlassCard>
              )}
              <GlassCard className="p-6">
                <LoadingAnimation
                  text={
                    status === 'submitting'
                      ? 'Submitting...'
                      : status === 'queued'
                        ? 'Creating your image...'
                        : 'Almost ready...'
                  }
                />
              </GlassCard>
            </motion.div>
          )}

          {status === 'moderated' && moderationMessage && (
            <motion.div key="moderated" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <ModerationMessage message={moderationMessage} onRetry={handleReset} />
            </motion.div>
          )}

          {status === 'completed' && artwork && (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex-1 flex flex-col gap-6"
            >
              <GlassCard className="p-4 overflow-hidden" strong>
                <motion.img
                  src={artwork.image_url}
                  alt={artwork.prompt}
                  className="w-full rounded-xl"
                  loading="eager"
                  decoding="async"
                  fetchpriority="high"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.8 }}
                />
              </GlassCard>

              <GlassCard className="p-5 space-y-3">
                <p className="font-display text-purple-200 tracking-wider">{artwork.user_name}</p>
                <p
                  className="text-purple-100/90 text-sm leading-relaxed"
                  dir={getCaptionDirection(artwork)}
                >
                  {getArtworkCaption(artwork)}
                </p>
                <p className="text-purple-400/40 text-xs uppercase tracking-wider">
                  {getStyleLabel(artwork.detected_style)}
                </p>
              </GlassCard>

              <div className="flex gap-3">
                <Button onClick={handleDownload} variant="secondary" className="flex-1" size="sm">
                  Download
                </Button>
                <Button onClick={handleShare} variant="secondary" className="flex-1" size="sm">
                  Share
                </Button>
              </div>

              <Button onClick={handleReset} variant="ghost" className="w-full" size="sm">
                Create Another
              </Button>

              <p className="text-center text-purple-400/40 text-xs">
                Your artwork is now live on the display wall
              </p>
            </motion.div>
          )}

          {status === 'failed' && (
            <motion.div key="failed" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <GlassCard className="p-8 text-center">
                <p className="text-red-400 mb-6">{error || 'Generation failed'}</p>
                <Button onClick={handleReset} variant="secondary" size="sm">
                  Try Again
                </Button>
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
