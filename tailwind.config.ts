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
        ivory: "#FAF6EC",
        cream: "#F3E9D2",
        champagne: "#EDD9AC",
        charcoal: "#26231F",
        maroon: {
          DEFAULT: "#7B202C",
          dark: "#5D151F",
          light: "#9B3341",
        },
        gold: {
          DEFAULT: "#B88B32",
          light: "#E8C778",
          bright: "#DDA841",
          dark: "#8D661A",
        },
        saffron: "#C97222",
        beige: "#DDD0B3",
      },
      fontFamily: {
        serif: ["var(--font-cormorant)", "Cormorant Garamond", "Georgia", "serif"],
        sans: ["var(--font-dm-sans)", "DM Sans", "system-ui", "sans-serif"],
        gurmukhi: ["var(--font-gurmukhi)", "Noto Sans Gurmukhi", "sans-serif"],
      },
      letterSpacing: {
        editorial: "0.14em",
        luxury: "0.22em",
      },
      animation: {
        "fade-up": "fadeUp 0.6s cubic-bezier(0.22, 1, 0.36, 1) forwards",
        "fade-in": "fadeIn 0.4s ease-out forwards",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
