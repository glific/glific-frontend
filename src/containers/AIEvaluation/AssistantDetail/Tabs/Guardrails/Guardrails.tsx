import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@apollo/client';
import { useTranslation } from 'react-i18next';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { Button } from 'components/UI/Form/Button/Button';
import { Loading } from 'components/UI/Layout/Loading/Loading';
import { GET_GUARDRAIL_VALIDATORS } from 'graphql/queries/Guardrails';
import { getOrganizationServices } from 'services/AuthService';
import { DetailTypesEditor, GuardrailRuleCard, GuardrailsHowItWorks, ReplyEditor, TopicsEditor } from './index';
import { ReadOnlyChip } from '../../components';
import type {
  GuardrailAction,
  GuardrailRule,
  GuardrailsPanelProps,
  GuardrailsProps,
  GuardrailStage,
  GuardrailTier,
  GuardrailValidatorsData,
} from 'containers/AIEvaluation/types/guardrailType';
import {
  buildGuardrailRules,
  GUARDRAIL_ACTION_LABEL,
  GUARDRAIL_STAGE_COPY,
  GUARDRAIL_TIER_LABEL,
  rulesWithSpecs,
  buildSavedGuardrails,
} from 'containers/AIEvaluation/utils/guardrails/guardrails';
import styles from './Guardrails.module.css';

const STAGE_ORDER: GuardrailStage[] = ['incoming', 'reply'];
const TIER_ORDER: GuardrailTier[] = ['recommended', 'additional'];
const ACTIONS: GuardrailAction[] = ['fix', 'block'];

export const Guardrails = ({ value, onChange, invalidTypes, readOnly }: GuardrailsProps) => {
  const { t } = useTranslation();
  const isAiGuardrailEnabled = Boolean(getOrganizationServices('aiGuardrailEnabled'));

  if (!isAiGuardrailEnabled) {
    return (
      <div className={styles.Placeholder} data-testid="guardrails">
        {`${t('Guardrails')} ${t('coming soon')}`}
      </div>
    );
  }

  return <GuardrailsLoader value={value} onChange={onChange} invalidTypes={invalidTypes} readOnly={readOnly} />;
};

const GuardrailsLoader = ({ value, onChange, invalidTypes, readOnly }: GuardrailsProps) => {
  const { t } = useTranslation();
  const { data, loading, error } = useQuery<GuardrailValidatorsData>(GET_GUARDRAIL_VALIDATORS);

  if (loading) return <Loading />;

  if (error || !data) {
    return (
      <div className={styles.Placeholder} data-testid="guardrails">
        {t('Guardrails could not be loaded. Please try again.')}
      </div>
    );
  }

  return (
    <GuardrailsPanel
      initialRules={buildGuardrailRules(data.guardrailValidators?.validators ?? [])}
      value={value}
      onChange={onChange}
      invalidTypes={invalidTypes}
      readOnly={readOnly}
    />
  );
};

export const GuardrailsPanel = ({
  initialRules,
  value,
  onChange,
  invalidTypes = [],
  readOnly = false,
}: GuardrailsPanelProps) => {
  const { t } = useTranslation();
  const [rules, setRules] = useState<GuardrailRule[]>(() => rulesWithSpecs(initialRules, value));
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const toggleHowItWorks = () => setHowItWorksOpen((open) => !open);
  const emitted = useRef(value);
  const loadedRules = useRef(rules);

  useEffect(() => {
    if (value === emitted.current) return;
    emitted.current = value;
    const loaded = rulesWithSpecs(initialRules, value);
    loadedRules.current = loaded;
    setRules(loaded);
  }, [value]);

  const nothingPicked = (control?: GuardrailRule['control']) =>
    control?.kind === 'detailTypes' &&
    control.groups.length > 0 &&
    control.groups.every((group) => group.options.every((option) => !option.selected));

  const restoredControl = (rule: GuardrailRule) => {
    const loaded = loadedRules.current.find((entry) => entry.id === rule.id)?.control;
    if (!nothingPicked(loaded)) return loaded ?? rule.control;
    return initialRules.find((entry) => entry.id === rule.id)?.control ?? rule.control;
  };

  const updateRule = (id: string, patch: Partial<GuardrailRule>) => {
    if (readOnly) return;
    const next = rules.map((rule) => {
      if (rule.id !== id) return rule;
      const control = patch.enabled && nothingPicked(rule.control) ? restoredControl(rule) : rule.control;
      return { ...rule, control, ...patch } as GuardrailRule;
    });
    const specs = buildSavedGuardrails(next, value);
    setRules(next);
    emitted.current = specs;
    onChange(specs);
  };

  const renderControl = (rule: GuardrailRule) => {
    if (rule.control.kind === 'detailTypes' && rule.control.groups.length > 0) {
      return (
        <DetailTypesEditor
          groups={rule.control.groups}
          onChange={(groups) => updateRule(rule.id, { control: { kind: 'detailTypes', groups } })}
        />
      );
    }

    if (rule.control.kind === 'reply') {
      return (
        <ReplyEditor
          value={rule.control.setReply}
          onChange={(setReply) => updateRule(rule.id, { control: { kind: 'reply', setReply } })}
        />
      );
    }

    if (rule.control.kind === 'topics') {
      const { kind: _kind, ...value } = rule.control;
      return (
        <TopicsEditor
          value={value}
          onChange={(next) => updateRule(rule.id, { control: { kind: 'topics', ...next } })}
        />
      );
    }

    return null;
  };

  return (
    <div className={styles.Panel} data-testid="guardrails">
      <div className={styles.Banner}>
        <div className={styles.BannerHeader}>
          <button
            type="button"
            className={styles.BannerToggle}
            onClick={toggleHowItWorks}
            aria-expanded={howItWorksOpen}
            aria-label={t(howItWorksOpen ? 'Hide' : 'See how')}
            data-testid="guardrailsBannerToggle"
          >
            {howItWorksOpen ? (
              <ExpandMoreIcon className={styles.BannerCaret} />
            ) : (
              <ChevronRightIcon className={styles.BannerCaret} />
            )}
          </button>
          <div className={styles.BannerBody}>
            <div className={styles.BannerTitle}>{t('When a guardrail is triggered, it acts in one of two ways')}</div>
            <div className={styles.Legend} data-testid="guardrailsLegend">
              {ACTIONS.map((action) => (
                <span className={styles.LegendItem} key={action}>
                  <span className={`${styles.LegendDot} ${styles[action]}`} />
                  {t(GUARDRAIL_ACTION_LABEL[action])}
                </span>
              ))}
            </div>
          </div>
          <Button
            variant="outlined"
            className={styles.SeeHowButton}
            onClick={toggleHowItWorks}
            aria-expanded={howItWorksOpen}
            data-testid="guardrailsSeeHowButton"
          >
            {t(howItWorksOpen ? 'Hide' : 'See how')}
            {howItWorksOpen ? (
              <ExpandLessIcon className={styles.SeeHowCaret} />
            ) : (
              <ExpandMoreIcon className={styles.SeeHowCaret} />
            )}
          </Button>
        </div>

        {howItWorksOpen && <GuardrailsHowItWorks />}
      </div>

      <fieldset className={styles.Stages} disabled={readOnly} data-testid="guardrailStages">
        {STAGE_ORDER.map((stage) => {
          const stageRules = rules.filter((rule) => rule.stage === stage);
          if (stageRules.length === 0) return null;

          const stageCopy = GUARDRAIL_STAGE_COPY[stage];
          let runningNumber = 0;

          return (
            <div className={styles.Stage} key={stage} data-testid={`guardrailStage-${stage}`}>
              <div className={styles.StageHeader}>
                <span className={styles.StageTitle}>{t(stageCopy.title)}</span>
                <span className={styles.StageNote}>{t(stageCopy.note)}</span>
                {readOnly && (
                  <span className={styles.StageReadOnly}>
                    <ReadOnlyChip testId={`guardrailsReadOnly-${stage}`}>{t('Read-only')}</ReadOnlyChip>
                  </span>
                )}
              </div>

              {TIER_ORDER.map((tier) => {
                const tierRules = stageRules.filter((rule) => rule.tier === tier);
                if (tierRules.length === 0) return null;

                return (
                  <div className={styles.TierZone} key={tier}>
                    <div className={styles.TierLabel}>{t(GUARDRAIL_TIER_LABEL[tier])}</div>
                    <div className={styles.TierCard}>
                      {tierRules.map((rule) => {
                        runningNumber += 1;
                        return (
                          <GuardrailRuleCard
                            key={rule.id}
                            id={rule.id}
                            number={runningNumber}
                            title={t(rule.title)}
                            description={t(rule.description)}
                            link={rule.link}
                            action={rule.action}
                            enabled={rule.enabled}
                            invalid={invalidTypes.includes(rule.type)}
                            onToggle={(enabled) => updateRule(rule.id, { enabled })}
                          >
                            {renderControl(rule)}
                          </GuardrailRuleCard>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </fieldset>
    </div>
  );
};

export default Guardrails;
