import styles from '../Wrapped.module.css';

export const Star = () => (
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

export default Star;
