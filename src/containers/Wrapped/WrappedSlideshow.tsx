import { useEffect, useMemo, useState } from 'react';
import CloseIcon from '@mui/icons-material/Close';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import ShareIcon from '@mui/icons-material/Share';
import DownloadIcon from '@mui/icons-material/Download';
import { t } from 'i18next';
import { useTranslation } from 'react-i18next';
import { usePostHog } from '@posthog/react';
import { setNotification } from 'common/notification';
import { getUserSession } from 'services/AuthService';
import { IconButton } from 'components/UI/IconButton/IconButton';
import { PopupDialog } from 'components/UI/PopupDialog/PopupDialog';
import Menu from 'components/UI/Menu/Menu';
import GlificLogo from 'assets/images/logo/Logo.svg';
import { WrappedArt } from './WrappedArt';
import {
  canShareFile,
  downloadBlob,
  linkedInShareUrl,
  renderShareCard,
  shareCardFile,
  shareFileName,
  shareText,
  whatsAppShareUrl,
} from './shareCard';
import { buildSlides, formatNumber, WrappedData } from './wrappedSlides';
import styles from './Wrapped.module.css';

const readOrganizationName = (): string | undefined => {
  try {
    return getUserSession('organization')?.name;
  } catch {
    return undefined;
  }
};

// A ragged paper edge, used on the cover and as a corner accent.
const TornEdge = ({ className }: { className: string }) => (
  <svg className={className} viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 38 L40 30 L70 42 L120 26 L160 36 L210 22 L250 40 L300 28 L340 44 L390 30 L430 38 L480 20 L530 36 L570 28 L620 46 L660 30 L710 38 L760 24 L800 40 L850 32 L900 46 L940 28 L990 36 L1040 22 L1080 40 L1130 30 L1200 38 L1200 120 L0 120 Z" />
  </svg>
);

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
      // The first frame's timestamp can be a little before `start`.
      const progress = Math.min(Math.max((now - start) / 1200, 0), 1);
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
    if (!open || card || cardFailed) return;
    renderShareCard(data, readOrganizationName()).then((blob) => (blob ? setCard(blob) : setCardFailed(true)));
  }, [open, card, cardFailed, data]);

  const download = () => {
    downloadBlob(card!, shareFileName(data));
    posthog?.capture('wrapped_downloaded', { year: data.year });
  };

  // Links can't carry an image, so we save the card for the user to attach. Without a card (no canvas
  // support) the post is text only.
  const shareByLink = (channel: 'linkedin' | 'whatsapp') => {
    if (card) {
      downloadBlob(card, shareFileName(data));
      setNotification(t('Your Wrapped image is downloaded. Attach it to your post.'));
    }
    const text = shareText(data);
    window.open(
      channel === 'linkedin' ? linkedInShareUrl(text) : whatsAppShareUrl(text),
      '_blank',
      'noopener,noreferrer'
    );
    posthog?.capture('wrapped_shared', { year: data.year, channel });
  };

  const shareFile = card ? shareCardFile(card, data) : null;
  const shareNatively = () => {
    navigator.share({ files: [shareFile!], text: shareText(data) }).catch(() => {});
    posthog?.capture('wrapped_shared', { year: data.year, channel: 'native' });
  };

  const shareMenu = [
    { title: t('LinkedIn'), icon: <LinkedInIcon fontSize="small" />, onClick: () => shareByLink('linkedin') },
    { title: t('WhatsApp'), icon: <WhatsAppIcon fontSize="small" />, onClick: () => shareByLink('whatsapp') },
    ...(canShareFile(shareFile)
      ? [{ title: t('More apps'), icon: <ShareIcon fontSize="small" />, onClick: shareNatively }]
      : []),
    ...(card ? [{ title: t('Download image'), icon: <DownloadIcon fontSize="small" />, onClick: download }] : []),
  ];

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
  const organizationName = readOrganizationName();
  const owner = organizationName
    ? t("{{name}}'s {{year}}", { name: organizationName, year: data.year })
    : String(data.year);

  return (
    <PopupDialog
      open={open}
      onClose={onClose}
      onKeyDown={handleKeyDown}
      paperClassName={styles.Paper}
      backdropClassName={styles.Backdrop}
      ariaLabel={t('Glific Wrapped')}
    >
      <div className={styles.Stage} data-testid="wrapped-slide">
        {slide.key === 'intro' ? (
          <div className={styles.Cover} key={slide.key}>
            <div className={styles.CoverBand} aria-hidden="true">
              {[0, 1, 2].map((line) => (
                <span key={line}>{Array(4).fill(t('Wrapped')).join(' ')}</span>
              ))}
            </div>
            <TornEdge className={styles.CoverTear} />
            <div className={styles.Sticker}>
              <img src={GlificLogo} alt="Glific" />
              <span>{t('Wrapped')}</span>
              <span>{data.year}</span>
            </div>
            <div className={styles.CoverBody}>
              <p className={styles.CoverText}>{slide.caption}</p>
              <button type="button" className={styles.CoverButton} onClick={next}>
                {t('Unwrap it')} <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className={styles.GridColumn} aria-hidden="true" />
            <div className={styles.GridRow} aria-hidden="true" />

            <header className={styles.TopBar}>
              <img src={GlificLogo} alt="Glific" className={styles.Logo} />
              <div className={styles.Dots}>
                {slides.map((item, position) => (
                  <span key={item.key} className={position === index ? styles.DotActive : styles.Dot} />
                ))}
              </div>
              <span className={styles.Owner}>{owner}</span>
            </header>

            <section className={styles.Card} key={slide.key}>
              <p className={styles.Tag}>{slide.eyebrow}</p>
              <div className={styles.Body}>
                <span className={styles.HeroArt}>
                  <WrappedArt art={slide.art} hour={slide.hour} />
                </span>
                <div className={styles.Content}>
                  <h2 className={styles.HeroText}>
                    {slide.value !== undefined ? (
                      <>
                        {slide.prefix && <span className={styles.Affix}>{slide.prefix} </span>}
                        <CountUp value={slide.value} />
                        {slide.suffix && <span className={styles.Affix}>{slide.suffix}</span>}
                      </>
                    ) : (
                      slide.headline
                    )}
                  </h2>

                  {slide.value !== undefined && <p className={styles.DetailLabel}>{slide.headline}</p>}
                  {slide.caption && <p className={styles.DetailText}>{slide.caption}</p>}

                  {slide.list && (
                    <ol className={styles.List}>
                      {slide.list.map((item, position) => (
                        <li
                          key={item.label}
                          className={styles.ListItem}
                          style={{ animationDelay: `${position * 0.12}s` }}
                        >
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
                    <div className={styles.Actions}>
                      {!cardFailed && (
                        <button type="button" className={styles.SecondaryAction} onClick={download} disabled={!card}>
                          {t('Download')}
                        </button>
                      )}
                      <button type="button" className={styles.SecondaryAction} onClick={() => setIndex(0)}>
                        {t('Watch again')}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </section>

            <footer className={styles.BottomBar}>
              <button type="button" className={styles.RoundButton} onClick={previous} aria-label={t('Previous slide')}>
                ←
              </button>
              <Menu menus={shareMenu} placement="top">
                <button type="button" className={styles.SharePill} disabled={!card && !cardFailed}>
                  <ShareIcon fontSize="small" /> {t('Share')}
                </button>
              </Menu>
              <button
                type="button"
                className={`${styles.RoundButton} ${styles.RoundButtonRing}`}
                onClick={next}
                disabled={isLast}
                aria-label={t('Next slide')}
              >
                →
              </button>
            </footer>

            <TornEdge className={styles.CornerTear} />
          </>
        )}

        <IconButton className={styles.Close} onClick={onClose} aria-label={t('Close')}>
          <CloseIcon />
        </IconButton>
      </div>
    </PopupDialog>
  );
};

export default WrappedSlideshow;
