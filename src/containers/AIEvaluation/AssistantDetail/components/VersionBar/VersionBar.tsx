import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useTranslation } from 'react-i18next';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import type { SelectMenuOption } from 'components/UI/SelectMenu/SelectMenu';
import { SelectMenu } from 'components/UI/SelectMenu/SelectMenu';
import { Tooltip } from 'components/UI/Tooltip/Tooltip';
import type { AssistantVersion } from 'containers/AIEvaluation/types/assistantType';
import { BAND_LABEL, formatScore, scoreBand } from 'containers/AIEvaluation/utils/evaluation/evaluation';
import { BAND_ICON } from 'containers/AIEvaluation/utils/evaluation/bandIcon';
import { DeprecatedPill } from '../DeprecatedPill/DeprecatedPill';
import { LivePill } from '../LivePill/LivePill';
import styles from './VersionBar.module.css';

dayjs.extend(relativeTime);

const BAND_CLASS = {
  good: styles.Good,
  okay: styles.Okay,
  bad: styles.Bad,
} as const;

export const canPublishVersion = (version?: AssistantVersion) =>
  Boolean(version) && !version?.isLive && version?.status !== 'in_progress' && version?.status !== 'failed';

export interface VersionBarProps {
  versions: AssistantVersion[];
  versionScores?: Record<string, number>;
  selectedVersion?: AssistantVersion;
  liveVersion?: AssistantVersion;
  onSelectVersion: (versionId: string) => void;
  isCreateMode?: boolean;
  isDeprecated?: (version: AssistantVersion) => boolean;
}

export const VersionBar = ({
  versions,
  versionScores = {},
  selectedVersion,
  liveVersion,
  onSelectVersion,
  isCreateMode = false,
  isDeprecated = () => false,
}: VersionBarProps) => {
  const { t } = useTranslation();
  const selectedDeprecated = Boolean(selectedVersion && isDeprecated(selectedVersion));
  const orderedVersions = [
    ...versions.filter((version) => !isDeprecated(version)),
    ...versions.filter((version) => isDeprecated(version)),
  ];

  const publishPill = (version: AssistantVersion) => (version.isLive ? <LivePill /> : null);

  const buildPill = (version: AssistantVersion) => {
    if (version.status === 'in_progress') {
      return (
        <span className={styles.InProgressPill} data-testid={`inProgressPill-${version.versionLabel}`}>
          <span className={styles.InProgressDot} />
          {t('In Progress')}
        </span>
      );
    }

    if (version.status === 'failed') {
      return (
        <span className={styles.FailedPill} data-testid={`failedPill-${version.versionLabel}`}>
          {t('Failed')}
        </span>
      );
    }

    if (isDeprecated(version)) return <DeprecatedPill testId={`deprecatedPill-${version.versionLabel}`} />;

    return null;
  };

  const healthPill = (version: AssistantVersion) => {
    const score = versionScores[version.id];
    if (score == null) return null;

    const band = scoreBand(score);
    const BandIcon = BAND_ICON[band];

    return (
      <span
        className={`${styles.HealthPill} ${BAND_CLASS[band]}`}
        data-testid={`versionHealth-${version.versionLabel}`}
      >
        <BandIcon className={styles.HealthIcon} />
        {t(BAND_LABEL[band])} {formatScore(score)}
      </span>
    );
  };

  const statusPill = (version: AssistantVersion) => (
    <span className={styles.PillGroup}>
      {publishPill(version)}
      {buildPill(version)}
    </span>
  );

  const optionPills = (version: AssistantVersion) => (
    <span className={styles.PillGroup}>
      {healthPill(version)}
      {publishPill(version)}
      {buildPill(version)}
    </span>
  );

  const statusNote = () => {
    if (selectedDeprecated)
      return (
        <span className={styles.DeprecatedNote} data-testid="deprecatedModelNote">
          {selectedVersion?.model} · {t('deprecated')}
        </span>
      );
    if (selectedVersion?.status === 'in_progress') return t('This version is still being prepared');
    if (selectedVersion?.status === 'failed') return t('Cannot set a failed version as live');
    return null;
  };

  const liveNote = () => {
    if (!liveVersion) return t('Nothing published yet');
    const label = `${t('Version')} ${liveVersion.versionLabel}`;
    return (
      <>
        {liveVersion.id === selectedVersion?.id ? (
          <b>{label}</b>
        ) : (
          <button
            type="button"
            className={styles.LiveVersionLink}
            onClick={() => onSelectVersion(liveVersion.id)}
            data-testid="liveVersionLink"
          >
            {label}
          </button>
        )}{' '}
        {t('is live in your flows')}
      </>
    );
  };

  const versionMeta = (version: AssistantVersion) => {
    const when = version.isLive ? t('published') : t('saved');
    const timestamp = version.updatedAt ?? version.insertedAt;
    return timestamp ? `${when} ${dayjs(timestamp).fromNow()}` : '';
  };

  return (
    <div className={styles.VersionBar} data-testid="versionBar">
      {isCreateMode || !selectedVersion ? (
        <>
          {isCreateMode && (
            <span className={styles.NewAssistantPill} data-testid="newAssistantPill">
              <span className={styles.NewAssistantDot} />
              {t('New assistant')}
            </span>
          )}
          <span className={styles.NoVersionPill} data-testid="noVersionPill">
            {t('No version saved yet')}
          </span>
          <div className={styles.LiveNote} data-testid="liveNote">
            {t('Nothing published yet')}
          </div>
        </>
      ) : (
        <>
          <SelectMenu
            testId="versionPill"
            triggerClassName={`${styles.VersionPill} ${selectedVersion.isLive ? styles.VersionPillLive : ''} ${
              selectedDeprecated ? styles.VersionPillDeprecated : ''
            }`}
            paperClassName={styles.VersionMenuPaper}
            header={t('Versions')}
            footer={t('Saving creates a minor version. Publishing promotes it to the next major and makes it live.')}
            selectedId={selectedVersion.id}
            onSelect={(option: SelectMenuOption) => onSelectVersion(option.id)}
            trigger={
              <>
                <span className={`${styles.VersionLabel} ${selectedVersion.isLive ? styles.VersionLabelLive : ''}`}>
                  {t('Version')} {selectedVersion.versionLabel}
                </span>
                {statusPill(selectedVersion)}
                <span className={styles.CaretBox}>
                  <span className={styles.Caret} />
                </span>
              </>
            }
            options={orderedVersions.map((version) => ({
              id: version.id,
              group: isDeprecated(version) ? t('Deprecated · view only') : undefined,
              testId: `versionOption-${version.versionLabel}`,
              startAdornment: (
                <span className={`${styles.VersionDot} ${version.isLive ? styles.VersionDotLive : ''}`} />
              ),
              label: (
                <span className={`${styles.VersionLabel} ${version.isLive ? styles.VersionLabelLive : ''}`}>
                  {t('Version')} {version.versionLabel}
                </span>
              ),
              endAdornment: optionPills(version),
              description: versionMeta(version),
            }))}
          />

          <Tooltip
            title={t(
              'Saving creates a new minor version (e.g. 1.1, 1.2) that you can test. Going live promotes it to the next major version (e.g. 2.0) and makes it live in your flows.'
            )}
            placement="bottom"
          >
            <InfoOutlinedIcon className={styles.VersionHelp} data-testid="versionHelp" />
          </Tooltip>

          <div className={styles.LiveNote} data-testid="liveNote">
            {statusNote() && (
              <>
                {statusNote()}
                <span className={styles.NoteDivider} aria-hidden="true" />
              </>
            )}
            <span>{liveNote()}</span>
          </div>
        </>
      )}
    </div>
  );
};
