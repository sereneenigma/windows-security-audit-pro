import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

const ThemeContext = createContext({ theme: 'Cyber', setTheme: () => {} });

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    try {
      const saved = localStorage.getItem('winsec_theme');
      if (saved === 'Cyber' || saved === 'Dark' || saved === 'Light') return saved;
    } catch {}
    return 'Cyber';
  });

  useEffect(() => {
    api.getSettings()
      .then((res) => {
        if (res?.theme && (res.theme === 'Cyber' || res.theme === 'Dark' || res.theme === 'Light')) {
          setThemeState(res.theme);
          try { localStorage.setItem('winsec_theme', res.theme); } catch {}
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const key = theme.toLowerCase();
    document.documentElement.setAttribute('data-theme', key);
    if (key === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
    try { localStorage.setItem('winsec_theme', theme); } catch {}
  }, [theme]);

  const setTheme = (next) => {
    if (next === 'Cyber' || next === 'Dark' || next === 'Light') {
      setThemeState(next);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
