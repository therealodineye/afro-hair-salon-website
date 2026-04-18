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
        background: "#faf8f5",
        foreground: "#2c2c2c",
        primary: {
          DEFAULT: "#A85C28", // Burnished copper — matches logo
          dark: "#7D4319",
        },
        secondary: {
          green: "#1a3b2b", // Forest green
          brown: "#4a2c11", // Mahogany
        },
        accent: {
          DEFAULT: "#d4af37", // Soft gold
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
        serif: ["var(--font-playfair)", "serif"],
      },
    },
  },
  plugins: [],
};
export default config;
