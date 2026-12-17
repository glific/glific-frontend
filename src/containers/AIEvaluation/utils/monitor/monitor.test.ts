import dayjs from 'dayjs';
import { blockedLlmCall, guardedLlmCall, llmCall } from 'mocks/LlmCalls';
import {
  contactLabel,
  defaultDateRange,
  formatLatency,
  isBlockedBeforeAssistant,
  isGuarded,
  monitorFilter,
  percentOf,
  triggeredGuardrails,
  withRangeDate,
} from './monitor';

describe('monitor utils', () => {
  test('withRangeDate keeps From on or before To', () => {
    const range = { from: '2026-07-10', to: '2026-07-20' };
    expect(withRangeDate(range, 'from', '2026-07-15')).toEqual({ from: '2026-07-15', to: '2026-07-20' });
    expect(withRangeDate(range, 'from', '2026-07-22')).toEqual({ from: '2026-07-22', to: '2026-07-22' });
    expect(withRangeDate(range, 'to', '2026-07-05')).toEqual({ from: '2026-07-05', to: '2026-07-05' });
    expect(withRangeDate(range, 'to', '')).toEqual({ from: '2026-07-10', to: '' });
  });

  test('defaultDateRange covers the last 7 days including today', () => {
    expect(defaultDateRange(dayjs('2026-07-22'))).toEqual({ from: '2026-07-16', to: '2026-07-22' });
  });

  test('monitorFilter sends local day bounds and a trimmed term', () => {
    const filter = monitorFilter({ from: '2026-07-16', to: '2026-07-22' }, '  asha ');
    expect(filter.term).toBe('asha');
    expect(filter.dateRange?.from).toBe(dayjs('2026-07-16').startOf('day').toISOString());
    expect(filter.dateRange?.to).toBe(dayjs('2026-07-22').endOf('day').toISOString());
  });

  test('monitorFilter leaves out empty dates and an empty term', () => {
    expect(monitorFilter({ from: '', to: '' }, '   ')).toEqual({});
    expect(monitorFilter({ from: '2026-07-16', to: '' }, '').dateRange).toEqual({
      from: dayjs('2026-07-16').startOf('day').toISOString(),
    });
  });

  test('formatLatency matches the Evaluation tab, or shows a dash when unknown', () => {
    expect(formatLatency(1234)).toBe('1.2 s');
    expect(formatLatency(400)).toBe('400 ms');
    expect(formatLatency(null)).toBe('—');
    expect(formatLatency(undefined)).toBe('—');
  });

  test('percentOf rounds and guards against zero', () => {
    expect(percentOf(2, 12)).toBe(17);
    expect(percentOf(3, 0)).toBe(0);
  });

  test('triggeredGuardrails lists FAIL validators from arrays and JSON strings', () => {
    expect(triggeredGuardrails(guardedLlmCall)).toEqual([
      { name: 'PIIRemover', side: 'input' },
      { name: 'LexicalSlur', side: 'output' },
    ]);
    expect(triggeredGuardrails(llmCall())).toEqual([]);
    expect(triggeredGuardrails(llmCall({ inputGuardrail: [null, { outcome: 'FAIL' }, 'x'] }))).toEqual([]);
  });

  test('isGuarded and isBlockedBeforeAssistant', () => {
    expect(isGuarded(llmCall())).toBe(false);
    expect(isGuarded(guardedLlmCall)).toBe(true);
    expect(isBlockedBeforeAssistant(guardedLlmCall)).toBe(false);
    expect(isBlockedBeforeAssistant(blockedLlmCall)).toBe(true);
    // the input was only redacted, then the call failed: an error, not a block
    expect(
      isBlockedBeforeAssistant({ ...guardedLlmCall, status: 'ERROR', outputFromLlm: null, outputToUser: null })
    ).toBe(false);
  });

  test('contactLabel falls back from name to phone to a dash', () => {
    expect(contactLabel({ id: '1', name: 'Asha', phone: '91' })).toBe('Asha');
    expect(contactLabel({ id: '1', name: null, phone: '91' })).toBe('91');
    expect(contactLabel(null)).toBe('—');
  });
});
