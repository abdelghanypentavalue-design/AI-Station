/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        purple: {
          950: '#0a0014',
          900: '#12001f',
          850: '#1a0030',
          800: '#2d0052',
          700: '#4a0080',
          600: '#6b21a8',
          500: '#7c3aed',
          400: '#9333ea',
          300: '#a855f7',
          200: '#c084fc',
          100: '#e9d5ff',
          50: '#f5f3ff',
        },
        glow: {
          purple: '#9333ea',
          pink: '#ec4899',
          blue: '#6366f1',
        },
      },
      fontFamily: {
        display: ['Orbitron', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        arabic: ['Noto Sans Arabic', 'Inter', 'sans-serif'],
      },
      animation: {
        'pulse-glow': 'pulse-glow 3s ease-in-out infinite',
        'float': 'float 6s ease-in-out infinite',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { opacity: '0.4', transform: 'scale(1)' },
          '50%': { opacity: '0.8', transform: 'scale(1.05)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-20px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        glow: '0 0 40px rgba(147, 51, 234, 0.3)',
        'glow-lg': '0 0 80px rgba(147, 51, 234, 0.4)',
        'glow-xl': '0 0 120px rgba(147, 51, 234, 0.5)',
        glass: '0 8px 32px rgba(0, 0, 0, 0.3)',
      },
    },
  },
  plugins: [],
};
