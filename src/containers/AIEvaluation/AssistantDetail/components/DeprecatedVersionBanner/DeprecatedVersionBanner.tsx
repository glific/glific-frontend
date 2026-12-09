import { useTranslation } from 'react-i18next';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import { Button } from 'components/UI/Form/Button/Button';
import type { VersionLock } from '../../assistantModels';
import styles from './DeprecatedVersionBanner.module.css';

export interface DeprecatedVersionBannerProps {
  lockedBy: VersionLock;
  modelName: string;
  liveVersionLabel?: string | null;
  onGoToLive?: () => void;
  onCopyToDraft?: () => void;
}

export const DeprecatedVersionBanner = ({
  lockedBy,
  modelName,
  liveVersionLabel,
  onGoToLive,
  onCopyToDraft,
}: DeprecatedVersionBannerProps) => {
  const { t } = useTranslation();
  const deprecatedVersion = lockedBy === 'deprecatedVersion';

  return (
    <div className={styles.Banner} role="status" data-testid="deprecatedVersionBanner">
      <span className={styles.IconBox}>
        <Inventory2OutlinedIcon className={styles.Icon} />
      </span>
      <div className={styles.Text}>
        <div className={styles.Title}>
          {deprecatedVersion ? t('This version is deprecated') : t('This version uses a deprecated model')}
        </div>
        <div className={styles.Body}>
          {deprecatedVersion
            ? t(
                'This version is deprecated, so it can no longer be edited. You can still look at it, or copy it into a new draft.'
              )
            : t(
                'The model it uses ({{model}}) is deprecated, so this version can no longer be edited. You can still look at it, or copy it into a new draft.',
                { model: modelName }
              )}
        </div>
      </div>
      <div className={styles.Actions}>
        {liveVersionLabel && onGoToLive && (
          <Button
            variant="outlined"
            className={`${styles.Action} ${styles.GoToLive}`}
            onClick={onGoToLive}
            data-testid="goToLiveVersion"
          >
            {t('Go to live Version {{version}}', { version: liveVersionLabel })}
          </Button>
        )}
        <Button
          variant="contained"
          color="primary"
          className={styles.Action}
          onClick={onCopyToDraft}
          disabled={!onCopyToDraft}
          data-testid="copyToDraftButton"
        >
          {t('Copy into a new draft')}
        </Button>
      </div>
    </div>
  );
};
