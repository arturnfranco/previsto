import { useState, useEffect } from 'react';
type Theme = 'auto' | 'light' | 'dark';
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    const value = localStorage.getItem('previsto-theme');
    return value === 'light' || value === 'dark' ? value : 'auto';
  });
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('previsto-theme', theme);
  }, [theme]);
  return { theme, setTheme };
}
export function ThemePicker({ theme, setTheme }: ReturnType<typeof useTheme>) {
  return (
    <fieldset>
      <legend>Tema</legend>
      {(['auto', 'light', 'dark'] as const).map((value, i) => (
        <label key={value}>
          <input
            type="radio"
            checked={theme === value}
            onChange={() => setTheme(value)}
            name="theme"
          />
          {['Automático', 'Claro', 'Escuro'][i]}
        </label>
      ))}
    </fieldset>
  );
}
