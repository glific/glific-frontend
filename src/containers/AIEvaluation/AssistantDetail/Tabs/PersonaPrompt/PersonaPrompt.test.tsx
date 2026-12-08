import { useState } from 'react';
import { MockedProvider } from '@apollo/client/testing';
import { fireEvent, render, screen } from '@testing-library/react';
import * as Notification from 'common/notification';
import { setOrganizationServices } from 'services/AuthService';
import type { AssistantModel, ModelConfig } from 'containers/AIEvaluation/types/assistantType';
import {
  configForModel,
  defaultModelName,
  groupModelsByCategory,
  isDeprecatedModel,
  parseAssistantModels,
} from '../../assistantModels';
import PersonaPrompt from './PersonaPrompt';

// the model field opens a grouped menu with the deprecated group hidden — open it, show that group, then click the option
const pickModel = (label: string) => {
  fireEvent.click(screen.getByTestId('modelSelect'));
  const deprecatedGroup = screen.queryByTestId('group-Deprecated');
  if (deprecatedGroup && !screen.queryByTestId(`modelOption-${label}`)) fireEvent.click(deprecatedGroup);
  fireEvent.click(screen.getByTestId(`modelOption-${label}`));
};

vi.mock('./PromptGeneratorModal/PromptGeneratorModal', () => ({
  initialPromptAnswers: {},
  PromptGeneratorModal: ({ onApply, onClose }: { onApply: (text: string) => void; onClose: () => void }) => (
    <div data-testid="promptGeneratorStub">
      <button type="button" onClick={() => onApply('generated prompt')} data-testid="stubApply">
        apply
      </button>
      <button type="button" onClick={onClose} data-testid="stubClose">
        close
      </button>
    </div>
  ),
}));

export const rawModels = [
  {
    badge: 'Best value',
    category: 'recommended',
    modelName: 'gpt-5.6-luna',
    provider: 'openai',
    completionType: ['text'],
    config: JSON.stringify({
      effort: {
        description: 'How long the model spends reasoning.',
        options: ['none', 'low', 'medium', 'high'],
        type: 'enum',
        default: 'medium',
      },
    }),
  },
  {
    category: 'all',
    modelName: 'gpt-4.1',
    provider: 'openai',
    completionType: ['text'],
    config: JSON.stringify({
      max_output_tokens: { description: 'Max tokens in the response.', type: 'int', min: 1, max: 32768, default: 2048 },
      top_p: { description: 'Nucleus sampling.', type: 'float', min: 0, max: 1, default: 1 },
      temperature: { description: 'Controls randomness.', type: 'float', min: 0, max: 2, default: 1 },
    }),
  },
  {
    category: 'all',
    modelName: 'gpt-5.4',
    provider: 'openai',
    completionType: ['text'],
    config: JSON.stringify({
      temperature: { description: 'Controls randomness.', type: 'float', min: 0, max: 2, default: 1 },
    }),
  },
  {
    badge: 'Deprecated',
    category: 'deprecated',
    modelName: 'gpt-4o',
    provider: 'openai',
    completionType: ['text'],
    config: JSON.stringify({
      temperature: { description: 'Controls randomness.', type: 'float', min: 0, max: 2, default: 1 },
    }),
  },
  {
    modelName: 'gpt-5',
    provider: 'openai',
    completionType: ['text'],
    config: JSON.stringify({
      effort: {
        description: 'How long the model spends reasoning.',
        options: ['minimal', 'low', 'medium', 'high'],
        type: 'enum',
        default: 'medium',
      },
      summary: { description: 'Summarize the reasoning result.', options: ['auto'], type: 'enum', default: 'auto' },
    }),
  },
  {
    modelName: 'gpt-5.2-pro',
    provider: 'openai',
    completionType: ['text'],
    config: JSON.stringify({
      summary: { description: 'Summarize the reasoning result.', options: ['auto'], type: 'enum', default: 'auto' },
    }),
  },
  {
    // embeddings are not chat models and must never reach the dropdown
    modelName: 'text-embedding-3-large',
    provider: 'openai',
    completionType: [],
    config: '{}',
  },
];

const models: AssistantModel[] = parseAssistantModels(rawModels);

const renderTab = (config: Partial<ModelConfig> = {}, props: Record<string, unknown> = {}) => {
  const onConfigChange = vi.fn();
  const onPromptChange = vi.fn();
  render(
    <MockedProvider mocks={[]}>
      <PersonaPrompt
        prompt="You are a helpful assistant."
        config={{ model: 'gpt-4.1', temperature: '1', effort: '', ...config }}
        models={models}
        onPromptChange={onPromptChange}
        onConfigChange={onConfigChange}
        {...props}
      />
    </MockedProvider>
  );
  return { onConfigChange, onPromptChange };
};

// AssistantDetail owns the config and feeds it back, so anything asserting what the
// field renders after a change has to be driven the same way
const ControlledPersonaPrompt = ({
  initial,
  onConfigChange,
}: {
  initial: ModelConfig;
  onConfigChange: (config: ModelConfig) => void;
}) => {
  const [config, setConfig] = useState<ModelConfig>(initial);

  return (
    <PersonaPrompt
      prompt="You are a helpful assistant."
      config={config}
      models={models}
      onPromptChange={() => {}}
      onConfigChange={(next: ModelConfig) => {
        onConfigChange(next);
        setConfig(next);
      }}
    />
  );
};

const renderControlledTab = (config: Partial<ModelConfig> = {}) => {
  const onConfigChange = vi.fn();
  render(
    <MockedProvider mocks={[]}>
      <ControlledPersonaPrompt
        initial={{ model: 'gpt-4.1', temperature: '1', effort: '', ...config }}
        onConfigChange={onConfigChange}
      />
    </MockedProvider>
  );
  return { onConfigChange };
};

describe('reading the model list', () => {
  test('only chat models are offered — embeddings are filtered out', () => {
    expect(models.map((model) => model.modelName)).toEqual([
      'gpt-5.6-luna',
      'gpt-4.1',
      'gpt-5.4',
      'gpt-4o',
      'gpt-5',
      'gpt-5.2-pro',
    ]);
  });

  test('the picker files models under the group the server put them in', () => {
    const grouped = groupModelsByCategory(models);

    expect(grouped.map((group) => group.label)).toEqual(['Recommended', 'All models', 'Deprecated']);
    expect(grouped[0].models.map((model) => model.modelName)).toEqual(['gpt-5.6-luna']);
    expect(grouped[2].models.map((model) => model.modelName)).toEqual(['gpt-4o']);
  });

  test('a group the server sent nothing for is left out', () => {
    const onlyAll = parseAssistantModels([{ modelName: 'gpt-4.1', completionType: ['text'], category: 'all' }]);

    expect(groupModelsByCategory(onlyAll).map((group) => group.label)).toEqual(['All models']);
  });

  test('a brand new assistant starts on the recommended model', () => {
    expect(defaultModelName(models)).toBe('gpt-5.6-luna');
  });

  test('with nothing recommended it falls back to the first model offered', () => {
    const noRecommendation = parseAssistantModels([
      { modelName: 'gpt-4.1', completionType: ['text'], category: 'all' },
      { modelName: 'gpt-4o', completionType: ['text'], category: 'deprecated' },
    ]);

    expect(defaultModelName(noRecommendation)).toBe('gpt-4.1');
    expect(defaultModelName([])).toBe('');
  });

  test('with nothing recommended a new assistant never starts on a deprecated model', () => {
    const deprecatedFirst = parseAssistantModels([
      { modelName: 'gpt-4o', completionType: ['text'], category: 'deprecated' },
      { modelName: 'gpt-5.4', completionType: ['text'], category: 'all' },
    ]);

    expect(defaultModelName(deprecatedFirst)).toBe('gpt-5.4');
  });

  test('the old to_be_deprecated category still lands in the deprecated group', () => {
    const legacy = parseAssistantModels([
      { modelName: 'gpt-4o', completionType: ['text'], category: 'to_be_deprecated' },
    ]);

    expect(legacy[0].category).toBe('deprecated');
  });

  test('a model is deprecated when the server says so or no longer offers it', () => {
    expect(isDeprecatedModel(models, 'gpt-4o')).toBe(true);
    expect(isDeprecatedModel(models, 'gpt-3.5-turbo')).toBe(true);
    expect(isDeprecatedModel(models, 'gpt-4.1')).toBe(false);
    // nothing is called deprecated before the list has loaded
    expect(isDeprecatedModel([], 'gpt-4o')).toBe(false);
    expect(isDeprecatedModel(models, '')).toBe(false);
  });

  test('a config that will not parse leaves the model listed with no settings', () => {
    const parsed = parseAssistantModels([
      { modelName: 'broken', provider: 'openai', completionType: ['text'], config: 'not json' },
    ]);

    expect(parsed).toHaveLength(1);
    expect(parsed[0].config).toEqual({});
  });
});

describe('the model menu', () => {
  test('groups the options and marks the ones the server calls out', () => {
    renderTab();

    fireEvent.click(screen.getByTestId('modelSelect'));

    expect(screen.getByTestId('group-Recommended')).toBeInTheDocument();
    expect(screen.getByTestId('group-All models')).toBeInTheDocument();
    expect(screen.getByTestId('group-Deprecated')).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByTestId('modelOption-gpt-4o')).not.toBeInTheDocument();

    // the badge rides along with the option it belongs to
    expect(screen.getByTestId('modelOption-gpt-5.6-luna')).toHaveTextContent('Best value');
    fireEvent.click(screen.getByTestId('group-Deprecated'));
    expect(screen.getByTestId('modelOption-gpt-4o')).toHaveTextContent('Deprecated');
    // a model the server gave no badge is listed on its own
    expect(screen.getByTestId('modelOption-gpt-5')).toHaveTextContent('gpt-5');
  });
});

describe('settings follow the model', () => {
  test('a model with a temperature spec shows temperature only', () => {
    renderTab({ model: 'gpt-4.1' });

    expect(screen.getByTestId('temperatureInput')).toBeInTheDocument();
    expect(screen.queryByTestId('effortSegment')).not.toBeInTheDocument();
  });

  test('a model with an effort spec shows effort and hides temperature', () => {
    renderTab({ model: 'gpt-5', effort: 'medium' });

    expect(screen.getByTestId('effortSegment')).toBeInTheDocument();
    expect(screen.queryByTestId('temperatureInput')).not.toBeInTheDocument();
  });

  test('the effort levels offered come from the model, not a fixed list', () => {
    renderTab({ model: 'gpt-5', effort: 'medium' });

    const options = screen.getByTestId('effortSegment').querySelectorAll('[role="radio"]');
    expect(Array.from(options).map((option) => option.textContent)).toEqual(['minimal', 'low', 'medium', 'high']);
  });

  test('the helper text is the description the API supplied', () => {
    renderTab({ model: 'gpt-5', effort: 'medium' });

    expect(screen.getByText('How long the model spends reasoning.')).toBeInTheDocument();
  });

  test('settings the tab does not render are ignored', () => {
    // gpt-5 also declares `summary`, and gpt-4.1 declares top_p and max_output_tokens
    renderTab({ model: 'gpt-4.1' });

    expect(screen.getByTestId('modelParams')).not.toHaveTextContent('top_p');
    expect(screen.getByTestId('modelParams')).not.toHaveTextContent('max_output_tokens');
  });

  test('a model with nothing tunable says so', () => {
    renderTab({ model: 'gpt-5.2-pro' });

    expect(screen.getByTestId('noModelParams')).toBeInTheDocument();
  });
});

describe('editing', () => {
  test('typing in the prompt reports upward', () => {
    const { onPromptChange } = renderTab();

    fireEvent.change(screen.getByTestId('promptInput'), { target: { value: 'Be concise.' } });

    expect(onPromptChange).toHaveBeenCalledWith('Be concise.');
  });

  test('switching model applies that model defaults', () => {
    const { onConfigChange } = renderTab({ model: 'gpt-4.1', temperature: '1' });

    pickModel('gpt-5');

    // gpt-5 takes no temperature, and its effort default is medium
    expect(onConfigChange).toHaveBeenCalledWith({
      model: 'gpt-5',
      temperature: '',
      effort: 'medium',
    });
  });

  test('switching away from a temperature model says why it disappeared', () => {
    const notificationSpy = vi.spyOn(Notification, 'setNotification').mockImplementation(() => {});
    renderTab({ model: 'gpt-4.1' });

    pickModel('gpt-5');

    expect(notificationSpy).toHaveBeenCalledWith(
      'This model does not take a temperature — use the settings it offers instead.'
    );
    notificationSpy.mockRestore();
  });

  test('picking an effort reports upward', () => {
    const { onConfigChange } = renderTab({ model: 'gpt-5', effort: 'medium' });

    fireEvent.click(screen.getByText('high'));

    expect(onConfigChange).toHaveBeenCalledWith(expect.objectContaining({ effort: 'high' }));
  });

  test('editing temperature reports upward', () => {
    const { onConfigChange } = renderTab({ model: 'gpt-4.1' });

    fireEvent.change(screen.getByTestId('temperatureInput'), { target: { value: '0.4' } });

    expect(onConfigChange).toHaveBeenCalledWith(expect.objectContaining({ temperature: '0.4' }));
  });

  test('temperature is capped at the max the model declares', () => {
    const { onConfigChange } = renderTab({ model: 'gpt-4.1' });

    fireEvent.change(screen.getByTestId('temperatureInput'), { target: { value: '5' } });

    expect(onConfigChange).toHaveBeenCalledWith(expect.objectContaining({ temperature: '2' }));
  });

  test('temperature cannot go below the min the model declares', () => {
    const { onConfigChange } = renderTab({ model: 'gpt-4.1' });

    fireEvent.change(screen.getByTestId('temperatureInput'), { target: { value: '-3' } });

    expect(onConfigChange).toHaveBeenCalledWith(expect.objectContaining({ temperature: '0' }));
  });

  test('clearing temperature reports an empty value rather than 0', () => {
    const { onConfigChange } = renderTab({ model: 'gpt-4.1' });

    fireEvent.change(screen.getByTestId('temperatureInput'), { target: { value: '' } });

    expect(onConfigChange).toHaveBeenCalledWith(expect.objectContaining({ temperature: '' }));
  });

  test('a cleared temperature leaves the box empty instead of snapping to the minimum', () => {
    renderControlledTab({ model: 'gpt-4.1' });

    fireEvent.change(screen.getByTestId('temperatureInput'), { target: { value: '' } });

    expect(screen.getByTestId('temperatureInput')).toHaveValue(null);
  });

  test('a temperature the reader types survives being fed back in', () => {
    renderControlledTab({ model: 'gpt-4.1' });

    fireEvent.change(screen.getByTestId('temperatureInput'), { target: { value: '0.4' } });

    expect(screen.getByTestId('temperatureInput')).toHaveValue(0.4);
  });

  test('the slider and the number box set the same value', () => {
    const { onConfigChange } = renderTab({ model: 'gpt-4.1' });

    expect(screen.getByTestId('temperatureSlider')).toBeInTheDocument();

    fireEvent.change(screen.getByTestId('temperatureInput'), { target: { value: '0.7' } });

    expect(onConfigChange).toHaveBeenCalledWith(expect.objectContaining({ temperature: '0.7' }));
  });
});

describe('prompt generator', () => {
  test('is hidden when the org service is off', () => {
    setOrganizationServices(JSON.stringify({ promptGeneratorEnabled: false }));
    renderTab();

    expect(screen.queryByTestId('generateWithAiButton')).not.toBeInTheDocument();
  });

  test('is shown when the org service is on', () => {
    setOrganizationServices(JSON.stringify({ promptGeneratorEnabled: true }));
    renderTab();

    expect(screen.getByTestId('generateWithAiButton')).toBeInTheDocument();
  });

  test('opens the generator, and closing it leaves the prompt alone', () => {
    setOrganizationServices(JSON.stringify({ promptGeneratorEnabled: true }));
    const { onPromptChange } = renderTab();

    fireEvent.click(screen.getByTestId('generateWithAiButton'));
    expect(screen.getByTestId('promptGeneratorStub')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('stubClose'));
    expect(screen.queryByTestId('promptGeneratorStub')).not.toBeInTheDocument();
    expect(onPromptChange).not.toHaveBeenCalled();
  });

  test('applying a generated prompt writes it back and closes', () => {
    setOrganizationServices(JSON.stringify({ promptGeneratorEnabled: true }));
    const { onPromptChange } = renderTab();

    fireEvent.click(screen.getByTestId('generateWithAiButton'));
    fireEvent.click(screen.getByTestId('stubApply'));

    expect(onPromptChange).toHaveBeenCalledWith('generated prompt');
    expect(screen.queryByTestId('promptGeneratorStub')).not.toBeInTheDocument();
  });
});

describe('settings the API describes loosely', () => {
  // a spec may name a setting without pinning its range or its choices
  const looseModels = parseAssistantModels([
    {
      modelName: 'loose-temp',
      provider: 'openai',
      completionType: ['text'],
      config: JSON.stringify({ temperature: { description: 'Controls randomness.', type: 'float' } }),
    },
    {
      modelName: 'loose-effort',
      provider: 'openai',
      completionType: ['text'],
      config: JSON.stringify({ effort: { description: 'How hard it thinks.', type: 'enum' } }),
    },
    {
      modelName: 'chatty',
      provider: 'openai',
      completionType: ['text'],
      config: JSON.stringify({
        effort: { description: 'How hard it thinks.', options: ['low', 'high'], default: 'low' },
      }),
    },
  ]);

  test('a temperature with no declared range falls back to 0 and 2', () => {
    const { onConfigChange } = renderTab({ model: 'loose-temp', temperature: '1' }, { models: looseModels });

    const input = screen.getByTestId('temperatureInput');

    // typed values still land in the 0–2 range every model shares
    fireEvent.change(input, { target: { value: '5' } });
    expect(onConfigChange).toHaveBeenCalledWith(expect.objectContaining({ temperature: '2' }));

    fireEvent.change(input, { target: { value: '-1' } });
    expect(onConfigChange).toHaveBeenCalledWith(expect.objectContaining({ temperature: '0' }));
  });

  test('an effort with no declared options renders no choices', () => {
    renderTab({ model: 'loose-effort' }, { models: looseModels });

    expect(screen.getByTestId('effortSegment')).toBeInTheDocument();
    expect(screen.queryByTestId('effortSegment-low')).not.toBeInTheDocument();
  });

  test('moving between two models that both take a temperature says nothing', () => {
    const notificationSpy = vi.spyOn(Notification, 'setNotification');
    renderTab({ model: 'gpt-4.1' });

    pickModel('gpt-5.4');

    expect(notificationSpy).not.toHaveBeenCalled();
    notificationSpy.mockRestore();
  });
});

describe('reading what the API returned', () => {
  test('no models at all is not an error', () => {
    expect(parseAssistantModels()).toEqual([]);
    expect(parseAssistantModels(null)).toEqual([]);
  });

  test('a model with no completion type is not a chat model', () => {
    expect(parseAssistantModels([{ modelName: 'mystery', completionType: null, config: '{}' }])).toEqual([]);
  });

  test('a model with no config is offered with nothing to tune', () => {
    const [model] = parseAssistantModels([{ modelName: 'bare', completionType: ['text'], config: null }]);

    // a model the server files nowhere lands in "all models", carrying no badge
    expect(model).toEqual({ modelName: 'bare', provider: '', config: {}, badge: null, category: 'all' });
  });

  test('configForModel leaves the config alone when there is no model', () => {
    const current = { model: 'gpt-4.1', temperature: '1', effort: '' };

    expect(configForModel(undefined, current)).toBe(current);
  });

  test('configForModel takes each default the model declares', () => {
    const [model] = parseAssistantModels([
      {
        modelName: 'defaults',
        completionType: ['text'],
        config: JSON.stringify({
          temperature: { default: 0.7 },
          effort: { default: 'high' },
        }),
      },
    ]);

    expect(configForModel(model, { model: '', temperature: '', effort: '' })).toEqual({
      model: 'defaults',
      temperature: '0.7',
      effort: 'high',
    });
  });
});

test('the reasoning effort toggle is the shared control, styled like every other one', () => {
  renderTab({ model: 'gpt-5', effort: 'medium' });

  const track = screen.getByTestId('effortSegment');

  // no per-usage class overrides — the look comes from SegmentedControl itself
  expect(track.className.split(' ').filter(Boolean)).toHaveLength(1);
  expect(track.querySelectorAll('[role="radio"]').length).toBeGreaterThan(1);
});

describe('writing the prompt in a dialog', () => {
  test('the expand control opens a bigger editor holding the same text', () => {
    renderTab({}, { prompt: 'You are a helpful assistant.' });

    fireEvent.click(screen.getByTestId('expandPromptButton'));

    expect(screen.getByTestId('promptExpandedInput')).toHaveValue('You are a helpful assistant.');
  });

  test('Save reports what was written, Cancel leaves the prompt alone', () => {
    const { onPromptChange } = renderTab({}, { prompt: 'Old' });

    fireEvent.click(screen.getByTestId('expandPromptButton'));
    fireEvent.change(screen.getByTestId('promptExpandedInput'), { target: { value: 'New instructions' } });

    // nothing reaches the parent until Save — Cancel has to be able to walk it back
    expect(onPromptChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId('ok-button'));
    expect(onPromptChange).toHaveBeenCalledWith('New instructions');
  });

  test('Cancel throws the edit away', () => {
    const { onPromptChange } = renderTab({}, { prompt: 'Old' });

    fireEvent.click(screen.getByTestId('expandPromptButton'));
    fireEvent.change(screen.getByTestId('promptExpandedInput'), { target: { value: 'Discard me' } });
    fireEvent.click(screen.getByTestId('cancel-button'));

    expect(onPromptChange).not.toHaveBeenCalled();
    expect(screen.queryByTestId('promptExpandedInput')).not.toBeInTheDocument();
  });
});

test('the temperature control shows the range it covers', () => {
  renderTab({ model: 'gpt-4.1' });

  // the ends are labelled, so the track means something before it is dragged
  const control = screen.getByTestId('temperatureSlider').parentElement;
  expect(control).toHaveTextContent('0');
  expect(control).toHaveTextContent('2');
});

describe('deprecated models', () => {
  test('a deprecated model is listed but cannot be picked', () => {
    const { onConfigChange } = renderTab();

    pickModel('gpt-4o');

    expect(screen.getByTestId('modelOption-gpt-4o')).toHaveAttribute('aria-disabled', 'true');
    expect(onConfigChange).not.toHaveBeenCalled();
  });

  test('a version on a deprecated model is shown read-only', () => {
    setOrganizationServices('{"promptGeneratorEnabled":true}');
    renderTab({ model: 'gpt-4o' }, { readOnly: true, versionLabel: '3.1' });

    expect(screen.getByTestId('promptReadOnly')).toHaveTextContent(/Read-only · as saved in Version/);
    expect(screen.getByTestId('promptInput')).toBeDisabled();
    expect(screen.queryByTestId('expandPromptButton')).not.toBeInTheDocument();
    expect(screen.queryByTestId('generateWithAiButton')).not.toBeInTheDocument();

    expect(screen.getByTestId('modelSelect')).toBeDisabled();
    expect(screen.getByTestId('modelDeprecatedPill')).toHaveTextContent('Deprecated');
    expect(screen.getByTestId('modelDeprecatedNote')).toBeInTheDocument();
    expect(screen.getByTestId('temperatureInput')).toBeDisabled();
  });

  test('a read-only version on a model the server no longer lists shows no settings', () => {
    renderTab({ model: 'gpt-3.5-turbo' }, { readOnly: true });

    expect(screen.getByTestId('promptReadOnly')).toHaveTextContent('Read-only');
    expect(screen.getByTestId('modelSelect')).toHaveTextContent('gpt-3.5-turbo');
    expect(screen.queryByTestId('modelParams')).not.toBeInTheDocument();
  });
});
