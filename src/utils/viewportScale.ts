export function getViewportScale(width: number, height: number): number {
  // Preserve the desktop composition; height limits scaling on ultrawide screens.
  // Keep the existing responsive layout on smaller screens rather than shrinking it.
  return Math.max(1, Math.min(width / 1440, height / 810));
}

export function updateViewportScale(): void {
  const scale = getViewportScale(window.innerWidth, window.innerHeight);
  const root = document.documentElement;
  root.style.setProperty('--ui-scale', String(scale));
  root.style.setProperty('--app-height', `${window.innerHeight / scale}px`);
}
