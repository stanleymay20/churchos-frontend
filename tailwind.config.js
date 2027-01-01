/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#17100c', tent: '#241811', linen: '#f7ecd9',
        // The original ChurchOS "scroll" scale
        scroll: { 50: '#fef7f0', 100: '#fdecd8', 200: '#fbd5b0', 300: '#f8b87d', 400: '#f59347', 500: '#f2751f', 600: '#e35a14', 700: '#bc4312', 800: '#963615', 900: '#7a2f16' },
      },
      fontFamily: { scroll: ['Cinzel', 'Georgia', 'serif'], body: ['Inter', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
