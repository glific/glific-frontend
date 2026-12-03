import { MockedProvider } from '@apollo/client/testing';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import * as Notification from 'common/notification';
import { IMPROVE_EVALUATION_PROMPT } from 'graphql/mutations/AIEvaluations';
import { ImprovePromptButton, canImprovePrompt } from './ImprovePromptButton';

const improveMock = (result: any) => ({
  request: { query: IMPROVE_EVALUATION_PROMPT, variables: { evaluationId: 'r1' } },
  result,
});

const renderButton = (mocks: any[]) =>
  render(
    <MockedProvider mocks={mocks}>
      <ImprovePromptButton runId="r1" />
    </MockedProvider>
  );

describe('when a run is worth improving', () => {
  const scored = { groundTruth: 4.7, knowledgeBase: 1.47, prompt: 5 };
  const unscored = { groundTruth: null, knowledgeBase: null, prompt: null };

  test('a run that scored well has nothing to improve', () => {
    expect(canImprovePrompt(4.4, scored)).toBe(false);
  });

  test('anything less can be improved when a check reported a score', () => {
    expect(canImprovePrompt(2.9, scored)).toBe(true);
    expect(canImprovePrompt(2.9, { ...unscored, prompt: 2 })).toBe(true);
  });

  test('a poor run with no check scored has nothing to pin a change on', () => {
    expect(canImprovePrompt(1.2, unscored)).toBe(false);
  });
});

test('applying it asks the server to rewrite the prompt for this run', async () => {
  const notificationSpy = vi.spyOn(Notification, 'setNotification').mockImplementation(() => {});
  renderButton([
    improveMock({ data: { improveEvaluationPrompt: { errors: null, improvePrompt: { status: 'pending' } } } }),
  ]);

  fireEvent.click(screen.getByTestId('applySuggestionButton'));

  await waitFor(() => expect(notificationSpy).toHaveBeenCalledWith(expect.stringContaining('Prompt improvement')));
  notificationSpy.mockRestore();
});

test('a refusal from the server is reported', async () => {
  const errorSpy = vi.spyOn(Notification, 'setErrorMessage').mockImplementation(() => {});
  renderButton([
    improveMock({
      data: { improveEvaluationPrompt: { errors: [{ message: 'not allowed' }], improvePrompt: null } },
    }),
  ]);

  fireEvent.click(screen.getByTestId('applySuggestionButton'));

  await waitFor(() => expect(errorSpy).toHaveBeenCalledWith({ message: 'not allowed' }));
  errorSpy.mockRestore();
});

test('a request that fails outright is reported too', async () => {
  const errorSpy = vi.spyOn(Notification, 'setErrorMessage').mockImplementation(() => {});
  renderButton([{ ...improveMock({}), result: undefined, error: new Error('network down') }]);

  fireEvent.click(screen.getByTestId('applySuggestionButton'));

  await waitFor(() => expect(errorSpy).toHaveBeenCalled());
  errorSpy.mockRestore();
});

test('while the request is out the button shows a loader and cannot be pressed again', async () => {
  renderButton([
    {
      ...improveMock({ data: { improveEvaluationPrompt: { errors: null, improvePrompt: { status: 'pending' } } } }),
      delay: 50,
    },
  ]);

  fireEvent.click(screen.getByTestId('applySuggestionButton'));

  expect(await screen.findByTestId('loadingBtn')).toBeInTheDocument();
  expect(screen.getByTestId('applySuggestionButton')).toBeDisabled();
  await waitFor(() => expect(screen.queryByTestId('loadingBtn')).not.toBeInTheDocument());
  expect(screen.getByTestId('applySuggestionButton')).not.toBeDisabled();
});

test('on a deprecated model it is locked and says why', async () => {
  render(
    <MockedProvider mocks={[]}>
      <ImprovePromptButton runId="r1" locked />
    </MockedProvider>
  );

  const button = screen.getByTestId('applySuggestionButton');
  expect(button).toBeDisabled();
  expect(button.querySelector('[data-testid="LockOutlinedIcon"]')).toBeInTheDocument();
  expect(button.querySelector('[data-testid="AutoAwesomeIcon"]')).not.toBeInTheDocument();

  fireEvent.mouseOver(button);
  expect(await screen.findByRole('tooltip')).toHaveTextContent(
    'This version uses a deprecated model. Copy it into a new draft to improve its prompt.'
  );
});
