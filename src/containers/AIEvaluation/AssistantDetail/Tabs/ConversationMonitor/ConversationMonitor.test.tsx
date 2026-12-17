import { InMemoryCache } from '@apollo/client';
import { MockedProvider } from '@apollo/client/testing';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { defaultDateRange, monitorFilter } from 'containers/AIEvaluation/utils/monitor/monitor';
import {
  blockedLlmCall,
  failedLlmCall,
  guardedLlmCall,
  llmCall,
  llmCallsQuery,
  llmCallStatsQuery,
  llmCallThread,
  llmCallThreadsErrorQuery,
  llmCallThreadsQuery,
  noResponseLlmCall,
} from 'mocks/LlmCalls';
import * as Notification from 'common/notification';
import { ConversationMonitor } from './ConversationMonitor';

const filter = monitorFilter(defaultDateRange(), '');

const renderMonitor = (mocks: any[] = [], props: Partial<Parameters<typeof ConversationMonitor>[0]> = {}) =>
  render(
    <MockedProvider mocks={mocks}>
      <ConversationMonitor assistantId="1" active {...props} />
    </MockedProvider>
  );

describe('<ConversationMonitor />', () => {
  test('asks to save the assistant first in create mode', () => {
    renderMonitor([], { assistantId: undefined });
    expect(screen.getByTestId('monitorCreateMode')).toBeInTheDocument();
  });

  test('shows the stat cards and the threads', async () => {
    renderMonitor([llmCallStatsQuery(filter), llmCallThreadsQuery(filter, [llmCallThread()])]);

    expect(screen.getByTestId('monitorLoading')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('threadRow')).toBeInTheDocument());

    expect(within(screen.getByTestId('statMessages')).getByText('24')).toBeInTheDocument();
    expect(screen.getByTestId('statGuardrailsIncoming')).toHaveTextContent('17%');
    expect(screen.getByTestId('statGuardrailsOutgoing')).toHaveTextContent('25%');
    expect(within(screen.getByTestId('statContacts')).getByText('5')).toBeInTheDocument();
    expect(within(screen.getByTestId('statLatency')).getByText('2.4 s')).toBeInTheDocument();

    const row = screen.getByTestId('threadRow');
    expect(row).toHaveTextContent('Asha Rao');
    expect(row).not.toHaveTextContent('conv_8a2f1c');
    expect(row).toHaveTextContent('served by Version');
    expect(screen.getByTestId('guardedPill')).toBeInTheDocument();
  });

  test('expands a thread to its calls, numbered from the full count', async () => {
    renderMonitor([llmCallStatsQuery(filter), llmCallThreadsQuery(filter, [llmCallThread()])]);
    await waitFor(() => expect(screen.getByTestId('threadToggle')).toBeInTheDocument());

    fireEvent.click(screen.getByTestId('threadToggle'));
    const calls = within(screen.getByTestId('threadCalls')).getAllByTestId('llmCall');
    expect(calls).toHaveLength(2);
    // 3 messages in all, the latest 2 loaded
    expect(calls[0]).toHaveTextContent('#2');
    expect(calls[1]).toHaveTextContent('#3');

    expect(within(calls[0]).queryByTestId('inputToAssistant')).not.toBeInTheDocument();
    expect(within(calls[1]).getByTestId('inputToAssistant')).toHaveTextContent('[REDACTED]');
    expect(within(calls[1]).getByTestId('userSees')).toBeInTheDocument();
    // the i18n test mock does not interpolate, so only the side of each chip shows
    expect(
      within(calls[1])
        .getAllByTestId('guardChip')
        .map((chip) => chip.textContent)
    ).toEqual(['{{name}} (input)', '{{name}} (output)']);

    fireEvent.click(screen.getByTestId('threadToggle'));
    expect(screen.queryByTestId('threadCalls')).not.toBeInTheDocument();

    // the whole row header works from the keyboard too
    fireEvent.keyDown(screen.getByTestId('threadToggle'), { key: 'Enter' });
    expect(screen.getByTestId('threadCalls')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByTestId('threadToggle'), { key: ' ' });
    expect(screen.queryByTestId('threadCalls')).not.toBeInTheDocument();
    fireEvent.keyDown(screen.getByTestId('threadToggle'), { key: 'Tab' });
    expect(screen.queryByTestId('threadCalls')).not.toBeInTheDocument();
  });

  test('a thread without a conversation id, version or guarded calls', async () => {
    const thread = llmCallThread({
      conversationId: null,
      assistantConfigVersion: null,
      guardrailTriggeredCount: 0,
      messagesCount: 1,
      latencyAvg: null,
      messages: [blockedLlmCall],
    });
    renderMonitor([llmCallStatsQuery(filter, null), llmCallThreadsQuery(filter, [thread])]);
    await waitFor(() => expect(screen.getByTestId('threadRow')).toBeInTheDocument());

    expect(screen.queryByTestId('guardedPill')).not.toBeInTheDocument();
    expect(screen.getByTestId('threadRow')).not.toHaveTextContent('served by');
    // no stats yet: dashes, not zeros
    expect(within(screen.getByTestId('statMessages')).getByText('—')).toBeInTheDocument();
    expect(screen.getByTestId('statGuardrailsIncoming')).toHaveTextContent('—');

    fireEvent.click(screen.getByTestId('threadToggle'));
    expect(screen.getByTestId('inputToAssistant')).toHaveTextContent('(blocked — not sent to the assistant)');
    expect(screen.queryByTestId('assistantOutput')).not.toBeInTheDocument();
  });

  test('shows the calls by message, with error and no response states', async () => {
    renderMonitor([
      llmCallStatsQuery(filter),
      llmCallThreadsQuery(filter, []),
      llmCallsQuery(filter, [
        llmCall(),
        failedLlmCall,
        noResponseLlmCall,
        llmCall({ id: '46', inputFromUser: null }),
        llmCall({ id: '47', outputGuardrailTriggered: true, inputToLlm: null }),
      ]),
    ]);
    await waitFor(() => expect(screen.getByTestId('monitorEmpty')).toBeInTheDocument());

    fireEvent.click(screen.getByTestId('monitorView-message'));
    await waitFor(() => expect(screen.getAllByTestId('messageRow')).toHaveLength(5));

    expect(screen.getByTestId('callStatusError')).toBeInTheDocument();
    expect(screen.getByTestId('callError')).toHaveTextContent('Kaapi rejected the call');
    expect(screen.getByTestId('callStatusNoResponse')).toBeInTheDocument();
    expect(screen.getAllByTestId('userInput')).toHaveLength(4);
    expect(screen.getByTestId('inputToAssistant')).toHaveTextContent(/^Input to assistant:$/);
    expect(screen.getAllByTestId('messageRow')[0]).not.toHaveTextContent('#');
  });

  test('searches by contact after a pause in typing', async () => {
    const searchFilter = monitorFilter(defaultDateRange(), 'asha');
    renderMonitor([
      llmCallStatsQuery(filter),
      llmCallThreadsQuery(filter, []),
      llmCallStatsQuery(searchFilter),
      llmCallThreadsQuery(searchFilter, [llmCallThread()]),
      // clearing the search loads the unfiltered list again
      llmCallStatsQuery(filter),
      llmCallThreadsQuery(filter, []),
    ]);
    await waitFor(() => expect(screen.getByTestId('monitorEmpty')).toBeInTheDocument());

    fireEvent.change(screen.getByTestId('searchInput').querySelector('input') as HTMLElement, {
      target: { value: 'asha' },
    });
    fireEvent.submit(screen.getByTestId('searchForm'));
    await waitFor(() => expect(screen.getByTestId('threadRow')).toBeInTheDocument());

    fireEvent.click(screen.getByTestId('resetButton'));
    await waitFor(() => expect(screen.getByTestId('monitorEmpty')).toBeInTheDocument());
  });

  test('changes the date range', async () => {
    const range = defaultDateRange();
    const newFilter = monitorFilter({ from: '2026-01-01', to: '2026-01-31' }, '');
    renderMonitor([
      llmCallStatsQuery(filter),
      llmCallThreadsQuery(filter, []),
      llmCallStatsQuery(monitorFilter({ ...range, from: '2026-01-01' }, '')),
      llmCallThreadsQuery(monitorFilter({ ...range, from: '2026-01-01' }, ''), []),
      llmCallStatsQuery(newFilter),
      llmCallThreadsQuery(newFilter, [llmCallThread()]),
    ]);
    await waitFor(() => expect(screen.getByTestId('monitorEmpty')).toBeInTheDocument());

    fireEvent.change(screen.getByTestId('From'), { target: { value: '01/01/2026' } });
    fireEvent.change(screen.getByTestId('To'), { target: { value: '01/31/2026' } });
    await waitFor(() => expect(screen.getByTestId('threadRow')).toBeInTheDocument());
  });

  test('loads more threads until a short page comes back', async () => {
    const firstPage = Array.from({ length: 25 }, (_, index) =>
      llmCallThread({ conversationId: `conv_${index}`, messages: [llmCall({ id: `c${index}` })] })
    );
    renderMonitor([
      llmCallStatsQuery(filter),
      llmCallThreadsQuery(filter, firstPage),
      llmCallThreadsQuery(filter, [llmCallThread({ conversationId: 'conv_last', messages: [guardedLlmCall] })], 25),
    ]);
    await waitFor(() => expect(screen.getAllByTestId('threadRow')).toHaveLength(25));

    fireEvent.click(screen.getByTestId('monitorLoadMore'));
    await waitFor(() => expect(screen.getAllByTestId('threadRow')).toHaveLength(26));
    expect(screen.queryByTestId('monitorLoadMore')).not.toBeInTheDocument();
  });

  test('ignores a Load more that comes back after the view changed', async () => {
    const threads = Array.from({ length: 25 }, (_, index) =>
      llmCallThread({ conversationId: `conv_${index}`, messages: [llmCall({ id: `c${index}` })] })
    );
    const calls = Array.from({ length: 25 }, (_, index) => llmCall({ id: `m${index}` }));
    renderMonitor([
      llmCallStatsQuery(filter),
      llmCallThreadsQuery(filter, threads),
      { ...llmCallThreadsQuery(filter, [llmCallThread({ conversationId: 'conv_last' })], 25), delay: 50 },
      llmCallsQuery(filter, calls),
    ]);
    await waitFor(() => expect(screen.getAllByTestId('threadRow')).toHaveLength(25));

    fireEvent.click(screen.getByTestId('monitorLoadMore'));
    fireEvent.click(screen.getByTestId('monitorView-message'));
    await waitFor(() => expect(screen.getAllByTestId('messageRow')).toHaveLength(25));
    await waitFor(() => expect(screen.getByTestId('monitorLoadMore')).not.toBeDisabled());
    expect(screen.getByTestId('monitorLoadMore')).toBeInTheDocument();
  });

  test('waits for the first page to refresh before Load more', async () => {
    const threads = Array.from({ length: 25 }, (_, index) =>
      llmCallThread({ conversationId: `conv_${index}`, messages: [llmCall({ id: `c${index}` })] })
    );
    const cached = llmCallThreadsQuery(filter, threads);
    const cache = new InMemoryCache();
    cache.writeQuery({ ...cached.request, data: cached.result.data });
    render(
      <MockedProvider mocks={[llmCallStatsQuery(filter), { ...cached, delay: 50 }]} cache={cache}>
        <ConversationMonitor assistantId="1" active />
      </MockedProvider>
    );

    expect(screen.getAllByTestId('threadRow')).toHaveLength(25);
    expect(screen.getByTestId('monitorLoadMore')).toBeDisabled();
    await waitFor(() => expect(screen.getByTestId('monitorLoadMore')).not.toBeDisabled());
  });

  test('reports a failed refresh while cached rows stay on screen', async () => {
    const errorSpy = vi.spyOn(Notification, 'setErrorMessage').mockImplementation(() => {});
    const cached = llmCallThreadsQuery(filter, [llmCallThread()]);
    const cache = new InMemoryCache();
    cache.writeQuery({ ...cached.request, data: cached.result.data });
    render(
      <MockedProvider
        mocks={[llmCallStatsQuery(filter), { request: cached.request, error: new Error('Refresh failed') }]}
        cache={cache}
      >
        <ConversationMonitor assistantId="1" active />
      </MockedProvider>
    );

    await waitFor(() => expect(errorSpy).toHaveBeenCalled());
    expect(screen.getByTestId('threadRow')).toBeInTheDocument();
    errorSpy.mockRestore();
  });

  test('reports a stats error', async () => {
    const errorSpy = vi.spyOn(Notification, 'setErrorMessage').mockImplementation(() => {});
    renderMonitor([
      { request: llmCallStatsQuery(filter).request, error: new Error('Stats failed') },
      llmCallThreadsQuery(filter, [llmCallThread()]),
    ]);
    await waitFor(() => expect(errorSpy).toHaveBeenCalled());
    errorSpy.mockRestore();
  });

  test('reports a failed Load more and keeps the rows', async () => {
    const errorSpy = vi.spyOn(Notification, 'setErrorMessage').mockImplementation(() => {});
    const threads = Array.from({ length: 25 }, (_, index) =>
      llmCallThread({ conversationId: `conv_${index}`, messages: [llmCall({ id: `c${index}` })] })
    );
    renderMonitor([
      llmCallStatsQuery(filter),
      llmCallThreadsQuery(filter, threads),
      { request: llmCallThreadsQuery(filter, [], 25).request, error: new Error('Page failed') },
    ]);
    await waitFor(() => expect(screen.getAllByTestId('threadRow')).toHaveLength(25));

    fireEvent.click(screen.getByTestId('monitorLoadMore'));
    await waitFor(() => expect(errorSpy).toHaveBeenCalled());
    expect(screen.getAllByTestId('threadRow')).toHaveLength(25);
    errorSpy.mockRestore();
  });

  test('a thread with no conversation id and no messages still renders', async () => {
    renderMonitor([
      llmCallStatsQuery(filter),
      llmCallThreadsQuery(filter, [llmCallThread({ conversationId: null, messages: [], messagesCount: 0 })]),
    ]);
    await waitFor(() => expect(screen.getByTestId('threadRow')).toBeInTheDocument());
  });

  test('shows an error with a retry', async () => {
    renderMonitor([
      llmCallStatsQuery(filter),
      llmCallThreadsErrorQuery(filter),
      llmCallThreadsQuery(filter, [llmCallThread()]),
    ]);
    await waitFor(() => expect(screen.getByTestId('monitorError')).toBeInTheDocument());

    fireEvent.click(screen.getByTestId('monitorRetry'));
    await waitFor(() => expect(screen.getByTestId('threadRow')).toBeInTheDocument());
  });

  test('loads nothing while the tab is closed', () => {
    renderMonitor([], { active: false });
    expect(screen.getByTestId('monitorEmpty')).toBeInTheDocument();
  });
});
