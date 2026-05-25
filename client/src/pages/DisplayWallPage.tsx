import { useEffect, useState, useCallback, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api } from '@/lib/api';
import { connectDisplay } from '@/lib/socket';
import { useArtworkStore, useAppStore } from '@/stores';
import { soundEngine } from '@/utils/sound';
import { getArtworkCaption, getCaptionDirection } from '@/utils/artwork';
import type { Artwork } from '@/types';

const DisplayScene3D = lazy(() => import('@/components/DisplayScene3D'));

function FloatingCard({ artwork, index }: { artwork: Artwork; index: number }) {
  const caption = getArtworkCaption(artwork);
  const captionDir = getCaptionDirection(artwork);
  const duration = 15 + (index % 5) * 3;
  const delay = (index % 7) * 0.5;

  return (
    <motion.div
      className="absolute gpu"
      style={{
        left: `${10 + (index * 17) % 75}%`,
        top: `${5 + (index * 23) % 70}%`,
        zIndex: artwork.is_pinned ? 50 : 10 + (index % 20),
      }}
      initial={{ opacity: 0, scale: 0.5 }}
      animate={{
        opacity: 1,
        scale: artwork.scale || 1,
        y: [0, -20, 0, 15, 0],
        x: [0, 10, -5, 8, 0],
        rotateZ: [0, 1, -1, 0.5, 0],
      }}
      transition={{
        opacity: { duration: 1, delay },
        scale: { duration: 0.8, delay },
        y: { duration, repeat: Infinity, ease: 'easeInOut', delay },
        x: { duration: duration * 1.3, repeat: Infinity, ease: 'easeInOut', delay },
        rotateZ: { duration: duration * 0.8, repeat: Infinity, ease: 'easeInOut', delay },
      }}
    >
      <div className="relative group">
        <div className="absolute -inset-2 bg-purple-500/20 rounded-2xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

        <div className="relative glass-strong rounded-xl overflow-hidden w-[200px] md:w-[280px] lg:w-[320px] shadow-glow">
          {artwork.is_pinned && (
            <div className="absolute top-2 right-2 z-10 w-6 h-6 rounded-full bg-purple-500/80 flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 2a1 1 0 011 1v1.323l3.954 1.582 1.599-.8a1 1 0 01.894 1.79l-1.233.616 1.738 5.42a1 1 0 01-.285 1.05A3.989 3.989 0 0115 15a3.989 3.989 0 01-2.567-.944 1 1 0 01-.285-1.05l1.715-5.349L11 6.477V16h2a1 1 0 110 2H7a1 1 0 110-2h2V6.477L6.237 7.606l1.715 5.349a1 1 0 01-.285 1.05A3.989 3.989 0 015 15a3.989 3.989 0 01-2.567-.944 1 1 0 01-.285-1.05l1.738-5.42 1.233-.617a1 1 0 01.894-1.788l1.599.799L9 4.323V3a1 1 0 011-1z" />
              </svg>
            </div>
          )}

          <img
            src={artwork.image_url}
            alt={caption}
            className="w-full aspect-square object-cover"
            loading="lazy"
            decoding="async"
          />

          <div className="p-3 bg-gradient-to-t from-purple-950/95 via-purple-950/80 to-transparent absolute bottom-0 left-0 right-0">
            <p className="font-display text-xs tracking-wider text-purple-100 truncate">
              {artwork.user_name}
            </p>
            <p
              className="text-purple-200/80 text-[10px] leading-snug mt-1 line-clamp-3"
              dir={captionDir}
            >
              {caption}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function NewArtworkSpotlight({ artwork, onDone }: { artwork: Artwork; onDone: () => void }) {
  const caption = getArtworkCaption(artwork);
  const captionDir = getCaptionDirection(artwork);
  useEffect(() => {
    soundEngine.playGenerationComplete();
    const timer = setTimeout(onDone, 5000);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <motion.div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-purple-950/80 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        className="text-center max-w-2xl px-8"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 1.1, opacity: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      >
        <p className="font-display text-sm tracking-[0.4em] text-purple-400 uppercase mb-4">
          New Artwork
        </p>
        <motion.img
          src={artwork.image_url}
          alt={caption}
          className="w-full max-w-md mx-auto rounded-2xl shadow-glow-xl"
          initial={{ y: 40 }}
          animate={{ y: 0 }}
        />
        <h3 className="font-display text-2xl tracking-wider text-white mt-6 glow-text">
          {artwork.user_name}
        </h3>
        <p
          className="text-purple-200/90 mt-3 text-sm md:text-base max-w-lg mx-auto leading-relaxed"
          dir={captionDir}
        >
          {caption}
        </p>
      </motion.div>
    </motion.div>
  );
}

export default function DisplayWallPage() {
  const { artworks, setArtworks, addArtwork, removeArtwork, clearArtworks } = useArtworkStore();
  const soundEnabled = useAppStore((s) => s.soundEnabled);
  const [spotlight, setSpotlight] = useState<Artwork | null>(null);
  const [loaded, setLoaded] = useState(false);

  const loadArtworks = useCallback(async () => {
    try {
      const data = await api.getArtworks(200);
      setArtworks(data);
    } catch (err) {
      console.error('Failed to load artworks:', err);
    } finally {
      setLoaded(true);
    }
  }, [setArtworks]);

  useEffect(() => {
    loadArtworks();
    soundEngine.setEnabled(soundEnabled);
    soundEngine.resume();
    if (soundEnabled) soundEngine.startAmbient();

    const cleanup = connectDisplay((artwork) => {
      addArtwork(artwork);
      setSpotlight(artwork);
    });

    const handleDelete = (e: Event) => {
      const { id } = (e as CustomEvent).detail;
      removeArtwork(id);
    };
    const handleClear = () => clearArtworks();

    window.addEventListener('artwork:deleted', handleDelete);
    window.addEventListener('display:cleared', handleClear);

    return () => {
      cleanup();
      soundEngine.stopAmbient();
      window.removeEventListener('artwork:deleted', handleDelete);
      window.removeEventListener('display:cleared', handleClear);
    };
  }, [soundEnabled]);

  const visibleArtworks = artworks.filter((a) => !a.is_hidden);

  return (
    <div className="fixed inset-0 bg-purple-950 overflow-hidden">
      <div className="absolute inset-0 opacity-40">
        <Suspense fallback={null}>
          <DisplayScene3D artworks={visibleArtworks.slice(0, 30)} />
        </Suspense>
      </div>

      <div className="absolute inset-0 bg-gradient-radial from-purple-900/20 via-purple-950/60 to-purple-950/90 pointer-events-none" />

      <motion.div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage: 'radial-gradient(circle at 50% 50%, rgba(147,51,234,0.15) 0%, transparent 50%)',
        }}
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 10, repeat: Infinity }}
      />

      <header className="absolute top-0 left-0 right-0 z-50 p-6 flex items-center justify-between pointer-events-none">
        <div>
          <h1 className="font-display text-xl md:text-2xl tracking-[0.3em] glow-text">
            SHUTTER STUDIO
          </h1>
          <p className="text-purple-400/50 text-xs tracking-widest uppercase mt-1">
            Live AI Art Wall
          </p>
        </div>
        <div className="glass rounded-full px-4 py-2 pointer-events-auto">
          <span className="text-purple-300 text-sm font-display tracking-wider">
            {visibleArtworks.length} artworks
          </span>
        </div>
      </header>

      <div className="absolute inset-0 pt-24 pb-8">
        {!loaded ? (
          <div className="flex items-center justify-center h-full">
            <motion.div
              className="w-12 h-12 rounded-full border-2 border-purple-500/30 border-t-purple-400"
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            />
          </div>
        ) : visibleArtworks.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <motion.div
              className="text-center"
              animate={{ opacity: [0.4, 0.8, 0.4] }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              <div className="w-24 h-24 mx-auto mb-6 rounded-full border border-purple-500/20 flex items-center justify-center">
                <div className="w-8 h-8 rounded-full bg-purple-500/30 animate-pulse" />
              </div>
              <p className="font-display text-purple-400/60 tracking-wider">
                Waiting for artworks...
              </p>
              <p className="font-arabic text-purple-400/40 text-sm mt-2" dir="rtl">
                في انتظار الأعمال الفنية...
              </p>
            </motion.div>
          </div>
        ) : (
          <div className="relative w-full h-full">
            {visibleArtworks.map((artwork, i) => (
              <FloatingCard key={artwork.id} artwork={artwork} index={i} />
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {spotlight && (
          <NewArtworkSpotlight artwork={spotlight} onDone={() => setSpotlight(null)} />
        )}
      </AnimatePresence>

      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-purple-950 to-transparent pointer-events-none z-40" />
    </div>
  );
}
