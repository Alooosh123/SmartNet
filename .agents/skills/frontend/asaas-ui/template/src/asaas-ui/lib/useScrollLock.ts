import { useEffect } from 'react';

/**
 * Holds the page still while a dialog, sheet or full-screen layer is open. The page scrolls on <html> (an overflow on
 * <body> alone doesn't reach it), so both are held; layers opened over each other each restore what they found.
 */
export function useScrollLock(active = true) {
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    const rootBefore = root.style.overflow;
    const bodyBefore = document.body.style.overflow;
    root.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    return () => {
      root.style.overflow = rootBefore;
      document.body.style.overflow = bodyBefore;
    };
  }, [active]);
}
