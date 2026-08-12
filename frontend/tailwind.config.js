
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        base: {
          950: '#0B0F0C',
          900: '#10150F',
          800: '#171D16',
          700: '#232B20',
        },
        olive: {
          400: '#8FA06A',
          500: '#6E8248',
          600: '#556435',
        },
        signal: '#D9A441',
      },
      fontFamily: {
        display: ['"IBM Plex Sans Condensed"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
};
