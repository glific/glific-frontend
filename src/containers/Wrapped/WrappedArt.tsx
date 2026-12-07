import { SlideArt } from './wrappedSlides';
import styles from './Wrapped.module.css';

const Shapes = () => (
  <svg viewBox="0 0 200 140" className={styles.Art}>
    <circle className={styles.PopIn} cx="62" cy="70" r="44" fill="var(--accent)" />
    <rect
      className={`${styles.PopIn} ${styles.Spin}`}
      style={{ animationDelay: '0.15s' }}
      x="112"
      y="34"
      width="52"
      height="52"
      rx="10"
      fill="none"
      stroke="currentColor"
      strokeWidth="6"
    />
    <circle className={styles.PopIn} style={{ animationDelay: '0.3s' }} cx="150" cy="112" r="12" fill="currentColor" />
  </svg>
);

const Bubbles = () => (
  <svg viewBox="0 0 200 140" className={styles.Art}>
    <rect className={styles.PopIn} x="16" y="22" width="116" height="40" rx="20" fill="currentColor" />
    <rect
      className={styles.PopIn}
      style={{ animationDelay: '0.25s' }}
      x="68"
      y="76"
      width="116"
      height="40"
      rx="20"
      fill="var(--accent)"
    />
  </svg>
);

const People = () => (
  <svg viewBox="0 0 200 140" className={styles.Art}>
    {[20, 56, 92, 128, 164].map((x, position) => (
      <circle
        key={x}
        className={styles.PopIn}
        style={{ animationDelay: `${position * 0.1}s` }}
        cx={x + 16}
        cy="70"
        r="16"
        fill={position === 2 ? 'var(--accent)' : 'currentColor'}
      />
    ))}
  </svg>
);

const Path = () => (
  <svg viewBox="0 0 200 140" className={styles.Art}>
    <path
      className={styles.DrawPath}
      d="M20 110 L80 70 L120 90 L180 30"
      fill="none"
      stroke="currentColor"
      strokeWidth="6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {[
      [20, 110],
      [80, 70],
      [120, 90],
    ].map(([x, y], position) => (
      <circle
        key={x}
        className={styles.PopIn}
        style={{ animationDelay: `${0.3 + position * 0.2}s` }}
        cx={x}
        cy={y}
        r="7"
        fill="currentColor"
      />
    ))}
    <circle className={styles.PopIn} style={{ animationDelay: '1s' }} cx="180" cy="30" r="14" fill="var(--accent)" />
  </svg>
);

const Signal = () => (
  <svg viewBox="0 0 200 140" className={styles.Art}>
    <circle cx="60" cy="70" r="14" fill="var(--accent)" />
    {[36, 62, 88].map((radius, position) => (
      <path
        key={radius}
        className={styles.Pulse}
        style={{ animationDelay: `${position * 0.25}s` }}
        d={`M${60 + radius * Math.cos(-0.9)} ${70 + radius * Math.sin(-0.9)} A${radius} ${radius} 0 0 1 ${
          60 + radius * Math.cos(0.9)
        } ${70 + radius * Math.sin(0.9)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
      />
    ))}
  </svg>
);

const Clock = ({ hour = 0 }: { hour?: number }) => (
  <svg viewBox="0 0 200 140" className={styles.Art}>
    <circle cx="100" cy="70" r="54" fill="none" stroke="currentColor" strokeWidth="6" />
    <circle cx="100" cy="70" r="40" fill="var(--accent)" className={styles.PopIn} />
    <g className={styles.ClockHand} style={{ transform: `rotate(${(hour % 12) * 30}deg)` }}>
      <rect x="97" y="30" width="6" height="44" rx="3" fill="currentColor" />
    </g>
    <circle cx="100" cy="70" r="6" fill="currentColor" />
  </svg>
);

const Star = () => (
  <svg viewBox="0 0 200 140" className={styles.Art}>
    <circle className={styles.PopIn} cx="100" cy="70" r="58" fill="var(--accent)" />
    <path
      className={`${styles.PopIn} ${styles.Spin}`}
      style={{ animationDelay: '0.2s' }}
      d="M100 34l10 26 28 2-22 18 8 27-24-15-24 15 8-27-22-18 28-2z"
      fill="currentColor"
    />
  </svg>
);

const Bars = () => (
  <svg viewBox="0 0 200 140" className={styles.Art}>
    {[
      { x: 30, height: 56 },
      { x: 78, height: 104, accent: true },
      { x: 126, height: 36 },
    ].map((bar, position) => (
      <rect
        key={bar.x}
        className={styles.Rise}
        style={{ animationDelay: `${position * 0.15}s` }}
        x={bar.x}
        y={124 - bar.height}
        width="40"
        height={bar.height}
        rx="8"
        fill={bar.accent ? 'var(--accent)' : 'currentColor'}
      />
    ))}
  </svg>
);

export const WrappedArt = ({ art, hour }: { art: SlideArt; hour?: number }) => {
  switch (art) {
    case 'bubbles':
      return <Bubbles />;
    case 'people':
      return <People />;
    case 'path':
      return <Path />;
    case 'megaphone':
      return <Signal />;
    case 'clock':
      return <Clock hour={hour} />;
    case 'trophy':
      return <Star />;
    case 'podium':
      return <Bars />;
    default:
      return <Shapes />;
  }
};

export default WrappedArt;
