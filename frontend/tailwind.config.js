/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: '#0a0908',
        coal: '#121110',
        panel: '#141210',
        panel2: '#1b1917',
        line: '#2b2825',
        ember: '#ff7a18',
        embersoft: '#ffb37a',
        ash: '#a8a29e',
      },
      fontFamily: {
        sans: ['"Segoe UI"', 'ui-sans-system', 'system-ui', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', '"Cascadia Mono"', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};
