import React, { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'pfw-appearance';
const ThemeContext = createContext({ theme: 'day', setTheme: () => {} });

function deviceTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'day';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day';
}

export function ThemeProvider({ children }) {
  // Before a weaver picks a mode, the app follows their device setting.
  const [theme, setThemeState] = useState(() => localStorage.getItem(STORAGE_KEY) || deviceTheme());

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'night');
    root.style.colorScheme = theme === 'night' ? 'dark' : 'light';
  }, [theme]);

  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY)) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setThemeState(e.matches ? 'night' : 'day');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const setTheme = (next) => {
    localStorage.setItem(STORAGE_KEY, next);
    setThemeState(next);
  };

  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
