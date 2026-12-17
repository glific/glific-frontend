import dayjs from 'dayjs';
import { ISO_DATE_FORMAT } from 'common/constants';
import type {
  LlmCall,
  LlmCallFilter,
  MonitorDateRange,
  TriggeredGuardrail,
} from 'containers/AIEvaluation/types/monitorType';
import { formatLatency as formatEvaluationLatency } from 'containers/AIEvaluation/utils/evaluation/evaluation';
import { parseJson } from 'containers/AIEvaluation/utils/guardrails/guardrails';

// the backend returns at most this many threads or calls per request
export const MONITOR_PAGE_SIZE = 25;

const DEFAULT_RANGE_DAYS = 7;

export const defaultDateRange = (today = dayjs()): MonitorDateRange => ({
  from: today.subtract(DEFAULT_RANGE_DAYS - 1, 'day').format(ISO_DATE_FORMAT),
  to: today.format(ISO_DATE_FORMAT),
});

/** Sets one end of the range; if that puts From after To, the other end moves to the same day. */
export const withRangeDate = (range: MonitorDateRange, name: 'from' | 'to', value: string): MonitorDateRange => {
  const next = { ...range, [name]: value };
  if (next.from && next.to && next.from > next.to) {
    return name === 'from' ? { ...next, to: next.from } : { ...next, from: next.to };
  }
  return next;
};

/** Dates are picked in local time; the backend filters on UTC timestamps. */
export const monitorFilter = (range: MonitorDateRange, term: string): LlmCallFilter => {
  const filter: LlmCallFilter = {};
  const dateRange: LlmCallFilter['dateRange'] = {};
  if (range.from) dateRange.from = dayjs(range.from).startOf('day').toISOString();
  if (range.to) dateRange.to = dayjs(range.to).endOf('day').toISOString();
  if (dateRange.from || dateRange.to) filter.dateRange = dateRange;

  const trimmed = term.trim();
  if (trimmed) filter.term = trimmed;
  return filter;
};

/** Latency in the same format as the Evaluation tab, or a dash when there is none. */
export const formatLatency = (ms: number | null | undefined) =>
  ms === null || ms === undefined ? '—' : formatEvaluationLatency(ms);

export const percentOf = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);

const failedValidators = (value: unknown): string[] => {
  const list = parseJson(value);
  if (!Array.isArray(list)) return [];
  return list.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return [];
    const { name, outcome } = entry as Record<string, unknown>;
    return typeof name === 'string' && outcome === 'FAIL' ? [name] : [];
  });
};

/** The validators that changed or blocked the call: a validator triggers when its outcome is FAIL. */
export const triggeredGuardrails = (call: LlmCall): TriggeredGuardrail[] => [
  ...failedValidators(call.inputGuardrail).map((name) => ({ name, side: 'input' as const })),
  ...failedValidators(call.outputGuardrail).map((name) => ({ name, side: 'output' as const })),
];

export const isGuarded = (call: LlmCall) => call.inputGuardrailTriggered || call.outputGuardrailTriggered;

/**
 * An input guardrail stopped the message, so the assistant never wrote a reply. A call that
 * failed or got no response also has no reply, but that is the error, not a block.
 */
export const isBlockedBeforeAssistant = (call: LlmCall) =>
  call.status === 'SUCCESS' && call.inputGuardrailTriggered && !call.outputFromLlm;

export const contactLabel = (contact: LlmCall['contact']) => contact?.name || contact?.phone || '—';
