import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MockedProvider } from '@apollo/client/testing';
import axios from 'axios';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';

import {
  getCurrentUserQuery,
  updateUserQuery,
  updateUserNetworkErrorQuery,
  updateUserPasswordErrorQuery,
} from 'mocks/User';
import { getOrganizationLanguagesQuery } from 'mocks/Organization';
import * as Notification from 'common/notification';
import { MyAccount } from './MyAccount';

const mocks = [
  getCurrentUserQuery,
  ...updateUserQuery,
  getCurrentUserQuery,
  getOrganizationLanguagesQuery,
  getOrganizationLanguagesQuery,
];

vi.mock('axios');
const mockedAxios = axios as any;
const user = userEvent.setup();

const renderMyAccount = (mocksOverride: any[] = mocks) =>
  render(
    <MockedProvider mocks={mocksOverride} addTypename={false}>
      <MemoryRouter initialEntries={['/myaccount']}>
        <Routes>
          <Route path="/myaccount" element={<MyAccount />} />
          <Route path="/logout/:mode" element={<div>Logged out</div>} />
        </Routes>
      </MemoryRouter>
    </MockedProvider>
  );

describe('<MyAccount />', () => {
  test('it should render', async () => {
    const { getByText, findByTestId } = renderMyAccount();

    // loading is show initially
    expect(getByText('Loading...')).toBeInTheDocument();

    const myAccount = await findByTestId('MyAccount');
    expect(myAccount).toHaveTextContent('Change Password');
  });

  test('generate OTP success flow', async () => {
    const notificationSpy = vi.spyOn(Notification, 'setNotification');
    // let's mock successful sending of OTP
    const responseData = { data: { data: { data: {} } } };
    mockedAxios.post.mockImplementationOnce(() => Promise.resolve(responseData));
    renderMyAccount();

    await waitFor(() => {
      // click on generate OTP
      const generateOTPButton = screen.getByText('Generate OTP');
      user.click(generateOTPButton);
    });

    // set the mock
    const resendPasswordResponse = {
      data: { message: 'OTP sent successfully to 919967665667', phone: '919967665667' },
    };
    mockedAxios.post.mockImplementationOnce(() => Promise.resolve(resendPasswordResponse));

    await waitFor(() => {
      // click on resend button
      const resendButton = screen.getByTestId('resendOtp');
      user.click(resendButton);
    });

    // trigger validation errors
    await waitFor(() => {
      // click on save button
      const saveButton = screen.getByText('Save');
      user.click(saveButton);
    });

    // check for validation errors
    await waitFor(() => {
      expect(screen.getAllByText('Input required')).toHaveLength(2);
    });

    await waitFor(() => {
      const dropdown = screen.getByTestId('dropdown');
      const { getByRole } = within(dropdown);
      const inputDropdown = getByRole('combobox');
      fireEvent.mouseDown(inputDropdown);
    });
    const [english, hindi] = screen.getAllByRole('option');

    hindi.click();

    await waitFor(() => {
      expect(notificationSpy).toHaveBeenCalledWith('Language changed successfully!', 'success');
    });
  });

  test('generate OTP sends the signed-in access token so no captcha is needed', async () => {
    localStorage.setItem('glific_session', JSON.stringify({ access_token: 'an_access_token' }));
    mockedAxios.post.mockImplementationOnce(() => Promise.resolve({ data: {} }));
    renderMyAccount();

    await waitFor(() => {
      user.click(screen.getByText('Generate OTP'));
    });

    await waitFor(() => {
      expect(mockedAxios.post).toHaveBeenLastCalledWith(
        expect.any(String),
        { user: expect.objectContaining({ registration: 'false' }) },
        { headers: { authorization: 'an_access_token' } }
      );
    });
  });

  test('generate OTP error response', async () => {
    const notificationSpy = vi.spyOn(Notification, 'setNotification');
    renderMyAccount();

    // let's mock error case sending of OTP
    const errorMessage = 'Cannot register 919967665667';
    mockedAxios.post.mockImplementationOnce(() => Promise.reject(new Error(errorMessage)));

    await waitFor(() => {
      // click on generate OTP
      const generateOTPButton = screen.getByText('Generate OTP');
      user.click(generateOTPButton);
    });

    await waitFor(() => {
      expect(notificationSpy).toHaveBeenCalledWith('Unable to send an OTP to +919820198765.', 'error');
    });
  });

  test('generate OTP success flow with cancel', async () => {
    renderMyAccount();

    // let's mock successful sending of OTP
    const responseData = { data: { data: { data: {} } } };
    mockedAxios.post.mockImplementationOnce(() => Promise.resolve(responseData));

    await waitFor(() => {
      // click on generate OTP
      const generateOTPButton = screen.getByText('Generate OTP');
      user.click(generateOTPButton);
    });

    await waitFor(() => {
      // click on cancel button
      expect(screen.getByText('Cancel')).toBeInTheDocument();
    });
    const cancelButton = screen.getByText('Cancel');
    user.click(cancelButton);
  });

  test('generate OTP error with incorrect OTP', async () => {
    const notificationSpy = vi.spyOn(Notification, 'setNotification');
    const { container } = renderMyAccount();

    const responseData = { data: { data: { data: {} } } };
    mockedAxios.post.mockImplementationOnce(() => Promise.resolve(responseData));

    await waitFor(() => {
      const generateOTPButton = screen.getByText('Generate OTP');
      user.click(generateOTPButton);
    });

    const input = await screen.findByPlaceholderText('OTP');
    await user.click(input);
    await user.keyboard('1234');

    const password = container.querySelector('input[type="password"]') as HTMLInputElement;
    await user.click(password);
    await user.keyboard('Pass1234567!');

    await waitFor(() => {
      expect(screen.getByText('Save')).toBeInTheDocument();
    });
    await user.click(screen.getByText('Save'));

    await waitFor(() => {
      expect(notificationSpy).toHaveBeenCalledWith('Please enter a valid OTP', 'error');
    });
  });

  test('generate OTP error with too many attempts', async () => {
    const notificationSpy = vi.spyOn(Notification, 'setNotification');
    const { container } = renderMyAccount();

    const responseData = { data: { data: { data: {} } } };
    mockedAxios.post.mockImplementationOnce(() => Promise.resolve(responseData));

    await waitFor(() => {
      const generateOTPButton = screen.getByText('Generate OTP');
      user.click(generateOTPButton);
    });

    const input = await screen.findByPlaceholderText('OTP');
    await user.click(input);
    await user.keyboard('4567');

    const password = container.querySelector('input[type="password"]') as HTMLInputElement;
    await user.click(password);
    await user.keyboard('Pass1234567!');

    await waitFor(() => {
      expect(screen.getByText('Save')).toBeInTheDocument();
    });
    await user.click(screen.getByText('Save'));

    await waitFor(() => {
      expect(notificationSpy).toHaveBeenCalledWith('Too many attempts, please retry after sometime.', 'error');
    });
  });

  test('updates the password successfully', async () => {
    const notificationSpy = vi.spyOn(Notification, 'setNotification');
    const { container } = renderMyAccount();

    const responseData = { data: { data: { data: {} } } };
    mockedAxios.post.mockImplementationOnce(() => Promise.resolve(responseData));

    await waitFor(() => {
      const generateOTPButton = screen.getByText('Generate OTP');
      user.click(generateOTPButton);
    });

    const input = await screen.findByPlaceholderText('OTP');
    await user.click(input);
    await user.keyboard('76554');

    const password = container.querySelector('input[type="password"]') as HTMLInputElement;
    await user.click(password);
    await user.keyboard('Pass1234567!');

    await waitFor(() => {
      expect(screen.getByText('Save')).toBeInTheDocument();
    });
    const saveButton = screen.getByText('Save');
    await user.click(saveButton);

    await waitFor(() => {
      expect(notificationSpy).toHaveBeenCalledWith('Password updated successfully!', 'success');
    });

    expect(await screen.findByText('Logged out')).toBeInTheDocument();
  });

  test('shows the server password error when the new password is rejected', async () => {
    const notificationSpy = vi.spyOn(Notification, 'setNotification');
    const { container } = renderMyAccount([
      getCurrentUserQuery,
      updateUserPasswordErrorQuery,
      getOrganizationLanguagesQuery,
    ]);

    const responseData = { data: { data: { data: {} } } };
    mockedAxios.post.mockImplementationOnce(() => Promise.resolve(responseData));

    await waitFor(() => {
      const generateOTPButton = screen.getByText('Generate OTP');
      user.click(generateOTPButton);
    });

    const input = await screen.findByPlaceholderText('OTP');
    await user.click(input);
    await user.keyboard('76554');

    const password = container.querySelector('input[type="password"]') as HTMLInputElement;
    await user.click(password);
    await user.keyboard('Pass1234567!');

    await waitFor(() => {
      expect(screen.getByText('Save')).toBeInTheDocument();
    });
    await user.click(screen.getByText('Save'));

    await waitFor(() => {
      expect(notificationSpy).toHaveBeenCalledWith('Password: must not contain your name', 'error');
    });
  });

  test('shows a generic error when updating the password fails unexpectedly', async () => {
    const notificationSpy = vi.spyOn(Notification, 'setNotification');
    const { container } = renderMyAccount([
      getCurrentUserQuery,
      updateUserNetworkErrorQuery,
      getOrganizationLanguagesQuery,
    ]);

    const responseData = { data: { data: { data: {} } } };
    mockedAxios.post.mockImplementationOnce(() => Promise.resolve(responseData));

    await waitFor(() => {
      const generateOTPButton = screen.getByText('Generate OTP');
      user.click(generateOTPButton);
    });

    const input = await screen.findByPlaceholderText('OTP');
    await user.click(input);
    await user.keyboard('76554');

    const password = container.querySelector('input[type="password"]') as HTMLInputElement;
    await user.click(password);
    await user.keyboard('Pass1234567!');

    await waitFor(() => {
      expect(screen.getByText('Save')).toBeInTheDocument();
    });
    const saveButton = screen.getByText('Save');
    await user.click(saveButton);

    await waitFor(() => {
      expect(notificationSpy).toHaveBeenCalledWith('Sorry! An error occurred!', 'error');
    });
  });
});
