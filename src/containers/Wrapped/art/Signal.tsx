import styles from '../Wrapped.module.css';

export const Signal = () => (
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

export default Signal;
