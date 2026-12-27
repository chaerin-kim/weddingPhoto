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
        archive: {
          cream: '#fff7e6',
          paper: '#fffcf7',
          ink: '#2d3a47',
          muted: '#55636f',
          line: '#ded9d1',
          rose: '#b46a72',
          'rose-ink': '#793d4b',
          blush: '#f7c8d3',
          petal: '#fbedf1',
          sage: '#a8b58a',
          leaf: '#eef1e5',
          sky: '#a9b7c6',
          powder: '#c9e1f0',
          frost: '#edf3f7',
          lavender: '#d8cae8',
          lilac: '#f1edf7',
        },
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
