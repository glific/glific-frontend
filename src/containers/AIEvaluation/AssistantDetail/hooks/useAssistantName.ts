import { useState } from 'react';
import { setErrorMessage } from 'common/notification';
import { GET_ASSISTANT } from 'graphql/queries/Assistant';

interface AssistantNameOptions {
  isCreateMode: boolean;
  assistantId?: string;
  currentName?: string;
  defaultName: string;
  updateAssistant: (options: any) => Promise<any>;
}

export const useAssistantName = ({
  isCreateMode,
  assistantId,
  currentName,
  defaultName,
  updateAssistant,
}: AssistantNameOptions) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameValue, setNameValue] = useState('');
  const [draftName, setDraftName] = useState('');

  const startEditingName = () => {
    setNameValue(isCreateMode ? draftName || defaultName : (currentName ?? ''));
    setIsEditingName(true);
  };

  const saveName = async () => {
    const trimmed = nameValue.trim();

    if (isCreateMode) {
      setDraftName(trimmed);
      setIsEditingName(false);
      return;
    }

    if (!trimmed || trimmed === currentName) {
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

  return {
    isEditingName,
    nameValue,
    setNameValue,
    draftName,
    startEditingName,
    saveName,
    cancelEditingName: () => setIsEditingName(false),
  };
};
