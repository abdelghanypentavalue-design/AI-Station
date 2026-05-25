import { motion } from 'framer-motion';
import { soundEngine } from '@/utils/sound';
import { cn } from '@/utils';

interface ButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost';
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit';
  size?: 'sm' | 'md' | 'lg';
}

export default function Button({
  children,
  onClick,
  variant = 'primary',
  className,
  disabled,
  type = 'button',
  size = 'md',
}: ButtonProps) {
  const sizeClasses = {
    sm: 'px-5 py-2.5 text-xs',
    md: 'px-8 py-4 text-sm',
    lg: 'px-10 py-5 text-base',
  };

  const variantClasses = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    ghost: 'px-6 py-3 rounded-xl text-purple-300 hover:text-white hover:bg-white/5 transition-all duration-300',
  };

  return (
    <motion.button
      type={type}
      className={cn(variantClasses[variant], sizeClasses[size], className)}
      onClick={() => {
        soundEngine.playClick();
        onClick?.();
      }}
      disabled={disabled}
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.97 }}
      onMouseEnter={() => !disabled && soundEngine.playHover()}
    >
      {children}
    </motion.button>
  );
}
