import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@apollo/client';
import { useTranslation } from 'react-i18next';
import dayjs, { Dayjs } from 'dayjs';
import { ISO_DATE_FORMAT } from 'common/constants';
import { setErrorMessage } from 'common/notification';
import { Calendar } from 'components/UI/Form/Calendar/Calendar';
import { SearchBar } from 'components/UI/SearchBar/SearchBar';
import { Button } from 'components/UI/Form/Button/Button';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { EmptyState } from 'components/UI/EmptyState/EmptyState';
import { Loading } from 'components/UI/Layout/Loading/Loading';
import { SegmentedControl } from 'components/UI/SegmentedControl/SegmentedControl';
import { GET_LLM_CALL_STATS, LIST_LLM_CALLS, LIST_LLM_CALL_THREADS } from 'graphql/queries/LlmCalls';
import type { LlmCall, LlmCallThread, MonitorDateRange, MonitorView } from 'containers/AIEvaluation/types/monitorType';
import {
  contactLabel,
  defaultDateRange,
  MONITOR_PAGE_SIZE,
  monitorFilter,
  withRangeDate,
} from 'containers/AIEvaluation/utils/monitor/monitor';
import { CallDetail } from './CallDetail';
import { MonitorStats } from './MonitorStats';
import { ThreadRow } from './ThreadRow';
import styles from './ConversationMonitor.module.css';

const SEARCH_DEBOUNCE_MS = 400;

const toDate = (value: string) => (value ? dayjs(value) : null);
const fromDate = (date: Dayjs | null) => (date ? date.format(ISO_DATE_FORMAT) : '');

interface ConversationMonitorProps {
  assistantId?: string;
  active: boolean;
}

const threadKey = (thread: LlmCallThread) => thread.conversationId ?? thread.messages[0]?.id ?? thread.lastMessageAt;

export const ConversationMonitor = ({ assistantId, active }: ConversationMonitorProps) => {
  const { t } = useTranslation();
  const [dateRange, setDateRange] = useState<MonitorDateRange>(() => defaultDateRange());
  const [searchInput, setSearchInput] = useState('');
  const [term, setTerm] = useState('');
  const [view, setView] = useState<MonitorView>('thread');
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [allLoaded, setAllLoaded] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setTerm(searchInput), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Calendar is a Formik field; this hands it the date range state the way a Formik form would
  const dateForm = {
    dirty: false,
    touched: {},
    errors: {},
    setFieldValue: (name: 'from' | 'to', date: Dayjs | null) =>
      setDateRange((range) => withRangeDate(range, name, fromDate(date))),
  };

  const filter = useMemo(() => monitorFilter(dateRange, term), [dateRange, term]);

  // Bumped whenever the list starts again from its first page, so a Load more that was still
  // pending for the previous filter, view or visit is ignored when it comes back.
  const generation = useRef(0);
  useEffect(() => {
    generation.current += 1;
    setAllLoaded(false);
  }, [filter, view, active]);

  const skip = !assistantId || !active;
  const firstPage = { limit: MONITOR_PAGE_SIZE, offset: 0 };

  const statsQuery = useQuery(GET_LLM_CALL_STATS, {
    variables: { assistantId, filter },
    skip,
    fetchPolicy: 'cache-and-network',
  });

  useEffect(() => {
    if (statsQuery.error) setErrorMessage(statsQuery.error);
  }, [statsQuery.error]);

  const threadsQuery = useQuery(LIST_LLM_CALL_THREADS, {
    variables: { assistantId, filter, opts: firstPage },
    skip: skip || view !== 'thread',
    fetchPolicy: 'cache-and-network',
  });

  const callsQuery = useQuery(LIST_LLM_CALLS, {
    variables: { assistantId, filter, opts: firstPage },
    skip: skip || view !== 'message',
    fetchPolicy: 'cache-and-network',
  });

  const listError = view === 'thread' ? threadsQuery.error : callsQuery.error;
  const listHasRows = Boolean(
    (view === 'thread' ? threadsQuery.data?.llmCallThreads : callsQuery.data?.llmCalls)?.length
  );
  useEffect(() => {
    if (listError && listHasRows) setErrorMessage(listError);
  }, [listError, listHasRows]);

  if (!assistantId) {
    return (
      <EmptyState
        testId="monitorCreateMode"
        title={t('No conversations yet')}
        note={t('Save the assistant and use it in a flow to see its conversations here.')}
      />
    );
  }

  const threads: LlmCallThread[] = threadsQuery.data?.llmCallThreads ?? [];
  const calls: LlmCall[] = callsQuery.data?.llmCalls ?? [];
  const listQuery = view === 'thread' ? threadsQuery : callsQuery;
  const listField = view === 'thread' ? 'llmCallThreads' : 'llmCalls';
  const items: unknown[] = view === 'thread' ? threads : calls;
  const canLoadMore = !allLoaded && items.length > 0 && items.length % MONITOR_PAGE_SIZE === 0;
  const refreshing = listQuery.loading && !loadingMore;

  const loadMore = async () => {
    if (refreshing || loadingMore) return;
    const requestGeneration = generation.current;
    const isCurrent = () => requestGeneration === generation.current;
    setLoadingMore(true);
    try {
      const { data } = await listQuery.fetchMore({
        variables: { opts: { limit: MONITOR_PAGE_SIZE, offset: items.length } },
        updateQuery: (previous, { fetchMoreResult }) =>
          isCurrent() ? { [listField]: [...previous[listField], ...fetchMoreResult[listField]] } : previous,
      });
      if (isCurrent() && data[listField].length < MONITOR_PAGE_SIZE) setAllLoaded(true);
    } catch (error) {
      if (isCurrent()) setErrorMessage(error);
    } finally {
      setLoadingMore(false);
    }
  };

  const toggleThread = (key: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const renderList = () => {
    if (listQuery.error && items.length === 0) {
      return (
        <EmptyState
          testId="monitorError"
          icon={<ErrorOutlineIcon fontSize="inherit" />}
          title={t('Could not load conversations')}
          note={t('Something went wrong while loading. Try again.')}
          action={
            <Button variant="outlined" onClick={() => listQuery.refetch()} data-testid="monitorRetry">
              {t('Try again')}
            </Button>
          }
        />
      );
    }

    if (listQuery.loading && items.length === 0) {
      return (
        <div className={styles.LoadingArea} data-testid="monitorLoading">
          <Loading />
        </div>
      );
    }

    if (items.length === 0) {
      return (
        <EmptyState
          testId="monitorEmpty"
          title={t('No conversations found')}
          note={t('Try a different date range or search.')}
        />
      );
    }

    return (
      <div className={styles.List} data-testid={view === 'thread' ? 'threadList' : 'messageList'}>
        {view === 'thread'
          ? threads.map((thread) => {
              const key = threadKey(thread);
              return (
                <ThreadRow key={key} thread={thread} expanded={expanded.has(key)} onToggle={() => toggleThread(key)} />
              );
            })
          : calls.map((call) => (
              <div className={styles.Row} key={call.id} data-testid="messageRow">
                <div className={styles.MessageHeader}>
                  <span className={styles.Contact}>{contactLabel(call.contact)}</span>
                </div>
                <CallDetail call={call} />
              </div>
            ))}

        {canLoadMore && (
          <div className={styles.LoadMore}>
            <Button
              variant="outlined"
              onClick={loadMore}
              loading={loadingMore}
              disabled={refreshing}
              data-testid="monitorLoadMore"
            >
              {t('Load more')}
            </Button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={styles.Monitor} data-testid="conversationMonitor">
      <div className={styles.Filters}>
        <div className={styles.DateField}>
          <Calendar placeholder={t('From')} field={{ name: 'from', value: toDate(dateRange.from) }} form={dateForm} />
        </div>
        <div className={styles.DateField}>
          <Calendar
            placeholder={t('To')}
            field={{ name: 'to', value: toDate(dateRange.to) }}
            form={dateForm}
            minDate={toDate(dateRange.from) ?? undefined}
          />
        </div>
        <div className={styles.Search}>
          <SearchBar
            searchMode
            iconFront
            handleChange={(event) => setSearchInput(event.target.value)}
            handleSubmit={(event) => event.preventDefault()}
            onReset={() => setSearchInput('')}
          />
        </div>
        <SegmentedControl<MonitorView>
          testId="monitorView"
          className={styles.ViewToggle}
          options={[
            { value: 'thread', label: t('By thread') },
            { value: 'message', label: t('By message') },
          ]}
          value={view}
          onChange={setView}
        />
      </div>

      <div className={styles.RangeNote}>{t('All numbers are for the selected date range.')}</div>

      <MonitorStats stats={statsQuery.data?.llmCallStats ?? null} />

      {renderList()}
    </div>
  );
};
