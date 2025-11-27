export const theme = {
  colors: {
    // Backgrounds
    background: '#1a1a1a',
    backgroundLight: '#2a2a2a',

    // Borders
    border: '#555',

    // Text
    text: '#fff',
    textSecondary: '#ccc',
    textMuted: '#888',

    // Status
    error: '#f55',

    // Accents
    accent: '#4a7',
    accentHover: '#5a9ae9',
  },

  spacing: {
    xs: '4px',
    sm: '8px',
    md: '12px',
    lg: '16px',
  },

  fontSize: {
    sm: '12px',
    md: '14px',
  },

  panel: {
    width: '200px',
  },
} as const;

export type Theme = typeof theme;
