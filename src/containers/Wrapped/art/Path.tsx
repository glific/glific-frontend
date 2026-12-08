import styles from '../Wrapped.module.css';

export const Path = () => (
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

export default Path;
