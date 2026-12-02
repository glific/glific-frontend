import type {
  AssistantModel,
  AssistantVersion,
  EditorState,
  ModelConfig,
} from 'containers/AIEvaluation/types/assistantType';
import { EMPTY_GUARDRAIL_SPECS, parseGuardrailSpecs } from 'containers/AIEvaluation/utils/guardrails/guardrails';
import { DEFAULT_MODEL_CONFIG, getModel, getParamSpec } from './assistantModels';

const parseSettings = (settings: unknown): Record<string, unknown> => {
  if (typeof settings === 'string') {
    try {
      return JSON.parse(settings);
    } catch {
      return {};
    }
  }
  return (settings as Record<string, unknown>) ?? {};
};

const filesFromVectorStore = (vectorStore: { files?: { id: string; name: string; fileSize?: number }[] } | null) =>
  (vectorStore?.files ?? []).map((file) => ({
    fileId: file.id,
    filename: file.name,
    fileSize: file.fileSize,
  }));

export const editorStateFromVersion = (version: AssistantVersion): EditorState => {
  const settings = parseSettings(version.settings);
  return {
    prompt: version.prompt ?? '',
    config: {
      ...DEFAULT_MODEL_CONFIG,
      model: version.model || DEFAULT_MODEL_CONFIG.model,
      temperature: settings.temperature != null ? String(settings.temperature) : DEFAULT_MODEL_CONFIG.temperature,
      ...(settings.effort ? { effort: settings.effort as ModelConfig['effort'] } : {}),
    },
    files: filesFromVectorStore(version.vectorStore ?? null),
    guardrails: {
      input: parseGuardrailSpecs(version.inputGuardrails),
      output: parseGuardrailSpecs(version.outputGuardrails),
    },
  };
};

export const editorStateFromAssistant = (assistant: any): EditorState => ({
  prompt: assistant.instructions ?? '',
  config: {
    ...DEFAULT_MODEL_CONFIG,
    model: assistant.model || DEFAULT_MODEL_CONFIG.model,
    temperature: assistant.temperature != null ? String(assistant.temperature) : DEFAULT_MODEL_CONFIG.temperature,
    ...(assistant.effort ? { effort: assistant.effort as ModelConfig['effort'] } : {}),
  },
  files: filesFromVectorStore(assistant.vectorStore ?? null),
  guardrails: EMPTY_GUARDRAIL_SPECS,
});

export const saveVersionInput = (
  { prompt, config, guardrails }: Pick<EditorState, 'prompt' | 'config' | 'guardrails'>,
  models: AssistantModel[]
): Record<string, any> => {
  const temperature = Number(config.temperature);
  // the backend rejects a temperature on a model that does not take one
  const selectedModel = getModel(models, config.model);
  const takesTemperature = Boolean(getParamSpec(selectedModel, 'temperature'));
  const takesEffort = Boolean(getParamSpec(selectedModel, 'effort'));

  return {
    instructions: prompt,
    model: config.model,
    ...(takesTemperature && config.temperature !== '' && Number.isFinite(temperature) ? { temperature } : {}),
    ...(takesEffort && config.effort ? { effort: config.effort } : {}),
    inputGuardrails: JSON.stringify(guardrails.input),
    outputGuardrails: JSON.stringify(guardrails.output),
  };
};
