import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';

export function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () =>
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)'),
      change = () => setReduced(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  return reduced;
}
export function useSceneActivity(ref: RefObject<HTMLElement | null>) {
  const [active, setActive] = useState(true);
  useEffect(() => {
    let intersecting = true;
    const change = () => setActive(intersecting && !document.hidden),
      observer = new IntersectionObserver((entries) => {
        intersecting = entries[0]?.isIntersecting ?? false;
        change();
      });
    if (ref.current) observer.observe(ref.current);
    document.addEventListener('visibilitychange', change);
    change();
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', change);
    };
  }, [ref]);
  return active;
}
export function useElementMotion(
  ref: RefObject<HTMLElement | null>,
  key: string,
  enabled = true,
  kind: 'panel' | 'photo' = 'panel',
) {
  const reduced = useReducedMotion();
  useEffect(() => {
    const node = ref.current;
    if (!enabled || reduced || document.hidden || !node?.animate) return;
    const bounds = node.getBoundingClientRect();
    if (bounds.bottom < 0 || bounds.top > innerHeight) return;
    const animation = node.animate(
      kind === 'photo'
        ? [
            { opacity: 0.65, transform: 'scale(.985)' },
            { opacity: 1, transform: 'scale(1)' },
          ]
        : [
            { opacity: 0.45, transform: 'translateY(8px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
      { duration: kind === 'photo' ? 220 : 300, easing: 'cubic-bezier(.16,1,.3,1)' },
    );
    const stop = () => animation.finish(),
      visibility = () => {
        if (document.hidden) stop();
      },
      query = window.matchMedia('(prefers-reduced-motion: reduce)'),
      changed = () => {
        if (query.matches) stop();
      };
    document.addEventListener('visibilitychange', visibility);
    query.addEventListener('change', changed);
    return () => {
      animation.cancel();
      document.removeEventListener('visibilitychange', visibility);
      query.removeEventListener('change', changed);
    };
  }, [ref, key, enabled, reduced, kind]);
}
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
