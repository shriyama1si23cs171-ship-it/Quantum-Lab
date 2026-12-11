/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Brand palette
        navy: {
          950: '#0B1020',
          900: '#111A2E',
          800: '#172238',
          700: '#1E2D47',
          600: '#253656',
        },
        violet: {
          DEFAULT: '#8B7CFF',
          light: '#A99DFF',
          dark: '#6B5AE8',
        },
        cyan: {
          accent: '#43D9E6',
          light: '#7AE8F0',
          dark: '#2BBDCA',
        },
        success: '#42C99A',
        warning: '#F0B65A',
        text: {
          primary: '#F4F6FC',
          secondary: '#A7B2C8',
          muted: '#6B7A99',
        },
        border: {
          DEFAULT: 'rgba(139,124,255,0.15)',
          subtle: 'rgba(167,178,200,0.08)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        heading: ['Manrope', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'card-gradient': 'linear-gradient(135deg, #172238 0%, #1E2D47 100%)',
      },
      boxShadow: {
        'card': '0 1px 3px rgba(0,0,0,0.4), 0 0 0 1px rgba(139,124,255,0.1)',
        'card-hover': '0 4px 16px rgba(0,0,0,0.5), 0 0 0 1px rgba(139,124,255,0.25)',
        'glow-violet': '0 0 20px rgba(139,124,255,0.2)',
        'glow-cyan': '0 0 20px rgba(67,217,230,0.2)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 3s linear infinite',
      },
      borderRadius: {
        'card': '12px',
        'pill': '9999px',
      },
    },
  },
  plugins: [],
}
