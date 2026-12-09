import type { GuardrailSpecs } from './guardrailType';
import type { KnowledgeBaseFile } from './knowledgeBaseType';

export interface ModelParamSpec {
  description?: string;
  type?: string;
  min?: number;
  max?: number;
  default?: number | string;
  options?: string[];
}

export interface RawAssistantModel {
  modelName: string;
  provider?: string;
  completionType?: string[] | null;
  config?: string | null;
  badge?: string | null;
  category?: string | null;
}

export type ModelCategory = 'recommended' | 'all' | 'deprecated';

export interface AssistantModel {
  modelName: string;
  provider: string;
  config: Record<string, ModelParamSpec>;
  badge: string | null;
  category: ModelCategory;
}

export interface AssistantVectorStore {
  id: string;
  vectorStoreId: string;
  knowledgeBaseVersionId: string;
  name: string;
  legacy: boolean;
  size: number;
  files: Array<{ name: string; id: string; fileSize: number }>;
}

export interface AssistantVersion {
  id: string;
  majorVersion: number;
  minorVersion: number;
  versionLabel: string;
  model: string;
  prompt: string;
  settings: unknown;
  inputGuardrails?: unknown;
  outputGuardrails?: unknown;
  status: string;
  isLive: boolean;
  description?: string | null;
  deprecatedAt?: string | null;
  deprecationReason?: string | null;
  insertedAt: string;
  updatedAt: string;
  vectorStore?: AssistantVectorStore | null;
}

export interface ModelConfig {
  model: string;
  temperature: string;
  effort: string;
}

export interface EditorState {
  prompt: string;
  config: ModelConfig;
  files: KnowledgeBaseFile[];
  guardrails: GuardrailSpecs;
}

export interface AssistantListItem {
  id: string;
  name: string;
  assistantDisplayId: string;
  liveVersionLabel: string | null;
  activeConfigVersionId: string | null;
  status: string;
  cloneStatus: string;
  insertedAt: string;
  updatedAt: string;
  lastEvaluationSummary: unknown;
}
