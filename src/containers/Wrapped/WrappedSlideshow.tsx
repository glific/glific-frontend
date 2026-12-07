import { useEffect, useMemo, useState } from 'react';
import { Dialog, IconButton } from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { t } from 'i18next';
import { useTranslation } from 'react-i18next';
import { usePostHog } from '@posthog/react';
import { setNotification } from 'common/notification';
import { WrappedArt } from './WrappedArt';
import { downloadBlob, linkedInShareUrl, renderShareCard, shareFileName, shareText } from './shareCard';
import { buildSlides, formatNumber, WrappedData } from './wrappedSlides';
import styles from './Wrapped.module.css';

const THEMES = [styles.ThemeForest, styles.ThemeMint, styles.ThemeGreen, styles.ThemeCream, styles.ThemeInk];

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? true;

export const CountUp = ({ value }: { value: number }) => {
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));

  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(value);
      return undefined;
    }

    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 1200, 1);
      setShown(Math.round(value * (1 - (1 - progress) ** 3)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return <>{formatNumber(shown)}</>;
};

interface WrappedSlideshowProps {
  open: boolean;
  data: WrappedData;
  onClose: () => void;
}

export const WrappedSlideshow = ({ open, data, onClose }: WrappedSlideshowProps) => {
  const { i18n } = useTranslation();
  const language = i18n.language || 'en';
  const slides = useMemo(() => buildSlides(data, language), [data, language]);
  const [index, setIndex] = useState(0);
  const slide = slides[index];
  const isLast = index === slides.length - 1;
  const posthog = usePostHog();
  const [card, setCard] = useState<Blob | null>(null);
  const [cardFailed, setCardFailed] = useState(false);

  // Render the card ahead of the click so the LinkedIn tab opens inside the click and isn't popup-blocked.
  useEffect(() => {
    if (!isLast || card || cardFailed) return;
    renderShareCard(data).then((blob) => (blob ? setCard(blob) : setCardFailed(true)));
  }, [isLast, card, cardFailed, data]);

  const download = () => {
    downloadBlob(card!, shareFileName(data));
    posthog?.capture('wrapped_downloaded', { year: data.year });
  };

  // Without a card (no canvas support) we still open a text-only LinkedIn post.
  const shareOnLinkedIn = () => {
    if (card) {
      downloadBlob(card, shareFileName(data));
      setNotification(t('Your Wrapped image is downloaded. Attach it to your LinkedIn post.'));
    }
    window.open(linkedInShareUrl(shareText(data)), '_blank', 'noopener,noreferrer');
    posthog?.capture('wrapped_shared', { year: data.year, channel: 'linkedin' });
  };

  useEffect(() => {
    if (open) setIndex(0);
  }, [open]);

  const next = () => setIndex((current) => Math.min(current + 1, slides.length - 1));
  const previous = () => setIndex((current) => Math.max(current - 1, 0));

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight') next();
    if (event.key === 'ArrowLeft') previous();
  };

  const maxListValue = Math.max(...(slide.list?.map((item) => item.value) || [1]), 1);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      onKeyDown={handleKeyDown}
      maxWidth={false}
      slotProps={{ paper: { className: styles.Paper } }}
      aria-label={t('Glific Wrapped')}
    >
      <div className={`${styles.Stage} ${THEMES[index % THEMES.length]}`} data-testid="wrapped-slide">
        <div className={styles.Progress}>
          {slides.map((item, position) => (
            <span key={item.key} className={styles.ProgressTrack}>
              <span
                key={position === index ? `active-${index}` : item.key}
                className={
                  position < index ? styles.ProgressDone : position === index ? styles.ProgressActive : undefined
                }
                onAnimationEnd={position === index && !isLast ? next : undefined}
              />
            </span>
          ))}
        </div>

        <IconButton className={styles.Close} onClick={onClose} aria-label={t('Close')}>
          <CloseIcon />
        </IconButton>

        <button
          type="button"
          className={`${styles.TapZone} ${styles.TapPrevious}`}
          onClick={previous}
          aria-label={t('Previous slide')}
        />
        <button
          type="button"
          className={`${styles.TapZone} ${styles.TapNext}`}
          onClick={next}
          aria-label={t('Next slide')}
        />

        <div className={styles.SlideContent} key={slide.key}>
          <div className={styles.ArtWrapper}>
            <WrappedArt art={slide.art} hour={slide.hour} />
          </div>
          <p className={styles.Eyebrow}>{slide.eyebrow}</p>
          {slide.value !== undefined && (
            <p className={styles.BigNumber}>
              {slide.prefix && <span className={styles.NumberAffix}>{slide.prefix} </span>}
              <CountUp value={slide.value} />
              {slide.suffix && <span className={styles.NumberAffix}>{slide.suffix}</span>}
            </p>
          )}
          <h2 className={slide.value !== undefined ? styles.Headline : styles.HeadlineLarge}>{slide.headline}</h2>
          {slide.caption && <p className={styles.Caption}>{slide.caption}</p>}

          {slide.list && (
            <ol className={styles.List}>
              {slide.list.map((item, position) => (
                <li key={item.label} className={styles.ListItem} style={{ animationDelay: `${position * 0.12}s` }}>
                  <span className={styles.ListLabel}>{item.label}</span>
                  <span className={styles.ListBar}>
                    <span style={{ width: `${(item.value / maxListValue) * 100}%` }} />
                  </span>
                  <span className={styles.ListValue}>{formatNumber(item.value)}</span>
                </li>
              ))}
            </ol>
          )}

          {isLast && (
            <>
              <div className={styles.Actions}>
                {!cardFailed && (
                  <button type="button" className={styles.SecondaryAction} onClick={download} disabled={!card}>
                    {t('Download')}
                  </button>
                )}
                <button
                  type="button"
                  className={styles.PrimaryAction}
                  onClick={shareOnLinkedIn}
                  disabled={!card && !cardFailed}
                >
                  {t('Share on LinkedIn')}
                </button>
              </div>
              <button type="button" className={styles.TextAction} onClick={() => setIndex(0)}>
                {t('Watch again')}
              </button>
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
};

export default WrappedSlideshow;
