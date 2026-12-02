// Сгенерировано scripts/generate-theme.mjs из tokens/tokens.json. Не править вручную.
/* eslint-disable */
export const tokens = {
  "light": {
    "bg": "#F6F8FB",
    "surface": "#FFFFFF",
    "surface-sunken": "#E8ECF3",
    "border": "#CDD7E4",
    "border-strong": "#6B85AA",
    "text": "#19222E",
    "text-secondary": "#4A6890",
    "text-disabled": "#7490B4",
    "primary": "#256D9D",
    "primary-pressed": "#1D567C",
    "primary-soft": "#E2EFF8",
    "on-primary": "#FFFFFF",
    "success": "#276B43",
    "success-soft": "#E6F4EC",
    "warning": "#886211",
    "warning-soft": "#FBF2DF",
    "danger": "#BA2F26",
    "danger-soft": "#F9E3E1",
    "accent-blue-soft": "#E2EFF8",
    "accent-blue-ink": "#1D567C",
    "accent-red-soft": "#F9E3E1",
    "accent-red-ink": "#A12921",
    "accent-amber-soft": "#FBF2DF",
    "accent-amber-ink": "#886211",
    "accent-lime-soft": "#EDF2C0",
    "accent-lime-ink": "#555D14",
    "accent-purple-soft": "#F6E3F7",
    "accent-purple-ink": "#722277",
    "focus": "#2E87C2"
  },
  "dark": {
    "bg": "#0E1621",
    "surface": "#151F2C",
    "surface-sunken": "#1C2838",
    "border": "#2A3A50",
    "border-strong": "#5F7898",
    "text": "#E8ECF3",
    "text-secondary": "#A2B5CD",
    "text-disabled": "#7490B4",
    "primary": "#51A1D6",
    "primary-pressed": "#8BC0E4",
    "primary-soft": "#1B3348",
    "on-primary": "#0E1621",
    "success": "#7FD1A3",
    "success-soft": "#173326",
    "warning": "#EFCC80",
    "warning-soft": "#3A2E14",
    "danger": "#E78F88",
    "danger-soft": "#3B1A17",
    "accent-blue-soft": "#16304A",
    "accent-blue-ink": "#9CCAEB",
    "accent-red-soft": "#3B1A17",
    "accent-red-ink": "#F2A49E",
    "accent-amber-soft": "#3A2E14",
    "accent-amber-ink": "#F0CF82",
    "accent-lime-soft": "#2B3110",
    "accent-lime-ink": "#D3E37A",
    "accent-purple-soft": "#3A1A3D",
    "accent-purple-ink": "#E2A6E7",
    "focus": "#8BC0E4"
  },
  "brand": {
    "blue": "#549CCC",
    "red": "#BD3025",
    "amber": "#E4AC2E",
    "lime": "#BDD233",
    "purple": "#952C9D"
  },
  "space": {
    "0": 0,
    "1": 4,
    "2": 8,
    "3": 12,
    "4": 16,
    "5": 20,
    "6": 24,
    "8": 32,
    "10": 40,
    "12": 48,
    "16": 64
  },
  "radius": {
    "sm": 8,
    "md": 12,
    "lg": 16,
    "xl": 24,
    "full": 999
  },
  "size": {
    "touch-min": 48,
    "icon": 24,
    "icon-s": 20,
    "gutter": 16,
    "tabbar": 64
  },
  "breakpoint": {
    "medium": 600,
    "expanded": 1024,
    "large": 1440,
    "content-max": 1200,
    "reading-max": 840
  },
  "duration": {
    "fast": 120,
    "base": 200,
    "slow": 320
  },
  "typography": {
    "display": {
      "family": "display",
      "weight": 800,
      "size": 32,
      "lineHeight": 38,
      "letterSpacing": -0.5,
      "uppercase": false
    },
    "h1": {
      "family": "display",
      "weight": 800,
      "size": 26,
      "lineHeight": 32,
      "letterSpacing": -0.3,
      "uppercase": false
    },
    "h2": {
      "family": "display",
      "weight": 700,
      "size": 21,
      "lineHeight": 28,
      "letterSpacing": -0.2,
      "uppercase": false
    },
    "h3": {
      "family": "display",
      "weight": 700,
      "size": 17,
      "lineHeight": 24,
      "letterSpacing": 0,
      "uppercase": false
    },
    "body": {
      "family": "text",
      "weight": 400,
      "size": 16,
      "lineHeight": 24,
      "letterSpacing": 0,
      "uppercase": false
    },
    "body-strong": {
      "family": "text",
      "weight": 600,
      "size": 16,
      "lineHeight": 24,
      "letterSpacing": 0,
      "uppercase": false
    },
    "body-s": {
      "family": "text",
      "weight": 400,
      "size": 14,
      "lineHeight": 20,
      "letterSpacing": 0,
      "uppercase": false
    },
    "label": {
      "family": "text",
      "weight": 600,
      "size": 15,
      "lineHeight": 20,
      "letterSpacing": 0,
      "uppercase": false
    },
    "caption": {
      "family": "text",
      "weight": 500,
      "size": 12,
      "lineHeight": 16,
      "letterSpacing": 0.1,
      "uppercase": false
    },
    "overline": {
      "family": "text",
      "weight": 700,
      "size": 11,
      "lineHeight": 16,
      "letterSpacing": 0.8,
      "uppercase": true
    }
  }
} as const;

export type ThemeName = 'light' | 'dark';
export type ColorRole = keyof typeof tokens.light;
export type TypeStyle = keyof typeof tokens.typography;
