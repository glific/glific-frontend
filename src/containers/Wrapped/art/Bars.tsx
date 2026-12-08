import styles from '../Wrapped.module.css';

export const Bars = () => (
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

export default Bars;
