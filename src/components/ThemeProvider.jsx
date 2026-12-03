import React, { createContext, useContext, useEffect, useState } from 'react';

const APPEARANCE_KEY = 'pfw-appearance';
const UI_STYLE_KEY = 'pfw-ui-style';

const ThemeContext = createContext({
  theme: 'day',
  setTheme: () => {},
  uiStyle: 'classic',
  setUiStyle: () => {},
});

function deviceTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'day';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day';
}

function normalizeTheme(val) {
  return val === 'night' ? 'night' : 'day';
}

function normalizeUiStyle(val) {
  return val === 'kraken' ? 'kraken' : 'classic';
}

export function ThemeProvider({ children }) {
  // Before a weaver picks a mode, the app follows their device setting and defaults to Classic UI.
  const [theme, setThemeState] = useState(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(APPEARANCE_KEY) : null;
    return saved ? normalizeTheme(saved) : deviceTheme();
  });

  const [uiStyle, setUiStyleState] = useState(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(UI_STYLE_KEY) : null;
    return normalizeUiStyle(saved);
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'night');
    root.dataset.theme = theme;
    root.dataset.ui = uiStyle;
    root.style.colorScheme = theme === 'night' ? 'dark' : 'light';
  }, [theme, uiStyle]);

  useEffect(() => {
    if (localStorage.getItem(APPEARANCE_KEY)) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setThemeState(e.matches ? 'night' : 'day');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const setTheme = (next) => {
    const resolved = normalizeTheme(next);
    localStorage.setItem(APPEARANCE_KEY, resolved);
    setThemeState(resolved);
  };

  const setUiStyle = (next) => {
    const resolved = normalizeUiStyle(next);
    localStorage.setItem(UI_STYLE_KEY, resolved);
    setUiStyleState(resolved);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, uiStyle, setUiStyle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
