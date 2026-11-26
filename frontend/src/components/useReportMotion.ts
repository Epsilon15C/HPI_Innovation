import { useLayoutEffect, type RefObject } from 'react';

export function useTabMotion(ref: RefObject<HTMLElement | null>, key: string) {
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => {
      const selected = node.querySelector<HTMLElement>('button[aria-pressed="true"]');
      if (!selected) return;
      node.style.setProperty('--tab-left', selected.offsetLeft + 'px');
      node.style.setProperty('--tab-width', selected.offsetWidth + 'px');
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, key]);
}
