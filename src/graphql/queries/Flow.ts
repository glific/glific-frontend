import { gql } from '@apollo/client';

export const GET_FLOWS = gql`
  query flows($filter: FlowFilter, $opts: Opts) {
    flows(filter: $filter, opts: $opts) {
      id
      name
      uuid
    }
  }
`;

export const GET_FLOW = gql`
  query getFlow($id: ID!) {
    flow(id: $id) {
      flow {
        id
        name
        uuid
        isActive
        isPinned
        channel
        description
        roles {
          id
          label
        }
        tag {
          label
          id
        }
        isBackground
        keywords
        ignoreKeywords
        skipValidation
      }
    }
  }
`;

export const GET_FLOW_COUNT = gql`
  query countFlows($filter: FlowFilter!) {
    countFlows(filter: $filter)
  }
`;

export const FILTER_FLOW = gql`
  query getFlows($filter: FlowFilter!, $opts: Opts!) {
    flows(filter: $filter, opts: $opts) {
      id
      name
      uuid
      keywords
      description
      channel
      lastChangedAt
      isBackground
      lastPublishedAt
      ignoreKeywords
      updatedAt
      isActive
      isPinned
      roles {
        id
        label
      }
      tag {
        label
        id
      }
    }
  }
`;

export const GET_FLOW_DETAILS = gql`
  query getFlowName($filter: FlowFilter!, $opts: Opts!) {
    flows(filter: $filter, opts: $opts) {
      id
      isActive
      name
      keywords
      channel
      isTemplate
      skipValidation
    }
  }
`;

export const EXPORT_FLOW = gql`
  query exportFlow($id: ID!) {
    exportFlow(id: $id) {
      exportData
    }
  }
`;

export const GET_FREE_FLOW = gql`
  query flowGet($id: ID!, $isForced: Boolean) {
    flowGet(id: $id, isForced: $isForced) {
      flow {
        id
        uuid
      }
      errors {
        key
        message
      }
    }
  }
`;

export const RELEASE_FLOW = gql`
  query flowRelease {
    flowRelease {
      id
      uuid
    }
  }
`;

export const EXPORT_FLOW_LOCALIZATIONS = gql`
  query exportFlowLocalization($id: ID!, $addTranslation: Boolean) {
    exportFlowLocalization(id: $id, addTranslation: $addTranslation) {
      exportData
    }
  }
`;

export const GET_FLOW_CHANNEL_WARNINGS = gql`
  query flowChannelWarnings($id: ID!, $channel: MessageChannelEnum!) {
    flowChannelWarnings(id: $id, channel: $channel) {
      warnings {
        message
        nodeUuid
      }
      errors {
        key
        message
      }
    }
  }
`;
