import { renderHook } from '@testing-library/react';
import type { AssistantModel, AssistantVersion } from 'containers/AIEvaluation/types/assistantType';
import { assistantVersion } from 'mocks/Assistants';
import { useAssistantEditor } from './useAssistantEditor';

const models: AssistantModel[] = [
  { modelName: 'gpt-6-luna', provider: 'openai', config: {}, badge: 'Best value', category: 'recommended' },
];

const renderEditor = (selectedVersion: AssistantVersion) =>
  renderHook((props) => useAssistantEditor(props), {
    initialProps: { isCreateMode: false, assistant: { id: '1' }, selectedVersion, models },
  });

test('a version saved without a model takes the default model once its deprecated stamp is cleared', () => {
  const stamped = assistantVersion(1, 0, { model: '', deprecatedAt: '2026-11-02T10:00:00Z' });
  const { result, rerender } = renderEditor(stamped);

  expect(result.current.lockedBy).toBe('deprecatedVersion');
  expect(result.current.modelConfig.model).toBe('');

  rerender({
    isCreateMode: false,
    assistant: { id: '1' },
    selectedVersion: { ...stamped, deprecatedAt: null },
    models,
  });

  expect(result.current.lockedBy).toBeNull();
  expect(result.current.modelConfig.model).toBe('gpt-6-luna');
});
