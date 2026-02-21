import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './lib/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        primary: '#1d1d1f',
        secondary: '#6e6e73',
        tertiary: '#aeaeb2',
        accent: '#0071e3',
        'green-apple': '#34c759',
        'red-apple': '#ff3b30',
        'amber-apple': '#ff9f0a',
        'purple-apple': '#af52de',
        'teal-apple': '#5ac8fa',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', 'SF Pro Text', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      borderRadius: {
        glass: '20px',
        'glass-sm': '14px',
        'glass-xs': '10px',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.8)',
        'glass-lg': '0 16px 48px rgba(0,0,0,0.10), 0 4px 16px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.9)',
        'glass-sm': '0 2px 12px rgba(0,0,0,0.06), 0 1px 4px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.7)',
      },
    },
  },
  plugins: [],
};

export default config;
