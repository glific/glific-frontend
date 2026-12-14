import type { TranslationKey } from 'containers/AIEvaluation/types/guardrailType';

export const GUARDRAIL_CHECK_TITLE: Record<string, TranslationKey> = {
  PIIRemover: 'Privacy Protection',
  ContentSafety: 'Content Safety',
  TopicRelevanceLLM: 'Scope Control',
  GenderAssumptionBias: 'Gender Neutrality',
};
