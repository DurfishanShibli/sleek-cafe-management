export const colors = {
  background: '#0B1B2B',
  panel: '#13293D',
  raised: '#1D3A54',
  line: '#2B4A65',
  text: '#F4F7FB',
  muted: '#A3B7CA',
  action: '#FF7F52',
  onAction: '#2B0F05',
  free: '#5FE0B0',
  busy: '#FFC94D',
  danger: '#FFA39B',
  dangerPanel: '#47232E',
};

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 12, md: 20 };

/** Scoreboard-style type for headings, times and money. Body text uses the system font. */
export function display(size: number) {
  return { fontFamily: 'Teko_600SemiBold', fontSize: size, lineHeight: Math.round(size * 1.15) };
}
