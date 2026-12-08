import { useEffect, useRef, useState } from 'react';
import type {
  AssistantModel,
  AssistantVersion,
  EditorState,
  ModelConfig,
} from 'containers/AIEvaluation/types/assistantType';
import type { GuardrailSpecs } from 'containers/AIEvaluation/types/guardrailType';
import type { KnowledgeBaseFile } from 'containers/AIEvaluation/types/knowledgeBaseType';
import {
  EMPTY_GUARDRAIL_SPECS,
  NEW_ASSISTANT_GUARDRAIL_SPECS,
  sameGuardrails,
} from 'containers/AIEvaluation/utils/guardrails/guardrails';
import {
  DEFAULT_MODEL_CONFIG,
  configForModel,
  defaultModelName,
  getModel,
  isDeprecatedModel,
  isDeprecatedVersion,
} from '../assistantModels';
import { editorStateFromAssistant, editorStateFromVersion } from '../editorState';
import type { TabKey } from '../components';

interface AssistantEditorOptions {
  isCreateMode: boolean;
  assistant: any;
  selectedVersion?: AssistantVersion;
  models: AssistantModel[];
}

export const useAssistantEditor = ({ isCreateMode, assistant, selectedVersion, models }: AssistantEditorOptions) => {
  const initialGuardrails = isCreateMode ? NEW_ASSISTANT_GUARDRAIL_SPECS : EMPTY_GUARDRAIL_SPECS;
  const [prompt, setPrompt] = useState('');
  const [modelConfig, setModelConfig] = useState<ModelConfig>(DEFAULT_MODEL_CONFIG);
  const [knowledgeBaseFiles, setKnowledgeBaseFiles] = useState<KnowledgeBaseFile[]>([]);
  const [guardrails, setGuardrails] = useState<GuardrailSpecs>(initialGuardrails);
  const [guardrailErrorsShown, setGuardrailErrorsShown] = useState(false);
  const [baseline, setBaseline] = useState<EditorState>({
    prompt: '',
    config: DEFAULT_MODEL_CONFIG,
    files: [],
    guardrails: initialGuardrails,
  });
  const loadedKey = useRef<string | null>(null);

  const load = (state: EditorState) => {
    setPrompt(state.prompt);
    setModelConfig(state.config);
    setKnowledgeBaseFiles(state.files);
    setGuardrails(state.guardrails);
    setGuardrailErrorsShown(false);
  };

  useEffect(() => {
    if (!assistant) return;

    const key = selectedVersion?.id ?? `assistant-${assistant.id}`;
    if (key === loadedKey.current) return;
    loadedKey.current = key;

    const loaded = selectedVersion ? editorStateFromVersion(selectedVersion) : editorStateFromAssistant(assistant);
    load(loaded);
    setBaseline(loaded);
  }, [assistant, selectedVersion]);

  useEffect(() => {
    if (models.length === 0 || modelConfig.model) return;
    const loaded = configForModel(getModel(models, defaultModelName(models)), modelConfig);
    setModelConfig(loaded);
    setBaseline((current) => ({ ...current, config: loaded }));
  }, [models, modelConfig]);

  const filesChanged = JSON.stringify(knowledgeBaseFiles) !== JSON.stringify(baseline.files);

  const dirtyTabs: Partial<Record<TabKey, boolean>> = {
    persona: prompt !== baseline.prompt || JSON.stringify(modelConfig) !== JSON.stringify(baseline.config),
    knowledgeBase: filesChanged,
    guardrails: !sameGuardrails(guardrails, baseline.guardrails),
  };
  const isDirty = Object.values(dirtyTabs).some(Boolean);

  const readOnly =
    !isCreateMode &&
    isDeprecatedVersion(models, selectedVersion) &&
    (modelConfig.model === selectedVersion?.model || isDeprecatedModel(models, modelConfig.model));

  useEffect(() => {
    if (!isDirty) return undefined;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const discard = () => load(baseline);

  const markSaved = () => {
    setBaseline({ prompt, config: modelConfig, files: knowledgeBaseFiles, guardrails });
    setGuardrailErrorsShown(false);
  };

  return {
    prompt,
    setPrompt,
    modelConfig,
    setModelConfig,
    knowledgeBaseFiles,
    setKnowledgeBaseFiles,
    guardrails,
    setGuardrails,
    guardrailErrorsShown,
    setGuardrailErrorsShown,
    filesChanged,
    dirtyTabs,
    isDirty,
    readOnly,
    discard,
    markSaved,
  };
};
