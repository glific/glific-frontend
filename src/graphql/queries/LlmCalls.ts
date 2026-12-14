import { gql } from '@apollo/client';

const LLM_CALL_FIELDS = gql`
  fragment LlmCallFields on LlmCall {
    id
    status
    error
    conversationId
    inputFromUser
    inputToLlm
    outputFromLlm
    outputToUser
    inputGuardrail
    outputGuardrail
    inputGuardrailTriggered
    outputGuardrailTriggered
    latency
    insertedAt
    contact {
      id
      name
      phone
    }
  }
`;

export const GET_LLM_CALL_STATS = gql`
  query LlmCallStats($assistantId: ID!, $filter: LlmCallFilter) {
    llmCallStats(assistantId: $assistantId, filter: $filter) {
      incomingCount
      outgoingCount
      inputGuardrailTriggeredCount
      outputGuardrailTriggeredCount
      uniqueContactsCount
      latencyP90
    }
  }
`;

export const LIST_LLM_CALL_THREADS = gql`
  ${LLM_CALL_FIELDS}
  query LlmCallThreads($assistantId: ID!, $filter: LlmCallFilter, $opts: Opts) {
    llmCallThreads(assistantId: $assistantId, filter: $filter, opts: $opts) {
      conversationId
      lastMessageAt
      messagesCount
      guardrailTriggeredCount
      latencyAvg
      contact {
        id
        name
        phone
      }
      assistantConfigVersion {
        id
        versionLabel
      }
      messages {
        ...LlmCallFields
      }
    }
  }
`;

export const LIST_LLM_CALLS = gql`
  ${LLM_CALL_FIELDS}
  query LlmCalls($assistantId: ID!, $filter: LlmCallFilter, $opts: Opts) {
    llmCalls(assistantId: $assistantId, filter: $filter, opts: $opts) {
      ...LlmCallFields
    }
  }
`;
