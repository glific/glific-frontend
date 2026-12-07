import { useTranslation } from 'react-i18next';
import styles from './DeprecatedPill.module.css';

export const DeprecatedPill = ({ testId }: { testId: string }) => {
  const { t } = useTranslation();

  return (
    <span className={styles.DeprecatedPill} data-testid={testId}>
      {t('Deprecated')}
    </span>
  );
};
