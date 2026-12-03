import { ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { Button } from 'components/UI/Form/Button/Button';
import { Tooltip } from 'components/UI/Tooltip/Tooltip';
import { BAND_ICON } from 'containers/AIEvaluation/utils/evaluation/bandIcon';
import { MarkdownAnswer } from '../../../components';
import type { EvaluationMetrics, EvaluationRun } from 'containers/AIEvaluation/types/evaluationType';
import {
  BAND_LABEL,
  markdownBoldToWhatsApp,
  configVersionLabel,
  MAX_SCORE,
  METRIC_HINT,
  METRIC_LABEL,
  METRIC_WEIGHTS,
  formatScore,
  isRunFailed,
  isRunInProgress,
  overallScore,
  parseAvgResponseTime,
  parseEvaluationResults,
  scoreBand,
} from 'containers/AIEvaluation/utils/evaluation/evaluation';
import { EvaluationLatency } from '../EvaluationLatency/EvaluationLatency';
import styles from './EvaluationResult.module.css';

dayjs.extend(relativeTime);

export interface EvaluationResultProps {
  run: EvaluationRun;
  overall?: number | null;
  summary?: string | null;
  loading?: boolean;
  summaryAction?: ReactNode;
  children?: ReactNode;
}

const METRIC_ORDER = ['groundTruth', 'prompt', 'knowledgeBase'] as const satisfies readonly (keyof EvaluationMetrics)[];

const ScoreBar = ({ score, band }: { score: number; band: string }) => (
  <div className={styles.Bar} data-testid="scoreBar">
    {Array.from({ length: MAX_SCORE }, (_, step) => (
      <span key={step} className={styles.Step}>
        <span
          className={`${styles.StepFill} ${styles[`${band}Fill`]}`}
          style={{ width: `${Math.max(0, Math.min(1, score - step)) * 100}%` }}
        />
      </span>
    ))}
  </div>
);

export const EvaluationResult = ({
  run,
  overall: reported,
  summary,
  loading = false,
  summaryAction,
  children,
}: EvaluationResultProps) => {
  const { t } = useTranslation();

  const summaryRef = useRef<HTMLDivElement>(null);
  const summaryId = useId();
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [summaryOverflows, setSummaryOverflows] = useState(false);

  useEffect(() => setSummaryExpanded(false), [summary]);

  useLayoutEffect(() => {
    const element = summaryRef.current;
    if (!element || summaryExpanded) return undefined;

    const measure = () => setSummaryOverflows(element.scrollHeight > element.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [summary, summaryExpanded, loading]);

  const showToggle = Boolean(summary) && summaryOverflows;
  const metrics = parseEvaluationResults(run.results);
  const overall = reported ?? overallScore(metrics);
  const avgResponseMs = parseAvgResponseTime(run.results);

  const meta: ReactNode[] = [
    run.assistantConfigVersion ? `${t('Version')} ${configVersionLabel(run.assistantConfigVersion)}` : null,
    run.goldenQa?.name ? (
      <b className={styles.MetaSet} key="set">
        {run.goldenQa.name}
      </b>
    ) : null,
    `${run.duplicationFactor ?? 1}× ${t('duplication')}`,
    dayjs(run.insertedAt).fromNow(),
  ].filter(Boolean);

  const metaLine = (
    <div className={styles.MetaLine}>
      <span className={styles.MetaLabel}>{t('Last run')}</span>{' '}
      {meta.map((part, index) => (
        <span key={index}>
          {index > 0 && ' · '}
          {part}
        </span>
      ))}
    </div>
  );

  if (isRunInProgress(run)) {
    return (
      <div className={styles.Wrap} data-testid="evaluationRunning">
        {metaLine}
        <div className={`${styles.Card} ${styles.PendingCard}`}>
          <span className={styles.PendingDot} />
          <div className={styles.PendingTitle}>{t('Evaluation in progress')}</div>
          <div className={styles.PendingNote}>
            {t(
              'This runs in the background, estimated time of about 10 mins. You can switch tabs or leave this page. The result will be displayed here once the evaluation process is completed'
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!loading && (isRunFailed(run) || overall == null)) {
    return (
      <div className={styles.Wrap} data-testid="evaluationFailed">
        {metaLine}
        <div className={styles.Card}>
          <div className={styles.Failed}>{run.failureReason || t('This evaluation did not produce a score.')}</div>
        </div>
      </div>
    );
  }

  const band = scoreBand(overall ?? 0);
  const BandIcon = BAND_ICON[band];

  return (
    <div className={styles.Wrap} data-testid="evaluationResult">
      {metaLine}

      <div className={styles.Card}>
        {loading ? (
          <div className={styles.BannerLoading} data-testid="evaluationScoreLoading">
            <span className={styles.PendingDot} />
            <div className={styles.PendingTitle}>{t('Loading out the overall score')}</div>
            <div className={styles.PendingNote}>
              {t('The checks below are in already; the summary lands in a moment.')}
            </div>
          </div>
        ) : (
          <div className={`${styles.Banner} ${styles[`${band}Banner`]}`}>
            <div
              className={`${styles.Ring} ${styles[`${band}Ring`]}`}
              style={{
                background: `conic-gradient(currentColor ${((overall ?? 0) / MAX_SCORE) * 360}deg, var(--app-color-border) 0)`,
              }}
              data-testid="overallScore"
            >
              <span className={styles.RingInner}>
                <span className={styles.RingScore}>
                  {formatScore(overall)}
                  <span className={styles.RingOutOf}>/{MAX_SCORE}</span>
                </span>
                <span className={styles.RingLabel}>{t('Overall')}</span>
              </span>
            </div>

            <div className={styles.BannerText}>
              <div className={styles.BannerPills}>
                <span className={`${styles.BandPill} ${styles[`${band}Pill`]}`} data-testid="scoreBand">
                  <BandIcon className={styles.BandIcon} />
                  {t(BAND_LABEL[band])}
                </span>
                <EvaluationLatency avgResponseMs={avgResponseMs} variant="chip" />
              </div>
              {summary && (
                <div
                  ref={summaryRef}
                  id={summaryId}
                  className={`${styles.BannerSummary} ${summaryExpanded ? '' : styles.SummaryCollapsed} ${
                    !summaryExpanded && summaryOverflows ? styles.SummaryFaded : ''
                  }`}
                  data-testid="evaluationSummary"
                >
                  <MarkdownAnswer text={markdownBoldToWhatsApp(summary)} />
                </div>
              )}
              {(showToggle || summaryAction) && (
                <div className={styles.SummaryActions}>
                  {showToggle && (
                    <Button
                      variant="text"
                      disableRipple
                      className={styles.SummaryToggle}
                      onClick={() => setSummaryExpanded((expanded) => !expanded)}
                      aria-expanded={summaryExpanded}
                      aria-controls={summaryId}
                      endIcon={
                        summaryExpanded ? (
                          <ExpandLessIcon className={styles.SummaryToggleIcon} />
                        ) : (
                          <ExpandMoreIcon className={styles.SummaryToggleIcon} />
                        )
                      }
                      data-testid="summaryToggle"
                    >
                      {summaryExpanded ? t('Show less') : t('Read full summary')}
                    </Button>
                  )}
                  {summaryAction}
                </div>
              )}
            </div>
          </div>
        )}

        <div className={styles.Divider} />

        <div className={styles.BuiltFrom}>
          <b>{t('How the overall score is built')}</b> — {t('weighted average of each check, scored 0–5')}
        </div>

        {METRIC_ORDER.map((key) => {
          const score = metrics[key];
          const weight = `${METRIC_WEIGHTS[key] * 100}%`;

          return (
            <div className={styles.Metric} key={key} data-testid={`metric-${key}`}>
              <div className={styles.MetricHead}>
                <span className={styles.MetricLabel}>{t(METRIC_LABEL[key])}</span>
                <span className={styles.MetricWeight}>
                  · {t('weight')} {weight}
                </span>
                <Tooltip title={t(METRIC_HINT[key])} placement="top" tooltipClass={styles.MetricTooltip}>
                  <InfoOutlinedIcon className={styles.MetricIcon} data-testid={`metricHint-${key}`} />
                </Tooltip>
                <span
                  className={`${styles.MetricScore} ${score == null ? styles.NoScore : styles[`${scoreBand(score)}Text`]}`}
                >
                  {formatScore(score)}
                  {score != null && <span className={styles.MetricOutOf}>/{MAX_SCORE}</span>}
                </span>
              </div>
              {score == null ? (
                <div className={styles.NotScored}>{t('Not scored in this run.')}</div>
              ) : (
                <ScoreBar score={score} band={scoreBand(score)} />
              )}
            </div>
          );
        })}

        <div className={styles.Legend}>
          <span>
            <i className={styles.badFill} /> 0–1 {t('needs improvement')}
          </span>
          <span>
            <i className={styles.okayFill} /> 2–3 {t('could improve')}
          </span>
          <span>
            <i className={styles.goodFill} /> 4–5 {t('good')}
          </span>
        </div>

        {children && (
          <>
            <div className={styles.Divider} />
            {children}
          </>
        )}
      </div>
    </div>
  );
};
