import dayjs from 'dayjs';
import 'dayjs/locale/hi';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useTranslation } from 'react-i18next';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import type { SelectMenuOption } from 'components/UI/SelectMenu/SelectMenu';
import { SelectMenu } from 'components/UI/SelectMenu/SelectMenu';
import { Tooltip } from 'components/UI/Tooltip/Tooltip';
import { DATE_FORMAT_WITH_MONTH } from 'common/constants';
import type { AssistantVersion } from 'containers/AIEvaluation/types/assistantType';
import { BAND_LABEL, formatScore, scoreBand } from 'containers/AIEvaluation/utils/evaluation/evaluation';
import { BAND_ICON } from 'containers/AIEvaluation/utils/evaluation/bandIcon';
import type { VersionLock } from '../../assistantModels';
import { DeprecatedPill, LivePill } from '../index';
import styles from './VersionBar.module.css';

dayjs.extend(relativeTime);

const DEPRECATED_GROUP = 'deprecated';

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
  versionEvaluationCounts?: Record<string, number>;
  selectedVersion?: AssistantVersion;
  liveVersion?: AssistantVersion;
  onSelectVersion: (versionId: string) => void;
  isCreateMode?: boolean;
  versionLock: (version: AssistantVersion) => VersionLock | null;
}

export const VersionBar = ({
  versions,
  versionScores = {},
  versionEvaluationCounts = {},
  selectedVersion,
  liveVersion,
  onSelectVersion,
  isCreateMode = false,
  versionLock,
}: VersionBarProps) => {
  const { t, i18n } = useTranslation();
  const localDate = (timestamp: string) => dayjs(timestamp).locale(i18n?.language ?? 'en');
  const isDeprecated = (version: AssistantVersion) => versionLock(version) !== null;
  const selectedLock = selectedVersion ? versionLock(selectedVersion) : null;
  // the live and the open version stay in the main list, so collapsing the section never hides them
  const inDeprecatedGroup = (version: AssistantVersion) =>
    isDeprecated(version) && !version.isLive && version.id !== selectedVersion?.id;
  const deprecatedVersions = versions.filter(inDeprecatedGroup);
  const orderedVersions = [...versions.filter((version) => !inDeprecatedGroup(version)), ...deprecatedVersions];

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

    const lock = versionLock(version);
    if (lock) return <DeprecatedPill testId={`deprecatedPill-${version.versionLabel}`} retired={lock === 'retired'} />;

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
    if (selectedVersion?.status === 'in_progress') return t('This version is still being prepared');
    if (selectedVersion?.status === 'failed') return t('Cannot set a failed version as live');
    if (selectedLock)
      return (
        <span className={styles.DeprecatedNote} data-testid="deprecatedModelNote">
          {[selectedVersion?.model, selectedLock === 'retired' ? t('retired') : t('deprecated')]
            .filter(Boolean)
            .join(' · ')}
        </span>
      );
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

  const evaluationCount = (version: AssistantVersion, short: boolean) => {
    const count = versionEvaluationCounts[version.id] ?? 0;
    if (count === 0) return '';
    if (short) return count === 1 ? t('1 eval') : t('{{count}} evals', { count });
    return count === 1 ? t('1 evaluation') : t('{{count}} evaluations', { count });
  };

  const savedWhen = (version: AssistantVersion) => {
    const when = version.isLive ? t('published') : t('saved');
    const timestamp = version.updatedAt ?? version.insertedAt;
    return timestamp ? `${when} ${localDate(timestamp).fromNow()}` : '';
  };

  // publishing is what creates the next major, so that major's creation is when this one stopped being live
  const liveSpan = (version: AssistantVersion) => {
    if (version.isLive) return t('live');
    if (version.minorVersion !== 0) return t('draft');
    if (version.status !== 'ready') return '';

    const nextMajor = versions
      .filter(
        (candidate) =>
          candidate.minorVersion === 0 && candidate.status === 'ready' && candidate.majorVersion > version.majorVersion
      )
      .sort((a, b) => a.majorVersion - b.majorVersion)[0];
    if (!nextMajor?.insertedAt) return t('draft');

    return t('live until {{date}}', { date: localDate(nextMajor.insertedAt).format(DATE_FORMAT_WITH_MONTH) });
  };

  const versionMeta = (version: AssistantVersion) => {
    const parts = isDeprecated(version)
      ? [
          version.model &&
            (versionLock(version) === 'retired'
              ? t('{{model}} (retired)', { model: version.model })
              : t('{{model}} (deprecated)', { model: version.model })),
          version.description,
          liveSpan(version),
          evaluationCount(version, true),
        ]
      : [version.model, version.description, savedWhen(version), evaluationCount(version, false)];

    return parts.filter(Boolean).join(' · ');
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
              selectedLock ? styles.VersionPillDeprecated : ''
            }`}
            paperClassName={styles.VersionMenuPaper}
            header={t('Versions')}
            footer={t('Saving creates a minor version. Publishing promotes it to the next major and makes it live.')}
            selectedId={selectedVersion.id}
            groups={[
              {
                id: DEPRECATED_GROUP,
                label: t('Deprecated · {{count}}', { count: deprecatedVersions.length }),
                icon: <Inventory2OutlinedIcon />,
                subtitle: t('Versions with retired models · view only'),
                collapsible: true,
                defaultCollapsed: true,
              },
            ]}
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
              group: inDeprecatedGroup(version) ? DEPRECATED_GROUP : undefined,
              testId: `versionOption-${version.versionLabel}`,
              startAdornment: (
                <span
                  className={`${styles.VersionDot} ${version.isLive ? styles.VersionDotLive : ''} ${
                    isDeprecated(version) && !version.isLive ? styles.VersionDotDeprecated : ''
                  }`}
                />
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
