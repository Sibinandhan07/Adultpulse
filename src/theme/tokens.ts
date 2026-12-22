export const colors = {
  navy950: '#071B33',
  navy900: '#0B2A4A',
  navy800: '#123E64',
  cyan500: '#18C3D8',
  cyan300: '#67D8E7',
  cyan100: '#DCF7FA',
  white: '#FFFFFF',
  slate50: '#F7F9FC',
  slate100: '#EEF3F8',
  slate300: '#CBD5E1',
  slate500: '#64748B',
  slate700: '#334155',
  success: '#138A72',
  danger: '#C83C50',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 18,
  pill: 999,
} as const;

export const typography = {
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700' as const,
  },
  heading: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700' as const,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400' as const,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600' as const,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500' as const,
  },
};
