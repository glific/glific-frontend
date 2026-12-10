import { CLONE_ASSISTANT, DELETE_ASSISTANT } from 'graphql/mutations/Assistant';
import { FILTER_ASSISTANTS, GET_ASSISTANT, GET_ASSISTANTS_COUNT } from 'graphql/queries/Assistant';
import type { AssistantVersion } from 'containers/AIEvaluation/types/assistantType';

export const assistantVersion = (
  majorVersion: number,
  minorVersion = 0,
  overrides: Partial<AssistantVersion> = {}
): AssistantVersion => ({
  id: `v${majorVersion}.${minorVersion}`,
  majorVersion,
  minorVersion,
  versionLabel: `${majorVersion}.${minorVersion}`,
  model: 'gpt-5.4',
  prompt: 'You are a helpful assistant.',
  settings: { temperature: 1 },
  inputGuardrails: '[]',
  outputGuardrails: '[]',
  status: 'ready',
  isLive: false,
  description: null,
  deprecatedAt: null,
  deprecationReason: null,
  insertedAt: '2026-10-21T10:00:00Z',
  updatedAt: '2026-10-21T10:00:00Z',
  vectorStore: null,
  ...overrides,
});

export const getAssistant = (assistantId: string, options?: { model?: string; cloneStatus?: string }) => ({
  request: {
    query: GET_ASSISTANT,
    variables: { assistantId },
  },
  result: {
    data: {
      assistant: {
        __typename: 'AssistantResult',
        assistant: {
          assistantId: 'asst_JhYmNWzpCVBZY2vTuohvmqjs',
          id: assistantId,
          newVersionInProgress: false,
          cloneStatus: options?.cloneStatus ?? 'none',
          lastEvaluationSummary: null,
          name: 'Assistant-405db438',
          model: options?.model ?? 'gpt-5.4',
          instructions: null,
          status: 'active',
          temperature: 1,
          effort: null,
          vectorStore: {
            id: 'vs-1',
            vectorStoreId: 'vs_abc123',
            knowledgeBaseVersionId: 'llm-vs-1',
            name: 'VectorStore-77ae3597',
            legacy: false,
            size: 32880,
            files: [
              {
                name: 'Accelerator Guide (1).pdf',
                id: 'file-rls90OGDUgFeLewh6e01Eamf',
                fileSize: 32880,
              },
            ],
          },
        },
      },
    },
  },
});

export const removeAssistant = {
  request: {
    query: DELETE_ASSISTANT,
    variables: {
      deleteAssistantId: '1',
    },
  },
  result: {
    data: {
      deleteAssistant: {
        assistant: {
          assistantId: '1',
          name: 'test name',
        },
        errors: null,
      },
    },
  },
};

export const filterAssistantsMock = {
  request: {
    query: FILTER_ASSISTANTS,
    variables: { filter: {}, opts: { limit: 50, offset: 0, order: 'DESC', orderWith: 'updated_at' } },
  },
  result: {
    data: {
      assistants: [
        {
          id: '1',
          name: 'Assistant-1',
          assistantDisplayId: 'asst_abc123',
          liveVersionLabel: '3.0',
          activeConfigVersionId: 'v1',
          updatedAt: '2024-10-16T15:58:26Z',
          insertedAt: '2024-10-16T15:58:26Z',
          status: 'active',
          cloneStatus: 'none',
          lastEvaluationSummary: null,
        },
        {
          id: '2',
          name: 'Assistant-2',
          assistantDisplayId: 'asst_def456',
          liveVersionLabel: null,
          activeConfigVersionId: null,
          updatedAt: '2024-10-17T10:00:00Z',
          insertedAt: '2024-10-17T10:00:00Z',
          status: 'active',
          cloneStatus: 'none',
          lastEvaluationSummary: null,
        },
      ],
    },
  },
};

export const countAssistantsMock = {
  request: {
    query: GET_ASSISTANTS_COUNT,
    variables: { filter: {} },
  },
  result: { data: { countAssistants: 2 } },
};

const cloneAssistantMock = (id: string, versionId?: string) => ({
  request: {
    query: CLONE_ASSISTANT,
    variables: versionId ? { cloneAssistantId: id, versionId } : { cloneAssistantId: id },
  },
  result: {
    data: {
      cloneAssistant: {
        message: 'Assistant clone initiated',
        errors: null,
      },
    },
  },
});

const cloneAssistantErrorMock = (id: string, versionId?: string) => ({
  request: {
    query: CLONE_ASSISTANT,
    variables: versionId ? { cloneAssistantId: id, versionId } : { cloneAssistantId: id },
  },
  result: {
    data: {
      cloneAssistant: {
        message: null,
        errors: [{ key: 'clone', message: 'Clone failed' }],
      },
    },
  },
});

export const filterAssistantsAfterCloneMock = {
  request: {
    query: FILTER_ASSISTANTS,
    variables: { filter: {}, opts: { limit: 50, offset: 0, order: 'DESC', orderWith: 'updated_at' } },
  },
  result: {
    data: {
      assistants: [
        {
          id: '1',
          name: 'Assistant-1',
          assistantDisplayId: 'asst_abc123',
          liveVersionLabel: '3.0',
          activeConfigVersionId: 'v1',
          updatedAt: '2024-10-16T15:58:26Z',
          insertedAt: '2024-10-16T15:58:26Z',
          status: 'active',
          cloneStatus: 'none',
          lastEvaluationSummary: null,
        },
        {
          id: '2',
          name: 'Assistant-2',
          assistantDisplayId: 'asst_def456',
          liveVersionLabel: null,
          activeConfigVersionId: null,
          updatedAt: '2024-10-17T10:00:00Z',
          insertedAt: '2024-10-17T10:00:00Z',
          status: 'active',
          cloneStatus: 'none',
          lastEvaluationSummary: null,
        },
        {
          id: '3',
          name: 'Copy of Assistant-1',
          assistantDisplayId: 'asst_xyz789',
          liveVersionLabel: null,
          activeConfigVersionId: null,
          updatedAt: '2024-10-18T10:00:00Z',
          insertedAt: '2024-10-18T10:00:00Z',
          status: 'active',
          cloneStatus: 'completed',
          lastEvaluationSummary: null,
        },
      ],
    },
  },
};

export const cloneAssistantFromListMock = cloneAssistantMock('1', 'v1');
export const cloneLegacyAssistantFromListMock = cloneAssistantMock('2');
export const cloneAssistantFromListErrorMock = cloneAssistantErrorMock('1', 'v1');
export const clonePollingInProgressMock = getAssistant('1', { cloneStatus: 'in_progress' });
export const clonePollingCompletedMock = getAssistant('1', { cloneStatus: 'completed' });
export const clonePollingFailedMock = getAssistant('1', { cloneStatus: 'failed' });
export const cloneAssistantNullMessageMock = {
  request: {
    query: CLONE_ASSISTANT,
    variables: { cloneAssistantId: '1', versionId: 'v1' },
  },
  result: {
    data: {
      cloneAssistant: {
        message: null,
        errors: null,
      },
    },
  },
};
