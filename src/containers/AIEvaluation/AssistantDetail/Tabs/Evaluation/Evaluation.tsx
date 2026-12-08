import { useApolloClient, useQuery, useSubscription } from '@apollo/client';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import AddIcon from '@mui/icons-material/Add';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import { Button } from 'components/UI/Form/Button/Button';
import { EmptyState } from 'components/UI/EmptyState/EmptyState';
import { Loading } from 'components/UI/Layout/Loading/Loading';
import { SegmentedControl } from 'components/UI/SegmentedControl/SegmentedControl';
import { Tooltip } from 'components/UI/Tooltip/Tooltip';
import { GOLDEN_QA_LIST_VARIABLES, LIST_AI_EVALUATIONS, LIST_GOLDEN_QA } from 'graphql/queries/AIEvaluations';
import { AI_EVALUATION_UPDATED } from 'graphql/subscriptions/AIEvaluations';
import DocumentIcon from 'assets/images/icons/Document/Dark.svg?react';
import type { EvaluationListData, EvaluationRun, EvaluationSubTab } from 'containers/AIEvaluation/types/evaluationType';
import {
  isRunComplete,
  isRunFailed,
  isRunInProgress,
  mergeEvaluationUpdate,
  overallScore,
  parseEvaluationResults,
} from 'containers/AIEvaluation/utils/evaluation/evaluation';
import type { GoldenQaSet } from 'containers/AIEvaluation/types/goldenQaType';
import { AddGoldenQaSetDialog, ManageGoldenQaSetsDialog, ViewGoldenQaSetDialog } from './GoldenQA';
import { EvaluationHistory } from './EvaluationHistory/EvaluationHistory';
import { RunEvaluationDialog } from './RunEvaluationDialog/RunEvaluationDialog';
import { RunPanel } from './RunPanel/RunPanel';
import styles from './Evaluation.module.css';

const RUN_LIST_VARIABLES = { filter: {}, opts: { order: 'DESC', orderWith: 'inserted_at' } };

export interface EvaluationProps {
  assistantId?: string;
  versionId?: string;
  liveVersionId?: string;
  versionLabel?: string;
  versionStatus?: string;
  assistantName?: string;
  isDirty?: boolean;
  readOnly?: boolean;
  onUnsavedHintChange?: (showing: boolean) => void;
  onRunningChange?: (running: boolean) => void;
  onLastRunChange?: (run: EvaluationRun | null) => void;
  onVersionScoresChange?: (scores: Record<string, number>) => void;
  onVersionEvaluationCountsChange?: (counts: Record<string, number>) => void;
  openRunSignal?: number;
  onRunSignalHandled?: () => void;
}

export const Evaluation = ({
  assistantId,
  versionId,
  liveVersionId,
  versionLabel,
  versionStatus,
  assistantName,
  isDirty = false,
  readOnly = false,
  onUnsavedHintChange,
  onRunningChange,
  onLastRunChange,
  onVersionScoresChange,
  onVersionEvaluationCountsChange,
  openRunSignal = 0,
  onRunSignalHandled,
}: EvaluationProps) => {
  const { t } = useTranslation();

  const [subTab, setSubTab] = useState<EvaluationSubTab>('run');
  const [manageOpen, setManageOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [viewing, setViewing] = useState<GoldenQaSet | null>(null);
  const [runOpen, setRunOpen] = useState(false);
  const [historySetId, setHistorySetId] = useState('');

  const { data, loading, error, refetch } = useQuery(LIST_GOLDEN_QA, {
    variables: GOLDEN_QA_LIST_VARIABLES,
    fetchPolicy: 'cache-and-network',
  });

  const {
    data: runData,
    error: runsError,
    refetch: refetchRuns,
  } = useQuery<EvaluationListData>(LIST_AI_EVALUATIONS, {
    variables: RUN_LIST_VARIABLES,
    fetchPolicy: 'cache-and-network',
  });

  const { data: filteredRunData } = useQuery<EvaluationListData>(LIST_AI_EVALUATIONS, {
    variables: { ...RUN_LIST_VARIABLES, filter: { goldenQaId: historySetId } },
    skip: !historySetId,
    fetchPolicy: 'cache-and-network',
  });

  const client = useApolloClient();

  useSubscription(AI_EVALUATION_UPDATED, {
    onData: ({ data: subscription }) => {
      const updated: EvaluationRun | undefined = subscription?.data?.aiEvaluationUpdated;
      if (!updated) return;

      client.cache.updateQuery<EvaluationListData>(
        { query: LIST_AI_EVALUATIONS, variables: RUN_LIST_VARIABLES },
        (previous) => mergeEvaluationUpdate(previous ?? undefined, updated)
      );

      client.refetchQueries({ include: [LIST_AI_EVALUATIONS] });
    },
  });

  const sets: GoldenQaSet[] = data?.goldenQas ?? [];
  const assistantRuns: EvaluationRun[] = useMemo(
    () =>
      (runData?.aiEvaluations ?? []).filter(
        (run: EvaluationRun) => !assistantId || run.assistantConfigVersion?.assistant?.id === assistantId
      ),
    [runData, assistantId]
  );
  const versionRuns = assistantRuns.filter((run) => run.assistantConfigVersion?.id === versionId);
  // the server filter carries no assistant, so the same narrowing is applied to the filtered list
  const historyRuns: EvaluationRun[] = historySetId
    ? (filteredRunData?.aiEvaluations ?? []).filter(
        (run: EvaluationRun) => !assistantId || run.assistantConfigVersion?.assistant?.id === assistantId
      )
    : assistantRuns;
  const lastUsedSetId = assistantRuns[0]?.goldenQa?.id;
  const latestRun = versionRuns[0];
  const versionRunInProgress = versionRuns.some(isRunInProgress);

  const runBlockedReason = () => {
    if (readOnly) return t('This version uses a deprecated model. Copy it into a new draft to run an evaluation.');
    if (isDirty) return t('Save this as a new version to run an evaluation on your changes.');
    if (versionRunInProgress) return t('An evaluation is already running for this version. Wait for it to finish.');
    if (versionStatus === 'failed')
      return t('This version failed to build, so it cannot be evaluated. Save a new version.');
    if (versionStatus === 'in_progress')
      return t('This version is still being prepared. It can be evaluated once the server has finished building it.');
    return '';
  };

  useEffect(() => {
    onRunningChange?.(versionRunInProgress);
  }, [versionRunInProgress, onRunningChange]);

  const lastScoredRun = versionRuns.find((run) => !isRunInProgress(run) && !isRunFailed(run)) ?? null;

  useEffect(() => {
    onLastRunChange?.(lastScoredRun);
  }, [lastScoredRun, onLastRunChange]);

  const versionScores = useMemo(() => {
    const scores: Record<string, number> = {};

    assistantRuns.forEach((run) => {
      const version = run.assistantConfigVersion?.id;
      if (!version || version in scores || isRunInProgress(run) || isRunFailed(run)) return;

      const overall = overallScore(parseEvaluationResults(run.results));
      if (overall != null) scores[version] = overall;
    });

    return scores;
  }, [assistantRuns]);

  useEffect(() => {
    onVersionScoresChange?.(versionScores);
  }, [versionScores, onVersionScoresChange]);

  const versionEvaluationCounts = useMemo(() => {
    const counts: Record<string, number> = {};

    assistantRuns.forEach((run) => {
      const version = run.assistantConfigVersion?.id;
      if (version && isRunComplete(run)) counts[version] = (counts[version] ?? 0) + 1;
    });

    return counts;
  }, [assistantRuns]);

  useEffect(() => {
    onVersionEvaluationCountsChange?.(versionEvaluationCounts);
  }, [versionEvaluationCounts, onVersionEvaluationCountsChange]);

  useEffect(() => {
    if (openRunSignal === 0 || sets.length === 0) return;
    if (!readOnly) setRunOpen(true);
    onRunSignalHandled?.();
  }, [openRunSignal, sets.length]);

  const addDialog = addOpen && (
    <AddGoldenQaSetDialog
      onClose={() => setAddOpen(false)}
      onAdded={() => {
        setAddOpen(false);
        refetch();
      }}
    />
  );

  if (loading && sets.length === 0) {
    return <Loading />;
  }

  if (error && sets.length === 0) {
    return (
      <div data-testid="evaluationTab">
        <EmptyState
          testId="goldenQaLoadError"
          icon={<ErrorOutlineIcon fontSize="inherit" />}
          title={t('Golden Q&A could not be loaded')}
          note={t('The server did not answer. Check your connection and try again.')}
          action={
            <Button variant="outlined" onClick={() => refetch()} data-testid="retryGoldenQaButton">
              {t('Try again')}
            </Button>
          }
        />
      </div>
    );
  }

  if (sets.length === 0) {
    return (
      <div data-testid="evaluationTab">
        <EmptyState
          testId="goldenQaEmpty"
          icon={<DocumentIcon />}
          title={t('Add Golden Q&A to evaluate this assistant')}
          note={t(
            'A fixed set of questions and their ideal answers. Every version is scored against the same set, so results stay comparable.'
          )}
          action={
            <Button
              variant="contained"
              color="primary"
              startIcon={<AddIcon />}
              onClick={() => setAddOpen(true)}
              data-testid="addFirstSetButton"
            >
              {t('Add Golden Q&A')}
            </Button>
          }
        />
        {addDialog}
      </div>
    );
  }

  if (runsError && assistantRuns.length === 0) {
    return (
      <div data-testid="evaluationTab">
        <EmptyState
          testId="evaluationRunsLoadError"
          icon={<ErrorOutlineIcon fontSize="inherit" />}
          title={t('Evaluation runs could not be loaded')}
          note={t('The server did not answer. Check your connection and try again.')}
          action={
            <Button variant="outlined" onClick={() => refetchRuns()} data-testid="retryRunsButton">
              {t('Try again')}
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div data-testid="evaluationTab">
      <div className={styles.Header}>
        <SegmentedControl<EvaluationSubTab>
          testId="evaluationSubTabs"
          options={[
            { value: 'run', label: t('Run') },
            { value: 'history', label: t('History') },
          ]}
          value={subTab}
          onChange={setSubTab}
        />

        {subTab === 'run' && (
          <div className={styles.Actions}>
            <Button
              variant="outlined"
              className={styles.ManageButton}
              startIcon={<AssignmentOutlinedIcon />}
              onClick={() => setManageOpen(true)}
              data-testid="manageSetsButton"
            >
              {t('Manage Golden Q&A')}
            </Button>
            <span
              className={styles.RunButtonWrap}
              onMouseEnter={() => isDirty && onUnsavedHintChange?.(true)}
              onMouseLeave={() => onUnsavedHintChange?.(false)}
              data-testid="runEvaluationButtonWrap"
            >
              <Tooltip title={runBlockedReason()} placement="top">
                <Button
                  variant="contained"
                  color="primary"
                  className={styles.RunButton}
                  startIcon={readOnly ? <LockOutlinedIcon /> : <PlayArrowIcon />}
                  disabled={!versionId || Boolean(runBlockedReason())}
                  onClick={() => setRunOpen(true)}
                  data-testid="runEvaluationButton"
                >
                  {latestRun ? t('Run another evaluation') : t('Run evaluation')}
                </Button>
              </Tooltip>
            </span>
          </div>
        )}
      </div>

      {subTab === 'run' ? (
        <RunPanel
          run={latestRun}
          versionLabel={versionLabel}
          readOnly={readOnly}
          onGoToHistory={() => setSubTab('history')}
        />
      ) : assistantRuns.length > 0 ? (
        <EvaluationHistory
          runs={historyRuns}
          liveVersionId={liveVersionId}
          sets={sets}
          selectedSetId={historySetId}
          onSetChange={setHistorySetId}
        />
      ) : (
        <EmptyState
          testId="evaluationHistoryEmpty"
          title={t('No evaluations yet')}
          note={t('Once you run an evaluation, every run shows up here so you can compare versions and Golden Q&A.')}
          action={
            <Button
              variant="contained"
              color="primary"
              className={styles.RunButton}
              startIcon={<PlayArrowIcon />}
              onClick={() => setSubTab('run')}
              data-testid="runFirstEvaluationButton"
            >
              {t('Run your first evaluation')}
            </Button>
          }
        />
      )}

      {manageOpen && (
        <ManageGoldenQaSetsDialog
          sets={sets}
          onView={(set) => {
            setManageOpen(false);
            setViewing(set);
          }}
          onAdd={() => {
            setManageOpen(false);
            setAddOpen(true);
          }}
          onClose={() => setManageOpen(false)}
        />
      )}

      {addDialog}

      {runOpen && (
        <RunEvaluationDialog
          sets={sets}
          lastUsedSetId={lastUsedSetId}
          versionId={versionId}
          versionLabel={versionLabel}
          assistantName={assistantName}
          onClose={() => setRunOpen(false)}
          onStarted={() => {
            setRunOpen(false);
            refetchRuns();
          }}
        />
      )}

      {viewing && (
        <ViewGoldenQaSetDialog
          set={viewing}
          onClose={() => setViewing(null)}
          onBack={() => {
            setViewing(null);
            setManageOpen(true);
          }}
        />
      )}
    </div>
  );
};

export default Evaluation;
