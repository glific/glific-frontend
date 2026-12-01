import { useApolloClient, useMutation, useQuery, useSubscription } from '@apollo/client';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router';
import { Loading } from 'components/UI/Layout/Loading/Loading';
import { setErrorMessage, setNotification } from 'common/notification';
import {
  CREATE_ASSISTANT,
  CREATE_KNOWLEDGE_BASE,
  SET_LIVE_VERSION,
  UPDATE_ASSISTANT,
} from 'graphql/mutations/Assistant';
import { GOLDEN_QA_LIST_VARIABLES, LIST_GOLDEN_QA } from 'graphql/queries/AIEvaluations';
import { IMPROVE_PROMPT_UPDATED } from 'graphql/subscriptions/AIEvaluations';
import { ASSISTANT_CONFIG_VERSION_UPDATED, KNOWLEDGE_BASE_VERSION_UPDATED } from 'graphql/subscriptions/Assistant';
import { GET_ASSISTANT, GET_ASSISTANT_MODELS, GET_ASSISTANT_VERSIONS } from 'graphql/queries/Assistant';
import type { AssistantVersion, EditorState, ModelConfig } from 'containers/AIEvaluation/types/assistantType';
import {
  compareVersionsDesc,
  isNewerThan,
  mergeVersionUpdate,
  nextPublishLabel,
} from 'containers/AIEvaluation/utils/assistantVersions';
import {
  GUARDRAIL_SETUP_HINT,
  GUARDRAIL_SETUP_TITLE,
  incompleteGuardrails,
  EMPTY_GUARDRAIL_SPECS,
  NEW_ASSISTANT_GUARDRAIL_SPECS,
  parseGuardrailSpecs,
  sameGuardrails,
} from 'containers/AIEvaluation/utils/guardrails/guardrails';
import { getOrganizationServices } from 'services/AuthService';
import {
  DEFAULT_MODEL_CONFIG,
  configForModel,
  defaultModelName,
  getModel,
  getParamSpec,
  parseAssistantModels,
} from './assistantModels';
import {
  AssistantHeader,
  canPublishVersion,
  DiscardDialog,
  HeaderActions,
  LeaveDialog,
  SwitchVersionDialog,
  TabBar,
  TabKey,
  PublishVersionDialog,
  VersionBar,
} from './components';
import { Guardrails, KnowledgeBase, PersonaPrompt, TryItOut, Evaluation } from './Tabs';
import type { EvaluationRun } from 'containers/AIEvaluation/types/evaluationType';
import type { GuardrailSpecs } from 'containers/AIEvaluation/types/guardrailType';
import type { KnowledgeBaseFile } from 'containers/AIEvaluation/types/knowledgeBaseType';
import styles from './AssistantDetail.module.css';

const LIST_PATH = '/assistants';

const parseSettings = (settings: unknown): Record<string, unknown> => {
  if (typeof settings === 'string') {
    try {
      return JSON.parse(settings);
    } catch {
      return {};
    }
  }
  return (settings as Record<string, unknown>) ?? {};
};

const filesFromVectorStore = (vectorStore: { files?: { id: string; name: string; fileSize?: number }[] } | null) =>
  (vectorStore?.files ?? []).map((file) => ({
    fileId: file.id,
    filename: file.name,
    fileSize: file.fileSize,
  }));

const editorStateFromVersion = (version: AssistantVersion): EditorState => {
  const settings = parseSettings(version.settings);
  return {
    prompt: version.prompt ?? '',
    config: {
      ...DEFAULT_MODEL_CONFIG,
      model: version.model || DEFAULT_MODEL_CONFIG.model,
      temperature: settings.temperature != null ? String(settings.temperature) : DEFAULT_MODEL_CONFIG.temperature,
      ...(settings.effort ? { effort: settings.effort as ModelConfig['effort'] } : {}),
    },
    files: filesFromVectorStore(version.vectorStore ?? null),
    guardrails: {
      input: parseGuardrailSpecs(version.inputGuardrails),
      output: parseGuardrailSpecs(version.outputGuardrails),
    },
  };
};

const editorStateFromAssistant = (assistant: any): EditorState => ({
  prompt: assistant.instructions ?? '',
  config: {
    ...DEFAULT_MODEL_CONFIG,
    model: assistant.model || DEFAULT_MODEL_CONFIG.model,
    temperature: assistant.temperature != null ? String(assistant.temperature) : DEFAULT_MODEL_CONFIG.temperature,
    ...(assistant.effort ? { effort: assistant.effort as ModelConfig['effort'] } : {}),
  },
  files: filesFromVectorStore(assistant.vectorStore ?? null),
  guardrails: EMPTY_GUARDRAIL_SPECS,
});

export const AssistantDetail = () => {
  const { assistantId } = useParams<{ assistantId: string }>();
  const isCreateMode = !assistantId || assistantId === 'add';
  const initialGuardrails = isCreateMode ? NEW_ASSISTANT_GUARDRAIL_SPECS : EMPTY_GUARDRAIL_SPECS;
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabKey>('persona');
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameValue, setNameValue] = useState('');
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [modelConfig, setModelConfig] = useState<ModelConfig>(DEFAULT_MODEL_CONFIG);
  const [knowledgeBaseFiles, setKnowledgeBaseFiles] = useState<KnowledgeBaseFile[]>([]);
  const [guardrails, setGuardrails] = useState<GuardrailSpecs>(initialGuardrails);
  const [guardrailErrorsShown, setGuardrailErrorsShown] = useState(false);
  const [baseline, setBaseline] = useState<EditorState>({
    prompt: '',
    config: DEFAULT_MODEL_CONFIG,
    files: [],
    guardrails: initialGuardrails,
  });
  const [uploadingFiles, setUploadingFiles] = useState<string[]>([]);
  const [draftName, setDraftName] = useState('');
  const [discardOpen, setDiscardOpen] = useState(false);
  const [evaluationRunning, setEvaluationRunning] = useState(false);
  const [lastVersionRun, setLastVersionRun] = useState<EvaluationRun | null>(null);
  const [versionScores, setVersionScores] = useState<Record<string, number>>({});
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [runRequest, setRunRequest] = useState(0);
  const [unsavedHintShown, setUnsavedHintShown] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [pendingVersionId, setPendingVersionId] = useState<string | null>(null);
  const [awaitingVersionAbove, setAwaitingVersionAbove] = useState<AssistantVersion | null | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const loadedKey = useRef<string | null>(null);
  const defaultAssistantName = t('Untitled assistant');

  const { loading, data, error } = useQuery(GET_ASSISTANT, {
    variables: { assistantId },
    skip: isCreateMode,
    fetchPolicy: 'cache-and-network',
  });

  const {
    data: versionData,
    loading: versionsLoading,
    refetch: refetchVersions,
  } = useQuery(GET_ASSISTANT_VERSIONS, {
    variables: { assistantId },
    skip: isCreateMode,
    fetchPolicy: 'network-only',
  });

  const client = useApolloClient();

  useSubscription(ASSISTANT_CONFIG_VERSION_UPDATED, {
    skip: isCreateMode,
    onData: ({ data: subscription }) => {
      const updated = subscription?.data?.assistantConfigVersionUpdated;
      if (!updated) return;

      const cached = client.cache.readQuery<{ assistantVersions: AssistantVersion[] }>({
        query: GET_ASSISTANT_VERSIONS,
        variables: { assistantId },
      })?.assistantVersions;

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
    skip: isCreateMode,
    onData: ({ data: subscription }) => {
      const updated = subscription?.data?.knowledgeBaseVersionUpdated;
      if (!updated) return;

      const versions: AssistantVersion[] =
        client.cache.readQuery<{ assistantVersions: AssistantVersion[] }>({
          query: GET_ASSISTANT_VERSIONS,
          variables: { assistantId },
        })?.assistantVersions ?? [];

      const isOurs = versions.some((version) => version.vectorStore?.knowledgeBaseVersionId === updated.id);
      if (isOurs) refetchVersions();
    },
  });

  useSubscription(IMPROVE_PROMPT_UPDATED, {
    skip: isCreateMode,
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
      const isOurs = (refetched?.assistantVersions ?? []).some(
        (candidate: AssistantVersion) => candidate.id === version.id
      );
      if (!isOurs) return;

      setSelectedVersionId(version.id);
      setNotification(t('A new version with the improved prompt is ready'));
    },
  });

  const { data: modelData, loading: modelsLoading } = useQuery(GET_ASSISTANT_MODELS);
  const models = useMemo(() => parseAssistantModels(modelData?.kaapiModels), [modelData]);

  const { data: goldenQaData } = useQuery(LIST_GOLDEN_QA, {
    variables: GOLDEN_QA_LIST_VARIABLES,
    skip: activeTab !== 'tryItOut',
  });

  const [updateAssistant, { loading: savingName }] = useMutation(UPDATE_ASSISTANT);
  const [createAssistant] = useMutation(CREATE_ASSISTANT);
  const [setLiveVersion, { loading: publishing }] = useMutation(SET_LIVE_VERSION);
  const [createKnowledgeBase] = useMutation(CREATE_KNOWLEDGE_BASE);

  const assistant = data?.assistant?.assistant;
  const versions: AssistantVersion[] = versionData?.assistantVersions ?? [];
  const sortedVersions = [...versions].sort(compareVersionsDesc);
  const liveVersion = versions.find((version) => version.isLive);

  // default to the live version, falling back to the latest one
  const selectedVersion =
    sortedVersions.find((version) => version.id === selectedVersionId) ?? liveVersion ?? sortedVersions[0];

  useEffect(() => {
    const fetched = data?.assistant?.assistant;
    if (!fetched) return;

    const key = selectedVersion?.id ?? `assistant-${fetched.id}`;
    if (key === loadedKey.current) return;
    loadedKey.current = key;

    const loaded = selectedVersion ? editorStateFromVersion(selectedVersion) : editorStateFromAssistant(fetched);
    setPrompt(loaded.prompt);
    setModelConfig(loaded.config);
    setKnowledgeBaseFiles(loaded.files);
    setGuardrails(loaded.guardrails);
    setGuardrailErrorsShown(false);
    setBaseline(loaded);
  }, [data, selectedVersion]);

  useEffect(() => {
    if (awaitingVersionAbove === undefined) return;
    const latest = sortedVersions[0];
    if (!latest || !isNewerThan(latest, awaitingVersionAbove)) return;
    setSelectedVersionId(latest.id);
    setAwaitingVersionAbove(undefined);
  }, [awaitingVersionAbove, versionData]);

  useEffect(() => {
    if (models.length === 0 || modelConfig.model) return;
    const loaded = configForModel(getModel(models, defaultModelName(models)), modelConfig);
    setModelConfig(loaded);
    setBaseline((current) => ({ ...current, config: loaded }));
  }, [models, modelConfig]);

  const filesChanged = JSON.stringify(knowledgeBaseFiles) !== JSON.stringify(baseline.files);

  const unfinishedGuardrails = getOrganizationServices('aiGuardrailEnabled') ? incompleteGuardrails(guardrails) : [];

  const dirtyTabs: Partial<Record<TabKey, boolean>> = {
    persona: prompt !== baseline.prompt || JSON.stringify(modelConfig) !== JSON.stringify(baseline.config),
    knowledgeBase: filesChanged,
    guardrails: !sameGuardrails(guardrails, baseline.guardrails),
  };
  const isDirty = Object.values(dirtyTabs).some(Boolean);

  useEffect(() => {
    if (!isDirty) return undefined;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  const leavePage = () => navigate(LIST_PATH);

  const handleBack = () => {
    if (isDirty) {
      setLeaveOpen(true);
      return;
    }
    leavePage();
  };

  const handleDiscard = () => {
    setPrompt(baseline.prompt);
    setModelConfig(baseline.config);
    setKnowledgeBaseFiles(baseline.files);
    setGuardrails(baseline.guardrails);
    setGuardrailErrorsShown(false);
    setDiscardOpen(false);
  };

  const handleSaveVersion = async () => {
    if (unfinishedGuardrails.length > 0) {
      setGuardrailErrorsShown(true);
      const names = unfinishedGuardrails.map((type) => t(GUARDRAIL_SETUP_TITLE[type])).join(', ');
      setNotification(
        unfinishedGuardrails.length > 1
          ? t('{{names}} are on but not set up. Fix the ones marked in red in the Guardrails tab, or turn them off.', {
              names,
            })
          : t(GUARDRAIL_SETUP_HINT[unfinishedGuardrails[0]]),
        'warning'
      );
      return;
    }
    setSaving(true);
    const knowledgeBaseStoreId =
      (selectedVersion ? selectedVersion.vectorStore?.id : assistant?.vectorStore?.id) ?? null;
    const temperature = Number(modelConfig.temperature);
    // the backend rejects a temperature on a model that does not take one
    const selectedModel = getModel(models, modelConfig.model);
    const takesTemperature = Boolean(getParamSpec(selectedModel, 'temperature'));
    const takesEffort = Boolean(getParamSpec(selectedModel, 'effort'));

    const input: Record<string, any> = {
      instructions: prompt,
      model: modelConfig.model,
      ...(takesTemperature && modelConfig.temperature !== '' && Number.isFinite(temperature) ? { temperature } : {}),
      ...(takesEffort && modelConfig.effort ? { effort: modelConfig.effort } : {}),
      inputGuardrails: JSON.stringify(guardrails.input),
      outputGuardrails: JSON.stringify(guardrails.output),
    };

    try {
      if (filesChanged) {
        const knowledgeBaseResponse = await createKnowledgeBase({
          variables: {
            createKnowledgeBaseId: knowledgeBaseStoreId,
            mediaInfo: knowledgeBaseFiles,
          },
        });
        const versionId = knowledgeBaseResponse.data?.createKnowledgeBase?.knowledgeBase?.knowledgeBaseVersionId;
        if (versionId) input.knowledgeBaseVersionId = versionId;
      } else if (selectedVersion) {
        input.knowledgeBaseVersionId = selectedVersion.vectorStore?.knowledgeBaseVersionId ?? null;
      }

      if (isCreateMode) {
        input.name = draftName.trim() || defaultAssistantName;
        const response = await createAssistant({ variables: { input } });
        const errors = response.data?.createAssistant?.errors;
        if (errors?.length > 0) {
          setErrorMessage(errors[0]);
          return;
        }
        setNotification(t('Assistant created successfully'));
        navigate(`${LIST_PATH}/${response.data.createAssistant.assistant.id}`);
        return;
      }

      input.name = assistant.name;
      const response = await updateAssistant({
        variables: { updateAssistantId: assistantId, input },
        refetchQueries: [
          { query: GET_ASSISTANT, variables: { assistantId } },
          { query: GET_ASSISTANT_VERSIONS, variables: { assistantId } },
        ],
      });
      const errors = response.data?.updateAssistant?.errors;
      if (errors?.length > 0) {
        setErrorMessage(errors[0]);
        return;
      }
      setBaseline({ prompt, config: modelConfig, files: knowledgeBaseFiles, guardrails });
      setGuardrailErrorsShown(false);
      setAwaitingVersionAbove(sortedVersions[0] ?? null);
      setNotification(t('Changes saved successfully'));
    } catch (err: unknown) {
      setErrorMessage(err);
    } finally {
      setSaving(false);
    }
  };

  const handleEditName = () => {
    setNameValue(isCreateMode ? draftName || defaultAssistantName : (assistant?.name ?? ''));
    setIsEditingName(true);
  };

  const handleSaveName = async () => {
    const trimmed = nameValue.trim();

    if (isCreateMode) {
      setDraftName(trimmed);
      setIsEditingName(false);
      return;
    }

    if (!trimmed || trimmed === assistant?.name) {
      setIsEditingName(false);
      return;
    }
    try {
      const response = await updateAssistant({
        variables: { updateAssistantId: assistantId, input: { name: trimmed } },
        refetchQueries: [{ query: GET_ASSISTANT, variables: { assistantId } }],
      });
      if (response.data?.updateAssistant?.errors?.length > 0) {
        setErrorMessage(response.data.updateAssistant.errors[0]);
        return;
      }
      setIsEditingName(false);
    } catch (err: unknown) {
      setErrorMessage(err);
    }
  };

  const handleSelectVersion = (versionId: string) => {
    if (versionId === selectedVersion?.id) return;
    // switching reloads the editor, which would silently throw away unsaved edits
    if (isDirty) {
      setPendingVersionId(versionId);
      return;
    }
    setSelectedVersionId(versionId);
  };

  const confirmSwitchVersion = () => {
    setSelectedVersionId(pendingVersionId);
    setPendingVersionId(null);
  };

  const handlePublish = async () => {
    if (!selectedVersion) return;
    setPublishConfirmOpen(false);

    try {
      const response = await setLiveVersion({
        variables: { assistantId, versionId: selectedVersion.id },
        refetchQueries: [{ query: GET_ASSISTANT_VERSIONS, variables: { assistantId } }],
        awaitRefetchQueries: true,
      });
      const errors = response.data?.setLiveVersion?.errors;
      if (errors?.length > 0) {
        setErrorMessage(errors[0]);
        return;
      }
      setAwaitingVersionAbove(sortedVersions[0]);
      setNotification(t('Version published — it is now live in your flows'));
    } catch (err: unknown) {
      setErrorMessage(err);
    }
  };

  const publishBlockedReason = () => {
    if (!selectedVersion || canPublishVersion(selectedVersion)) return undefined;
    if (selectedVersion.status === 'in_progress') return t('This version is still being prepared');
    if (selectedVersion.status === 'failed') return t('Cannot set a failed version as live');
    return t('This version is already live');
  };

  const stillLoading = (loading && !assistant) || (versionsLoading && !versionData) || (modelsLoading && !modelData);

  if (!isCreateMode && stillLoading) {
    return <Loading />;
  }

  if (isCreateMode && modelsLoading && !modelData) {
    return <Loading />;
  }

  if (!isCreateMode && (error || !assistant)) {
    return (
      <div className={styles.NotFound} data-testid="assistantNotFound">
        {t('Assistant not found')}
      </div>
    );
  }

  const vectorStore = selectedVersion ? selectedVersion.vectorStore : assistant?.vectorStore;

  const TAB_PANELS: Partial<Record<TabKey, ReactNode>> = {
    persona: (
      <PersonaPrompt
        prompt={prompt}
        config={modelConfig}
        models={models}
        onPromptChange={setPrompt}
        onConfigChange={setModelConfig}
      />
    ),
    evaluation: (
      <Evaluation
        assistantId={assistantId}
        versionId={selectedVersion?.id}
        liveVersionId={liveVersion?.id}
        versionLabel={selectedVersion?.versionLabel}
        versionStatus={selectedVersion?.status}
        assistantName={assistant?.name}
        isDirty={isDirty}
        onUnsavedHintChange={setUnsavedHintShown}
        onRunningChange={setEvaluationRunning}
        onLastRunChange={setLastVersionRun}
        onVersionScoresChange={setVersionScores}
        openRunSignal={runRequest}
      />
    ),
    knowledgeBase: (
      <KnowledgeBase
        files={knowledgeBaseFiles}
        onFilesChange={setKnowledgeBaseFiles}
        onFilesUploaded={(uploaded) => setKnowledgeBaseFiles((current) => [...current, ...uploaded])}
        uploading={uploadingFiles}
        onUploadingChange={setUploadingFiles}
        vectorStoreId={vectorStore?.vectorStoreId ?? null}
        legacy={vectorStore?.legacy ?? false}
      />
    ),
    guardrails: (
      <Guardrails
        value={guardrails}
        onChange={setGuardrails}
        invalidTypes={guardrailErrorsShown ? unfinishedGuardrails : []}
      />
    ),
    tryItOut: (
      <TryItOut
        hasVersions={versions.length > 0}
        isDirty={isDirty}
        versionId={selectedVersion?.id}
        versionLabel={selectedVersion?.versionLabel}
        versionStatus={selectedVersion?.status}
        liveVersionLabel={liveVersion?.versionLabel ?? null}
        hasGoldenQaSets={(goldenQaData?.goldenQas ?? []).length > 0}
        assistantId={assistantId}
        onGoToPersona={() => setActiveTab('persona')}
        onSave={handleSaveVersion}
        onRunEvaluation={() => setActiveTab('evaluation')}
      />
    ),
  };

  const activePanel = TAB_PANELS[activeTab];

  return (
    <div className={styles.Page} data-testid="assistantDetailContainer">
      <AssistantHeader
        name={isCreateMode ? draftName || defaultAssistantName : assistant.name}
        assistantId={isCreateMode ? null : assistant.assistantId}
        isEditingName={isEditingName}
        nameValue={nameValue}
        savingName={savingName}
        onNameChange={setNameValue}
        onEditName={handleEditName}
        onSaveName={handleSaveName}
        onCancelName={() => setIsEditingName(false)}
        onBack={handleBack}
        actions={
          <HeaderActions
            isDirty={isDirty}
            saving={saving}
            saveDisabled={uploadingFiles.length > 0}
            highlightSave={unsavedHintShown && activeTab === 'evaluation'}
            onDiscard={() => setDiscardOpen(true)}
            onSave={handleSaveVersion}
            showPublish={!isCreateMode}
            publishing={publishing}
            publishDisabled={publishing || !canPublishVersion(selectedVersion)}
            publishDisabledReason={publishBlockedReason()}
            onPublish={() => setPublishConfirmOpen(true)}
          />
        }
      />

      <VersionBar
        versions={sortedVersions}
        versionScores={versionScores}
        selectedVersion={selectedVersion}
        liveVersion={liveVersion}
        onSelectVersion={handleSelectVersion}
        isCreateMode={isCreateMode}
      />

      <TabBar
        activeTab={activeTab}
        onChange={setActiveTab}
        dirtyTabs={dirtyTabs}
        runningTabs={{ evaluation: evaluationRunning }}
        newTabs={{ guardrails: Boolean(getOrganizationServices('aiGuardrailEnabled')) }}
      />

      <div className={activePanel ? styles.TabContent : styles.TabPanel} role="tabpanel" data-testid="tabPanel">
        {Object.entries(TAB_PANELS).map(([key, panel]) => (
          <div key={key} hidden={key !== activeTab} data-testid={`tabPanel-${key}`} className={styles.TabSlot}>
            {panel}
          </div>
        ))}
      </div>

      {leaveOpen && <LeaveDialog onConfirm={leavePage} onCancel={() => setLeaveOpen(false)} />}

      {discardOpen && <DiscardDialog onConfirm={handleDiscard} onCancel={() => setDiscardOpen(false)} />}

      {pendingVersionId && (
        <SwitchVersionDialog onConfirm={confirmSwitchVersion} onCancel={() => setPendingVersionId(null)} />
      )}

      {publishConfirmOpen && selectedVersion && (
        <PublishVersionDialog
          versionLabel={selectedVersion.versionLabel}
          targetLabel={nextPublishLabel(sortedVersions, selectedVersion, Boolean(liveVersion))}
          lastRun={lastVersionRun}
          publishing={publishing}
          onCancel={() => setPublishConfirmOpen(false)}
          onPublish={handlePublish}
          onRunEvaluation={() => {
            setPublishConfirmOpen(false);
            setActiveTab('evaluation');
            setRunRequest((request) => request + 1);
          }}
        />
      )}
    </div>
  );
};

const AssistantDetailPage = () => {
  const { assistantId } = useParams<{ assistantId: string }>();
  return <AssistantDetail key={assistantId} />;
};

export default AssistantDetailPage;
