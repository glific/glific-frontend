import styles from './HelpIcon.module.css';
import InfoIcon from 'assets/images/info.svg?react';
import LightInfoIcon from 'assets/images/infoLight.svg?react';
import { Tooltip } from '@mui/material';
import { HelpDataProps } from 'common/HelpData';

export interface HelpIconProps {
  helpData?: HelpDataProps;
  darkIcon?: boolean;
}

export const HelpIcon = ({
  helpData = {
    heading: '',
    link: '',
  },
  darkIcon = true,
}: HelpIconProps) => {
  return (
    <Tooltip
      classes={{
        tooltip: styles.Popper,
        arrow: styles.PopperArrow,
      }}
      placement="bottom-start"
      title={
        <>
          {helpData && (
            <div>
              <div className={styles.HoverPopUpText}>
                {helpData.heading}
                {helpData.link && (
                  <a className={styles.HoverLink} href={helpData.link} target="_blank" rel="noreferrer">
                    Learn more
                  </a>
                )}
              </div>
            </div>
          )}
        </>
      }
      arrow
    >
      <button type="button" aria-label="More information" data-testid="help-icon" className={styles.InfoIconContainer}>
        {darkIcon ? <InfoIcon className={styles.InfoIcon} /> : <LightInfoIcon className={styles.InfoIcon} />}
      </button>
    </Tooltip>
  );
};

export default HelpIcon;
