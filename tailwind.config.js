/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#060709',
        surface: '#0D0F14',
        ink: {
          primary: '#EDEAE4',
          secondary: '#A6A29A',
        },
        signal: '#FF4D00',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      borderColor: {
        hairline: 'rgba(237, 234, 228, 0.12)',
      },
    },
  },
  plugins: [],
};
