import { createContext, createElement, type ReactNode, useCallback, useContext, useMemo, useState } from 'react';
import { Appearance, Platform } from 'react-native';
import { storage } from './storage';

/**
 * The asaas-ui web tokens (`styles/tokens.css`) as React Native colours.
 * Phones get no backdrop blur behind scrolling content, so the web's glass becomes soft opaque cards
 * (`card`, `cardStrong`) with a hairline edge. Dark is its own palette, not an inversion.
 */
const light = {
  bg: '#ece5d7',
  card: '#f8f3ea',
  cardStrong: '#fffdf9',
  text: '#221f1f',
  text2: 'rgba(34, 31, 31, 0.7)',
  text3: 'rgba(34, 31, 31, 0.5)',
  hairline: 'rgba(34, 31, 31, 0.1)',
  accent: '#8f6626',
  accentFill: '#ba9555',
  onAccent: '#ffffff',
  ink: '#221f1f',
  onInk: '#f6f0e5',
  gold: '#d8b36f',
  paid: '#23744a',
  paidBg: 'rgba(35, 116, 74, 0.12)',
  partial: '#9a5f05',
  partialBg: 'rgba(154, 95, 5, 0.12)',
  unpaid: '#b0342c',
  unpaidBg: 'rgba(176, 52, 44, 0.1)',
  overlay: 'rgba(20, 16, 14, 0.45)',
};

export type Palette = typeof light;

const dark: Palette = {
  bg: '#141111',
  card: '#1f1a18',
  cardStrong: '#2a2320',
  text: '#f6f0e5',
  text2: 'rgba(246, 240, 229, 0.72)',
  text3: 'rgba(246, 240, 229, 0.5)',
  hairline: 'rgba(246, 240, 229, 0.1)',
  accent: '#d8b36f',
  accentFill: '#c39f5e',
  onAccent: '#1b1714',
  ink: '#0d0b0a',
  onInk: '#f6f0e5',
  gold: '#d8b36f',
  paid: '#6fcf98',
  paidBg: 'rgba(111, 207, 152, 0.14)',
  partial: '#f0b65a',
  partialBg: 'rgba(240, 182, 90, 0.14)',
  unpaid: '#f4877b',
  unpaidBg: 'rgba(244, 135, 123, 0.14)',
  overlay: 'rgba(0, 0, 0, 0.6)',
};

export const palettes = { light, dark } as const;

/** Thmanyah cuts, each with a job: Sans for the interface and every number, Serif Display for titles, Serif Text for paragraphs. */
export const fonts = {
  regular: 'ThmanyahSans-Regular',
  medium: 'ThmanyahSans-Medium',
  bold: 'ThmanyahSans-Bold',
  display: 'ThmanyahSerifDisplay-Bold',
  text: 'ThmanyahSerifText-Regular',
} as const;

export const radius = { sm: 12, md: 16, lg: 22, xl: 28, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;
/** The smallest thing a finger has to hit (Android asks 48dp, iOS 44pt). */
export const TAP = 48;
/** Content stops growing here on tablets and wide phones in landscape. */
export const MAX_WIDTH = 560;

/* ───────── Light or dark: the app's own choice, light until the person switches ───────── */

export type Scheme = 'light' | 'dark';
const SCHEME_KEY = 'asaas.scheme';

const ThemeContext = createContext<{ scheme: Scheme; setScheme: (scheme: Scheme) => void }>({
  scheme: 'light',
  setScheme: () => undefined,
});

/** Tells the phone too, so the keyboard, pickers and alerts match the app. */
function applyToSystem(scheme: Scheme) {
  if (Platform.OS === 'web') return;
  try {
    Appearance.setColorScheme(scheme);
  } catch {
    /* an older native module: the app's own colours still switch */
  }
}

function savedScheme(): Scheme {
  return storage.getSync(SCHEME_KEY) === 'dark' ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [scheme, setState] = useState<Scheme>(() => {
    const first = savedScheme();
    applyToSystem(first);
    return first;
  });
  const setScheme = useCallback((next: Scheme) => {
    setState(next);
    applyToSystem(next);
    storage.setSync(SCHEME_KEY, next);
  }, []);
  const value = useMemo(() => ({ scheme, setScheme }), [scheme, setScheme]);
  return createElement(ThemeContext.Provider, { value }, children);
}

export function useScheme() {
  return useContext(ThemeContext);
}

export function useTheme(): Palette {
  return palettes[useContext(ThemeContext).scheme];
}
