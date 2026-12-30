import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import axios from 'axios';
import { MockedProvider } from '@apollo/client/testing';
import { vi } from 'vitest';

import * as Notification from 'common/notification';
import { ORGANIZATION_NAME, USER_SESSION } from 'config';
import setLogs from 'config/logs';
import { getCurrentUserQuery, getCurrentUserErrorQuery, getCurrentUserInvalidRoleQuery } from 'mocks/User';

import { getOrganizationServicesQuery, getOrganizationStatus } from 'mocks/Organization';

import { Login } from './Login';

const mocks = [getCurrentUserQuery, getOrganizationServicesQuery, getOrganizationStatus('ACTIVE')];

const { mockPosthogCapture, mockPosthogIdentify, mockPosthogGroup } = vi.hoisted(() => ({
  mockPosthogCapture: vi.fn(),
  mockPosthogIdentify: vi.fn(),
  mockPosthogGroup: vi.fn(),
}));

vi.mock('axios');
vi.mock('pino-logflare', () => ({
  createWriteStream: vi.fn(),
  createPinoBrowserSend: vi.fn(),
}));
vi.mock('@posthog/react', () => ({
  usePostHog: () => ({
    capture: mockPosthogCapture,
    identify: mockPosthogIdentify,
    group: mockPosthogGroup,
  }),
}));
vi.mock('config/logs', () => ({
  default: vi.fn(),
}));

const mockedAxios = axios as any;
const mockedSetLogs = vi.mocked(setLogs);

const orgNameResponse = { data: { data: { name: 'Glific', status: 'ACTIVE' } } };
const loginSuccessResponse = { data: { data: { data: {} } } };

const mockAxiosPost = (loginResult: 'success' | 'reject', payload?: unknown) => {
  mockedAxios.post.mockImplementation((url: string) => {
    if (url === ORGANIZATION_NAME) {
      return Promise.resolve(orgNameResponse);
    }
    if (url === USER_SESSION) {
      return loginResult === 'success' ? Promise.resolve(payload ?? loginSuccessResponse) : Promise.reject(payload);
    }
    return Promise.resolve({ data: { data: {} } });
  });
};

const wrapper = (mocks: any, initialEntry?: { pathname: string; state?: { to?: string } }) => (
  <MockedProvider mocks={mocks}>
    <MemoryRouter initialEntries={initialEntry ? [initialEntry] : undefined}>
      <Login />
    </MemoryRouter>
  </MockedProvider>
);

const userAction = async (container: any) => {
  const user = userEvent.setup();
  const phone = container.querySelector('input[type="tel"]') as HTMLInputElement;
  await user.click(phone);
  await user.keyboard('+919978776554');

  const password = container.querySelector('input[type="password"]') as HTMLInputElement;
  await user.click(password);
  await user.keyboard('pass123456');

  // click on login
  const loginButton = screen.getByText('Login');
  await user.click(loginButton);
};

describe('<Login />', () => {
  const originalLocation = window.location;
  let locationReplaceMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.resetAllMocks();
    locationReplaceMock = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      writable: true,
      value: { ...originalLocation, replace: locationReplaceMock },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      writable: true,
      value: originalLocation,
    });
  });

  it('renders component properly', async () => {
    mockAxiosPost('success');
    const { findByTestId } = render(wrapper(mocks));
    const authContainer = await findByTestId('AuthContainer');
    expect(authContainer).toHaveTextContent('Login to your account');
  });

  it('shows the WhatsApp number instruction hint', async () => {
    mockAxiosPost('success');
    const { findByTestId } = render(wrapper(mocks));
    const hint = await findByTestId('whatsAppNumberHint');
    expect(hint).toHaveTextContent(
      "Use your personal WhatsApp number to log in or create your account. Do not use your chatbot's WhatsApp number."
    );
  });

  it('test the login form submission with correct creds', async () => {
    const localStorageSpy = vi.spyOn(Storage.prototype, 'setItem');
    mockAxiosPost('success');
    const { container } = render(wrapper(mocks));

    await userAction(container);

    await waitFor(() => {
      expect(mockedAxios.post).toHaveBeenCalledWith(USER_SESSION, expect.any(Object));
      expect(localStorageSpy).toHaveBeenCalled();
    });
  });

  it('identifies user and organization group in PostHog on successful login', async () => {
    mockAxiosPost('success');
    const { container } = render(wrapper(mocks));

    await userAction(container);

    await waitFor(() => {
      expect(mockPosthogIdentify).toHaveBeenCalledWith('1', { access_roles: ['Admin'] });
      expect(mockPosthogGroup).toHaveBeenCalledWith('organization', '1');
      expect(mockPosthogCapture).toHaveBeenCalledWith('user_logged_in');
    });
  });

  it('redirects with window.location.replace to /chat after successful login', async () => {
    mockAxiosPost('success');
    const { container } = render(wrapper(mocks));

    await userAction(container);

    await waitFor(() => {
      expect(locationReplaceMock).toHaveBeenCalledWith('/chat');
    });
  });

  it('redirects with window.location.replace to location.state.to when provided', async () => {
    mockAxiosPost('success');
    const { container } = render(wrapper(mocks, { pathname: '/login', state: { to: '/flow/2' } }));

    await userAction(container);

    await waitFor(() => {
      expect(locationReplaceMock).toHaveBeenCalledWith('/flow/2');
    });
  });

  it('test the login form submission with incorrect creds', async () => {
    const localStorageSpy = vi.spyOn(Storage.prototype, 'setItem');
    mockAxiosPost('reject', 'Cannot login');
    const { container } = render(wrapper(mocks));

    await userAction(container);

    await waitFor(() => {
      expect(screen.getByText('Something went wrong. Please contact the Glific team.')).toBeInTheDocument();
      expect(localStorageSpy).not.toHaveBeenCalled();
    });
  });

  it('test the login form submission with error', async () => {
    mockAxiosPost('success');
    const { container } = render(
      <MockedProvider mocks={[getCurrentUserErrorQuery, getOrganizationServicesQuery]}>
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      </MockedProvider>
    );

    await userAction(container);

    await waitFor(() => {
      expect(
        screen.getByText('Your account is not approved yet. Please contact your organization admin.')
      ).toBeInTheDocument();
    });
  });

  it('test the login form submission with error(invalid role)', async () => {
    mockAxiosPost('success');
    const { container } = render(
      <MockedProvider mocks={[getCurrentUserInvalidRoleQuery, getOrganizationServicesQuery]}>
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      </MockedProvider>
    );

    await userAction(container);

    await waitFor(() => {
      expect(
        screen.getByText('Your account is not approved yet. Please contact your organization admin.')
      ).toBeInTheDocument();
    });
  });

  it('shows API error message when login fails with error response', async () => {
    const apiError = {
      response: {
        status: 401,
        data: { error: { message: 'Invalid phone or password' } },
      },
    };
    mockAxiosPost('reject', apiError);
    const { container } = render(wrapper(mocks));

    await userAction(container);

    await waitFor(() => {
      expect(screen.getByText('Invalid phone or password')).toBeInTheDocument();
      expect(mockPosthogCapture).toHaveBeenCalledWith('user_login_failed', {
        error: 'Invalid phone or password',
        status: 401,
      });
      expect(mockedSetLogs).toHaveBeenCalledWith(apiError, 'error', true);
    });
  });

  it('shows generic error when login fails without API error details', async () => {
    const networkError = { response: { status: 500 } };
    mockAxiosPost('reject', networkError);
    const { container } = render(wrapper(mocks));

    await userAction(container);

    await waitFor(() => {
      expect(screen.getByText('Something went wrong. Please contact the Glific team.')).toBeInTheDocument();
      expect(mockPosthogCapture).toHaveBeenCalledWith('user_login_failed', {
        error: 'Unknown error',
        status: 500,
      });
      expect(mockedSetLogs).toHaveBeenCalledWith(networkError, 'error', true);
    });
  });

  it('calls setErrorMessage on 403 login failure', async () => {
    const forbiddenError = {
      response: {
        status: 403,
        data: { error: { message: 'Account suspended' } },
      },
    };
    const errorMessageSpy = vi.spyOn(Notification, 'setErrorMessage');
    mockAxiosPost('reject', forbiddenError);
    const { container } = render(wrapper(mocks));

    await userAction(container);

    await waitFor(() => {
      expect(errorMessageSpy).toHaveBeenCalledWith(forbiddenError.response.data.error);
      expect(mockPosthogCapture).toHaveBeenCalledWith('user_login_failed', {
        error: 'Account suspended',
        status: 403,
      });
      expect(mockedSetLogs).toHaveBeenCalledWith(forbiddenError, 'error', true);
    });
  });

  it('does not reveal suspension status to unauthenticated visitors on page load', async () => {
    const errorMessageSpy = vi.spyOn(Notification, 'setErrorMessage');
    mockedAxios.post.mockImplementation((url: string) => {
      if (url === ORGANIZATION_NAME) {
        return Promise.resolve({ data: { data: { name: 'Glific', status: 'forced_suspension' } } });
      }
      return Promise.resolve({ data: { data: {} } });
    });

    render(wrapper(mocks));

    await waitFor(() => {
      expect(screen.getByText('Login to your account')).toBeInTheDocument();
    });
    expect(errorMessageSpy).not.toHaveBeenCalled();
  });

  describe('one-time code', () => {
    const session = { access_token: 'access', renewal_token: 'renewal', token_expiry_time: '2030-01-01T00:00:00Z' };
    const password = 'pass123456';
    const plainTextLimit = 'Too many attempts. Please wait a minute and try again.';
    const waitForCode = 'Please wait 30 seconds before asking for another code.';
    const genericError = 'Something went wrong. Please contact the Glific team.';

    const sessionResponse = { data: { data: session } };
    const codeResponse = (sentTo = ['whatsapp', 'email']) => ({
      data: { data: { mfa_required: true, sent_to: sentTo } },
    });
    const apiError = (status: number, message: string) => ({
      response: { status, data: { error: { status, message } } },
    });
    const plainTextError = (status: number) => ({ response: { status, data: 'Rate limit exceeded' } });

    // Replies to the session requests in order, starting with the password form.
    const mockSessionReplies = (...replies: { resolve?: unknown; reject?: unknown }[]) => {
      const queue = [...replies];
      mockedAxios.post.mockImplementation((url: string) => {
        if (url !== USER_SESSION) return Promise.resolve(orgNameResponse);
        const reply = queue.shift();
        return reply?.reject ? Promise.reject(reply.reject) : Promise.resolve(reply?.resolve);
      });
    };

    const sessionRequests = () =>
      mockedAxios.post.mock.calls.filter(([url]: [string]) => url === USER_SESSION).map(([, body]: any[]) => body);

    const renderCodeStep = async (
      replies: { resolve?: unknown; reject?: unknown }[] = [],
      { sentTo, apolloMocks = mocks }: { sentTo?: string[]; apolloMocks?: any[] } = {}
    ) => {
      mockSessionReplies({ resolve: codeResponse(sentTo) }, ...replies);
      const { container } = render(wrapper(apolloMocks));
      await userAction(container);
      await screen.findByPlaceholderText('OTP');
    };

    const submitCode = async (code = '123456') => {
      const user = userEvent.setup();
      await user.type(screen.getByPlaceholderText('OTP'), code);
      await user.click(screen.getByTestId('SubmitButton'));
    };

    const resendCode = () => userEvent.click(screen.getByTestId('resendOtp'));

    beforeEach(() => {
      localStorage.clear();
      sessionStorage.clear();
    });

    it('asks for the code without storing the response or the password', async () => {
      await renderCodeStep();

      expect(
        screen.getByText('We are sending an OTP to your WhatsApp number and email. Enter it below to login.')
      ).toBeInTheDocument();
      expect(localStorage).toHaveLength(0);
      expect(sessionStorage).toHaveLength(0);
      expect(locationReplaceMock).not.toHaveBeenCalled();
      expect(mockPosthogCapture).not.toHaveBeenCalledWith('user_logged_in');
    });

    it.each([
      [['whatsapp'], 'We are sending an OTP to your WhatsApp number. Enter it below to login.'],
      [['email'], 'We are sending an OTP to your email. Enter it below to login.'],
    ])('says where the code is being sent for %j', async (sentTo, message) => {
      await renderCodeStep([], { sentTo });

      expect(screen.getByText(message)).toBeInTheDocument();
    });

    it('sends the code with the same credentials, then stores only the session and redirects', async () => {
      await renderCodeStep([{ resolve: sessionResponse }]);
      await submitCode(' 123456 ');

      await waitFor(() => {
        expect(locationReplaceMock).toHaveBeenCalledWith('/chat');
      });
      const [login, verify] = sessionRequests();
      expect(login).toEqual({ user: { phone: expect.any(String), password } });
      expect(verify).toEqual({ user: { ...login.user, otp: '123456' } });
      expect(JSON.parse(localStorage.getItem('glific_session') as string)).toEqual(session);
      expect(JSON.stringify({ ...localStorage })).not.toContain(password);
    });

    it('returns to the password form when the verified user has no access', async () => {
      await renderCodeStep([{ resolve: sessionResponse }], {
        apolloMocks: [getCurrentUserInvalidRoleQuery, getOrganizationServicesQuery],
      });
      await submitCode();

      expect(
        await screen.findByText('Your account is not approved yet. Please contact your organization admin.')
      ).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
      expect(localStorage.getItem('glific_session')).toBeNull();
    });

    it('lets the user retry after a wrong code', async () => {
      await renderCodeStep([
        { reject: apiError(400, 'The code is wrong or has expired.') },
        { resolve: sessionResponse },
      ]);
      await submitCode('000000');

      const wrongCode = 'The code is wrong or has expired.';
      expect(await screen.findByText(wrongCode)).toBeInTheDocument();
      expect(localStorage.getItem('glific_session')).toBeNull();
      expect(mockPosthogCapture).toHaveBeenCalledWith('user_login_failed', { error: wrongCode, status: 400 });

      await userEvent.clear(screen.getByPlaceholderText('OTP'));
      expect(screen.queryByText(wrongCode)).not.toBeInTheDocument();
      await submitCode();

      await waitFor(() => {
        expect(locationReplaceMock).toHaveBeenCalledWith('/chat');
      });
    });

    it.each([
      [
        'too many attempts',
        apiError(429, 'Too many attempts. Please try again in 10 minutes.'),
        'Too many attempts. Please try again in 10 minutes.',
      ],
      ['a network failure', new Error('Network Error'), genericError],
    ])('keeps the user on the code step after %s', async (_name, error, message) => {
      await renderCodeStep([{ reject: error }]);
      await submitCode();

      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(screen.getByPlaceholderText('OTP')).toBeInTheDocument();
    });

    it.each([
      ['verifying', submitCode],
      ['resending', resendCode],
    ])('returns to the password form when the credentials are rejected while %s', async (_name, action) => {
      await renderCodeStep([{ reject: apiError(401, 'Invalid phone or password') }]);
      await action();

      expect(await screen.findByText('Invalid phone or password')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Password')).toHaveValue('');
      expect(screen.queryByPlaceholderText('OTP')).not.toBeInTheDocument();
    });

    it.each([
      ['verifying', submitCode],
      ['resending', resendCode],
    ])('shows the suspension dialog when the organization is suspended while %s', async (_name, action) => {
      const errorMessageSpy = vi.spyOn(Notification, 'setErrorMessage');
      const error = apiError(403, 'Account suspended');
      await renderCodeStep([{ reject: error }]);
      await action();

      await waitFor(() => {
        expect(errorMessageSpy).toHaveBeenCalledWith(error.response.data.error);
      });
    });

    it('confirms a resend briefly, then says where the new code is being sent', async () => {
      await renderCodeStep([{ resolve: codeResponse(['email']) }]);
      vi.useFakeTimers();
      try {
        fireEvent.click(screen.getByTestId('resendOtp'));
        await act(async () => {
          await Promise.resolve();
        });
        const infoMessage = screen.getByTestId('infoMessage');
        expect(infoMessage).toHaveTextContent('We are sending you a new OTP. The earlier OTP will not work.');
        const [login, resend] = sessionRequests();
        expect(resend).toEqual(login);

        act(() => {
          vi.advanceTimersByTime(5000);
        });
        expect(infoMessage).toHaveTextContent('We are sending an OTP to your email. Enter it below to login.');
      } finally {
        vi.useRealTimers();
      }
    });

    it('goes back to the password form from the OTP step', async () => {
      await renderCodeStep();
      await userEvent.click(screen.getByText('Go to login'));

      expect(await screen.findByPlaceholderText('Password')).toHaveValue('');
      expect(screen.queryByPlaceholderText('OTP')).not.toBeInTheDocument();
    });

    it('completes the login when a resend returns a session', async () => {
      await renderCodeStep([{ resolve: sessionResponse }]);
      await resendCode();

      await waitFor(() => {
        expect(locationReplaceMock).toHaveBeenCalledWith('/chat');
      });
      expect(JSON.parse(localStorage.getItem('glific_session') as string)).toEqual(session);
    });

    it.each([
      ['a code was just sent', apiError(429, waitForCode), waitForCode],
      ['the request limit is reached', plainTextError(429), plainTextLimit],
      ['the server fails', plainTextError(503), genericError],
    ])('explains a failed resend when %s', async (_name, error, message) => {
      await renderCodeStep([{ reject: error }]);
      await resendCode();

      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(screen.getByPlaceholderText('OTP')).toBeInTheDocument();
    });

    it.each([
      ['a code was just sent', apiError(429, waitForCode), waitForCode],
      ['the request limit is reached', plainTextError(429), plainTextLimit],
    ])('stays on the password form when %s at login', async (_name, error, message) => {
      mockSessionReplies({ reject: error });
      const { container } = render(wrapper(mocks));
      await userAction(container);

      expect(await screen.findByText(message)).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Password')).toBeInTheDocument();
      expect(localStorage.getItem('glific_session')).toBeNull();
    });
  });
});
