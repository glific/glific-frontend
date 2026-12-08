import { useTranslation } from 'react-i18next';
import styles from './DeprecatedPill.module.css';

export const DeprecatedPill = ({ testId, retired }: { testId: string; retired?: boolean }) => {
  const { t } = useTranslation();

  return (
    <span className={styles.DeprecatedPill} data-testid={testId}>
      {retired ? t('Retired') : t('Deprecated')}
    </span>
  );
};
