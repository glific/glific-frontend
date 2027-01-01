import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import axios from 'axios';
import { vi } from 'vitest';
import * as Recaptcha from 'react-google-recaptcha-v3';

import { postRequestErrorMock, postRequestMock } from '../Registration/Registration.test';
import { ResetPasswordConfirmOTP } from './ResetPasswordConfirmOTP';
import * as AuthService from 'services/AuthService';

vi.mock('axios');
const mockedAxios = axios as any;

const wrapper = (
  <MemoryRouter initialEntries={[{ state: { phoneNumber: '919967665667' } }]}>
    <Routes>
      <Route path="/" element={<ResetPasswordConfirmOTP />} />
      <Route path="/login" element={<div>Login page</div>} />
    </Routes>
  </MemoryRouter>
);

describe('<ResetPasswordConfirmOTP />', () => {
  beforeEach(() => {
    postRequestMock();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const user = userEvent.setup();

  test('it should render', async () => {
    const { findByTestId } = render(wrapper);
    const resetPassword = await findByTestId('AuthContainer');
    await waitFor(() => {
      expect(resetPassword).toHaveTextContent('Reset your password');
      // The new-password field is identified by its placeholder (no redundant heading label,
      // consistent with the OTP field).
      expect(screen.getByPlaceholderText('New Password')).toBeInTheDocument();
    });
  });

  test('it should display the neutral, non-disclosing OTP note', async () => {
    const { findByTestId } = render(wrapper);
    const resetPassword = await findByTestId('AuthContainer');
    await waitFor(() => {
      expect(resetPassword).toHaveTextContent(
        "If this number is registered, you'll receive an OTP on WhatsApp. Enter it below to reset your password."
      );
    });
  });

  test('it should submit the form correctly', async () => {
    // let's mock successful reset password
    const responseData = { data: { data: { data: {} } } };
    mockedAxios.post.mockImplementationOnce(() => Promise.resolve(responseData));
    const { container } = render(wrapper);

    const inputElements = screen.getAllByRole('textbox');
    await user.type(inputElements[1], '7655');

    const password = container.querySelector('input[type="password"]') as HTMLInputElement;
    await user.type(password, 'Secret12345!');

    const saveButton = screen.getByText('Save');
    await user.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText('Login page')).toBeInTheDocument();
    });
  });

  test('it shows the server password errors when the reset is rejected for the password', async () => {
    const { container } = render(wrapper);

    const inputElements = screen.getAllByRole('textbox');
    await user.type(inputElements[1], '7655');

    const password = container.querySelector('input[type="password"]') as HTMLInputElement;
    await user.type(password, 'Secret12345!');

    postRequestErrorMock({
      response: { data: { error: { errors: { password: ['must not contain your name'] } } } },
    });
    await user.click(screen.getByText('Save'));

    await waitFor(() => {
      expect(screen.getByText('Password must not contain your name')).toBeInTheDocument();
    });
  });

  test('it clears the reset error once the user edits the form and shows a new one on the next failure', async () => {
    const { container } = render(wrapper);

    const inputElements = screen.getAllByRole('textbox');
    await user.type(inputElements[1], '7655');

    const password = container.querySelector('input[type="password"]') as HTMLInputElement;
    await user.type(password, 'Secret12345!');

    postRequestErrorMock({
      response: { data: { error: { errors: { password: ['must not contain your name'] } } } },
    });
    await user.click(screen.getByText('Save'));
    expect(await screen.findByText('Password must not contain your name')).toBeInTheDocument();

    await user.type(password, '9');
    expect(screen.queryByText('Password must not contain your name')).not.toBeInTheDocument();

    postRequestErrorMock({ response: { data: { error: {} } } });
    await user.click(screen.getByText('Save'));
    expect(
      await screen.findByText('We are unable to update your password, please enter the correct OTP.')
    ).toBeInTheDocument();
  });

  test('it shows the OTP message when the reset fails without password errors', async () => {
    const { container } = render(wrapper);

    const inputElements = screen.getAllByRole('textbox');
    await user.type(inputElements[1], '7655');

    const password = container.querySelector('input[type="password"]') as HTMLInputElement;
    await user.type(password, 'Secret12345!');

    postRequestErrorMock({ response: { data: { error: {} } } });
    await user.click(screen.getByText('Save'));

    await waitFor(() => {
      expect(
        screen.getByText('We are unable to update your password, please enter the correct OTP.')
      ).toBeInTheDocument();
    });
  });

  it('test successful resend functionality', async () => {
    vi.spyOn(Recaptcha, 'useGoogleReCaptcha').mockImplementation(() => ({
      executeRecaptcha: () => Promise.resolve('some_fake_token'),
    }));
    const sendOptMock = vi.fn(() => Promise.resolve({ data: { data: {} } } as any));
    vi.spyOn(AuthService, 'sendOTP').mockImplementation(sendOptMock);
    // set the mock
    const responseData = {
      data: { message: 'OTP sent successfully to 919967665667', phone: '919967665667' },
    };
    mockedAxios.post.mockImplementationOnce(() => Promise.resolve(responseData));
    render(wrapper);

    await waitFor(() => {
      expect(screen.getByTestId('resendOtp')).toBeInTheDocument();
    });
    // click on resend button
    const resendButton = screen.getByTestId('resendOtp');
    user.click(resendButton);
    await waitFor(() => {
      // Resends against the prepopulated phone number carried from the previous screen.
      expect(sendOptMock).toHaveBeenCalledWith('919967665667', { captchaToken: 'some_fake_token' });
    });
    // Brief confirmation so the user knows the OTP was sent.
    await waitFor(() => {
      expect(screen.getByTestId('AuthContainer')).toHaveTextContent('OTP sent successfully.');
    });
  });

  it('surfaces the backend message when resend is rejected', async () => {
    const backendMessage = 'An OTP was just sent. Please try again in 30 seconds.';
    const sendOptMock = vi.fn(() =>
      Promise.reject({ response: { data: { error: { message: backendMessage } } } } as any)
    );
    vi.spyOn(AuthService, 'sendOTP').mockImplementation(sendOptMock);
    render(wrapper);

    const resendButton = await screen.findByTestId('resendOtp');
    await user.click(resendButton);

    await waitFor(() => {
      expect(screen.getByTestId('AuthContainer')).toHaveTextContent(backendMessage);
    });
  });

  it('falls back gracefully when no phone number is provided in state', async () => {
    const sendOptMock = vi.fn(() => Promise.resolve({ data: { data: {} } } as any));
    vi.spyOn(AuthService, 'sendOTP').mockImplementation(sendOptMock);
    const wrapperWithoutPhone = (
      <MemoryRouter initialEntries={[{ state: { from: '/resetpassword-phone' } }]}>
        <Routes>
          <Route path="/" element={<ResetPasswordConfirmOTP />} />
          <Route path="/login" element={<div>Login page</div>} />
        </Routes>
      </MemoryRouter>
    );
    render(wrapperWithoutPhone);

    const resendButton = await screen.findByTestId('resendOtp');
    await user.click(resendButton);

    await waitFor(() => {
      // No phone in state and none in the (empty) form field, so resend falls back to ''. Without
      // a reCAPTCHA provider no token is minted, and the backend refuses the request.
      expect(sendOptMock).toHaveBeenCalledWith('', { captchaToken: null });
    });
  });

  it('falls back to the default warning when the reject has no backend message', async () => {
    const sendOptMock = vi.fn(() => Promise.reject(new Error('network')));
    vi.spyOn(AuthService, 'sendOTP').mockImplementation(sendOptMock);
    render(wrapper);

    const resendButton = await screen.findByTestId('resendOtp');
    await user.click(resendButton);

    await waitFor(() => {
      expect(screen.getByTestId('AuthContainer')).toHaveTextContent(
        'An OTP was just sent. Please try again in 30 seconds.'
      );
    });
  });

  it('auto-hides the neutral note after the timeout and cleans up on unmount', async () => {
    vi.useFakeTimers();
    try {
      const { unmount } = render(wrapper);
      expect(screen.getByTestId('AuthContainer')).toHaveTextContent('If this number is registered');

      act(() => {
        vi.advanceTimersByTime(15000);
      });

      expect(screen.getByTestId('AuthContainer')).not.toHaveTextContent('If this number is registered');

      // Unmount runs the effect cleanup (clearTimeout).
      unmount();
    } finally {
      vi.useRealTimers();
    }
  });

  it('clears the success confirmation after its timeout', async () => {
    vi.useFakeTimers();
    try {
      const sendOptMock = vi.fn(() => Promise.resolve({ data: { data: {} } } as any));
      vi.spyOn(AuthService, 'sendOTP').mockImplementation(sendOptMock);
      render(wrapper);

      fireEvent.click(screen.getByTestId('resendOtp'));
      // Flush the resolved sendOTP promise so the success note is set.
      await act(async () => {
        await Promise.resolve();
      });
      expect(screen.getByTestId('AuthContainer')).toHaveTextContent('OTP sent successfully.');

      act(() => {
        vi.advanceTimersByTime(5000);
      });
      expect(screen.getByTestId('AuthContainer')).not.toHaveTextContent('OTP sent successfully.');
    } finally {
      vi.useRealTimers();
    }
  });
});
