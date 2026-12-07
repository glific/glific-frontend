import { GET_WRAPPED } from 'graphql/queries/Wrapped';
import { WrappedData } from 'containers/Wrapped/wrappedSlides';

export const wrappedData: WrappedData = {
  year: 2026,
  messages: 184230,
  inbound: 61200,
  outbound: 123030,
  hsm: 20450,
  newContacts: 5320,
  flowsStarted: 41200,
  flowsCompleted: 28700,
  messagesPercentile: 87,
  busiestMonth: '2026-07-01',
  busiestMonthMessages: 24310,
  busiestDay: '2026-07-14',
  busiestDayMessages: 3120,
  busiestHour: 19,
  contactsReached: 9100,
  contactsResponded: 6400,
  topFlows: [
    { id: '12', name: 'Registration', contacts: 4200, messages: 38100 },
    { id: '7', name: 'Quiz', contacts: 1200, messages: 9000 },
  ],
  topTemplates: [{ label: 'Weekly reminder', sends: 9800 }],
  topContact: { name: 'Asha', phone: '9198765*****', messages: 412 },
  topStaff: { name: 'Ravi', messages: 2300 },
};

export const statsOnlyWrappedData: WrappedData = {
  ...wrappedData,
  messagesPercentile: 20,
  busiestHour: 2,
  busiestMonth: null,
  busiestDay: null,
  busiestDayMessages: null,
  contactsReached: null,
  contactsResponded: null,
  topFlows: null,
  topTemplates: null,
  topContact: null,
  topStaff: null,
};

export const getWrappedQuery = (data: WrappedData = wrappedData, year = 2026) => ({
  request: { query: GET_WRAPPED, variables: { year } },
  result: { data: { wrapped: { ...data, source: 'bigquery' } } },
});
