import { motion } from 'framer-motion';
import GlassCard from './GlassCard';

interface QRCodeProps {
  url: string;
  label?: string;
}

export default function QRCodeDisplay({ url, label = 'Scan to Create' }: QRCodeProps) {
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(url)}&bgcolor=0a0014&color=e9d5ff&margin=10`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 3.2, duration: 0.6 }}
    >
      <GlassCard className="p-5 text-center inline-block" animate={false}>
        <img src={qrUrl} alt="QR Code" className="w-40 h-40 mx-auto rounded-lg" />
        <p className="font-display text-xs tracking-[0.3em] text-purple-300 uppercase mt-3">
          {label}
        </p>
        <p className="text-purple-400/40 text-[10px] mt-1 truncate max-w-[160px]">{url}</p>
      </GlassCard>
    </motion.div>
  );
}
