import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 950: '#07142F', 900: '#0A1B3F', 800: '#0F2A5F', 700: '#16397F', 600: '#1E4A9E' },
        ice: { 50: '#F4F9FF', 100: '#EAF4FF', 200: '#D3E8FF', 300: '#A9D2FF' },
      },
      fontFamily: { sans: ['var(--font-inter)', 'system-ui', 'sans-serif'] },
      boxShadow: { soft: '0 6px 24px -8px rgba(10,27,63,0.18)' },
    },
  },
  plugins: [],
};

export default config;
