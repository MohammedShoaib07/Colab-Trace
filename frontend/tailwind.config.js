export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      colors: {
        page: "#F4F1EC",
        surface: "#FFFCF8",
        "surface-muted": "#F5EEE8",
        ink: "#1C0F08",
        "ink-secondary": "#6F5A4D",
        border: "#E9DFD5",
        brand: "#E8872F",
        "brand-hover": "#D9741A",
        "brand-deep": "#B45309",
        "dark-panel": "#1E0E06",
        success: "#3F8F5B",
        warning: "#D9962B",
        danger: "#C2410C",
        info: "#3B6EA8",
      },
      fontFamily: {
        heading: ["Bricolage Grotesque", "sans-serif"],
        display: ["Anton", "sans-serif"],
        sans: ["Inter", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      borderRadius: {
        card: "24px",
        panel: "28px",
        input: "14px",
      },
      boxShadow: {
        warm: "0 8px 30px rgba(60, 30, 10, 0.06)",
      },
    },
  },
  plugins: [],
}
