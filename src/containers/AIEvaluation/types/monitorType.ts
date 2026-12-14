export type MonitorView = 'thread' | 'message';

type LlmCallStatus = 'SUCCESS' | 'ERROR' | 'NO_RESPONSE';

interface MonitorContact {
  id: string;
  name: string | null;
  phone: string | null;
}

interface MonitorVersion {
  id: string;
  versionLabel: string;
}

export interface LlmCall {
  id: string;
  status: LlmCallStatus | null;
  error: string | null;
  conversationId: string | null;
  inputFromUser: string | null;
  inputToLlm: string | null;
  outputFromLlm: string | null;
  outputToUser: string | null;
  inputGuardrail: unknown;
  outputGuardrail: unknown;
  inputGuardrailTriggered: boolean;
  outputGuardrailTriggered: boolean;
  latency: number | null;
  insertedAt: string;
  contact: MonitorContact | null;
}

export interface LlmCallThread {
  conversationId: string | null;
  lastMessageAt: string;
  messagesCount: number;
  guardrailTriggeredCount: number;
  latencyAvg: number | null;
  contact: MonitorContact | null;
  assistantConfigVersion: MonitorVersion | null;
  messages: LlmCall[];
}

export interface LlmCallStats {
  incomingCount: number;
  outgoingCount: number;
  inputGuardrailTriggeredCount: number;
  outputGuardrailTriggeredCount: number;
  uniqueContactsCount: number;
  latencyP90: number | null;
}

export interface MonitorDateRange {
  from: string;
  to: string;
}

export interface LlmCallFilter {
  dateRange?: { from?: string; to?: string };
  term?: string;
}

export interface TriggeredGuardrail {
  name: string;
  side: 'input' | 'output';
}
