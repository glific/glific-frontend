import styles from '../Wrapped.module.css';

export const People = () => (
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

export default People;
