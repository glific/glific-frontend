import { fireEvent, render, screen, waitFor } from '@testing-library/react';

import { SelectMenu } from './SelectMenu';

const options = [
  { id: 'a', label: 'Option A', description: 'first option', testId: 'option-a' },
  { id: 'b', label: 'Option B', endAdornment: <span>badge</span>, testId: 'option-b' },
  { id: 'c', label: 'Option C', disabled: true, testId: 'option-c' },
];

const renderDropdown = (props: Partial<Parameters<typeof SelectMenu>[0]> = {}) => {
  const onSelect = vi.fn();
  render(<SelectMenu trigger="Pick one" options={options} onSelect={onSelect} {...props} />);
  return { onSelect };
};

test('renders the trigger and keeps the menu closed initially', () => {
  renderDropdown();

  expect(screen.getByTestId('selectMenu')).toHaveTextContent('Pick one');
  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

test('opens on click and lists every option', async () => {
  renderDropdown();

  fireEvent.click(screen.getByTestId('selectMenu'));

  const items = await screen.findAllByRole('menuitem');
  expect(items).toHaveLength(3);
  expect(screen.getByTestId('option-a')).toHaveTextContent('first option');
  expect(screen.getByTestId('option-b')).toHaveTextContent('badge');
});

test('selecting an option calls onSelect and closes the menu', async () => {
  const { onSelect } = renderDropdown();

  fireEvent.click(screen.getByTestId('selectMenu'));
  fireEvent.click(await screen.findByTestId('option-b'));

  expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'b' }));
  await waitFor(() => {
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});

test('a disabled option does not fire onSelect', async () => {
  const { onSelect } = renderDropdown();

  fireEvent.click(screen.getByTestId('selectMenu'));
  fireEvent.click(await screen.findByTestId('option-c'));

  expect(onSelect).not.toHaveBeenCalled();
});

test('marks the selected option', async () => {
  renderDropdown({ selectedId: 'a' });

  fireEvent.click(screen.getByTestId('selectMenu'));

  await waitFor(() => {
    expect(screen.getByTestId('option-a')).toHaveClass('Mui-selected');
  });
});

test('renders an optional header and footer', async () => {
  renderDropdown({ header: 'Versions', footer: 'Saving creates a new version' });

  fireEvent.click(screen.getByTestId('selectMenu'));

  expect(await screen.findByText('Versions')).toBeInTheDocument();
  expect(screen.getByText('Saving creates a new version')).toBeInTheDocument();
});

test('a disabled dropdown cannot be opened', () => {
  renderDropdown({ disabled: true });

  fireEvent.click(screen.getByTestId('selectMenu'));

  expect(screen.queryByRole('menu')).not.toBeInTheDocument();
});

test('applies caller class names and a custom test id', () => {
  renderDropdown({ triggerClassName: 'my-trigger', testId: 'versionPill' });

  expect(screen.getByTestId('versionPill')).toHaveClass('my-trigger');
});

describe('groups', () => {
  const groupedOptions = [
    { id: 'a', label: 'Option A', testId: 'option-a' },
    { id: 'b', label: 'Option B', group: 'Plain', testId: 'option-b' },
    { id: 'c', label: 'Option C', group: 'old', testId: 'option-c' },
    { id: 'd', label: 'Option D', group: 'old', testId: 'option-d' },
  ];

  const oldGroup = {
    id: 'old',
    label: 'Old ones',
    icon: <svg data-testid="groupIcon" />,
    subtitle: 'Kept for reference',
  };

  test('an option group without a description gets a plain heading', async () => {
    renderDropdown({ options: groupedOptions });

    fireEvent.click(screen.getByTestId('selectMenu'));

    expect(await screen.findByTestId('group-Plain')).toHaveTextContent('Plain');
    expect(screen.getByTestId('group-old')).toHaveTextContent('old');
    expect(screen.getAllByRole('menuitem')).toHaveLength(4);
  });

  test('a described group shows its icon and subtitle, without a toggle', async () => {
    renderDropdown({ options: groupedOptions, groups: [oldGroup] });

    fireEvent.click(screen.getByTestId('selectMenu'));

    const heading = await screen.findByTestId('group-old');
    expect(heading).toHaveTextContent('Old ones');
    expect(heading).toHaveTextContent('Kept for reference');
    expect(heading).toHaveAttribute('role', 'presentation');
    expect(screen.getByTestId('groupIcon')).toBeInTheDocument();
    expect(screen.queryByTestId('groupToggle-old')).not.toBeInTheDocument();
  });

  test('a collapsible group hides and shows its options without closing the menu', async () => {
    const { onSelect } = renderDropdown({ options: groupedOptions, groups: [{ ...oldGroup, collapsible: true }] });

    fireEvent.click(screen.getByTestId('selectMenu'));
    const heading = await screen.findByTestId('group-old');
    expect(heading).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByTestId('groupToggle-old')).toHaveTextContent('Hide');

    fireEvent.click(heading);

    expect(screen.queryByTestId('option-c')).not.toBeInTheDocument();
    expect(screen.queryByTestId('option-d')).not.toBeInTheDocument();
    expect(screen.getByTestId('group-old')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByTestId('groupToggle-old')).toHaveTextContent('Show');
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(onSelect).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('group-old'));

    expect(screen.getByTestId('option-c')).toBeInTheDocument();
  });

  test('a collapsible group can start collapsed', async () => {
    renderDropdown({ options: groupedOptions, groups: [{ ...oldGroup, collapsible: true, defaultCollapsed: true }] });

    fireEvent.click(screen.getByTestId('selectMenu'));

    expect(await screen.findByTestId('groupToggle-old')).toHaveTextContent('Show');
    expect(screen.queryByTestId('option-c')).not.toBeInTheDocument();
    expect(screen.getByTestId('option-b')).toBeInTheDocument();
  });

  test('options of one group that are not next to each other sit under a single heading', async () => {
    renderDropdown({
      options: [
        { id: 'c', label: 'Option C', group: 'old', testId: 'option-c' },
        { id: 'a', label: 'Option A', testId: 'option-a' },
        { id: 'd', label: 'Option D', group: 'old', testId: 'option-d' },
      ],
    });

    fireEvent.click(screen.getByTestId('selectMenu'));

    await screen.findByTestId('group-old');
    expect(screen.getAllByTestId('group-old')).toHaveLength(1);
    const rows = screen.getAllByRole('menuitem').map((row) => row.getAttribute('data-testid'));
    expect(rows).toEqual(['option-c', 'option-d', 'option-a']);
  });
});
