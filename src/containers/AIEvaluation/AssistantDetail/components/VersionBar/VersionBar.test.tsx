import { fireEvent, render, screen } from '@testing-library/react';
import type { AssistantVersion } from 'containers/AIEvaluation/types/assistantType';
import { assistantVersion } from 'mocks/Assistants';
import { VersionBar } from './VersionBar';

const i18n = vi.hoisted(() => ({ language: undefined as string | undefined }));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? key.replace(/{{(\w+)}}/g, (token, name) => (name in options ? String(options[name]) : token)) : key,
    i18n,
  }),
}));

afterEach(() => {
  i18n.language = undefined;
});

const stampedDeprecated = { model: 'gpt-4o', deprecatedAt: '2026-11-30T10:00:00Z' };

const live = assistantVersion(4, 0, {
  isLive: true,
  model: 'gpt-5.6-luna',
  description: 'Switched models',
  insertedAt: '2026-11-28T10:00:00Z',
});

const versions = [
  assistantVersion(4, 1),
  live,
  assistantVersion(3, 1, { ...stampedDeprecated, description: 'Reworded greeting' }),
  assistantVersion(3, 0, { ...stampedDeprecated, insertedAt: '2026-11-10T10:00:00Z' }),
  assistantVersion(2, 0, { ...stampedDeprecated, insertedAt: '2026-11-02T10:00:00Z' }),
];

const renderBar = (props: Partial<Parameters<typeof VersionBar>[0]> = {}) =>
  render(
    <VersionBar
      versions={versions}
      selectedVersion={live}
      liveVersion={live}
      onSelectVersion={vi.fn()}
      versionLock={(version: AssistantVersion) => (version.deprecatedAt ? 'deprecatedVersion' : null)}
      {...props}
    />
  );

const openMenu = () => fireEvent.click(screen.getByTestId('versionPill'));

// the deprecated section starts hidden; open it to reach its rows
const openMenuWithDeprecated = () => {
  openMenu();
  fireEvent.click(screen.getByTestId('group-deprecated'));
};

test('lists deprecated versions after the usable ones, under a counted heading that starts hidden', () => {
  renderBar();
  openMenu();

  const group = screen.getByTestId('group-deprecated');
  expect(group).toHaveTextContent('Deprecated · 3');
  expect(group).toHaveTextContent('Deprecated versions · view only');
  expect(group).toHaveAttribute('aria-expanded', 'false');
  expect(screen.queryByTestId('versionOption-3.1')).not.toBeInTheDocument();

  fireEvent.click(group);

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

test('the deprecated section shows and hides again, staying open', () => {
  renderBar();
  openMenu();

  expect(screen.queryByTestId('versionOption-3.1')).not.toBeInTheDocument();
  expect(screen.getByTestId('groupToggle-deprecated')).toHaveTextContent('Show');

  fireEvent.click(screen.getByTestId('group-deprecated'));

  expect(screen.getByTestId('versionOption-3.1')).toBeInTheDocument();
  expect(screen.getByTestId('groupToggle-deprecated')).toHaveTextContent('Hide');

  fireEvent.click(screen.getByTestId('group-deprecated'));

  expect(screen.queryByTestId('versionOption-3.1')).not.toBeInTheDocument();
  expect(screen.getByTestId('groupToggle-deprecated')).toHaveTextContent('Show');
  expect(screen.getByTestId('group-deprecated')).toHaveTextContent('Deprecated · 3');
});

test('a deprecated row gives only the reason it was deprecated and when it was saved', () => {
  const migrated = assistantVersion(3, 1, {
    ...stampedDeprecated,
    description: 'Updated by system from Version 2.0 - PII guardrail enabled',
    deprecationReason: 'Replaced by Version 4.0',
  });
  renderBar({ versions: [live, migrated, assistantVersion(3, 0, stampedDeprecated)] });
  openMenuWithDeprecated();

  expect(screen.getByTestId('versionOption-3.1')).toHaveTextContent(/Replaced by Version 4\.0 · saved .+ ago$/);
  expect(screen.getByTestId('versionOption-3.1')).not.toHaveTextContent('Updated by system');
  expect(screen.getByTestId('versionOption-3.0')).toHaveTextContent(/^Version 3\.0Deprecatedsaved .+ ago$/);
});

test('a deprecated version that is still live says when it was published', () => {
  const liveDeprecated = assistantVersion(1, 0, { ...stampedDeprecated, isLive: true });
  renderBar({ versions: [liveDeprecated], selectedVersion: liveDeprecated, liveVersion: liveDeprecated });
  openMenu();

  expect(screen.getByTestId('versionOption-1.0')).toHaveTextContent(/^Version 1\.0LIVEDeprecatedpublished .+ ago$/);
});

test('usable rows say only when they were saved or published', () => {
  renderBar();
  openMenu();

  expect(screen.getByTestId('versionOption-4.0')).toHaveTextContent(/Version 4\.0.*published .+ ago$/);
  expect(screen.getByTestId('versionOption-4.0')).not.toHaveTextContent('gpt-5.6-luna');
  expect(screen.getByTestId('versionOption-4.0')).not.toHaveTextContent('Switched models');
  expect(screen.getByTestId('versionOption-4.1')).toHaveTextContent(/Version 4\.1.*saved .+ ago$/);
  expect(screen.getByTestId('versionOption-4.1')).not.toHaveTextContent('gpt-5.4');
});

test('a version the system made shows its full description', () => {
  const migratedLive = assistantVersion(4, 0, {
    isLive: true,
    description:
      'Updated by system from Version 3.0 - model changed from gpt-4o to gpt-6-luna because gpt-4o is deprecated, and PII guardrail enabled',
  });
  renderBar({ versions: [migratedLive], selectedVersion: migratedLive, liveVersion: migratedLive });
  openMenu();

  expect(screen.getByTestId('versionOption-4.0')).toHaveTextContent(
    /Updated by system from Version 3\.0 - model changed from gpt-4o to gpt-6-luna because gpt-4o is deprecated, and PII guardrail enabled · published .+ ago$/
  );
});

test('a row with no saved time shows nothing for it', () => {
  const unsaved = assistantVersion(1, 0, { insertedAt: undefined, updatedAt: undefined });
  renderBar({ versions: [unsaved], selectedVersion: unsaved, liveVersion: undefined });
  openMenu();

  expect(screen.getByTestId('versionOption-1.0')).not.toHaveTextContent('saved');
});

test('the live and the open version stay in the main list even when deprecated', () => {
  const liveDeprecated = assistantVersion(1, 0, { ...stampedDeprecated, isLive: true });
  const openDeprecated = assistantVersion(1, 1, stampedDeprecated);
  const otherDeprecated = assistantVersion(1, 2, stampedDeprecated);
  renderBar({
    versions: [otherDeprecated, openDeprecated, liveDeprecated],
    selectedVersion: openDeprecated,
    liveVersion: liveDeprecated,
  });
  openMenu();

  expect(screen.getByTestId('group-deprecated')).toHaveTextContent('Deprecated · 1');

  const rows = screen.getAllByRole('menuitem').map((row) => row.getAttribute('data-testid'));
  expect(rows).toEqual(['versionOption-1.1', 'versionOption-1.0', 'group-deprecated']);
});

test('a stamped version and a version on a deprecated model are both labelled deprecated', () => {
  const onDeprecatedModel = assistantVersion(1, 0, { model: 'gpt-4o' });
  const stamped = assistantVersion(2, 0, { ...stampedDeprecated, model: '' });
  renderBar({
    versions: [live, stamped, onDeprecatedModel],
    selectedVersion: stamped,
    versionLock: (version: AssistantVersion) => {
      if (version.model === 'gpt-4o') return 'deprecatedModel';
      return version.deprecatedAt ? 'deprecatedVersion' : null;
    },
  });

  expect(screen.getByTestId('deprecatedPill-2.0')).toHaveTextContent('Deprecated');
  expect(screen.getByTestId('deprecatedModelNote')).toHaveTextContent(/^deprecated$/);

  openMenuWithDeprecated();
  expect(screen.getByTestId('versionOption-1.0')).toHaveTextContent('Deprecated');
  expect(screen.getByTestId('versionOption-1.0')).not.toHaveTextContent('gpt-4o');
});

test('when a version was saved follows the language the app is shown in', () => {
  i18n.language = 'hi-IN';
  renderBar();
  openMenu();

  expect(screen.getByTestId('versionOption-4.1')).toHaveTextContent('पहले');
});
