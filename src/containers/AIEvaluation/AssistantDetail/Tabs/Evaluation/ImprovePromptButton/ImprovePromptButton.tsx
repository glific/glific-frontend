import { useMutation } from '@apollo/client';
import { useTranslation } from 'react-i18next';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import { Button } from 'components/UI/Form/Button/Button';
import { Tooltip } from 'components/UI/Tooltip/Tooltip';
import { setErrorMessage, setNotification } from 'common/notification';
import { IMPROVE_EVALUATION_PROMPT } from 'graphql/mutations/AIEvaluations';
import type { EvaluationMetrics } from 'containers/AIEvaluation/types/evaluationType';
import { scoreBand } from 'containers/AIEvaluation/utils/evaluation/evaluation';
import styles from './ImprovePromptButton.module.css';

export const canImprovePrompt = (overall: number, metrics: EvaluationMetrics) =>
  scoreBand(overall) !== 'good' && Object.values(metrics).some((score) => score != null);

export const ImprovePromptButton = ({ runId, locked = false }: { runId: string; locked?: boolean }) => {
  const { t } = useTranslation();
  const [improvePrompt, { loading }] = useMutation(IMPROVE_EVALUATION_PROMPT);

  const applyChange = async () => {
    try {
      const { data } = await improvePrompt({ variables: { evaluationId: runId } });

      const errors = data?.improveEvaluationPrompt?.errors;
      if (errors?.length) {
        setErrorMessage(errors[0]);
        return;
      }

      setNotification(t('Prompt improvement started — the new version appears here once it is ready.'));
    } catch (error: unknown) {
      setErrorMessage(error);
    }
  };

  return (
    <Tooltip
      title={locked ? t('This version uses a deprecated model. Copy it into a new draft to improve its prompt.') : ''}
      placement="top"
    >
      <Button
        variant="contained"
        color="primary"
        disableRipple
        className={`${styles.ImproveButton} ${locked ? styles.Locked : ''}`}
        startIcon={
          locked ? <LockOutlinedIcon className={styles.Sparkle} /> : <AutoAwesomeIcon className={styles.Sparkle} />
        }
        loading={loading}
        disabled={locked || loading}
        onClick={applyChange}
        data-testid="applySuggestionButton"
      >
        {t('Improve with AI')}
      </Button>
    </Tooltip>
  );
};
