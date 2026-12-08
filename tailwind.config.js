/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: 'rgb(var(--rgb-void) / <alpha-value>)',
        concrete: 'rgb(var(--rgb-concrete) / <alpha-value>)',
        mullion: 'rgb(var(--rgb-mullion) / <alpha-value>)',
        panel: 'rgb(var(--rgb-panel) / <alpha-value>)',
        ink: {
          primary: 'rgb(var(--rgb-ink-primary) / <alpha-value>)',
          secondary: 'rgb(var(--rgb-ink-secondary) / <alpha-value>)',
        },
        signal: 'rgb(var(--rgb-signal) / <alpha-value>)',
        signalInk: 'rgb(var(--rgb-signal-ink) / <alpha-value>)',
        telemetry: 'rgb(var(--rgb-telemetry) / <alpha-value>)',
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      borderColor: {
        hairline: 'var(--hairline)',
      },
    },
  },
  plugins: [],
};
