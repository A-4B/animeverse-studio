import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Restrained studio palette: near-black surfaces, violet/indigo accents.
        ink: {
          950: "#07070c",
          925: "#0b0b13",
          900: "#101019",
          850: "#15151f",
          800: "#1b1b28",
          700: "#252536",
          600: "#34344c",
        },
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(139,92,246,0.28), 0 18px 50px -20px rgba(99,102,241,0.55)",
      },
      backgroundImage: {
        "studio-radial":
          "radial-gradient(circle at 12% -10%, rgba(124,58,237,0.20), transparent 45%), radial-gradient(circle at 88% 0%, rgba(56,189,248,0.10), transparent 42%)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 220ms ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
