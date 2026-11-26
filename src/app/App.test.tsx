import { render, screen, fireEvent } from '@testing-library/react';
import { test, expect, vi } from 'vitest';
import { App } from './App';
import { ThemePicker, useTheme } from '../features/settings/Theme';
import { useAccess } from '../features/auth/useAccess';
vi.mock('../features/auth/useAccess', () => ({ useAccess: vi.fn() }));
test('keeps modules hidden until verification succeeds', () => {
  vi.mocked(useAccess).mockReturnValue('loading');
  const view = render(<App />);
  expect(screen.getByRole('status')).toBeVisible();
  expect(screen.queryByRole('navigation')).toBeNull();
  vi.mocked(useAccess).mockReturnValue('error');
  view.rerender(<App />);
  expect(screen.getByRole('alert')).toBeVisible();
  expect(screen.queryByRole('navigation')).toBeNull();
});
test('remembers the selected theme on remount', () => {
  function Settings() {
    return <ThemePicker {...useTheme()} />;
  }
  const view = render(<Settings />);
  fireEvent.click(screen.getByLabelText('Claro'));
  view.unmount();
  render(<Settings />);
  expect(screen.getByLabelText('Claro')).toBeChecked();
});
