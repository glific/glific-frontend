import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useTranslation } from 'react-i18next';
import GppMaybeOutlinedIcon from '@mui/icons-material/GppMaybeOutlined';
import type { LlmCall } from 'containers/AIEvaluation/types/monitorType';
import { GUARDRAIL_CHECK_TITLE } from 'containers/AIEvaluation/utils/guardrails/checkTitles';
import {
  formatLatency,
  isBlockedBeforeAssistant,
  isGuarded,
  triggeredGuardrails,
} from 'containers/AIEvaluation/utils/monitor/monitor';
import styles from './ConversationMonitor.module.css';

dayjs.extend(relativeTime);

interface CallDetailProps {
  call: LlmCall;
  position?: number;
}

const TextRow = ({
  label,
  text,
  highlight = false,
  testId,
}: {
  label: string;
  text: string;
  highlight?: boolean;
  testId: string;
}) => (
  <div className={styles.TextRow} data-testid={testId}>
    <span className={`${styles.TextLabel} ${highlight ? styles.TextLabelBrand : ''}`}>{label}:</span>{' '}
    <span className={styles.Text}>{text}</span>
  </div>
);

export const CallDetail = ({ call, position }: CallDetailProps) => {
  const { t } = useTranslation();
  const guarded = isGuarded(call);
  const blocked = isBlockedBeforeAssistant(call);
  const chips = triggeredGuardrails(call);

  const when = dayjs(call.insertedAt).fromNow();

  return (
    <div className={styles.Call} data-testid="llmCall">
      <div className={styles.CallMeta}>
        {position ? `#${position} · ${when}` : when}
        {call.status === 'ERROR' && (
          <span className={`${styles.StatusChip} ${styles.StatusError}`} data-testid="callStatusError">
            {t('Error')}
          </span>
        )}
        {call.status === 'NO_RESPONSE' && (
          <span className={`${styles.StatusChip} ${styles.StatusNoResponse}`} data-testid="callStatusNoResponse">
            {t('No response')}
          </span>
        )}
      </div>

      {chips.length > 0 && (
        <div className={styles.GuardChips}>
          {chips.map((chip, index) => {
            const title = GUARDRAIL_CHECK_TITLE[chip.name] ? t(GUARDRAIL_CHECK_TITLE[chip.name]) : chip.name;
            return (
              <span className={styles.GuardChip} key={`${chip.side}-${chip.name}-${index}`} data-testid="guardChip">
                <GppMaybeOutlinedIcon className={styles.GuardIcon} />
                {chip.side === 'input'
                  ? t('{{name}} (input)', { name: title })
                  : t('{{name}} (output)', { name: title })}
              </span>
            );
          })}
        </div>
      )}

      {call.inputFromUser !== null && (
        <TextRow label={t('User input')} text={call.inputFromUser} highlight={!guarded} testId="userInput" />
      )}
      {guarded && (
        <TextRow
          label={t('Input to assistant')}
          text={blocked ? t('(blocked — not sent to the assistant)') : (call.inputToLlm ?? '')}
          testId="inputToAssistant"
        />
      )}
      {call.outputFromLlm && !blocked && (
        <TextRow label={t('Assistant output')} text={call.outputFromLlm} testId="assistantOutput" />
      )}
      {guarded && call.outputToUser !== null && (
        <TextRow label={t('User sees')} text={call.outputToUser} testId="userSees" />
      )}
      {call.status === 'ERROR' && call.error && <TextRow label={t('Error')} text={call.error} testId="callError" />}

      <div className={styles.LatencyLine}>
        {t('Latency')} <span className={styles.LatencyValue}>{formatLatency(call.latency)}</span>
      </div>
    </div>
  );
};
