/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          50: '#f0f5fa',
          100: '#dce8f2',
          200: '#c1d7e8',
          300: '#93b8d6',
          400: '#5f93c0',
          500: '#3a75a6',
          600: '#2c5d8a',
          700: '#1F4E78',
          800: '#1c4265',
          900: '#173351',
        },
      },
    },
  },
  plugins: [],
};
