import { gql } from '@apollo/client';

export const GET_WRAPPED = gql`
  query wrapped($year: Int) {
    wrapped(year: $year) {
      year
      messages
      inbound
      outbound
      hsm
      newContacts
      flowsStarted
      flowsCompleted
      messagesPercentile
      busiestMonth
      busiestMonthMessages
      busiestDay
      busiestDayMessages
      contactsReached
      contactsResponded
      topFlows {
        id
        name
        contacts
        messages
      }
      topTemplates {
        label
        sends
      }
      topContact {
        name
        phone
        messages
      }
      topStaff {
        name
        messages
      }
    }
  }
`;
