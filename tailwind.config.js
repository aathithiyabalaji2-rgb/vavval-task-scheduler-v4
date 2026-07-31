/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        /* Accents resolve from CSS variables so the theme switcher re-skins
           every `primary-*` / `secondary-*` utility for free. */
        primary: {
          DEFAULT: 'rgb(var(--primary) / <alpha-value>)',
          50: 'rgb(var(--primary-400) / <alpha-value>)',
          400: 'rgb(var(--primary-400) / <alpha-value>)',
          500: 'rgb(var(--primary) / <alpha-value>)',
          600: 'rgb(var(--primary-600) / <alpha-value>)',
          700: 'rgb(var(--primary-600) / <alpha-value>)',
        },
        secondary: {
          DEFAULT: 'rgb(var(--secondary) / <alpha-value>)',
          400: 'rgb(var(--secondary-400) / <alpha-value>)',
          500: 'rgb(var(--secondary) / <alpha-value>)',
          600: 'rgb(var(--secondary-600) / <alpha-value>)',
        },
        accent: { DEFAULT: '#F9A826' },
        success: { DEFAULT: '#22C55E' },
        danger: { DEFAULT: '#EF4444' },
        warning: { DEFAULT: '#F59E0B' },
        bg: { DEFAULT: 'rgb(var(--bg-deep) / <alpha-value>)', deep: 'rgb(var(--bg-deep) / <alpha-value>)', night: 'rgb(var(--bg-night) / <alpha-value>)' },
        surface: { DEFAULT: 'rgb(var(--surface) / <alpha-value>)' },
        ink: { DEFAULT: 'rgb(var(--text) / <alpha-value>)', muted: 'rgb(var(--text-muted) / <alpha-value>)' },
      },
      fontFamily: {
        sans: ['Inter', 'SF Pro Display', '-apple-system', 'BlinkMacSystemFont', 'Poppins', 'Segoe UI', 'sans-serif'],
        display: ['Poppins', 'Inter', 'SF Pro Display', 'sans-serif'],
      },
      borderRadius: { glass: '25px', xl2: '20px', pill: '999px' },
      backdropBlur: { glass: '28px', heavy: '35px' },
      boxShadow: {
        glass: '0 20px 60px -20px rgba(2,6,23,0.85), inset 0 1px 0 0 rgba(255,255,255,0.14)',
        glow: '0 0 40px -8px rgba(139,92,246,0.55)',
        'glow-blue': '0 0 40px -8px rgba(96,165,250,0.5)',
        lift: '0 30px 80px -24px rgba(2,6,23,0.95), inset 0 1px 0 0 rgba(255,255,255,0.2)',
      },
      /* Decorative keyframes live in index.css so the FX tiers can disable
         them wholesale. Only the ones still referenced remain. */
      keyframes: {
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-12px)' } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
      },
      animation: {
        float: 'float 7s ease-in-out infinite',
        shimmer: 'shimmer 1.8s infinite',
      },
    },
  },
  plugins: [],
};
