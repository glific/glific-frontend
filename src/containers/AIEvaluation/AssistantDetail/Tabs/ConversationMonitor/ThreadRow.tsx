import { KeyboardEvent } from 'react';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import GppMaybeOutlinedIcon from '@mui/icons-material/GppMaybeOutlined';
import type { LlmCallThread } from 'containers/AIEvaluation/types/monitorType';
import { contactLabel, formatLatency } from 'containers/AIEvaluation/utils/monitor/monitor';
import { CallDetail } from './CallDetail';
import styles from './ConversationMonitor.module.css';

interface ThreadRowProps {
  thread: LlmCallThread;
  expanded: boolean;
  onToggle: () => void;
}

export const ThreadRow = ({ thread, expanded, onToggle }: ThreadRowProps) => {
  const { t } = useTranslation();
  const firstPosition = thread.messagesCount - thread.messages.length + 1;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onToggle();
  };
  console.log(thread.contact);

  return (
    <div className={styles.Row} data-testid="threadRow">
      <div
        className={`${styles.RowHeader} ${styles.RowHeaderClickable}`}
        role="button"
        tabIndex={0}
        onClick={onToggle}
        onKeyDown={handleKeyDown}
        aria-expanded={expanded}
        aria-label={expanded ? t('Hide messages') : t('Show messages')}
        data-testid="threadToggle"
      >
        <div className={styles.RowTitle}>
          <div>
            <span className={styles.Contact}>{contactLabel(thread.contact)}</span>
            {thread.conversationId && <span className={styles.ConversationId}> · {thread.conversationId}</span>}
          </div>
          <div className={styles.RowSub}>
            {dayjs(thread.lastMessageAt).fromNow()} · {t('{{count}} msgs', { count: thread.messagesCount })}
            {thread.assistantConfigVersion &&
              ` · ${t('served by Version {{version}}', { version: thread.assistantConfigVersion.versionLabel })}`}
          </div>
        </div>

        <div className={styles.RowSide}>
          <div className={styles.LatencyLine}>
            {t('Latency')} <span className={styles.LatencyValue}>{formatLatency(thread.latencyAvg)}</span>
          </div>
          <div className={styles.RowActions}>
            {thread.guardrailTriggeredCount > 0 && (
              <span className={styles.GuardedPill} data-testid="guardedPill">
                <GppMaybeOutlinedIcon className={styles.GuardIcon} />
                {t('{{count}} guarded', { count: thread.guardrailTriggeredCount })}
              </span>
            )}
            <span className={styles.ExpandButton} aria-hidden="true">
              {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </span>
          </div>
        </div>
      </div>

      {expanded && (
        <div className={styles.ThreadCalls} data-testid="threadCalls">
          {thread.messages.map((call, index) => (
            <CallDetail key={call.id} call={call} position={firstPosition + index} />
          ))}
        </div>
      )}
    </div>
  );
};
