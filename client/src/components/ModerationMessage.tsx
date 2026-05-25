import { motion } from 'framer-motion';
import GlassCard from './GlassCard';
import Button from './Button';

interface ModerationMessageProps {
  message: { en: string; ar: string };
  onRetry: () => void;
}

export default function ModerationMessage({ message, onRetry }: ModerationMessageProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
    >
      <GlassCard className="p-8 text-center max-w-md mx-auto" strong>
        <motion.div
          className="w-16 h-16 mx-auto mb-6 rounded-full bg-purple-500/10 border border-purple-500/30 flex items-center justify-center"
          animate={{ boxShadow: ['0 0 20px rgba(147,51,234,0.2)', '0 0 40px rgba(147,51,234,0.4)', '0 0 20px rgba(147,51,234,0.2)'] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <svg className="w-8 h-8 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </motion.div>

        <h3 className="font-display text-xl tracking-wider text-purple-200 mb-4">
          Content Moderated
        </h3>

        <p className="text-purple-300/80 mb-3 leading-relaxed" dir="ltr">
          {message.en}
        </p>
        <p className="font-arabic text-purple-300/80 mb-8 leading-relaxed" dir="rtl">
          {message.ar}
        </p>

        <Button variant="secondary" onClick={onRetry} size="sm">
          Try Again
        </Button>
      </GlassCard>
    </motion.div>
  );
}
