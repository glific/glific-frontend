import { MockedProvider } from '@apollo/client/testing';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';

import * as Notification from 'common/notification';
import * as Utils from 'common/utils';

import {
  cloneAssistantFromListMock,
  cloneAssistantFromListErrorMock,
  cloneAssistantNullMessageMock,
  cloneLegacyAssistantFromListMock,
  clonePollingCompletedMock,
  clonePollingFailedMock,
  clonePollingInProgressMock,
  countAssistantsMock,
  filterAssistantsMock,
  filterAssistantsAfterCloneMock,
  removeAssistant,
} from 'mocks/Assistants';
import { FILTER_ASSISTANTS, GET_ASSISTANTS_COUNT } from 'graphql/queries/Assistant';

import AssistantList from './AssistantList';

const renderAssistantList = (mocks: any[] = [filterAssistantsMock, countAssistantsMock]) =>
  render(
    <MockedProvider mocks={mocks}>
      <MemoryRouter initialEntries={['/assistants']}>
        <Routes>
          <Route path="/assistants" element={<AssistantList />} />
          <Route path="/assistants/add" element={<div data-testid="create-page" />} />
          <Route path="/assistants/:id" element={<div data-testid="edit-page" />} />
        </Routes>
      </MemoryRouter>
    </MockedProvider>
  );

test('renders AI Assistant heading', async () => {
  renderAssistantList();

  await waitFor(() => {
    expect(screen.getByText('AI Assistants')).toBeInTheDocument();
  });
});

test('renders assistant rows with name and live version', async () => {
  renderAssistantList();

  await waitFor(() => {
    expect(screen.getByText('Assistant-1')).toBeInTheDocument();
    expect(screen.getByText('Version 3.0')).toBeInTheDocument();
    expect(screen.getByText('Assistant-2')).toBeInTheDocument();
    // the only placeholder left is Assistant-2's missing live version
    expect(screen.getAllByText('-')).toHaveLength(1);
  });
});

test('an assistant that has never been evaluated says so rather than showing a score', async () => {
  renderAssistantList();

  await waitFor(() => {
    expect(screen.getByText('Live version health')).toBeInTheDocument();
  });

  const headers = screen.getAllByRole('columnheader').map((cell) => cell.textContent);
  expect(headers.slice(0, 2)).toEqual(['Assistant Name', 'Live version health']);

  const firstRowCells = screen.getAllByRole('row')[1].querySelectorAll('td');
  expect(firstRowCells[1]).toHaveTextContent('Not evaluated');
});

test('an evaluated assistant shows the judge’s verdict and score, banded by how it did', async () => {
  const scored = (id: string, name: string, overallScore: number) => ({
    id,
    name,
    assistantDisplayId: `asst_${id}`,
    liveVersionLabel: '1.0',
    activeConfigVersionId: 'v1',
    updatedAt: '2024-10-16T15:58:26Z',
    insertedAt: '2024-10-16T15:58:26Z',
    status: 'active',
    cloneStatus: 'none',
    lastEvaluationSummary: {
      verdict: 'Good',
      summary_scores: [
        { total_pairs: 10, std: 0.46, name: 'Adherence to Ground Truth', data_type: 'NUMERIC', avg: 4.7 },
      ],
      overall_score: overallScore,
    },
  });

  renderAssistantList([
    {
      request: {
        query: FILTER_ASSISTANTS,
        variables: { filter: {}, opts: { limit: 50, offset: 0, order: 'DESC', orderWith: 'updated_at' } },
      },
      result: {
        data: { assistants: [scored('1', 'Healthy', 4.32), scored('2', 'Middling', 2.6), scored('3', 'Poor', 1.5)] },
      },
    },
    {
      request: { query: GET_ASSISTANTS_COUNT, variables: { filter: {} } },
      result: { data: { countAssistants: 3 } },
    },
  ]);

  const pills = await screen.findAllByTestId('evaluationHealth');
  expect(pills).toHaveLength(3);

  // the band comes from the score, so the wording matches the run card exactly
  expect(pills[0]).toHaveTextContent('Good 4.32');
  expect(pills[1]).toHaveTextContent('Could improve 2.6');
  expect(pills[2]).toHaveTextContent('Needs improvement 1.5');
});

describe('debounced search', () => {
  const searchTerm = 'Assistant-2';

  // the testid sits on MUI's InputBase wrapper, the value setter is on the inner input
  const searchInput = () => screen.getByTestId('searchInput').querySelector('input') as HTMLInputElement;

  const filteredAssistantsMock = {
    request: {
      query: FILTER_ASSISTANTS,
      variables: {
        filter: { name_or_assistant_id: searchTerm },
        opts: { limit: 50, offset: 0, order: 'DESC', orderWith: 'updated_at' },
      },
    },
    result: {
      data: {
        assistants: [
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

  const countFilteredAssistantsMock = {
    request: { query: GET_ASSISTANTS_COUNT, variables: { filter: { name_or_assistant_id: searchTerm } } },
    result: { data: { countAssistants: 1 } },
  };

  test('typing filters the list without pressing Enter', async () => {
    renderAssistantList([
      filterAssistantsMock,
      countAssistantsMock,
      filteredAssistantsMock,
      countFilteredAssistantsMock,
    ]);

    await waitFor(() => {
      expect(screen.getByText('Assistant-1')).toBeInTheDocument();
    });

    fireEvent.change(searchInput(), { target: { value: searchTerm } });

    // no Enter / submit — the debounce alone drives the refetch
    await waitFor(() => {
      expect(screen.queryByText('Assistant-1')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Assistant-2')).toBeInTheDocument();
  });

  test('resetting the search restores the unfiltered list', async () => {
    renderAssistantList([
      filterAssistantsMock,
      countAssistantsMock,
      filteredAssistantsMock,
      countFilteredAssistantsMock,
      filterAssistantsMock,
      countAssistantsMock,
    ]);

    await waitFor(() => {
      expect(screen.getByText('Assistant-1')).toBeInTheDocument();
    });

    fireEvent.change(searchInput(), { target: { value: searchTerm } });

    await waitFor(() => {
      expect(screen.queryByText('Assistant-1')).not.toBeInTheDocument();
    });

    fireEvent.click(screen.getByTestId('resetButton'));

    await waitFor(() => {
      expect(screen.getByText('Assistant-1')).toBeInTheDocument();
    });
  });
});

test('the info icon beside the Live version health header explains it only scores the live version', async () => {
  renderAssistantList();

  await waitFor(() => {
    expect(screen.getByText('Live version health')).toBeInTheDocument();
  });

  // the header text itself stays quiet — only the info icon explains the score
  fireEvent.mouseOver(screen.getByText('Live version health'));
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();

  fireEvent.mouseOver(screen.getByTestId('evaluationHealthInfo'));

  const tip = await screen.findByTestId('liveHealthTip');
  expect(tip).toHaveTextContent('Score for the live version only');
  expect(tip).toHaveTextContent(
    "This is the latest evaluation of the version that's live in your flows. Drafts and older evaluations aren't shown here."
  );
  expect(tip).toHaveTextContent('Made a new version live? Run an evaluation to update this score.');
});

test('renders assistant display ID below name', async () => {
  renderAssistantList();

  await waitFor(() => {
    expect(screen.getByText('asst_abc123')).toBeInTheDocument();
  });
});

test('Create New Assistant button navigates to /assistants/add', async () => {
  renderAssistantList();

  await waitFor(() => {
    expect(screen.getByText('Create New Assistant')).toBeInTheDocument();
  });

  fireEvent.click(screen.getByText('Create New Assistant'));

  await waitFor(() => {
    expect(screen.getByTestId('create-page')).toBeInTheDocument();
  });
});

test('edit icon navigates to /assistants/:id', async () => {
  renderAssistantList();

  await waitFor(() => {
    expect(screen.getAllByTestId('edit-icon')).toHaveLength(2);
  });

  fireEvent.click(screen.getAllByTestId('edit-icon')[0]);

  await waitFor(() => {
    expect(screen.getByTestId('edit-page')).toBeInTheDocument();
  });
});

test('clone icon opens confirmation dialog', async () => {
  renderAssistantList();

  await waitFor(() => {
    expect(screen.getAllByTestId('copy-icon')).toHaveLength(2);
  });

  fireEvent.click(screen.getAllByTestId('copy-icon')[0]);

  await waitFor(() => {
    expect(screen.getByText('Clone Assistant')).toBeInTheDocument();
    expect(screen.getByText(/This will create a copy of the current live version of/)).toBeInTheDocument();
    expect(screen.getAllByText('Assistant-1').length).toBeGreaterThanOrEqual(1);
  });
});

test('clone dialog cancel closes without calling API', async () => {
  renderAssistantList([filterAssistantsMock, countAssistantsMock]);

  await waitFor(() => {
    expect(screen.getAllByTestId('copy-icon')).toHaveLength(2);
  });

  fireEvent.click(screen.getAllByTestId('copy-icon')[0]);

  await waitFor(() => {
    expect(screen.getByText('Clone Assistant')).toBeInTheDocument();
  });

  fireEvent.click(screen.getByText('No'));

  await waitFor(() => {
    expect(screen.queryByText('Clone Assistant')).not.toBeInTheDocument();
  });
});

test('clone non-legacy assistant passes versionId to API', async () => {
  renderAssistantList([filterAssistantsMock, countAssistantsMock, cloneAssistantFromListMock]);

  await waitFor(() => {
    expect(screen.getAllByTestId('copy-icon')).toHaveLength(2);
  });

  // Assistant-1 has activeConfigVersionId: 'v1' (non-legacy)
  fireEvent.click(screen.getAllByTestId('copy-icon')[0]);

  await waitFor(() => {
    expect(screen.getByText('Clone Assistant')).toBeInTheDocument();
  });

  fireEvent.click(screen.getByText('Yes'));

  await waitFor(() => {
    expect(screen.queryByText('Clone Assistant')).not.toBeInTheDocument();
  });
});

test('clone legacy assistant does not pass versionId to API', async () => {
  renderAssistantList([filterAssistantsMock, countAssistantsMock, cloneLegacyAssistantFromListMock]);

  await waitFor(() => {
    expect(screen.getAllByTestId('copy-icon')).toHaveLength(2);
  });

  // Assistant-2 has activeConfigVersionId: null (legacy)
  fireEvent.click(screen.getAllByTestId('copy-icon')[1]);

  await waitFor(() => {
    expect(screen.getByText('Clone Assistant')).toBeInTheDocument();
  });

  fireEvent.click(screen.getByText('Yes'));

  await waitFor(() => {
    expect(screen.queryByText('Clone Assistant')).not.toBeInTheDocument();
  });
});

test('clone API returns errors shows error message', async () => {
  renderAssistantList([filterAssistantsMock, countAssistantsMock, cloneAssistantFromListErrorMock]);

  await waitFor(() => {
    expect(screen.getAllByTestId('copy-icon')).toHaveLength(2);
  });

  fireEvent.click(screen.getAllByTestId('copy-icon')[0]);

  await waitFor(() => {
    expect(screen.getByText('Clone Assistant')).toBeInTheDocument();
  });

  fireEvent.click(screen.getByText('Yes'));

  await waitFor(() => {
    expect(screen.queryByText('Clone Assistant')).not.toBeInTheDocument();
  });
});

test('clone API returns null message  uses fallback notification', async () => {
  renderAssistantList([filterAssistantsMock, countAssistantsMock, cloneAssistantNullMessageMock]);

  await waitFor(() => {
    expect(screen.getAllByTestId('copy-icon')).toHaveLength(2);
  });

  fireEvent.click(screen.getAllByTestId('copy-icon')[0]);

  await waitFor(() => {
    expect(screen.getByText('Clone Assistant')).toBeInTheDocument();
  });

  fireEvent.click(screen.getByText('Yes'));

  await waitFor(() => {
    expect(screen.queryByText('Clone Assistant')).not.toBeInTheDocument();
  });
});

test('clone mutation throws network error  catch block handles it', async () => {
  const networkErrorMock = {
    request: {
      query: (await import('graphql/mutations/Assistant')).CLONE_ASSISTANT,
      variables: { cloneAssistantId: '1', versionId: 'v1' },
    },
    error: new Error('Network error'),
  };

  renderAssistantList([filterAssistantsMock, countAssistantsMock, networkErrorMock]);

  await waitFor(() => {
    expect(screen.getAllByTestId('copy-icon')).toHaveLength(2);
  });

  fireEvent.click(screen.getAllByTestId('copy-icon')[0]);

  await waitFor(() => {
    expect(screen.getByText('Clone Assistant')).toBeInTheDocument();
  });

  fireEvent.click(screen.getByText('Yes'));

  await waitFor(() => {
    expect(screen.queryByText('Clone Assistant')).not.toBeInTheDocument();
  });
});

const notificationSpy = vi.spyOn(Notification, 'setNotification');

const confirmClone = async () => {
  await waitFor(() => expect(screen.getAllByTestId('copy-icon')).toHaveLength(2));
  fireEvent.click(screen.getAllByTestId('copy-icon')[0]);
  await waitFor(() => expect(screen.getByText('Clone Assistant')).toBeInTheDocument());
  fireEvent.click(screen.getByText('Yes'));
  await waitFor(() => expect(screen.queryByText('Clone Assistant')).not.toBeInTheDocument());
};

test('polling detects cloneStatus completed - shows success notification and new clone appears in list', async () => {
  notificationSpy.mockClear();
  renderAssistantList([
    filterAssistantsMock,
    countAssistantsMock,
    cloneAssistantFromListMock,
    clonePollingCompletedMock,
    filterAssistantsAfterCloneMock,
  ]);
  await confirmClone();
  await waitFor(() => {
    expect(notificationSpy).toHaveBeenCalledWith('Assistant cloned successfully');
  });
  await waitFor(() => {
    expect(screen.getByText('Copy of Assistant-1')).toBeInTheDocument();
  });
});

test('polling detects cloneStatus failed - shows warning notification', async () => {
  notificationSpy.mockClear();
  renderAssistantList([filterAssistantsMock, countAssistantsMock, cloneAssistantFromListMock, clonePollingFailedMock]);
  await confirmClone();
  await waitFor(() => {
    expect(notificationSpy).toHaveBeenCalledWith('Assistant clone failed', 'warning');
  });
});

test('polling stays silent while cloneStatus is in_progress', async () => {
  notificationSpy.mockClear();
  renderAssistantList([
    filterAssistantsMock,
    countAssistantsMock,
    cloneAssistantFromListMock,
    clonePollingInProgressMock,
  ]);
  await confirmClone();
  await waitFor(() => {
    expect(notificationSpy).toHaveBeenCalledWith('Assistant clone initiated');
  });
  expect(notificationSpy).not.toHaveBeenCalledWith('Assistant cloned successfully');
  expect(notificationSpy).not.toHaveBeenCalledWith('Assistant clone failed', 'warning');
});

test('clicking copy button in name cell calls copyToClipboard with assistantDisplayId', async () => {
  const copySpy = vi.spyOn(Utils, 'copyToClipboard').mockImplementation(() => {});
  renderAssistantList();

  await waitFor(() => {
    expect(screen.getAllByTestId('copyAssistantId')).toHaveLength(2);
  });

  fireEvent.click(screen.getAllByTestId('copyAssistantId')[0]);

  expect(copySpy).toHaveBeenCalledWith('asst_abc123');
  copySpy.mockRestore();
});

test('delete assistant calls deleteModifier with deleteAssistantId', async () => {
  renderAssistantList([filterAssistantsMock, countAssistantsMock, removeAssistant]);

  await waitFor(() => {
    expect(screen.getAllByTestId('DeleteIcon')).toHaveLength(2);
  });

  fireEvent.click(screen.getAllByTestId('DeleteIcon')[0]);

  await waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeInTheDocument();
  });

  fireEvent.click(screen.getByText('Confirm'));

  await waitFor(() => {
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
