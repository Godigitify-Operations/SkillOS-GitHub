/**
 * Centralized theme color tokens matching CSS variables in src/app/globals.css
 * Used for Monaco editor themes, SVG strokes, and programmatic canvas rendering.
 */
export const THEME_COLORS = {
  // Studio & IDE Dark Theme
  studio: {
    bg: "#0C0B17",
    card: "#121025",
    cardHeader: "#16132D",
    panel: "#131222",
    panelBorder: "#211E3F",
    control: "#1B1739",
    controlBorder: "#2B2554",
    controlHover: "#25204D",
    muted: "#94A3B8",
    subtle: "#CBD5E1",
    accent: "#4F46E5",
    accentHover: "#4338CA",
    accentPurple: "#A491FF",
    editorBg: "#11101D",
    editorGutter: "#11101D",
    editorLine: "#17152B",
    editorSelection: "#2E2A54",
    editorSelectionAlt: "#342C67",
    editorActiveLine: "#C084FC",
    editorCursor: "#818CF8",
    editorComment: "#6B7280",
    editorString: "#34D399",
    editorNumber: "#F59E0B",
    editorForeground: "#E2E8F0",
    editorLineNumber: "#514C77",
  },
  // AI Assistant Drawer Theme
  ai: {
    bg: "#121026",
    card: "#171330",
    pill: "#1B1638",
    border: "#2A2254",
    pillBorder: "#342A68",
    pillHover: "#231C47",
    pillHoverBorder: "#403380",
    accent: "#6B42F6",
    accentEnd: "#4C3F76",
    accentBorder: "#855FF6",
    accentHover: "#5B35E3",
    textGlow: "#A492FF",
    textMuted: "#B8A8FF",
  },
  // Student Portal & Navbar
  portal: {
    bg: "#F6F7F9",
    canvas: "#F6F9FE",
    searchBg: "#EEF1F8",
    searchBorder: "#9A9A9A",
    themeBlue: "#2F49E2",
    themeBlueHover: "#253DCF",
  },
  // Course Feature Card Accents
  courses: {
    blueBorder: "#DCEAFC",
    blueGradStart: "#E4F2FE",
    blueBtn: "#2563EB",
    blueBtnHover: "#1D4ED8",
    greenBorder: "#BCECCE",
    greenGradStart: "#F3F9F5",
    greenGradEnd: "#D2F1D8",
    greenBtn: "#00875A",
    greenBtnHover: "#00704A",
    peachBorder: "#FFE7DC",
    peachBg: "#FFF8F5",
    darkText: "#0F172A",
    slateMuted: "#475569",
    slateDark: "#334155",
  },
} as const;

