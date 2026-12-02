import { useApolloClient, useSubscription } from '@apollo/client';
import { useTranslation } from 'react-i18next';
import { setErrorMessage, setNotification } from 'common/notification';
import { GET_ASSISTANT_VERSIONS } from 'graphql/queries/Assistant';
import { IMPROVE_PROMPT_UPDATED } from 'graphql/subscriptions/AIEvaluations';
import { ASSISTANT_CONFIG_VERSION_UPDATED, KNOWLEDGE_BASE_VERSION_UPDATED } from 'graphql/subscriptions/Assistant';
import type { AssistantVersion } from 'containers/AIEvaluation/types/assistantType';
import { mergeVersionUpdate } from 'containers/AIEvaluation/utils/assistantVersions';

interface VersionSubscriptionsOptions {
  assistantId?: string;
  skip: boolean;
  refetchVersions: () => Promise<{ data?: { assistantVersions?: AssistantVersion[] } }>;
  onVersionReady: (versionId: string) => void;
}

export const useVersionSubscriptions = ({
  assistantId,
  skip,
  refetchVersions,
  onVersionReady,
}: VersionSubscriptionsOptions) => {
  const { t } = useTranslation();
  const client = useApolloClient();

  const cachedVersions = () =>
    client.cache.readQuery<{ assistantVersions: AssistantVersion[] }>({
      query: GET_ASSISTANT_VERSIONS,
      variables: { assistantId },
    })?.assistantVersions;

  useSubscription(ASSISTANT_CONFIG_VERSION_UPDATED, {
    skip,
    onData: ({ data: subscription }) => {
      const updated = subscription?.data?.assistantConfigVersionUpdated;
      if (!updated) return;

      const cached = cachedVersions();
      if (!cached) return;

      if (!cached.some((version) => version.id === updated.id)) {
        refetchVersions();
        return;
      }

      client.cache.updateQuery<{ assistantVersions: AssistantVersion[] }>(
        { query: GET_ASSISTANT_VERSIONS, variables: { assistantId } },
        (previous) => {
          const current = previous?.assistantVersions;
          if (!current) return previous;

          return {
            ...previous,
            assistantVersions: current.map((version) => {
              if (version.id === updated.id) return mergeVersionUpdate(version, updated);
              return updated.isLive && version.isLive ? { ...version, isLive: false } : version;
            }),
          };
        }
      );
    },
  });

  useSubscription(KNOWLEDGE_BASE_VERSION_UPDATED, {
    skip,
    onData: ({ data: subscription }) => {
      const updated = subscription?.data?.knowledgeBaseVersionUpdated;
      if (!updated) return;

      const isOurs = (cachedVersions() ?? []).some(
        (version) => version.vectorStore?.knowledgeBaseVersionId === updated.id
      );
      if (isOurs) refetchVersions();
    },
  });

  useSubscription(IMPROVE_PROMPT_UPDATED, {
    skip,
    onData: async ({ data: subscription }) => {
      const update = subscription?.data?.improvePromptUpdated;
      if (!update) return;

      if (update.error) {
        setErrorMessage(update.error, t('The prompt could not be improved'));
        return;
      }

      const version = update.configVersion;
      if (!version) return;

      const { data: refetched } = await refetchVersions();
      const isOurs = (refetched?.assistantVersions ?? []).some((candidate) => candidate.id === version.id);
      if (!isOurs) return;

      onVersionReady(version.id);
      setNotification(t('A new version with the improved prompt is ready'));
    },
  });
};
