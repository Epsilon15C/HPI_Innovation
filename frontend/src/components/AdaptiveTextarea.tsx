import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';

/** Grow with manual edits and one-click additions, without changing the stored text. */
export function AdaptiveTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const field = ref.current;
    if (!field) return;
    const resize = () => {
      field.style.height = 'auto';
      field.style.height = field.scrollHeight + 2 + 'px';
    };
    resize();
    let width = field.getBoundingClientRect().width;
    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width;
      if (next !== undefined && Math.abs(next - width) > 0.5) {
        width = next;
        resize();
      }
    });
    observer.observe(field);
    return () => observer.disconnect();
  }, [props.value]);
  return <textarea {...props} ref={ref} style={{ ...props.style, overflowY: 'hidden' }} />;
}
