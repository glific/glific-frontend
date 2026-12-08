import { fireEvent, render, screen } from '@testing-library/react';
import type { AssistantVersion } from 'containers/AIEvaluation/types/assistantType';
import { assistantVersion } from 'mocks/Assistants';
import { VersionBar } from './VersionBar';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? key.replace(/{{(\w+)}}/g, (token, name) => (name in options ? String(options[name]) : token)) : key,
  }),
}));

const retired = { model: 'gpt-4o', deprecatedAt: '2026-11-30T10:00:00Z' };

const live = assistantVersion(4, 0, {
  isLive: true,
  model: 'gpt-5.6-luna',
  description: 'Switched models',
  insertedAt: '2026-11-28T10:00:00Z',
});

const versions = [
  assistantVersion(4, 1),
  live,
  assistantVersion(3, 1, { ...retired, description: 'Reworded greeting' }),
  assistantVersion(3, 0, { ...retired, insertedAt: '2026-11-10T10:00:00Z' }),
  assistantVersion(2, 0, { ...retired, insertedAt: '2026-11-02T10:00:00Z' }),
];

const renderBar = (props: Partial<Parameters<typeof VersionBar>[0]> = {}) =>
  render(
    <VersionBar
      versions={versions}
      selectedVersion={live}
      liveVersion={live}
      onSelectVersion={vi.fn()}
      isDeprecated={(version: AssistantVersion) => Boolean(version.deprecatedAt)}
      {...props}
    />
  );

const openMenu = () => fireEvent.click(screen.getByTestId('versionPill'));

test('lists deprecated versions after the usable ones, under a counted heading', () => {
  renderBar();
  openMenu();

  const group = screen.getByTestId('group-deprecated');
  expect(group).toHaveTextContent('Deprecated · 3');
  expect(group).toHaveTextContent('Versions with retired models · view only');
  expect(group).toHaveAttribute('aria-expanded', 'true');

  const rows = screen.getAllByRole('menuitem').map((row) => row.getAttribute('data-testid'));
  expect(rows).toEqual([
    'versionOption-4.1',
    'versionOption-4.0',
    'group-deprecated',
    'versionOption-3.1',
    'versionOption-3.0',
    'versionOption-2.0',
  ]);
});

test('the deprecated section hides and shows again, staying open', () => {
  renderBar();
  openMenu();

  fireEvent.click(screen.getByTestId('group-deprecated'));

  expect(screen.queryByTestId('versionOption-3.1')).not.toBeInTheDocument();
  expect(screen.getByTestId('groupToggle-deprecated')).toHaveTextContent('Show');
  expect(screen.getByTestId('group-deprecated')).toHaveTextContent('Deprecated · 3');

  fireEvent.click(screen.getByTestId('group-deprecated'));

  expect(screen.getByTestId('versionOption-3.1')).toBeInTheDocument();
  expect(screen.getByTestId('groupToggle-deprecated')).toHaveTextContent('Hide');
});

test('a deprecated row says when it was live, or that it never was', () => {
  renderBar();
  openMenu();

  expect(screen.getByTestId('versionOption-3.1')).toHaveTextContent('gpt-4o (retired) · Reworded greeting · draft');
  // 3.0 stopped being live when publishing created 4.0, the lowest major above it
  expect(screen.getByTestId('versionOption-3.0')).toHaveTextContent('gpt-4o (retired) · live until 28 Nov 2026');
  expect(screen.getByTestId('versionOption-2.0')).toHaveTextContent('live until 10 Nov 2026');
});

test('a deprecated major with nothing published after it reads as a draft', () => {
  const lone = assistantVersion(1, 0, retired);
  renderBar({ versions: [lone], selectedVersion: lone, liveVersion: undefined });
  openMenu();

  expect(screen.getByTestId('versionOption-1.0')).toHaveTextContent('gpt-4o (retired) · draft');
});

test('a deprecated version that is still live says so', () => {
  const liveRetired = assistantVersion(1, 0, { ...retired, isLive: true });
  renderBar({ versions: [liveRetired], selectedVersion: liveRetired, liveVersion: liveRetired });
  openMenu();

  expect(screen.getByTestId('versionOption-1.0')).toHaveTextContent('gpt-4o (retired) · live');
  expect(screen.getByTestId('versionOption-1.0')).not.toHaveTextContent('live until');
});

test('usable rows carry model, description, when and how many evaluations', () => {
  renderBar({ versionEvaluationCounts: { 'v4.0': 1, 'v4.1': 3 } });
  openMenu();

  expect(screen.getByTestId('versionOption-4.0')).toHaveTextContent(
    /gpt-5\.6-luna · Switched models · published .+ ago · 1 evaluation$/
  );
  expect(screen.getByTestId('versionOption-4.1')).toHaveTextContent(/gpt-5\.4 · saved .+ ago · 3 evaluations$/);
});

test('deprecated rows count evaluations in short form', () => {
  renderBar({ versionEvaluationCounts: { 'v3.1': 1, 'v3.0': 2 } });
  openMenu();

  expect(screen.getByTestId('versionOption-3.1')).toHaveTextContent(/draft · 1 eval$/);
  expect(screen.getByTestId('versionOption-3.0')).toHaveTextContent(/2026 · 2 evals$/);
  expect(screen.getByTestId('versionOption-2.0')).toHaveTextContent(/2026$/);
});
