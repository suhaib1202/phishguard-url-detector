/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        mono:    ['"JetBrains Mono"', 'monospace'],
        display: ['"Space Grotesk"', 'sans-serif'],
        body:    ['"Inter"', 'sans-serif'],
      },
      colors: {
        threat: {
          safe:     '#00d4aa',
          low:      '#4ade80',
          medium:   '#fbbf24',
          high:     '#f87171',
          critical: '#ff3366',
        },
        surface: {
          DEFAULT: '#0d1117',
          card:    '#161b22',
          border:  '#21262d',
          muted:   '#30363d',
        },
      },
      animation: {
        'pulse-slow':  'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'scan-line':   'scanLine 1.5s linear infinite',
        'fade-up':     'fadeUp 0.5s ease-out forwards',
      },
      keyframes: {
        scanLine: {
          '0%':   { top: '0%' },
          '100%': { top: '100%' },
        },
        fadeUp: {
          '0%':   { opacity: 0, transform: 'translateY(16px)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}