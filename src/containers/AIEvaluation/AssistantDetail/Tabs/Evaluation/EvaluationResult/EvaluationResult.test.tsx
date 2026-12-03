import { fireEvent, render, screen } from '@testing-library/react';
import { EvaluationResult } from './EvaluationResult';

const run = {
  id: 'r1',
  name: 'run',
  status: 'COMPLETED',
  failureReason: null,
  results: '{"summary_scores":[{"name":"Adherence to Ground Truth","avg":4.7}]}',
  duplicationFactor: 1,
  goldenQa: { id: 'g1', name: 'core_set', duplicationFactor: 1 },
  assistantConfigVersion: { id: 'v1', majorVersion: 1, minorVersion: 0 },
  insertedAt: '2026-08-10T10:00:00Z',
} as any;

const SUMMARY = 'The assistant answers clearly and stays on topic across the set.';

// jsdom lays nothing out, so the summary's height is set by hand
const layOutSummary = (scrollHeight: number, clientHeight: number) => {
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(scrollHeight);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(clientHeight);
};

afterEach(() => vi.restoreAllMocks());

test('a long summary starts as a few faded lines with a button to read the rest', () => {
  layOutSummary(300, 90);
  render(<EvaluationResult run={run} overall={4.5} summary={SUMMARY} />);

  const summary = screen.getByTestId('evaluationSummary');
  const toggle = screen.getByRole('button', { name: 'Read full summary' });

  expect(summary.className).toMatch(/SummaryCollapsed/);
  expect(summary.className).toMatch(/SummaryFaded/);
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(toggle).toHaveAttribute('aria-controls', summary.id);
});

test('reading the full summary opens it in place, and Show less shrinks it again', () => {
  layOutSummary(300, 90);
  render(<EvaluationResult run={run} overall={4.5} summary={SUMMARY} />);

  fireEvent.click(screen.getByRole('button', { name: 'Read full summary' }));

  const summary = screen.getByTestId('evaluationSummary');
  expect(summary.className).not.toMatch(/SummaryCollapsed/);
  expect(summary.className).not.toMatch(/SummaryFaded/);
  const showLess = screen.getByRole('button', { name: 'Show less' });
  expect(showLess).toHaveAttribute('aria-expanded', 'true');

  fireEvent.click(showLess);

  expect(screen.getByTestId('evaluationSummary').className).toMatch(/SummaryCollapsed/);
  expect(screen.getByRole('button', { name: 'Read full summary' })).toBeInTheDocument();
});

test('a summary that already fits shows in full, with no fade and no button', () => {
  layOutSummary(60, 60);
  render(<EvaluationResult run={run} overall={4.5} summary={SUMMARY} />);

  expect(screen.getByTestId('evaluationSummary')).toHaveTextContent(SUMMARY);
  expect(screen.getByTestId('evaluationSummary').className).not.toMatch(/SummaryFaded/);
  expect(screen.queryByTestId('summaryToggle')).not.toBeInTheDocument();
});

test('a new run starts with its summary collapsed again', () => {
  layOutSummary(300, 90);
  const { rerender } = render(<EvaluationResult run={run} overall={4.5} summary={SUMMARY} />);

  fireEvent.click(screen.getByRole('button', { name: 'Read full summary' }));
  rerender(<EvaluationResult run={{ ...run, id: 'r2' }} overall={3.1} summary="A different run's summary." />);

  expect(screen.getByTestId('evaluationSummary').className).toMatch(/SummaryCollapsed/);
  expect(screen.getByRole('button', { name: 'Read full summary' })).toBeInTheDocument();
});

test('an action passed in sits beside the summary toggle', () => {
  layOutSummary(300, 90);
  render(
    <EvaluationResult
      run={run}
      overall={2.5}
      summary={SUMMARY}
      summaryAction={<button data-testid="summaryAction">act</button>}
    />
  );

  const toggle = screen.getByTestId('summaryToggle');
  expect(toggle.parentElement).toContainElement(screen.getByTestId('summaryAction'));
});

test('the action shows even when the summary fits and needs no toggle', () => {
  layOutSummary(60, 60);
  render(
    <EvaluationResult
      run={run}
      overall={2.5}
      summary={SUMMARY}
      summaryAction={<button data-testid="summaryAction">act</button>}
    />
  );

  expect(screen.getByTestId('summaryAction')).toBeInTheDocument();
  expect(screen.queryByTestId('summaryToggle')).not.toBeInTheDocument();
});
