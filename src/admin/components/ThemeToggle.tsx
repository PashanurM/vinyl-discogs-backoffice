import { IconButton } from '@strapi/design-system';
import { Moon, Sun } from '@strapi/icons';
import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';

type ThemeName = 'light' | 'dark' | 'system';

function resolveTheme(current: ThemeName) {
  if (current === 'system') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return current;
}

export function ThemeToggle() {
  const dispatch = useDispatch();
  const current = useSelector(
    (state: { admin_app: { theme: { currentTheme: ThemeName } } }) =>
      state.admin_app.theme.currentTheme
  );
  const resolved = resolveTheme(current);
  const next: ThemeName = resolved === 'dark' ? 'light' : 'dark';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolved);
  }, [resolved]);

  return (
    <IconButton
      label={next === 'dark' ? 'Switch to dark mode' : 'Switch to light mode'}
      variant="tertiary"
      onClick={() => dispatch({ type: 'admin/setAppTheme', payload: next })}
    >
      {resolved === 'dark' ? <Sun /> : <Moon />}
    </IconButton>
  );
}
