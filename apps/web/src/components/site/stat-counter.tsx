'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Contador animado que dispara ao entrar no viewport. Usa easeOutQuart para
 * desacelerar no fim — evita a sensação de "odômetro quebrado".
 */
export function StatCounter({
  value,
  suffix = '',
  prefix = '',
  duration = 1600,
  decimals = 0,
}: {
  value: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
  decimals?: number;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setCurrent(value);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();

        let start: number | null = null;
        const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

        const tick = (t: number) => {
          if (start === null) start = t;
          const elapsed = t - start;
          const progress = Math.min(elapsed / duration, 1);
          setCurrent(value * easeOutQuart(progress));
          if (progress < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.5 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [value, duration]);

  const display = decimals > 0 ? current.toFixed(decimals) : Math.round(current).toString();

  return (
    <span ref={ref} className="technical-number tabular-nums">
      {prefix}
      {display}
      {suffix}
    </span>
  );
}
