/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        painel: "#23282d",
        hover: "#2e353b",
        linha: "#3a424a",
        suave: "#9aa5ae",
        texto: "#e8eaec",
        vermelho: "#ff3b30",
      },
    },
  },
  plugins: [],
};
