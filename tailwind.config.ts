import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        wine: {
          50: '#fdf2f3',
          100: '#f8dde1',
          200: '#eeb8c0',
          300: '#dd8793',
          400: '#c65563',
          500: '#a8283a',
          600: '#8f0f22',
          700: '#840016',
          800: '#650011',
          900: '#47000c',
        },
        ivory: '#f4f5f0',
        ink: '#000000',
      },
      fontFamily: {
        display: ['var(--font-playfair)', 'var(--font-serif-kr)', 'serif'],
        sans: ['var(--font-sans-kr)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(71, 0, 12, 0.05), 0 8px 24px -12px rgba(71, 0, 12, 0.18)',
      },
    },
  },
  plugins: [],
}
export default config
