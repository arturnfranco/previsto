import { useCallback } from 'react';

export function usePanelFocus() {
  return useCallback((panel: HTMLElement | null) => {
    if (!panel) return;
    const opener = document.activeElement;
    panel.querySelector<HTMLElement>('[data-initial-focus]')?.focus();
    return () => {
      if (
        opener instanceof HTMLElement &&
        opener.isConnected &&
        panel.contains(document.activeElement)
      )
        opener.focus();
    };
  }, []);
}
