import type { AssistantVersion } from 'containers/AIEvaluation/types/assistantType';
import { editorStateFromAssistant, editorStateFromVersion } from './editorState';

const version = (overrides: Partial<AssistantVersion> = {}): AssistantVersion => ({
  id: 'v1',
  majorVersion: 1,
  minorVersion: 0,
  versionLabel: '1.0',
  model: 'gpt-5.4',
  prompt: 'Be kind',
  settings: '{"temperature":0.4}',
  status: 'ready',
  isLive: true,
  insertedAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  ...overrides,
});

describe('editorStateFromVersion', () => {
  test('reads the model, its settings and the files the version was saved with', () => {
    const state = editorStateFromVersion(
      version({
        vectorStore: {
          files: [{ id: 'file-1', name: 'faq.pdf', fileSize: 10 }],
        } as AssistantVersion['vectorStore'],
      })
    );

    expect(state.config).toMatchObject({ model: 'gpt-5.4', temperature: '0.4' });
    expect(state.files).toEqual([{ fileId: 'file-1', filename: 'faq.pdf', fileSize: 10 }]);
  });

  test('a version saved without a prompt, model, settings or files starts from the defaults', () => {
    const state = editorStateFromVersion(
      version({ prompt: null as unknown as string, model: '', settings: null, vectorStore: null })
    );

    expect(state.prompt).toBe('');
    expect(state.config).toEqual({ model: '', temperature: '', effort: '' });
    expect(state.files).toEqual([]);
  });

  test('settings that are not valid JSON are ignored', () => {
    const state = editorStateFromVersion(version({ settings: '{not json' }));

    expect(state.config.temperature).toBe('');
  });

  test('an object of settings carries its effort across', () => {
    const state = editorStateFromVersion(version({ settings: { effort: 'high' } }));

    expect(state.config.effort).toBe('high');
  });
});

describe('editorStateFromAssistant', () => {
  test('an assistant with nothing configured starts empty', () => {
    const state = editorStateFromAssistant({});

    expect(state.prompt).toBe('');
    expect(state.config).toEqual({ model: '', temperature: '', effort: '' });
    expect(state.files).toEqual([]);
  });
});
