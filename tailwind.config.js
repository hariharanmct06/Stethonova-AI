/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#F6F9FC',
        surface: '#FFFFFF',
        brand: {
          50: '#F0F6FE',
          100: '#EAF3FF',
          200: '#D5E6FE',
          300: '#A9CEFC',
          400: '#75B1FA',
          500: '#4290F5',
          600: '#1565D8', // Primary Blue
          700: '#1052B3',
          800: '#0E4493',
          900: '#113A76',
        },
        primary: {
          DEFAULT: '#1565D8',
          soft: '#EAF3FF',
          hover: '#1052B3',
        },
        accent: {
          orange: '#F28C28',
          'orange-soft': '#FEF4EB',
          'orange-hover': '#D9771B',
          green: '#16845B',
          'green-soft': '#E8F5EE',
          'green-hover': '#116C4A',
        },
        navy: {
          primary: '#14243B',
          secondary: '#58677D',
          muted: '#8A99AD',
        },
        border: {
          DEFAULT: '#DDE6F0',
          subtle: '#EDF2F7',
          strong: '#CBD5E1',
        }
      },
      borderRadius: {
        'card': '18px',
      },
      boxShadow: {
        'subtle': '0 2px 8px -2px rgba(20, 36, 59, 0.05), 0 1px 3px -1px rgba(20, 36, 59, 0.03)',
        'card': '0 4px 16px -4px rgba(20, 36, 59, 0.06), 0 1px 4px -1px rgba(20, 36, 59, 0.04)',
        'modal': '0 16px 36px -8px rgba(20, 36, 59, 0.16), 0 4px 12px -2px rgba(20, 36, 59, 0.08)',
      },
      fontFamily: {
        sans: ['Inter', 'Manrope', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
