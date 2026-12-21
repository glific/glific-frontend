import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MockedProvider } from '@apollo/client/testing';
import { MemoryRouter, Route, BrowserRouter as Router, Routes } from 'react-router';
import userEvent from '@testing-library/user-event';

import { Providers } from './Providers';
import { LIST_ITEM_MOCKS } from '../SettingList.test.helper';
import * as Notification from 'common/notification';
import {
  createMaytapiCredentialsMock,
  getMaytapiProvider,
  getMaytapiProviderMock,
  getSavedCredentials,
  updateMaytapiCredentials,
  getProvidersQuery,
  getCredential,
  getSelectProviderMock,
  getSavedGupshupCredentialMocks,
} from 'mocks/Organization';

const mocks = LIST_ITEM_MOCKS;
const user = userEvent.setup();

const wrapper = (
  <MockedProvider mocks={mocks} addTypename={false}>
    <Router>
      <Providers />
    </Router>
  </MockedProvider>
);

const wrapperWithType = (
  <MockedProvider mocks={mocks} addTypename={false}>
    <Router>
      <Providers />
    </Router>
  </MockedProvider>
);

describe('<Providers />', () => {
  it('renders component properly', async () => {
    const { getByText } = render(wrapper);
    // loading is show initially
    expect(getByText('Loading...')).toBeInTheDocument();
  });
});

describe('<Providers />', () => {
  it('SAVE component properly', async () => {
    const { getByText } = render(wrapperWithType);
    // loading is show initially
    expect(getByText('Loading...')).toBeInTheDocument();
    await waitFor(() => {
      const checkbox = screen.getByRole('checkbox');
      user.click(checkbox);
      // click on SAVE
      const saveButton = screen.getByText('Save');
      user.click(saveButton);
    });
  });
});

describe('<Providers />', () => {
  it('Click on Go Back button', async () => {
    const { getByText } = render(wrapperWithType);
    // loading is show initially
    expect(getByText('Loading...')).toBeInTheDocument();
    await waitFor(() => {
      // click on Cancel
      const cancelButton = screen.getByText('Cancel');
      user.click(cancelButton);
    });
  });
});

const maytapiProvider = (error: boolean = false) => {
  const MOCKS: any = [...mocks, ...getMaytapiProviderMock, , createMaytapiCredentialsMock(error)];

  return (
    <MemoryRouter initialEntries={[`/settings/maytapi`]}>
      <MockedProvider mocks={MOCKS} addTypename={false}>
        <Routes>
          <Route path="settings/:type" element={<Providers />} />
        </Routes>
      </MockedProvider>
    </MemoryRouter>
  );
};
const gupshupProvider = () => {
  const MOCKS: any = [...getProvidersQuery, ...getCredential, ...getCredential];
  return (
    <MemoryRouter initialEntries={[`/settings/gupshup`]}>
      <MockedProvider mocks={MOCKS} addTypename={false}>
        <Routes>
          <Route path="settings/:type" element={<Providers />} />
        </Routes>
      </MockedProvider>
    </MemoryRouter>
  );
};

describe('maytapi', () => {
  test('shows confirmation modal for maytapi', async () => {
    const notificationspy = vi.spyOn(Notification, 'setNotification');
    render(maytapiProvider());

    await waitFor(() => {
      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Active?')).toBeInTheDocument();
    });

    const inputs = screen.getAllByRole('textbox');

    user.click(screen.getByText('Active?'));

    fireEvent.change(inputs[0], { target: { value: 'token' } });
    fireEvent.change(inputs[1], { target: { value: 'product_id' } });

    user.click(screen.getByText('Save'));

    await waitFor(() => {
      expect(screen.getByTestId('dialogBox')).toBeInTheDocument();
    });

    user.click(screen.getByTestId('ok-button'));

    await waitFor(() => {
      expect(notificationspy).toHaveBeenCalled();
    });
  });

  test('testing error state when creating credentials', async () => {
    const errorMessageSpy = vi.spyOn(Notification, 'setErrorMessage');
    render(maytapiProvider(true));

    await waitFor(() => {
      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Active?')).toBeInTheDocument();
    });

    const inputs = screen.getAllByRole('textbox');

    user.click(screen.getByText('Active?'));

    fireEvent.change(inputs[0], { target: { value: 'token' } });
    fireEvent.change(inputs[1], { target: { value: 'product_id' } });

    user.click(screen.getByText('Save'));

    await waitFor(() => {
      expect(screen.getByTestId('dialogBox')).toBeInTheDocument();
    });

    user.click(screen.getByTestId('ok-button'));

    await waitFor(() => {
      expect(errorMessageSpy).toHaveBeenCalled();
    });
  });
});

const container = (error: boolean = false) => {
  let MOCKS: any = [
    getMaytapiProvider,
    getSavedCredentials,
    getSavedCredentials,
    getSavedCredentials,
    updateMaytapiCredentials(error),
    ...mocks,
  ];
  return (
    <MemoryRouter initialEntries={[`/settings/maytapi`]}>
      <MockedProvider mocks={MOCKS} addTypename={false}>
        <Routes>
          <Route path="settings/:type" element={<Providers />} />
        </Routes>
      </MockedProvider>
    </MemoryRouter>
  );
};

describe('update credentials', () => {
  test('it should update the credentials', async () => {
    const notificationSpy = vi.spyOn(Notification, 'setNotification');
    render(container());

    await waitFor(() => {
      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Token')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Product ID')).toBeInTheDocument();
    });

    const inputs = screen.getAllByRole('textbox');

    await user.clear(inputs[0]);
    await user.clear(inputs[1]);
    await user.type(inputs[0], 'token2');
    await user.type(inputs[1], 'product_id2');

    user.click(screen.getByTestId('submitActionButton'));

    await waitFor(() => {
      expect(screen.getByTestId('dialogBox')).toBeInTheDocument();
    });

    // testing if it closes the dialog box
    fireEvent.click(screen.getByTestId('cancel-button'));
    fireEvent.click(screen.getByTestId('submitActionButton'));

    await waitFor(() => {
      expect(screen.getByTestId('dialogBox')).toBeInTheDocument();
    });

    user.click(screen.getByTestId('ok-button'));

    await waitFor(() => {
      expect(screen.getByText('Token')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(notificationSpy).toHaveBeenCalled();
    });
  });

  test('it should throw error update credentials fail', async () => {
    const errorMessageSpy = vi.spyOn(Notification, 'setErrorMessage');

    render(container(true));

    await waitFor(() => {
      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Token')).toBeInTheDocument();
    });

    await waitFor(() => {
      expect(screen.getByText('Product ID')).toBeInTheDocument();
    });

    const inputs = screen.getAllByRole('textbox');

    fireEvent.change(inputs[0], { target: { value: 'token2' } });
    fireEvent.change(inputs[1], { target: { value: 'product_id2' } });

    user.click(screen.getByText('Save'));

    await waitFor(() => {
      expect(screen.getByTestId('dialogBox')).toBeInTheDocument();
    });

    user.click(screen.getByTestId('ok-button'));

    await waitFor(() => {
      expect(errorMessageSpy).toHaveBeenCalled();
    });
  });
});

describe('gupshup dialog', () => {
  test('opens confirmation dialog on save', async () => {
    render(gupshupProvider());

    await waitFor(() => {
      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    const saveButton = await screen.findByTestId('submitActionButton');
    await user.click(saveButton);

    await waitFor(() => {
      expect(screen.getByTestId('dialogBox')).toBeInTheDocument();
      const content = screen.getByTestId('dialog-content');
      expect(content).toHaveTextContent('App Name:');
      expect(content).toHaveTextContent('API Key:');
    });
  });
});

describe('gupshup with saved credentials', () => {
  test('keeps the credential fields editable and savable', async () => {
    render(
      <MemoryRouter initialEntries={[`/settings/gupshup`]}>
        <MockedProvider mocks={getSavedGupshupCredentialMocks} addTypename={false}>
          <Routes>
            <Route path="settings/:type" element={<Providers />} />
          </Routes>
        </MockedProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByDisplayValue('my-app-id')).toBeInTheDocument();
    });

    expect(screen.getByDisplayValue('my-app')).toBeEnabled();
    expect(screen.getByDisplayValue('my-key')).toBeEnabled();
    expect(screen.getByDisplayValue('my-app-id')).toBeEnabled();
    expect(screen.queryByText('Credentials Locked')).not.toBeInTheDocument();
    expect(screen.getByTestId('submitActionButton')).toBeEnabled();
  });
});

const selectProvider = () => (
  <MemoryRouter initialEntries={[`/settings/demo_select`]}>
    <MockedProvider mocks={[...mocks, ...getSelectProviderMock]} addTypename={false}>
      <Routes>
        <Route path="settings/:type" element={<Providers />} />
      </Routes>
    </MockedProvider>
  </MemoryRouter>
);

describe('provider keys declaring a select', () => {
  it("renders a dropdown of the provider's own options, not a text input", async () => {
    render(selectProvider());

    await waitFor(() => {
      expect(screen.getByText('Active?')).toBeInTheDocument();
    });

    // The dropdown comes from the provider's key metadata; this page knows nothing about the
    // web channel specifically.
    const dropdown = await screen.findByTestId('dropdown');
    expect(dropdown).toBeInTheDocument();
    expect(screen.getByText('Theme')).toBeInTheDocument();

    // ...and it defaults to the value the provider declared.
    expect(within(dropdown).getByText('Zinc')).toBeInTheDocument();
  });

  it('still renders string keys as text inputs alongside it', async () => {
    const { container } = render(selectProvider());

    await waitFor(() => {
      expect(screen.getByText('Active?')).toBeInTheDocument();
    });

    expect(screen.getByText('Display Name')).toBeInTheDocument();
    expect(container.querySelector('input[type="text"]')).toBeInTheDocument();
  });

  it('renders an upload control for a key declaring type: upload', async () => {
    render(selectProvider());

    await waitFor(() => {
      expect(screen.getByText('Active?')).toBeInTheDocument();
    });

    expect(screen.getByTestId('fileUpload')).toBeInTheDocument();
    expect(screen.getByTestId('fileInput')).toHaveAttribute('accept', 'image/png,image/jpeg,image/webp,image/svg+xml');
    // The provider's own limit, not the component default.
    expect(screen.getByText('PNG, JPEG, WEBP or SVG up to 200KB. Landscape works best.')).toBeInTheDocument();
  });

  it('orders fields by their declared position, not by jsonb key order', async () => {
    render(selectProvider());

    await waitFor(() => {
      expect(screen.getByText('Active?')).toBeInTheDocument();
    });

    const labels = screen.getAllByTestId('formLabel').map((label) => label.textContent);
    expect(labels).toEqual(['Display Name', 'Logo', 'Theme']);
  });

  it('labels the dropdown once, through the same path as every other field', async () => {
    render(selectProvider());

    await waitFor(() => {
      expect(screen.getByText('Active?')).toBeInTheDocument();
    });

    // Dropdown renders its own label from `placeholder`; letting it do so alongside
    // FormLayout's printed the field name twice and lost the form's spacing.
    expect(screen.getAllByText('Theme')).toHaveLength(1);
  });

  it('shows each option colour so an admin need not know what "Amber" looks like', async () => {
    render(selectProvider());

    await waitFor(() => {
      expect(screen.getByText('Active?')).toBeInTheDocument();
    });

    const dropdown = await screen.findByTestId('dropdown');
    await user.click(within(dropdown).getByRole('combobox'));

    const amber = await screen.findByRole('option', { name: 'Amber' });
    const swatch = amber.querySelector('span > span');

    expect(swatch).toHaveStyle({ backgroundColor: '#ffb900' });
  });

  it('lets an admin pick a different theme', async () => {
    render(selectProvider());

    await waitFor(() => {
      expect(screen.getByText('Active?')).toBeInTheDocument();
    });

    const dropdown = await screen.findByTestId('dropdown');
    await user.click(within(dropdown).getByRole('combobox'));

    const violet = await screen.findByRole('option', { name: 'Violet' });
    await user.click(violet);

    await waitFor(() => {
      expect(within(dropdown).getByText('Violet')).toBeInTheDocument();
    });
  });
});
