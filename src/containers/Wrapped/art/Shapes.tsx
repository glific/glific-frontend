import styles from '../Wrapped.module.css';

export const Shapes = () => (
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

export default Shapes;
