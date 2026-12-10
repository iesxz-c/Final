/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/app/**/*.{ts,tsx}',
    './src/components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: '#070707',
        coal: '#0d0d0d',
        panel: '#141414',
        panel2: '#1b1b1b',
        line: '#2a2a2a',
        ember: '#ff7a18',
        embersoft: '#ffb37a',
        ash: '#a3a3a3',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-system', 'system-ui', 'Segoe UI', 'Arial', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Consolas', 'monospace'],
      },
      boxShadow: {
        card: '0 10px 30px rgba(0,0,0,0.45)',
      },
    },
  },
  plugins: [],
};
