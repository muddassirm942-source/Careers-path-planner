/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'primary': '#3525cd',
        'secondary': '#006b5f',
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'ui-sans-serif', 'system-ui'],
        'jakarta': ['Plus Jakarta Sans', 'ui-sans-serif'],
        'epilogue': ['Epilogue', 'ui-sans-serif'],
      },
    },
  },
  plugins: [],
}
