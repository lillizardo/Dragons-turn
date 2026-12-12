import { createTheme } from '@mui/material/styles';

const colors = {
  primary: '#792F2A',
  primaryHover: '#61231F',
  secondary: '#49634A',
  tertiary: '#A9823E',
  background: '#F2E9D6',
  surface: '#FBF6E9',
  surfaceRaised: '#FFFDF5',
  surfaceMuted: '#EEE4D0',
  text: '#2D261F',
  textSecondary: '#62584C',
  textDisabled: '#827867',
  border: '#CDBE9E',
  divider: '#DED2B9',
  success: '#49634A',
  successSurface: '#E4EBDD',
  warning: '#78551F',
  warningSurface: '#F3E7C9',
  danger: '#8B3029',
  dangerSurface: '#F4E2DC',
  focus: '#A9823E',
};

const fonts = {
  body: "'Golos Text', 'Segoe UI', Arial, sans-serif",
  display: "'Oranienbaum', Georgia, 'Times New Roman', serif",
};

const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: colors.primary, dark: colors.primaryHover, contrastText: colors.surfaceRaised },
    secondary: { main: colors.secondary, contrastText: colors.surfaceRaised },
    error: { main: colors.danger, light: colors.dangerSurface },
    warning: { main: colors.warning, light: colors.warningSurface },
    success: { main: colors.success, light: colors.successSurface },
    background: { default: colors.background, paper: colors.surfaceRaised },
    text: { primary: colors.text, secondary: colors.textSecondary, disabled: colors.textDisabled },
    divider: colors.divider,
  },
  shape: { borderRadius: 8 },
  spacing: 8,
  typography: {
    fontFamily: fonts.body,
    h1: { fontFamily: fonts.display, fontSize: '42px', fontWeight: 400, lineHeight: 1.15, letterSpacing: '-0.02em' },
    h2: { fontFamily: fonts.display, fontSize: '28px', fontWeight: 400, lineHeight: 1.2 },
    h3: { fontFamily: fonts.display, fontSize: '20px', fontWeight: 400, lineHeight: 1.3 },
    h4: { fontFamily: fonts.display, fontWeight: 400 },
    h5: { fontFamily: fonts.display, fontWeight: 400 },
    h6: { fontFamily: fonts.display, fontWeight: 400 },
    body1: { fontFamily: fonts.body, fontSize: '14px', lineHeight: 1.5 },
    body2: { fontFamily: fonts.body, fontSize: '14px', lineHeight: 1.45 },
    button: { fontFamily: fonts.body, fontSize: '14px', lineHeight: 1.2, fontWeight: 500, textTransform: 'none' },
    caption: { fontFamily: fonts.body, fontSize: '12px', lineHeight: 1.4, fontWeight: 500 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: muiTheme => ({
        body: { backgroundColor: colors.background, color: colors.text },
        'body, button, input, textarea, select': { fontFamily: fonts.body },
        'h1, h2, h3, h4, h5, h6': { fontFamily: fonts.display, fontWeight: 400 },
        h1: { ...muiTheme.typography.h1, margin: 0 },
        h2: { ...muiTheme.typography.h2, margin: 0 },
        h3: { ...muiTheme.typography.h3, margin: 0 },
        '.brand': { fontFamily: fonts.display, fontSize: '26px', fontWeight: 400 },
        '.dialog-title-text': { fontFamily: fonts.display, fontSize: '26px', fontWeight: 400, lineHeight: 1.25 },
        '*, *::before, *::after': { boxSizing: 'border-box' },
        '::selection': { backgroundColor: '#E3D2A8', color: colors.text },
      }),
    },
    MuiButton: {
      styleOverrides: {
        root: { fontFamily: fonts.body, minHeight: 40, borderRadius: 8, padding: '10px 16px', boxShadow: 'none' },
        contained: { '&:hover': { boxShadow: 'none', backgroundColor: colors.primaryHover } },
        outlined: { borderColor: colors.border, backgroundColor: colors.surface, color: colors.text },
      },
    },
    MuiIconButton: {
      styleOverrides: { root: { fontFamily: fonts.body, borderRadius: 8, '&:focus-visible': { outline: `3px solid ${colors.focus}`, outlineOffset: 2 } } },
    },
    MuiTextField: {
      defaultProps: { variant: 'outlined' },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { fontFamily: fonts.body, borderRadius: 6, backgroundColor: colors.surfaceRaised },
        notchedOutline: { borderColor: colors.border },
      },
    },
    MuiPaper: { styleOverrides: { rounded: { borderRadius: 12 } } },
    MuiDialog: {
      styleOverrides: {
        paper: { borderRadius: 14, backgroundColor: colors.surfaceRaised, backgroundImage: 'none', boxShadow: '0 18px 48px rgba(45, 38, 31, 0.18)' },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: { fontFamily: fonts.body, textTransform: 'none', '&.Mui-selected': { color: colors.success, backgroundColor: colors.successSurface } },
      },
    },
    MuiChip: {
      styleOverrides: { root: { fontFamily: fonts.body, borderRadius: 6, fontWeight: 600 } },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: { height: 5, borderRadius: 9999, backgroundColor: colors.surfaceMuted },
        bar: { borderRadius: 9999, backgroundColor: colors.secondary },
      },
    },
    MuiAlert: {
      styleOverrides: { root: { borderRadius: 8, alignItems: 'center' } },
    },
  },
});

export default theme;
