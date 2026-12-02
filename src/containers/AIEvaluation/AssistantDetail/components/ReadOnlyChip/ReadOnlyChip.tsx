import { ReactNode } from 'react';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import styles from './ReadOnlyChip.module.css';

export const ReadOnlyChip = ({ children, testId = 'readOnlyChip' }: { children: ReactNode; testId?: string }) => (
  <span className={styles.ReadOnlyChip} data-testid={testId}>
    <LockOutlinedIcon className={styles.LockIcon} />
    {children}
  </span>
);

export default ReadOnlyChip;
