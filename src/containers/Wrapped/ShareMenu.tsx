import { ReactNode, useEffect, useId, useRef, useState } from 'react';
import ShareIcon from '@mui/icons-material/Share';
import { t } from 'i18next';
import styles from './Wrapped.module.css';

export interface ShareOption {
  label: string;
  icon: ReactNode;
  onSelect: () => void;
}

interface ShareMenuProps {
  options: ShareOption[];
  disabled?: boolean;
}

// A menu button following the WAI-ARIA menu pattern: arrow keys move between options, Escape
// closes and returns focus to the button. Keys stay inside so they don't change the slide.
export const ShareMenu = ({ options, disabled = false }: ShareMenuProps) => {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (open) optionRefs.current[0]?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const focusOption = (position: number) => {
    const count = options.length;
    optionRefs.current[(position + count) % count]?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    event.stopPropagation();
    const current = optionRefs.current.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      focusOption(current + 1);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      focusOption(current - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusOption(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusOption(options.length - 1);
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div
      className={styles.ShareMenu}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className={styles.SharePill}
        disabled={disabled}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((current) => !current)}
      >
        <ShareIcon fontSize="small" aria-hidden="true" /> {t('Share')}
      </button>
      {open && (
        <ul id={menuId} role="menu" aria-label={t('Share')} className={styles.ShareOptions} onKeyDown={handleKeyDown}>
          {options.map((option, position) => (
            <li key={option.label} role="none">
              <button
                ref={(element) => {
                  optionRefs.current[position] = element;
                }}
                type="button"
                role="menuitem"
                tabIndex={-1}
                className={styles.ShareOption}
                onClick={() => {
                  close();
                  option.onSelect();
                }}
              >
                {option.icon}
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ShareMenu;
