import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';

export default function LogoAnimation() {
  const containerRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!particlesRef.current) return;

    const particles = particlesRef.current.querySelectorAll('.logo-particle');
    gsap.fromTo(
      particles,
      { opacity: 0, scale: 0, x: () => (Math.random() - 0.5) * 200, y: () => (Math.random() - 0.5) * 200 },
      {
        opacity: 1,
        scale: 1,
        x: 0,
        y: 0,
        duration: 1.5,
        stagger: 0.02,
        ease: 'power3.out',
        delay: 0.3,
      }
    );
  }, []);

  const particlePositions = Array.from({ length: 24 }, (_, i) => {
    const angle = (i / 24) * Math.PI * 2;
    const radius = 60 + Math.random() * 20;
    return {
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      delay: i * 0.03,
    };
  });

  return (
    <div ref={containerRef} className="relative flex flex-col items-center">
      <div ref={particlesRef} className="relative w-48 h-48 md:w-64 md:h-64">
        {particlePositions.map((pos, i) => (
          <div
            key={i}
            className="logo-particle absolute w-2 h-2 rounded-full bg-purple-400"
            style={{
              left: '50%',
              top: '50%',
              transform: `translate(${pos.x}px, ${pos.y}px)`,
              boxShadow: '0 0 10px rgba(147, 51, 234, 0.8)',
              opacity: 0,
            }}
          />
        ))}

        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.2, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="relative">
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-full border-2 border-purple-400/60 flex items-center justify-center shadow-glow-lg">
              <div className="w-10 h-10 md:w-14 md:h-14 rounded-full bg-gradient-to-br from-purple-400 to-purple-600 shadow-glow" />
            </div>
            <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-3 h-12 md:w-4 md:h-16 rounded-sm bg-gradient-to-b from-purple-400 to-purple-600 opacity-80" />
          </div>
        </motion.div>
      </div>

      <motion.div
        className="mt-8 text-center"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.6, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-bold tracking-wider glow-text">
          SHUTTER
        </h1>
        <h2 className="font-display text-2xl md:text-4xl lg:text-5xl font-light tracking-[0.3em] text-purple-300 mt-1">
          STUDIO
        </h2>
        <motion.p
          className="mt-4 text-purple-300/60 text-sm md:text-base tracking-widest uppercase font-light"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.2, duration: 1 }}
        >
          AI Interactive Experience
        </motion.p>
      </motion.div>
    </div>
  );
}
