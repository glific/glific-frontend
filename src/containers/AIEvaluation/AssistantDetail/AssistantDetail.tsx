import { useMutation, useQuery } from '@apollo/client';
import { ReactNode, useEffect, useMemo, useState } from 'react';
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
import { GET_ASSISTANT, GET_ASSISTANT_MODELS, GET_ASSISTANT_VERSIONS } from 'graphql/queries/Assistant';
import type { AssistantVersion } from 'containers/AIEvaluation/types/assistantType';
import { compareVersionsDesc, isNewerThan, nextPublishLabel } from 'containers/AIEvaluation/utils/assistantVersions';
import {
  GUARDRAIL_SETUP_HINT,
  GUARDRAIL_SETUP_TITLE,
  incompleteGuardrails,
} from 'containers/AIEvaluation/utils/guardrails/guardrails';
import { getOrganizationServices } from 'services/AuthService';
import {
  configForModel,
  getModel,
  isDeprecatedVersion,
  parseAssistantModels,
  replacementModelName,
  versionLock,
} from './assistantModels';
import { saveVersionInput } from './editorState';
import {
  AssistantHeader,
  canPublishVersion,
  DeprecatedVersionBanner,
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
import { useAssistantEditor } from './hooks/useAssistantEditor';
import { useAssistantName } from './hooks/useAssistantName';
import { useVersionSubscriptions } from './hooks/useVersionSubscriptions';
import type { EvaluationRun } from 'containers/AIEvaluation/types/evaluationType';
import styles from './AssistantDetail.module.css';

const LIST_PATH = '/assistants';

export const AssistantDetail = () => {
  const { assistantId } = useParams<{ assistantId: string }>();
  const isCreateMode = !assistantId || assistantId === 'add';
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabKey>('persona');
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [uploadingFiles, setUploadingFiles] = useState<string[]>([]);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [evaluationRunning, setEvaluationRunning] = useState(false);
  const [lastVersionRun, setLastVersionRun] = useState<EvaluationRun | null>(null);
  const [versionScores, setVersionScores] = useState<Record<string, number>>({});
  const [versionEvaluationCounts, setVersionEvaluationCounts] = useState<Record<string, number>>({});
  const [publishConfirmOpen, setPublishConfirmOpen] = useState(false);
  const [runRequest, setRunRequest] = useState(0);
  const [unsavedHintShown, setUnsavedHintShown] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [pendingVersionId, setPendingVersionId] = useState<string | null>(null);
  const [awaitingVersionAbove, setAwaitingVersionAbove] = useState<AssistantVersion | null | undefined>(undefined);
  const [saving, setSaving] = useState(false);
  const defaultAssistantName = t('Untitled assistant');

  const { loading, data, error } = useQuery(GET_ASSISTANT, {
    variables: { assistantId },
    skip: isCreateMode,
    fetchPolicy: 'cache-and-network',
  });

  const {
    data: versionData,
    loading: versionsLoading,
    error: versionsError,
    refetch: refetchVersions,
  } = useQuery(GET_ASSISTANT_VERSIONS, {
    variables: { assistantId },
    skip: isCreateMode,
    fetchPolicy: 'network-only',
  });

  useVersionSubscriptions({
    assistantId,
    skip: isCreateMode,
    refetchVersions,
    onVersionReady: setSelectedVersionId,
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

  const {
    prompt,
    setPrompt,
    modelConfig,
    setModelConfig,
    knowledgeBaseFiles,
    setKnowledgeBaseFiles,
    guardrails,
    setGuardrails,
    guardrailErrorsShown,
    setGuardrailErrorsShown,
    filesChanged,
    dirtyTabs,
    isDirty,
    readOnly,
    lockedBy,
    lockedModel,
    copyToDraft,
    discard,
    markSaved,
  } = useAssistantEditor({ isCreateMode, assistant, selectedVersion, models });

  const { isEditingName, nameValue, setNameValue, draftName, startEditingName, saveName, cancelEditingName } =
    useAssistantName({
      isCreateMode,
      assistantId,
      currentName: assistant?.name,
      defaultName: defaultAssistantName,
      updateAssistant,
    });

  useEffect(() => {
    if (awaitingVersionAbove === undefined) return;
    const latest = sortedVersions[0];
    if (!latest || !isNewerThan(latest, awaitingVersionAbove)) return;
    setSelectedVersionId(latest.id);
    setAwaitingVersionAbove(undefined);
  }, [awaitingVersionAbove, versionData]);

  const unfinishedGuardrails = getOrganizationServices('aiGuardrailEnabled') ? incompleteGuardrails(guardrails) : [];
  const replacementModel = replacementModelName(models, lockedModel);
  const publishLocked = readOnly && !selectedVersion?.isLive;

  const leavePage = () => navigate(LIST_PATH);

  const handleBack = () => {
    if (isDirty) {
      setLeaveOpen(true);
      return;
    }
    leavePage();
  };

  const handleDiscard = () => {
    discard();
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
    const input = saveVersionInput({ prompt, config: modelConfig, guardrails }, models);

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
      markSaved();
      setAwaitingVersionAbove(sortedVersions[0] ?? null);
      setNotification(t('Changes saved successfully'));
    } catch (err: unknown) {
      setErrorMessage(err);
    } finally {
      setSaving(false);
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

  const handleCopyToDraft = () => {
    copyToDraft(configForModel(getModel(models, replacementModel), modelConfig));
    setActiveTab('persona');
    setNotification(
      t('Copied into a new draft on {{model}}. Save it as a new version to keep it.', { model: replacementModel })
    );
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
    if (publishLocked) {
      return lockedBy === 'retired'
        ? t('This version is retired. Copy it into a new draft to go live.')
        : t('This version uses a deprecated model. Copy it into a new draft to go live.');
    }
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

  // without its versions the editor would fall back to the assistant itself and save over the real latest version
  if (!isCreateMode && versionsError && !versionData) {
    return (
      <div className={styles.NotFound} data-testid="versionsLoadError">
        {t('Could not load the versions of this assistant. Reload the page to try again.')}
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
        readOnly={readOnly}
        retired={lockedBy === 'retired'}
        unavailableModel={lockedBy ? lockedModel : null}
        versionLabel={selectedVersion?.versionLabel}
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
        readOnly={readOnly}
        onUnsavedHintChange={setUnsavedHintShown}
        onRunningChange={setEvaluationRunning}
        onLastRunChange={setLastVersionRun}
        onVersionScoresChange={setVersionScores}
        onVersionEvaluationCountsChange={setVersionEvaluationCounts}
        openRunSignal={runRequest}
        onRunSignalHandled={() => setRunRequest(0)}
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
        readOnly={readOnly}
      />
    ),
    guardrails: (
      <Guardrails
        value={guardrails}
        onChange={setGuardrails}
        invalidTypes={guardrailErrorsShown ? unfinishedGuardrails : []}
        readOnly={readOnly}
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
        lockedBy={readOnly ? lockedBy : null}
        lockedModel={lockedModel}
        onCopyToDraft={replacementModel ? handleCopyToDraft : undefined}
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
        onEditName={startEditingName}
        onSaveName={saveName}
        onCancelName={cancelEditingName}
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
            publishLocked={publishLocked}
            onPublish={() => setPublishConfirmOpen(true)}
          />
        }
      />

      <VersionBar
        versions={sortedVersions}
        versionScores={versionScores}
        versionEvaluationCounts={versionEvaluationCounts}
        selectedVersion={selectedVersion}
        liveVersion={liveVersion}
        onSelectVersion={handleSelectVersion}
        isCreateMode={isCreateMode}
        versionLock={(version) => versionLock(models, version)}
      />

      {readOnly && lockedBy && (
        <DeprecatedVersionBanner
          lockedBy={lockedBy}
          modelName={lockedModel}
          liveVersionLabel={
            liveVersion && liveVersion.id !== selectedVersion?.id && !isDeprecatedVersion(models, liveVersion)
              ? liveVersion.versionLabel
              : null
          }
          onGoToLive={() => liveVersion && handleSelectVersion(liveVersion.id)}
          onCopyToDraft={replacementModel ? handleCopyToDraft : undefined}
        />
      )}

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
