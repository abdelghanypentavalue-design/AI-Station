import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import ParticleField from '@/components/ParticleField';
import LogoAnimation from '@/components/LogoAnimation';
import Button from '@/components/Button';
import QRCodeDisplay from '@/components/QRCodeDisplay';
import { soundEngine } from '@/utils/sound';
import { useAppStore } from '@/stores';

export default function IntroPage() {
  const navigate = useNavigate();
  const soundEnabled = useAppStore((s) => s.soundEnabled);

  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
    soundEngine.resume();
    if (soundEnabled) {
      const timer = setTimeout(() => soundEngine.startAmbient(), 2000);
      return () => {
        clearTimeout(timer);
        soundEngine.stopAmbient();
      };
    }
  }, [soundEnabled]);

  const handleNavigate = (path: string) => {
    soundEngine.playTransition();
    navigate(path);
  };

  return (
    <div className="relative min-h-dvh flex flex-col items-center justify-center overflow-hidden">
      <ParticleField count={600} />

      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-purple-950/20 to-purple-950/80 pointer-events-none" />

      <motion.div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full opacity-20"
        style={{
          background: 'radial-gradient(circle, rgba(147,51,234,0.4) 0%, transparent 70%)',
        }}
        animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.25, 0.15] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      />

      <div className="relative z-10 flex flex-col items-center px-6 py-12">
        <LogoAnimation />

        <motion.div
          className="mt-16 flex flex-col sm:flex-row gap-4 sm:gap-6"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2.5, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <Button onClick={() => handleNavigate('/create')} size="lg">
            Start Experience
          </Button>
          <Button variant="secondary" onClick={() => handleNavigate('/display')} size="lg">
            Open Display Wall
          </Button>
          <Button variant="ghost" onClick={() => handleNavigate('/admin')} size="sm">
            Admin
          </Button>
        </motion.div>

        <motion.p
          className="mt-12 text-purple-400/40 text-xs tracking-[0.2em] uppercase text-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 3, duration: 1 }}
        >
          Scan QR · Create · Watch Live
        </motion.p>

        <div className="mt-8">
          <QRCodeDisplay url={`${window.location.origin}/create`} />
        </div>
      </div>
    </div>
  );
}
