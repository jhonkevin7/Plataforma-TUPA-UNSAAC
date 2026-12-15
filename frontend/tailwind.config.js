/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        unsaac: {
          red: '#6f1521',
          redDark: '#500f18',
          gold: '#c5a059',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 20px 40px rgba(0,0,0,.06)',
        btn: '0 10px 20px rgba(111,21,33,.18)',
      },
    },
  },
  plugins: [],
};
