import { useEffect } from 'react';
import { Platform } from 'react-native';

/** True while a field that raises the on-screen keyboard has focus. */
function isEditing(element: Element | null) {
  if (!element) return false;
  const tag = element.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (element as HTMLElement).isContentEditable;
}

/**
 * The app scrolls inside its own scroll views; the page itself never should. iPad and iPhone
 * Safari still scroll the whole page to show a focused field above the keyboard, and leave it
 * scrolled after the keyboard closes. The header then disappears and blank space shows below
 * the app. Put the page back once nothing is being typed in.
 */
export function useDocumentScrollReset() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    let frame = 0;
    const reset = () => {
      cancelAnimationFrame(frame);
      // Wait a frame: focus moves to the next field after focusout fires.
      frame = requestAnimationFrame(() => {
        if (isEditing(document.activeElement)) return;
        if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
      });
    };
    window.addEventListener('scroll', reset, { passive: true });
    document.addEventListener('focusout', reset);
    window.visualViewport?.addEventListener('resize', reset);
    reset();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', reset);
      document.removeEventListener('focusout', reset);
      window.visualViewport?.removeEventListener('resize', reset);
    };
  }, []);
}
