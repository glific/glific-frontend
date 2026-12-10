import { useEffect, useState } from 'react';
import { useQuery } from '@apollo/client';
import { usePostHog } from '@posthog/react';
import { IconButton } from 'components/UI/IconButton/IconButton';
import CloseIcon from '@mui/icons-material/Close';
import { t } from 'i18next';
import { GET_WRAPPED } from 'graphql/queries/Wrapped';
import { getUserSession } from 'services/AuthService';
import { WrappedSlideshow } from './WrappedSlideshow';
import { getWrappedYear } from './wrappedSlides';
import styles from './Wrapped.module.css';

const dismissedKey = (year: number) => {
  let organizationId: string | number = 'unknown';
  try {
    organizationId = getUserSession('organizationId') ?? organizationId;
  } catch {
    // localStorage can be blocked
  }
  return `glific_wrapped_dismissed_${organizationId}_${year}`;
};

const readDismissed = (year: number | null) => {
  if (!year) return true;
  try {
    return localStorage.getItem(dismissedKey(year)) === 'true';
  } catch {
    return false;
  }
};

export const WrappedBanner = () => {
  const year = getWrappedYear();
  const posthog = usePostHog();
  const [dismissedYear, setDismissedYear] = useState<number | null>(null);
  const dismissed = dismissedYear === year || readDismissed(year);
  const [open, setOpen] = useState(false);

  const { data } = useQuery(GET_WRAPPED, { variables: { year }, skip: !year || dismissed });
  const wrapped = data?.wrapped;
  const visible = !dismissed && wrapped?.messages > 0;

  useEffect(() => {
    if (visible) posthog?.capture('wrapped_banner_viewed', { year });
  }, [visible, posthog, year]);

  if (!visible && !open) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(dismissedKey(year!), 'true');
    } catch {
      // localStorage can be blocked
    }
    setDismissedYear(year);
  };

  return (
    <>
      {visible && (
        <div className={styles.Banner} data-testid="wrapped-banner">
          <span className={styles.BannerBadge}>
            {t('Wrapped')} &apos;{String(year).slice(-2)}
          </span>
          <span className={styles.BannerText}>
            <strong>{t('Your {{year}} on Glific is here!', { year })}</strong>{' '}
            <span className={styles.BannerSubtext}>{t('See the conversations, flows and people that made it.')}</span>
          </span>
          <button type="button" className={styles.BannerButton} data-attr="wrapped-open" onClick={() => setOpen(true)}>
            {t('See your Wrapped')} <span aria-hidden="true">→</span>
          </button>
          <IconButton size="small" className={styles.BannerClose} onClick={dismiss} aria-label={t('Dismiss')}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </div>
      )}
      {wrapped && <WrappedSlideshow open={open} data={wrapped} onClose={() => setOpen(false)} />}
    </>
  );
};

export default WrappedBanner;
