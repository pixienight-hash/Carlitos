/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Warm obsidian / plum-charcoal backgrounds
        base: {
          900: '#0D090C',
          800: '#130E13',
          700: '#1A1319',
          600: '#221921',
          500: '#2B2029',
          400: '#3A2B37',
        },
        // Primary accent — editorial rose pink
        primary: {
          50: '#FFF1F6',
          100: '#FFE4EE',
          200: '#FEC8DC',
          300: '#FDA4C5',
          400: '#F472A0',
          500: '#DB3A72',
          600: '#C0265D',
          700: '#9F1B4B',
          800: '#82183F',
          900: '#520D27',
        },
        // Secondary accent — emerald/sage green
        secondary: {
          50: '#ECFDF5',
          100: '#D1FAE5',
          200: '#A7F3D0',
          300: '#6EE7B7',
          400: '#34D399',
          500: '#10B981',
          600: '#059669',
          700: '#047857',
          800: '#065F46',
          900: '#064E3B',
        },
        warning: {
          400: '#FBBF24',
          500: '#F59E0B',
          600: '#D97706',
        },
        danger: {
          400: '#F87171',
          500: '#EF4444',
          600: '#DC2626',
        },
        info: {
          400: '#60A5FA',
          500: '#3B82F6',
          600: '#2563EB',
        },
      },
      fontFamily: {
        sans: ['Manrope', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"EB Garamond"', 'Georgia', 'serif'],
      },
      borderRadius: {
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
      transitionTimingFunction: {
        'spring': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      animation: {
        'fade-in': 'fadeIn 0.35s ease-out',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
        'scale-in': 'scaleIn 0.28s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'ring-fill': 'ringFill 1s ease-out forwards',
        'shimmer': 'shimmer 2s linear infinite',
        'pop': 'pop 0.32s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'wiggle-pop': 'wigglePop 0.42s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'wave-slide': 'waveSlide 4.5s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.94)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        ringFill: {
          '0%': { strokeDashoffset: 'var(--ring-circumference)' },
          '100%': { strokeDashoffset: 'var(--ring-offset)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        pop: {
          '0%': { transform: 'scale(0.88)' },
          '55%': { transform: 'scale(1.16)' },
          '100%': { transform: 'scale(1)' },
        },
        wigglePop: {
          '0%': { transform: 'scale(0.9) rotate(0deg)' },
          '35%': { transform: 'scale(1.16) rotate(-7deg)' },
          '70%': { transform: 'scale(1.06) rotate(4deg)' },
          '100%': { transform: 'scale(1) rotate(0deg)' },
        },
        waveSlide: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
    },
  },
  plugins: [],
};
