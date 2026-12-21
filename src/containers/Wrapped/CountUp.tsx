import { useEffect, useState } from 'react';
import { formatNumber } from './wrappedSlides';

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;

export const CountUp = ({ value, language = 'en' }: { value: number; language?: string }) => {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(value);
      return undefined;
    }

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      // The first frame's timestamp can be a little before `start`.
      const progress = Math.min(Math.max((now - start) / 1200, 0), 1);
      setShown(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{formatNumber(shown, language)}</>;
};

export default CountUp;
