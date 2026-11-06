import { useEffect, useRef, useState } from 'react';

/** Viewport-only chart instances; the real data is never discarded or cached. */
export function useVisibleContent<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => {
      const entry = entries[0];
      if (entry) setVisible(entry.isIntersecting);
    }, { rootMargin: '120px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return { ref, visible };
}
