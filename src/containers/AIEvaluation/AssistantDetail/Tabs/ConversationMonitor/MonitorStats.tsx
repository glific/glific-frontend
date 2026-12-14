import { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { Tooltip } from 'components/UI/Tooltip/Tooltip';
import type { LlmCallStats } from 'containers/AIEvaluation/types/monitorType';
import { formatLatency, percentOf } from 'containers/AIEvaluation/utils/monitor/monitor';
import styles from './ConversationMonitor.module.css';

interface MonitorStatsProps {
  stats: LlmCallStats | null;
}

const StatCard = ({
  label,
  help,
  children,
  testId,
}: {
  label: string;
  help: string;
  children: ReactNode;
  testId: string;
}) => (
  <div className={styles.StatCard} data-testid={testId}>
    <div className={styles.StatLabel}>
      {label}
      <Tooltip title={help} placement="top" tooltipClass={styles.StatTooltip}>
        <InfoOutlinedIcon className={styles.StatInfoIcon} data-testid={`${testId}-hint`} />
      </Tooltip>
    </div>
    {children}
  </div>
);

export const MonitorStats = ({ stats }: MonitorStatsProps) => {
  const { t } = useTranslation();
  const incoming = stats?.incomingCount ?? 0;
  const outgoing = stats?.outgoingCount ?? 0;

  return (
    <div className={styles.Stats}>
      <StatCard
        label={t('Messages')}
        help={t('Messages sent to the assistant and replies sent back to contacts.')}
        testId="statMessages"
      >
        <div className={styles.StatValue}>{incoming + outgoing}</div>
        <div className={styles.StatNote}>
          {t('{{incoming}} incoming · {{outgoing}} outgoing', { incoming, outgoing })}
        </div>
      </StatCard>

      <StatCard
        label={t('Guardrail triggered')}
        help={t('Share of incoming messages and outgoing replies that a guardrail changed or blocked.')}
        testId="statGuardrails"
      >
        <div className={styles.SplitStat}>
          <div>
            <div className={styles.StatValue} data-testid="statGuardrailsIncoming">
              {percentOf(stats?.inputGuardrailTriggeredCount ?? 0, incoming)}%
            </div>
            <div className={styles.SplitLabel}>{t('incoming')}</div>
          </div>
          <div className={styles.SplitDivider} />
          <div>
            <div className={`${styles.StatValue} ${styles.StatValueBrand}`} data-testid="statGuardrailsOutgoing">
              {percentOf(stats?.outputGuardrailTriggeredCount ?? 0, outgoing)}%
            </div>
            <div className={styles.SplitLabel}>{t('outgoing')}</div>
          </div>
        </div>
      </StatCard>

      <StatCard label={t('Unique contacts')} help={t('Contacts who messaged the assistant.')} testId="statContacts">
        <div className={styles.StatValue}>{stats?.uniqueContactsCount ?? 0}</div>
      </StatCard>

      <StatCard
        label={t('Processing time')}
        help={t('9 out of 10 replies were ready within this time.')}
        testId="statLatency"
      >
        <div className={styles.StatValue}>{formatLatency(stats?.latencyP90)}</div>
      </StatCard>
    </div>
  );
};
