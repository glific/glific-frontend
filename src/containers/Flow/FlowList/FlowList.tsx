import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useLazyQuery, useMutation, useQuery } from '@apollo/client';

import { FormControl, IconButton, MenuItem, Select } from '@mui/material';

import FlowIcon from 'assets/images/icons/Flow/Dark.svg?react';
import DuplicateIcon from 'assets/images/icons/Duplicate.svg?react';
import ExportIcon from 'assets/images/icons/Flow/Export.svg?react';
import ConfigureIcon from 'assets/images/icons/Configure/UnselectedDark.svg?react';
import PinIcon from 'assets/images/icons/Pin/Pin.svg?react';
import ShareIcon from '@mui/icons-material/ShareOutlined';
import ActivePinIcon from 'assets/images/icons/Pin/Active.svg?react';
import ViewIcon from 'assets/images/icons/ViewLight.svg?react';
import EditIcon from 'assets/images/icons/Edit.svg?react';
import { FILTER_FLOW, GET_FLOW_COUNT, EXPORT_FLOW, RELEASE_FLOW } from 'graphql/queries/Flow';
import { DELETE_FLOW, IMPORT_FLOW, PIN_FLOW } from 'graphql/mutations/Flow';
import { List } from 'containers/List/List';
import { ImportButton } from 'components/UI/ImportButton/ImportButton';
import { MESSAGE_CHANNELS, MessageChannel, STANDARD_DATE_TIME_FORMAT } from 'common/constants';
import { exportFlowMethod, organizationHasDynamicRole } from 'common/utils';
import styles from './FlowList.module.css';
import { GET_TAGS } from 'graphql/queries/Tags';
import Tooltip from 'components/UI/Tooltip/Tooltip';
import { ChannelLabel } from 'components/UI/ChannelLabel/ChannelLabel';
import { AutoComplete } from 'components/UI/Form/AutoComplete/AutoComplete';
import { flowInfo } from 'common/HelpData';
import { DialogBox } from 'components/UI/DialogBox/DialogBox';
import { setErrorMessage, setNotification } from 'common/notification';
import ShareResponderLink from '../ShareResponderLink/ShareResponderLink';
import { getOrganizationServices } from 'services/AuthService';

const getName = (text: string, keywordsList: any, roles: any) => {
  const keywords = keywordsList.map((keyword: any) => keyword).join(', ');
  const accessRoles = roles && roles.map((role: any) => role.label);
  const hasDynamicRole = organizationHasDynamicRole();
  return (
    <div className={styles.NameText}>
      {text}
      <br />
      <span className={styles.Keyword}>{keywords.length < 30 ? keywords : `${keywords.slice(0, 30)}...`}</span>
      {hasDynamicRole && <span className={styles.Roles}>{accessRoles && accessRoles.join(', ')} </span>}
    </div>
  );
};

const getDate = (date: string, fallback: string = '') => (
  <div className={styles.LastPublished}>{date ? dayjs(date).format(STANDARD_DATE_TIME_FORMAT) : fallback}</div>
);

const getLastPublished = (date: string, fallback: string = '') =>
  date ? (
    <div className={styles.LastPublished}>{dayjs(date).format(STANDARD_DATE_TIME_FORMAT)}</div>
  ) : (
    <div className={styles.LastPublishedFallback}>{fallback}</div>
  );
const getLabel = (tag: any) => <div className={styles.LabelButton}>{tag.label}</div>;

const columnStyles = (showChannel: boolean) =>
  [
    styles.Pinned,
    styles.Name,
    showChannel && styles.Channel,
    styles.DateColumn,
    styles.Label,
    styles.DateColumn,
    styles.Actions,
  ].filter(Boolean);
const flowIcon = <FlowIcon className={styles.FlowIcon} />;

const queries = {
  countQuery: GET_FLOW_COUNT,
  filterItemsQuery: FILTER_FLOW,
  deleteItemQuery: DELETE_FLOW,
};

const configureIcon = <ConfigureIcon />;
const viewIcon = <ViewIcon data-testid="viewIt" />;
const shareIcon = <ShareIcon className={styles.ShareIcon} color="secondary" data-testid="shareIcon" />;

interface ImportFlowStatus {
  flowName?: string;
  status?: string;
  assistantNodeUuids?: string[];
  invalidSheetNodeUuids?: string[];
}

const deduplicateImportStatuses = (statuses: ImportFlowStatus[] = []): ImportFlowStatus[] => {
  const seen = new Set<string>();
  return statuses.filter((entry) => {
    const key = JSON.stringify([
      entry?.flowName ?? '',
      entry?.status ?? '',
      entry?.assistantNodeUuids ?? [],
      entry?.invalidSheetNodeUuids ?? [],
    ]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const FlowList = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [filter, setFilter] = useState<any>(true);
  const [channelFilter, setChannelFilter] = useState<MessageChannel | ''>('');
  const isWebChannelEnabled = getOrganizationServices('webChannelEnabled');
  const [selectedtag, setSelectedTag] = useState<any>(null);
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState<ImportFlowStatus[]>([]);
  const [showDialog, setShowDialog] = useState(false);
  const [refreshList, setRefreshList] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [shareDialogKeywords, setShareDialogKeywords] = useState<{ label: string; id: number }[]>([]);
  const [shareDialogChannel, setShareDialogChannel] = useState<MessageChannel | undefined>();

  const [releaseFlow] = useLazyQuery(RELEASE_FLOW);

  useEffect(() => {
    releaseFlow();
  }, []);

  const [importFlow] = useMutation(IMPORT_FLOW);

  const [exportFlowMutation] = useLazyQuery(EXPORT_FLOW, {
    fetchPolicy: 'network-only',
  });

  const [updatePinned] = useMutation(PIN_FLOW);

  const handleEdit = (id: any) => {
    navigate(`/flow/${id}/edit`);
  };

  const handleCopy = (id: any) => {
    navigate(`/flow/${id}/edit`, { state: 'copy' });
  };

  const exportFlow = async (id: any, item: any) => {
    try {
      const result = await exportFlowMutation({ variables: { id } });
      const { exportData } = result.data.exportFlow;
      await exportFlowMethod(exportData, item.name);
      setNotification('Flow exported successfully');
    } catch (error: any) {
      setErrorMessage(error);
    }
  };

  const handleImport = async (result: string) => {
    try {
      const { data } = await importFlow({ variables: { flow: result } });
      const { status } = data.importFlow;
      setImportStatus(deduplicateImportStatuses(status));
    } catch {
      setNotification('An error occurred while importing the flow', 'warning');
    } finally {
      setImporting(false);
    }
  };

  const handlePin = async (updateFlowId: any, pin: boolean = false) => {
    try {
      await updatePinned({
        variables: {
          updateFlowId,
          input: { isPinned: pin },
        },
      });
      setRefreshList(!refreshList);
      setNotification(pin ? 'Flow pinned successfully' : 'Flow unpinned successfully');
    } catch {
      setNotification('Failed to update pin status', 'warning');
    }
  };

  let dialog;

  const displayPinned = (isPinned: boolean, id: any) => {
    if (isPinned) {
      return (
        <Tooltip title={'Unpin'} placement={'top-start'}>
          <IconButton data-testid="unpin-button" onClick={() => handlePin(id)}>
            <ActivePinIcon />
          </IconButton>
        </Tooltip>
      );
    }
    return (
      <Tooltip title={'Pin'} placement={'top-start'}>
        <IconButton data-testid="pin-button" onClick={() => handlePin(id, true)}>
          <PinIcon />
        </IconButton>
      </Tooltip>
    );
  };

  if (importStatus.length > 0) {
    dialog = (
      <DialogBox
        title="Import flow Status"
        buttonOk="Okay"
        alignButtons="center"
        handleOk={() => setImportStatus([])}
        handleCancel={() => setImportStatus([])}
        skipCancel
      >
        <div className={styles.ImportDialog}>
          {importStatus.map((status: any, index: number) => {
            const assistantNodeUuids: string[] = status.assistantNodeUuids ?? [];
            const invalidSheetNodeUuids: string[] = status.invalidSheetNodeUuids ?? [];

            if (assistantNodeUuids.length > 0 || invalidSheetNodeUuids.length > 0) {
              return (
                <div key={`${status.flowName}-${index}`} className={styles.StatusContainer}>
                  {assistantNodeUuids.length > 0 && (
                    <div className={styles.WarningSection}>
                      <p className={styles.StatusMessage}>
                        Flow imported successfully. This flow contains assistant node(s) that need an assistant
                        assigned. Please{' '}
                        <a
                          href="https://glific.github.io/docs/docs/Integrations/Filesearch%20Using%20OpenAI%20Assistants/#how-to-create-an-openai-assistant-in-glific"
                          className={styles.HelpLink}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          create a new assistant
                        </a>{' '}
                        and assign it to the following node(s):
                      </p>
                      <div className={styles.SectionTitle}>
                        <strong>
                          {assistantNodeUuids.length === 1 ? 'Assistant Node UUID:' : 'Assistant Node UUIDs:'}
                        </strong>
                      </div>
                      <ol className={styles.AssistantListPlain}>
                        {assistantNodeUuids.map((uuid: string) => (
                          <li key={uuid}>
                            <code className={styles.AssistantCod}>{uuid}</code>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {invalidSheetNodeUuids.length > 0 && (
                    <div className={styles.WarningSection}>
                      <p className={styles.StatusMessage}>
                        Flow imported successfully. This flow contains Google Sheet node(s) with an invalid or
                        unconfigured sheet URL, so they were imported without a linked sheet. Please upload and
                        configure your Google Sheet and update the following node(s):
                      </p>
                      <div className={styles.SectionTitle}>
                        <strong>
                          {invalidSheetNodeUuids.length === 1 ? 'Google Sheet Node UUID:' : 'Google Sheet Node UUIDs:'}
                        </strong>
                      </div>
                      <ol className={styles.AssistantListPlain}>
                        {invalidSheetNodeUuids.map((uuid: string) => (
                          <li key={uuid}>
                            <code className={styles.AssistantCod}>{uuid}</code>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <div key={`${status.flowName}-${index}`} className={styles.statusContainer}>
                <strong>{status.flowName}:</strong> {status.status}
              </div>
            );
          })}
        </div>
      </DialogBox>
    );
  }

  const importButton = (
    <ImportButton title={t('Import flow')} onImport={() => setImporting(true)} afterImport={handleImport} />
  );

  const templateFlowActions = [
    {
      label: 'View it',
      icon: viewIcon,
      parameter: 'id',
      dialog: (id: any) => {
        navigate(`/flow/${id}/edit`, { state: 'template' });
      },
    },
    {
      label: 'Use it',
      icon: <DuplicateIcon data-testid="copyTemplate" />,
      parameter: 'id',
      dialog: (id: any) => {
        navigate(`/flow/${id}/edit`, { state: 'copyTemplate' });
      },
    },
  ];

  const actions = [
    {
      label: t('Configure'),
      icon: configureIcon,
      parameter: 'uuid',
      link: '/flow/configure',
    },
    {
      label: t('Share'),
      icon: shareIcon,
      parameter: 'keywords',
      dialog: (keywords: any, flow: any) => {
        if (keywords.length > 0) {
          setShareDialogChannel(flow?.channel);
          setShareDialogKeywords(keywords.map((i: string, index: number) => ({ label: i, id: index })));
        } else {
          setNotification('No keywords found to share the responder link', 'warning');
        }
      },
    },
    {
      label: t('Copy'),
      icon: <DuplicateIcon data-testid="copy-icon" />,
      parameter: 'id',
      dialog: handleCopy,
    },
    {
      label: t('Export'),
      icon: <ExportIcon data-testid="export-icon" className={styles.IconSize} />,
      parameter: 'id',
      dialog: exportFlow,
    },
    {
      label: t('Edit'),
      icon: <EditIcon data-testid="edit-icon" />,
      parameter: 'id',
      dialog: handleEdit,
    },
  ];

  const additionalAction = () => (filter === 'isTemplate' ? templateFlowActions : actions);

  const getColumns = ({ name, keywords, lastChangedAt, lastPublishedAt, tag, roles, isPinned, id, channel }: any) => ({
    pin: displayPinned(isPinned, id),
    name: getName(name, keywords, roles),
    ...(isWebChannelEnabled && { channel: <ChannelLabel channel={channel} variant="chip" /> }),
    lastPublishedAt: getLastPublished(lastPublishedAt, t('Not published yet')),
    label: tag ? getLabel(tag) : '',
    lastChangedAt: getDate(lastChangedAt, t('Nothing in draft')),
  });

  const columnNames = [
    { name: 'is_pinned', label: '', sort: true, order: 'desc' },
    { name: 'name', label: t('Title') },
    ...(isWebChannelEnabled ? [{ label: t('Channel') }] : []),
    { label: t('Last published') },
    { label: t('Tag') },
    { label: t('Last saved in Draft') },
    { label: t('Actions') },
  ];

  const dialogMessage = t("You won't be able to use this flow.");

  const columnAttributes = {
    columnNames,
    columns: getColumns,
    columnStyles: columnStyles(isWebChannelEnabled),
  };

  const channelFilterList = [
    { label: t('All channels'), value: '' },
    { label: 'WhatsApp', value: MESSAGE_CHANNELS.whatsapp },
    { label: 'Web', value: MESSAGE_CHANNELS.web },
  ];

  const filterList = [
    { label: 'Active', value: true },
    { label: 'Inactive', value: false },
    // Template filter option temporarily hidden while we decide whether to keep
    // the templates feature (glific/glific#5332). All isTemplate handling is left
    // intact — restore by uncommenting the line below.
    // { label: 'Template', value: 'isTemplate' },
  ];
  const { data: tags } = useQuery(GET_TAGS, {
    variables: {},
    fetchPolicy: 'network-only',
  });

  const activeFilter = (
    <>
      {isWebChannelEnabled && (
        <FormControl>
          <Select
            aria-label="channel-type"
            name="channel-type"
            value={channelFilter}
            onChange={(event) => setChannelFilter(event.target.value as MessageChannel | '')}
            className={styles.SearchBar}
            data-testid="channelFilter"
            displayEmpty
          >
            {channelFilterList.map((option: any) => (
              <MenuItem key={option.label} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}
      <FormControl>
        <Select
          aria-label="template-type"
          name="template-type"
          value={filter}
          onChange={(event) => {
            const { value } = event.target;
            setFilter(value);
          }}
          className={styles.SearchBar}
        >
          {filterList.map((filter: any) => (
            <MenuItem key={filter.label} value={filter.value}>
              {filter.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <AutoComplete
        isFilterType
        placeholder="Select tag"
        options={tags ? tags.tags : []}
        optionLabel="label"
        multiple={false}
        onChange={(value: any) => {
          if (value) {
            setSearchParams({
              tag: value.label,
            });
          } else {
            setSearchParams({
              tag: '',
            });
          }
        }}
        form={{ setFieldValue: () => {} }}
        field={{
          name: 'selectedtag',
          value: selectedtag,
        }}
      />
    </>
  );

  const filters = useMemo(() => {
    let filters = {
      ...(selectedtag?.id && { tagIds: [parseInt(selectedtag?.id)] }),
      ...(channelFilter && { channel: channelFilter }),
    };
    if (filter === 'isTemplate') {
      filters = { ...filters, isTemplate: true };
    } else {
      filters = { ...filters, isActive: filter, isTemplate: false };
    }
    return filters;
  }, [filter, selectedtag, importing, channelFilter]);

  const restrictedAction = () =>
    filter === 'isTemplate' ? { delete: false, edit: false } : { edit: true, delete: true };

  let dialogBox: any;
  if (showDialog) {
    dialogBox = (
      <DialogBox
        title="Create flow"
        alignButtons="center"
        buttonMiddle="Create from Scratch"
        buttonOk="Create from Template"
        skipCancel
        handleMiddle={() => {
          if (selectedtag?.label) {
            navigate('/flow/add', { state: { tag: selectedtag } });
          } else {
            navigate('/flow/add');
          }
        }}
        handleOk={() => {
          setSelectedTag(null);
          setFilter('isTemplate');
          setShowDialog(false);
        }}
        handleCancel={() => {
          setShowDialog(false);
        }}
      >
        <div className={styles.DialogContent}>How do you want to create a flow?</div>
      </DialogBox>
    );
  } else if (shareDialogKeywords.length > 0) {
    dialogBox = (
      <ShareResponderLink
        shareDialogKeywords={shareDialogKeywords}
        channel={shareDialogChannel}
        handleClose={() => setShareDialogKeywords([])}
      />
    );
  }
  useEffect(() => {
    if (location.search) {
      const isTemplate = new URLSearchParams(location.search).get('isTemplate');
      if (isTemplate === 'true') {
        setFilter('isTemplate');
      }
    }
  }, [location]);

  const title = filter === 'isTemplate' ? t('Template Flows') : t('Flows');

  useEffect(() => {
    const tagValue = searchParams.get('tag');

    if (tagValue && tags) {
      const tag = tags?.tags.find((tag: any) => tagValue === tag.label);
      setSelectedTag(tag);
    } else {
      setSelectedTag(null);
    }
  }, [searchParams, tags]);

  return (
    <>
      {dialog}
      {dialogBox}
      <List
        helpData={flowInfo}
        title={title}
        listItem="flows"
        listItemName="flow"
        pageLink="flow"
        listIcon={flowIcon}
        dialogMessage={dialogMessage}
        {...queries}
        {...columnAttributes}
        searchParameter={['name_or_keyword_or_tags']}
        additionalAction={additionalAction}
        // Templates on hold (glific/glific#5332): skip the "Create from Scratch /
        // from Template" dialog and create a flow directly. Restore by switching
        // the action back to `() => setShowDialog(true)`.
        button={{
          show: true,
          label: t('Create'),
          action: () =>
            selectedtag?.label ? navigate('/flow/add', { state: { tag: selectedtag } }) : navigate('/flow/add'),
        }}
        secondaryButton={importButton}
        filters={filters}
        filterList={activeFilter}
        loadingList={importing}
        restrictedAction={restrictedAction}
        refreshList={refreshList}
        editSupport={false}
      />
    </>
  );
};

export default FlowList;
