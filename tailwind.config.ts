import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        pergamino: "#F3EFE8",
        hoja: "#FAF8F5",
        tinta: "#1E2421",
        piedra: "#E8E2D9",
        violeta: "#7C3AED",
        ambar: "#FEF08A",
        salvia: "#DCFCE7",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
        serif: ["Georgia", "Cambria", '"Times New Roman"', "Times", "serif"],
      },
      boxShadow: {
        hoja: "0 1px 3px rgba(30, 36, 33, 0.06), 0 8px 24px rgba(30, 36, 33, 0.04)",
        flotante: "0 10px 30px rgba(30, 36, 33, 0.16), 0 2px 6px rgba(30, 36, 33, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
