import styles from '../Wrapped.module.css';

export const Bubbles = () => (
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

export default Bubbles;
