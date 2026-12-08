import styles from '../Wrapped.module.css';

export const Calendar = () => (
  <svg viewBox="0 0 200 140" className={styles.Art}>
    <rect x="46" y="22" width="108" height="100" rx="12" fill="none" stroke="currentColor" strokeWidth="6" />
    <rect x="46" y="22" width="108" height="26" rx="12" fill="currentColor" />
    {[0, 1, 2].map((row) =>
      [0, 1, 2, 3].map((column) => (
        <rect
          key={`${row}-${column}`}
          className={styles.PopIn}
          style={{ animationDelay: `${(row * 4 + column) * 0.04}s` }}
          x={60 + column * 22}
          y={58 + row * 20}
          width="14"
          height="12"
          rx="3"
          fill={row === 1 && column === 2 ? 'var(--accent)' : 'currentColor'}
          opacity={row === 1 && column === 2 ? 1 : 0.35}
        />
      ))
    )}
  </svg>
);

export default Calendar;
