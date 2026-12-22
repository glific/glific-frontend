import { MockedProvider } from '@apollo/client/testing';
import { render, waitFor, fireEvent, screen, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useParams } from 'react-router';
import { vi } from 'vitest';

import { getOrganizationLanguagesQuery, getOrganizationQuery } from 'mocks/Organization';
import {
  getFlowQuery,
  filterFlowQuery,
  updateFlowQuery,
  copyFlowQuery,
  createFlowQuery,
  createTagQuery,
  updateFlowQueryWithError,
  getFlowCountQuery,
  releaseFlow,
  flowChannelWarningsQuery,
} from 'mocks/Flow';
import { Flow } from './Flow';
import { setOrganizationServices } from 'services/AuthService';
import { getFilterTagQuery } from 'mocks/Tag';
import { getRoleNameQuery } from 'mocks/Role';
import userEvent from '@testing-library/user-event';
import { setErrorMessage, setNotification } from 'common/notification';
import FlowList from './FlowList/FlowList';

setOrganizationServices('{"__typename":"OrganizationServicesResult","rolesAndPermission":true}');

const ConfigurePageStub = () => {
  const { uuid } = useParams();
  return <div>Configure: {uuid}</div>;
};

const mocks = [
  ...getOrganizationQuery,
  flowChannelWarningsQuery(),
  getFlowQuery({ id: 1 }),
  getFlowQuery({ id: '1' }),
  filterFlowQuery({ isActive: true, isTemplate: false }),
  getFilterTagQuery,
  getRoleNameQuery,
  getOrganizationLanguagesQuery,
  copyFlowQuery({
    isActive: true,
    isPinned: false,
    isBackground: false,
    name: 'Copy of Help',
    keywords: ['help', 'activity'],
    description: 'Copy of Help',
    ignoreKeywords: false,
    skipValidation: false,
    addRoleIds: [],
    deleteRoleIds: [],
    tag_id: '1',
    channel: 'WHATSAPP',
  }),
  copyFlowQuery({
    isActive: true,
    isPinned: false,
    isBackground: false,
    name: 'Copy of Help',
    keywords: ['help', 'activity'],
    description: 'Copy of Help',
    ignoreKeywords: false,
    skipValidation: false,
    addRoleIds: [],
    deleteRoleIds: [],
    tag_id: '1',
    channel: 'WEB',
  }),
  copyFlowQuery({
    isActive: true,
    isPinned: false,
    isBackground: false,
    name: 'Help flow',
    keywords: ['help'],
    description: 'Copy of Help',
    ignoreKeywords: false,
    skipValidation: false,
    addRoleIds: [],
    deleteRoleIds: [],
  }),
  createFlowQuery({
    isActive: true,
    isPinned: false,
    isBackground: false,
    name: 'New Flow',
    keywords: ['मदद'],
    description: '',
    ignoreKeywords: false,
    addRoleIds: [],
    deleteRoleIds: [],
    skipValidation: false,
  }),
  createTagQuery,
  getFlowCountQuery({ isActive: true, isTemplate: false }),
  releaseFlow,
  getFilterTagQuery,
  updateFlowQuery,
  createFlowQuery({
    isActive: true,
    isPinned: false,
    isBackground: false,
    name: 'New Flow',
    keywords: [],
    description: '',
    ignoreKeywords: false,
    addRoleIds: [],
    deleteRoleIds: [],
    skipValidation: false,
  }),
  copyFlowQuery({
    isActive: true,
    isPinned: false,
    isBackground: false,
    name: 'Help flow',
    keywords: ['help'],
    description: '',
    ignoreKeywords: false,
    addRoleIds: [],
    deleteRoleIds: [],
    skipValidation: false,
  }),
];

const mockUseLocationValue: any = {
  pathname: '/',
  search: '',
  hash: '',
  state: null,
};
const mockedUsedNavigate = vi.fn();

vi.mock('react-router', async () => ({
  ...((await vi.importActual<any>('react-router')) as {}),
  useLocation: () => {
    return mockUseLocationValue;
  },
  useNavigate: () => mockedUsedNavigate,
}));

vi.mock('common/notification', async (importOriginal) => {
  const mod = await importOriginal<typeof import('common/notification')>();
  return {
    ...mod,
    setErrorMessage: vi.fn((...args) => {
      return args[1];
    }),
    setNotification: vi.fn((...args) => {
      return args[1];
    }),
  };
});

beforeEach(() => {
  cleanup();
  localStorage.setItem('organizationServices', JSON.stringify({ webChannelEnabled: true }));
});

afterEach(() => {
  localStorage.removeItem('organizationServices');
});

const flow = () => (
  <MockedProvider mocks={mocks} addTypename={false}>
    <MemoryRouter>
      <Flow />
    </MemoryRouter>
  </MockedProvider>
);

it('should render Flow', async () => {
  const wrapper = render(flow());
  await waitFor(() => {
    expect(wrapper.container).toBeInTheDocument();
  });
});

it('should create tag', async () => {
  const { getByText, getByRole } = render(flow());

  await waitFor(() => {
    expect(getByText('Create a new flow')).toBeInTheDocument();
  });

  const autoComplete = getByRole('combobox');
  autoComplete.focus();

  fireEvent.change(autoComplete, { target: { value: 'test' } });

  fireEvent.keyDown(autoComplete, { key: 'ArrowDown' });
  fireEvent.keyDown(autoComplete, { key: 'Enter' });

  // nothing to expect here, just to check if tag was created
});

it('should support keywords in a separate language', async () => {
  const user = userEvent.setup();
  const { getByText, getByTestId, container } = render(flow());

  await waitFor(() => {
    const nameInput = getByTestId('formLayout').querySelector('input[name="name"]');
    const keywordInput = getByTestId('formLayout').querySelector('input[name="keywords"]');

    expect(nameInput).toBeInTheDocument();
    expect(keywordInput).toBeInTheDocument();
  });

  await user.type(
    container.querySelector('input[name="name"]') as HTMLInputElement,
    '{backspace}{backspace}{backspace}{backspace}New Flow'
  );
  fireEvent.change(container.querySelector('input[name="keywords"]')!, {
    target: { value: 'मदद' },
  });

  const button = getByText('Save');
  fireEvent.click(button);

  await waitFor(() => {});
});

it('should not allow special characters in keywords', async () => {
  const { getByText, getByTestId } = render(flow());

  await waitFor(() => {
    const nameInput = getByTestId('formLayout').querySelector('input[name="name"]');
    const keywordInput = getByTestId('formLayout').querySelector('input[name="keywords"]');

    expect(nameInput).not.toBeNull();
    expect(nameInput).toBeInTheDocument();
    expect(keywordInput).not.toBeNull();
    expect(keywordInput).toBeInTheDocument();

    fireEvent.change(nameInput!, {
      target: { value: 'New Flow' },
    });
    fireEvent.change(keywordInput!, {
      target: { value: 'Hey&' },
    });

    const button = getByText('Save');
    fireEvent.click(button);

    expect(getByText('Sorry, special characters are not allowed.'));
  });
});

it('should edit the flow', async () => {
  const editFlow = () => (
    <MockedProvider mocks={[...mocks, updateFlowQuery]} addTypename={false}>
      <MemoryRouter initialEntries={[`/flow/1/edit`]}>
        <Routes>
          <Route path="flow" element={<FlowList />} />
          <Route path="flow/:id/edit" element={<Flow />} />
        </Routes>
      </MemoryRouter>
    </MockedProvider>
  );
  const { container, getByText } = render(editFlow());

  expect(getByText('Loading...')).toBeInTheDocument();

  await waitFor(() => {
    expect(getByText('Edit flow')).toBeInTheDocument();
  });

  await waitFor(() => {
    const inputElement = container.querySelector('input[name="name"]') as HTMLInputElement;
    expect(inputElement?.value).toBe('Help');
  });

  fireEvent.click(getByText('Skip Validation'));

  fireEvent.click(screen.getByText('Save'));

  await waitFor(() => {
    expect(setNotification).toHaveBeenCalled();
  });
});

it('should configure the flow', async () => {
  const editFlow = () => (
    <MockedProvider mocks={[...mocks, updateFlowQuery]} addTypename={false}>
      <MemoryRouter initialEntries={[`/flow/1/edit`]}>
        <Routes>
          <Route path="flow" element={<FlowList />} />
          <Route path="flow/:id/edit" element={<Flow />} />
          <Route path="flow/configure/:uuid" element={<ConfigurePageStub />} />
        </Routes>
      </MemoryRouter>
    </MockedProvider>
  );
  const { getByText } = render(editFlow());

  expect(getByText('Loading...')).toBeInTheDocument();

  await waitFor(() => {
    expect(getByText('Edit flow')).toBeInTheDocument();
  });

  fireEvent.click(screen.getByText('Skip Validation'));
  fireEvent.click(screen.getByText('Configure'));

  await waitFor(() => {
    expect(setNotification).toHaveBeenCalled();
  });

  // After editing an existing flow, Configure must navigate to the flow's UUID,
  // not /flow/configure/undefined
  await waitFor(() => {
    expect(getByText('Configure: 3fa22108-f464-41e5-81d9-d8a298854429')).toBeInTheDocument();
  });
});

it('should edit the flow and show error if exists', async () => {
  const editFlow = () => (
    <MockedProvider mocks={[...mocks, updateFlowQueryWithError]} addTypename={false}>
      <MemoryRouter initialEntries={[`/flow/1/edit`]}>
        <Routes>
          <Route path="flow/:id/edit" element={<Flow />} />
        </Routes>
      </MemoryRouter>
    </MockedProvider>
  );
  const { container, getByText } = render(editFlow());

  expect(getByText('Loading...')).toBeInTheDocument();

  await waitFor(() => {
    expect(getByText('Edit flow')).toBeInTheDocument();
  });

  await waitFor(() => {
    const inputElement = container.querySelector('input[name="name"]') as HTMLInputElement;
    expect(inputElement?.value).toBe('Help');
  });
  fireEvent.click(screen.getByText('Skip Validation'));

  fireEvent.click(screen.getByText('Save'));

  await waitFor(() => {
    expect(setErrorMessage).toHaveBeenCalled();
  });
});

it('should create copy of flow', async () => {
  mockUseLocationValue.state = 'copy';

  const copyFlow = () => (
    <MockedProvider mocks={mocks} addTypename={false}>
      <MemoryRouter initialEntries={[`/flow/1/edit`]}>
        <Routes>
          <Route path="flow/:id/edit" element={<Flow />} />
        </Routes>
      </MemoryRouter>
    </MockedProvider>
  );

  const { container, getByTestId } = render(copyFlow());
  await waitFor(() => {
    const inputElement = container.querySelector('input[name="name"]') as HTMLInputElement;
    expect(inputElement?.value).toBe('Copy of Help');
  });

  fireEvent.change(container.querySelector('input[name="keywords"]') as HTMLInputElement, {
    target: { value: 'help, activity' },
  });
  const button = getByTestId('submitActionButton');
  fireEvent.click(button);
  await waitFor(() => {});
});

it('copies a WhatsApp flow onto the web channel', async () => {
  mockUseLocationValue.state = 'copy';
  vi.mocked(setNotification).mockClear();

  render(
    <MockedProvider mocks={mocks} addTypename={false}>
      <MemoryRouter initialEntries={[`/flow/1/edit`]}>
        <Routes>
          <Route path="flow/:id/edit" element={<Flow />} />
        </Routes>
      </MemoryRouter>
    </MockedProvider>
  );

  await waitFor(() => {
    expect(screen.getByRole('radio', { name: 'Web' })).toBeEnabled();
  });
  expect(
    screen.getByText(
      "A copy can run on the other channel. Anything that channel can't run is listed before the copy is made."
    )
  ).toBeInTheDocument();

  fireEvent.click(screen.getByRole('radio', { name: 'Web' }));
  fireEvent.change(screen.getByTestId('formLayout').querySelector('input[name="keywords"]') as HTMLInputElement, {
    target: { value: 'help, activity' },
  });
  fireEvent.click(screen.getByTestId('submitActionButton'));

  await waitFor(() => {
    expect(setNotification).toHaveBeenCalledWith('Copy of the flow has been created!');
  });
  expect(screen.queryByTestId('channelWarnings')).not.toBeInTheDocument();
});

it('lists the nodes web cannot run before copying onto web', async () => {
  mockUseLocationValue.state = 'copy';
  vi.mocked(setNotification).mockClear();

  const warningMocks = [
    ...mocks.filter((mock: any) => mock.request.query !== flowChannelWarningsQuery().request.query),
    flowChannelWarningsQuery([
      { message: 'Sending a WhatsApp template (HSM)', nodeUuid: '9e93d5eb-c808-408e-8e16-80ad7f31b45e' },
      { message: 'Sending a WhatsApp template (HSM)', nodeUuid: '9e93d5eb-c808-408e-8e16-80ad7f31b45e' },
      { message: 'Sending a WhatsApp group poll', nodeUuid: '9e93d5eb-c808-408e-8e16-80ad7f31b45e' },
      { message: 'Splitting by collection', nodeUuid: null },
    ]),
  ];

  render(
    <MockedProvider mocks={warningMocks} addTypename={false}>
      <MemoryRouter initialEntries={[`/flow/1/edit`]}>
        <Routes>
          <Route path="flow/:id/edit" element={<Flow />} />
        </Routes>
      </MemoryRouter>
    </MockedProvider>
  );

  await waitFor(() => {
    expect(screen.getByRole('radio', { name: 'Web' })).toBeEnabled();
  });

  fireEvent.click(screen.getByRole('radio', { name: 'Web' }));
  fireEvent.change(screen.getByTestId('formLayout').querySelector('input[name="keywords"]') as HTMLInputElement, {
    target: { value: 'help, activity' },
  });
  fireEvent.click(screen.getByTestId('submitActionButton'));

  await waitFor(() => {
    expect(screen.getByTestId('channelWarnings')).toBeInTheDocument();
  });
  expect(screen.getByText("Some nodes aren't supported on web")).toBeInTheDocument();
  expect(screen.getAllByText('Node {{node}}: {{message}}')).toHaveLength(3);

  fireEvent.click(screen.getByText('Go back'));
  await waitFor(() => {
    expect(screen.queryByTestId('channelWarnings')).not.toBeInTheDocument();
  });
  vi.mocked(setNotification).mockClear();

  fireEvent.click(screen.getByTestId('submitActionButton'));
  await waitFor(() => {
    expect(screen.getByText('Create anyway')).toBeInTheDocument();
  });
  vi.mocked(setErrorMessage).mockClear();
  fireEvent.click(screen.getByText('Create anyway'));
  fireEvent.click(screen.getByText('Create anyway'));
  fireEvent.click(screen.getByText('Go back'));

  await waitFor(() => {
    expect(setNotification).toHaveBeenCalledWith('Copy of the flow has been created!');
  });
  expect(setNotification).toHaveBeenCalledTimes(1);
  expect(setErrorMessage).not.toHaveBeenCalled();
});

const renderCopyForm = (copyMocks: any[]) =>
  render(
    <MockedProvider mocks={copyMocks} addTypename={false}>
      <MemoryRouter initialEntries={[`/flow/1/edit`]}>
        <Routes>
          <Route path="flow/:id/edit" element={<Flow />} />
        </Routes>
      </MemoryRouter>
    </MockedProvider>
  );

const withoutChannelCheck = () =>
  mocks.filter((mock: any) => mock.request.query !== flowChannelWarningsQuery().request.query);

const fillKeywordsAndSave = () => {
  fireEvent.change(screen.getByTestId('formLayout').querySelector('input[name="keywords"]') as HTMLInputElement, {
    target: { value: 'help, activity' },
  });
  fireEvent.click(screen.getByTestId('submitActionButton'));
};

it('copies onto WhatsApp without asking, even when web could not run some nodes', async () => {
  mockUseLocationValue.state = 'copy';

  renderCopyForm([
    ...withoutChannelCheck(),
    flowChannelWarningsQuery([
      { message: 'Sending a WhatsApp template (HSM)', nodeUuid: '9e93d5eb-c808-408e-8e16-80ad7f31b45e' },
    ]),
  ]);

  await waitFor(() => {
    expect(screen.getByTestId('submitActionButton')).toBeEnabled();
  });
  vi.mocked(setNotification).mockClear();
  fillKeywordsAndSave();

  await waitFor(() => {
    expect(setNotification).toHaveBeenCalledWith('Copy of the flow has been created!');
  });
  expect(screen.queryByTestId('channelWarnings')).not.toBeInTheDocument();
});

const copyOntoWebAfterFailedCheck = async (failedCheck: any) => {
  mockUseLocationValue.state = 'copy';

  renderCopyForm([...withoutChannelCheck(), failedCheck]);

  await waitFor(() => {
    expect(screen.getByRole('radio', { name: 'Web' })).toBeEnabled();
  });
  await waitFor(() => {
    expect(screen.getByTestId('submitActionButton')).toBeEnabled();
  });
  vi.mocked(setNotification).mockClear();
  fireEvent.click(screen.getByRole('radio', { name: 'Web' }));
  fillKeywordsAndSave();

  await waitFor(() => {
    expect(screen.getByTestId('channelCheckFailed')).toBeInTheDocument();
  });
  expect(screen.getByText("Couldn't check the nodes for web")).toBeInTheDocument();
  expect(setNotification).not.toHaveBeenCalled();

  fireEvent.click(screen.getByText('Create anyway'));
  await waitFor(() => {
    expect(setNotification).toHaveBeenCalledWith('Copy of the flow has been created!');
  });
};

it('says when the node check fails, and still lets the copy be made', async () => {
  await copyOntoWebAfterFailedCheck({
    request: flowChannelWarningsQuery().request,
    error: new Error('flowChannelWarnings failed'),
  });
});

it('treats errors returned by the node check as a failed check', async () => {
  await copyOntoWebAfterFailedCheck({
    request: flowChannelWarningsQuery().request,
    result: {
      data: {
        flowChannelWarnings: {
          warnings: null,
          errors: [{ key: 'Flow', message: "Could not check this flow's nodes" }],
        },
      },
    },
  });
});

it('holds Save while the node check is running', async () => {
  mockUseLocationValue.state = 'copy';

  renderCopyForm([...withoutChannelCheck(), { ...flowChannelWarningsQuery(), delay: Infinity }]);

  await waitFor(() => {
    const inputElement = screen.getByTestId('formLayout').querySelector('input[name="name"]') as HTMLInputElement;
    expect(inputElement?.value).toBe('Copy of Help');
  });
  expect(screen.getByTestId('submitActionButton')).toBeDisabled();

  vi.mocked(setNotification).mockClear();
  fireEvent.change(screen.getByTestId('formLayout').querySelector('input[name="keywords"]') as HTMLInputElement, {
    target: { value: 'help, activity' },
  });
  fireEvent.click(screen.getByTestId('additionalActionButton'));
  await new Promise((resolve) => setTimeout(resolve, 200));
  expect(setNotification).not.toHaveBeenCalled();
});

it('leaves the channel out of a copy when the org has no web channel', async () => {
  mockUseLocationValue.state = 'copy';
  localStorage.setItem('organizationServices', JSON.stringify({ webChannelEnabled: false }));

  renderCopyForm([
    ...withoutChannelCheck().filter((mock: any) => mock.request.query !== copyFlowQuery({}).request.query),
    copyFlowQuery({
      isActive: true,
      isPinned: false,
      isBackground: false,
      name: 'Copy of Help',
      keywords: ['help', 'activity'],
      description: 'Copy of Help',
      ignoreKeywords: false,
      skipValidation: false,
      addRoleIds: [],
      deleteRoleIds: [],
      tag_id: '1',
    }),
  ]);

  await waitFor(() => {
    const inputElement = screen.getByTestId('formLayout').querySelector('input[name="name"]') as HTMLInputElement;
    expect(inputElement?.value).toBe('Copy of Help');
  });
  expect(screen.queryByRole('radio', { name: 'Web' })).not.toBeInTheDocument();
  vi.mocked(setNotification).mockClear();
  fillKeywordsAndSave();

  await waitFor(() => {
    expect(setNotification).toHaveBeenCalledWith('Copy of the flow has been created!');
  });
});

it('keeps an existing flow on its channel', async () => {
  mockUseLocationValue.state = null;

  render(
    <MockedProvider mocks={mocks} addTypename={false}>
      <MemoryRouter initialEntries={[`/flow/1/edit`]}>
        <Routes>
          <Route path="flow/:id/edit" element={<Flow />} />
        </Routes>
      </MemoryRouter>
    </MockedProvider>
  );

  await waitFor(() => {
    expect(screen.getByRole('radio', { name: 'Web' })).toBeDisabled();
  });
  expect(screen.getByText('A flow stays on the channel it was created for.')).toBeInTheDocument();
});

it('buttons should be disabled in template state', async () => {
  mockUseLocationValue.state = 'template';

  render(
    <MockedProvider mocks={mocks} addTypename={false}>
      <MemoryRouter initialEntries={[`/flow/1/edit`]}>
        <Routes>
          <Route path="flow/:id/edit" element={<Flow />} />
        </Routes>
      </MemoryRouter>
    </MockedProvider>
  );

  await waitFor(() => {
    expect(screen.getByText('Template Flow')).toBeInTheDocument();
  });

  await waitFor(() => {
    expect(screen.getByTestId('submitActionButton')).toBeDisabled();
    expect(screen.getByTestId('remove-icon')).toBeDisabled();
  });

  fireEvent.click(screen.getByText('View'));

  await waitFor(() => {
    expect(mockedUsedNavigate).toHaveBeenCalled();
  });
});

it('should create copy of a template flow', async () => {
  mockUseLocationValue.state = 'copyTemplate';

  const copyFlow = () => (
    <MockedProvider mocks={mocks} addTypename={false}>
      <MemoryRouter initialEntries={[`/flow/1/edit`]}>
        <Routes>
          <Route path="flow/:id/edit" element={<Flow />} />
        </Routes>
      </MemoryRouter>
    </MockedProvider>
  );

  const { container, getByTestId } = render(copyFlow());
  await waitFor(() => {
    expect(screen.getAllByText('Copy of Help')[0]).toBeInTheDocument();
  });

  const button = getByTestId('submitActionButton');
  fireEvent.click(button);

  const inputs = screen.getAllByRole('textbox');
  fireEvent.change(inputs[0], { target: { value: 'Help flow' } });
  fireEvent.change(inputs[1], { target: { value: 'help' } });

  await waitFor(() => {});
});

it('should show validate the form and show errors', async () => {
  mockUseLocationValue.state = null;
  render(flow());

  await waitFor(() => {
    expect(screen.getByText('Create a new flow')).toBeInTheDocument();
  });

  fireEvent.click(screen.getByText('Save'));

  await waitFor(() => {
    expect(screen.getByText('Name is required.')).toBeInTheDocument();
  });

  fireEvent.change(screen.getAllByRole('textbox')[0], { target: { value: 'New Flow' } });
  fireEvent.click(screen.getByText('Save'));

  await waitFor(() => {
    expect(screen.getByTestId('loadingBtn')).toBeInTheDocument();
  });
});
