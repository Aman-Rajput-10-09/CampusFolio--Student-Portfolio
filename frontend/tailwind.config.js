/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#edf8f5",
          100: "#d5efe9",
          500: "#168479",
          600: "#096c64",
          700: "#095951",
          900: "#103f42",
        },
      },
    },
  },
  plugins: [],
};
