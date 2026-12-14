import { GET_LLM_CALL_STATS, LIST_LLM_CALLS, LIST_LLM_CALL_THREADS } from 'graphql/queries/LlmCalls';
import type { LlmCall, LlmCallFilter, LlmCallStats, LlmCallThread } from 'containers/AIEvaluation/types/monitorType';

const monitorContact = { __typename: 'Contact', id: '7', name: 'Asha Rao', phone: '919876543210' };
const monitorVersion = { __typename: 'AssistantConfigVersion', id: '3', versionLabel: '3' };

export const llmCall = (overrides: Partial<LlmCall> = {}): LlmCall =>
  ({
    __typename: 'LlmCall',
    id: '41',
    status: 'SUCCESS',
    error: null,
    conversationId: 'conv_8a2f1c',
    inputFromUser: 'Mujhe iron tablet kab leni chahiye?',
    inputToLlm: 'Mujhe iron tablet kab leni chahiye?',
    outputFromLlm: 'Roz ek iron tablet leni chahiye.',
    outputToUser: 'Roz ek iron tablet leni chahiye.',
    inputGuardrail: null,
    outputGuardrail: null,
    inputGuardrailTriggered: false,
    outputGuardrailTriggered: false,
    latency: 1200,
    insertedAt: '2026-12-14T10:00:00.000000Z',
    contact: monitorContact,
    ...overrides,
  }) as LlmCall;

export const guardedLlmCall = llmCall({
  id: '42',
  inputFromUser: 'Mera phone number 9876543210 hai',
  inputToLlm: 'Mera phone number [REDACTED] hai',
  outputFromLlm: 'Main call nahi kar sakta.',
  outputToUser: 'Main call nahi kar sakta.',
  inputGuardrail: [
    { name: 'PIIRemover', outcome: 'FAIL', error: 'PII detected in the text.' },
    { name: 'TopicRelevanceLLM', outcome: 'SKIPPED', error: 'Validator skipped' },
  ],
  outputGuardrail: JSON.stringify([{ name: 'LexicalSlur', outcome: 'FAIL', error: null }]),
  inputGuardrailTriggered: true,
  outputGuardrailTriggered: true,
  latency: 1500,
});

export const blockedLlmCall = llmCall({
  id: '43',
  conversationId: null,
  inputFromUser: 'Aaj petrol ka rate kya hai?',
  inputToLlm: null,
  outputFromLlm: null,
  outputToUser: 'Main sirf programme se jude sawalon mein madad kar sakta hoon.',
  inputGuardrail: [{ name: 'TopicRelevanceLLM', outcome: 'FAIL', error: 'Off topic' }],
  inputGuardrailTriggered: true,
  latency: 700,
  contact: { ...monitorContact, name: null },
});

export const failedLlmCall = llmCall({
  id: '44',
  status: 'ERROR',
  error: 'Kaapi rejected the call',
  outputFromLlm: null,
  outputToUser: null,
  latency: null,
});

export const noResponseLlmCall = llmCall({ id: '45', status: 'NO_RESPONSE', outputFromLlm: null, outputToUser: null });

export const llmCallThread = (overrides: Partial<LlmCallThread> = {}): LlmCallThread =>
  ({
    __typename: 'LlmCallThread',
    conversationId: 'conv_8a2f1c',
    lastMessageAt: '2026-12-14T10:00:00.000000Z',
    messagesCount: 3,
    guardrailTriggeredCount: 1,
    latencyAvg: 1200,
    contact: monitorContact,
    assistantConfigVersion: monitorVersion,
    messages: [llmCall(), guardedLlmCall],
    ...overrides,
  }) as LlmCallThread;

export const llmCallStats: LlmCallStats = {
  incomingCount: 12,
  outgoingCount: 12,
  inputGuardrailTriggeredCount: 2,
  outputGuardrailTriggeredCount: 3,
  uniqueContactsCount: 5,
  latencyP90: 2400,
};

const page = (offset = 0) => ({ limit: 25, offset });

export const llmCallStatsQuery = (filter: LlmCallFilter, stats: LlmCallStats | null = llmCallStats) => ({
  request: { query: GET_LLM_CALL_STATS, variables: { assistantId: '1', filter } },
  result: { data: { llmCallStats: stats && { __typename: 'LlmCallStats', ...stats } } },
});

export const llmCallThreadsQuery = (filter: LlmCallFilter, threads: LlmCallThread[], offset = 0) => ({
  request: { query: LIST_LLM_CALL_THREADS, variables: { assistantId: '1', filter, opts: page(offset) } },
  result: { data: { llmCallThreads: threads } },
});

export const llmCallThreadsErrorQuery = (filter: LlmCallFilter) => ({
  request: { query: LIST_LLM_CALL_THREADS, variables: { assistantId: '1', filter, opts: page() } },
  error: new Error('Could not load'),
});

export const llmCallsQuery = (filter: LlmCallFilter, calls: LlmCall[], offset = 0) => ({
  request: { query: LIST_LLM_CALLS, variables: { assistantId: '1', filter, opts: page(offset) } },
  result: { data: { llmCalls: calls } },
});
