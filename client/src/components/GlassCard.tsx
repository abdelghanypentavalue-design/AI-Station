import { motion } from 'framer-motion';
import { cn } from '@/utils';
import type { ReactNode } from 'react';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  strong?: boolean;
  animate?: boolean;
}

export default function GlassCard({ children, className, strong, animate = true }: GlassCardProps) {
  const Wrapper = animate ? motion.div : 'div';
  const animProps = animate
    ? {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
      }
    : {};

  return (
    <Wrapper
      className={cn(
        'rounded-2xl gradient-border',
        strong ? 'glass-strong' : 'glass',
        className
      )}
      {...animProps}
    >
      {children}
    </Wrapper>
  );
}
