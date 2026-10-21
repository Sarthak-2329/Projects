/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0B0F14',
        surface: '#121923',
        border: '#1F2A37',
        'border-focus': '#2B3848',
        'text-main': '#E6EDF3',
        'text-muted': '#9AA7B4',
        accent: {
          mint: '#3DDC97',
          'mint-dark': '#0B0F14',
          blue: '#7AA2F7',
        },
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'glow-mint': '0 0 20px -3px rgba(61, 220, 151, 0.25)',
        'glow-blue': '0 0 20px -3px rgba(122, 162, 247, 0.25)',
      },
    },
  },
  plugins: [],
}
