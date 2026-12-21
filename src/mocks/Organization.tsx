import {
  CREATE_CREDENTIAL,
  DELETE_ORGANIZATION,
  UPDATE_CREDENTIAL,
  UPDATE_ORGANIZATION_STATUS,
} from 'graphql/mutations/Organization';
import {
  GET_ORGANIZATION,
  USER_LANGUAGES,
  GET_PROVIDERS,
  GET_CREDENTIAL,
  BSPBALANCE,
  FILTER_ORGANIZATIONS,
  GET_ORGANIZATION_COUNT,
  GET_ORGANIZATION_PROVIDER,
  GET_ORGANIZATION_SHORTCODE,
  GET_QUALITY_RATING,
  GET_ORGANIZATION_PHONE,
  GET_ORGANIZATION_SERVICES,
  GET_ORGANIZATION_STATUS,
} from 'graphql/queries/Organization';
import { BSP_BALANCE_SUBSCRIPTION } from 'graphql/subscriptions/PeriodicInfo';

export const getOrganizationQuery = [
  {
    request: {
      query: GET_ORGANIZATION,
    },
    result: {
      data: {
        organization: {
          organization: {
            defaultLanguage: { id: 1, label: 'English (United States)' },
            activeLanguages: [
              {
                id: 1,
                label: 'English (United States)',
              },
            ],
            id: 1,
            newcontactFlowId: '5',
            optinFlowId: '2',
            outOfOffice: {
              enabled: true,
              defaultFlowId: 1,
              enabledDays: [
                { enabled: true, id: 1 },
                { enabled: true, id: 2 },
                { enabled: true, id: 3 },
                { enabled: true, id: 4 },
                { enabled: true, id: 5 },
                { enabled: false, id: 6 },
                { enabled: false, id: 7 },
              ],
              endTime: '12:30:27',
              flowId: 2,
              startTime: '12:31:27',
            },
            regxFlow: {
              __typename: 'RegxFlow',
              flowId: '1',
              regx: 'unique_regex',
              regxOpt: null,
            },
            setting: {
              lowBalanceThreshold: '10',
              criticalBalanceThreshold: '5',
              sendWarningMail: false,
              allowBotNumberUpdate: true,
            },
            name: 'Glific',
            signaturePhrase: 'Sample text',
            contact: {
              phone: 911111111111,
            },
            status: 'ACTIVE',
          },
        },
      },
    },
  },
  {
    request: {
      query: GET_ORGANIZATION,
      variables: {},
    },
    result: {
      data: {
        organization: {
          organization: {
            defaultLanguage: { id: 1, label: 'English (United States)' },
            activeLanguages: [
              {
                id: 1,
                label: 'English (United States)',
              },
            ],
            id: 1,
            newcontactFlowId: '5',
            outOfOffice: {
              enabled: true,
              defaultFlowId: 1,
              enabledDays: [
                { enabled: true, id: 1 },
                { enabled: true, id: 2 },
                { enabled: true, id: 3 },
                { enabled: true, id: 4 },
                { enabled: true, id: 5 },
                { enabled: false, id: 6 },
                { enabled: false, id: 7 },
              ],
              endTime: '12:30:27',
              flowId: 2,
              startTime: '12:31:27',
            },
            regxFlow: {
              __typename: 'RegxFlow',
              flowId: '1',
              regx: 'unique_regex',
              regxOpt: null,
            },
            setting: {
              lowBalanceThreshold: '10',
              criticalBalanceThreshold: '5',
              sendWarningMail: false,
              allowBotNumberUpdate: true,
            },
            name: 'Glific',
            signaturePhrase: 'Sample text',
            contact: {
              phone: 911111111111,
            },
            status: 'ACTIVE',
          },
        },
      },
    },
  },
  {
    request: {
      query: GET_ORGANIZATION,
      variables: { id: 1 },
    },
    result: {
      data: {
        organization: {
          organization: {
            activeLanguages: [
              { id: '1', label: 'English' },
              { id: '2', label: 'Hindi' },
            ],
            contact: { phone: '917834811114' },
            defaultLanguage: { id: '1', label: 'English' },
            id: '1',
            name: 'Glific',
            newcontactFlowId: '5',
            optinFlowId: '1',
            outOfOffice: {
              defaultFlowId: '7',
              enabled: true,
              enabledDays: [
                { enabled: true, id: 1 },
                { enabled: true, id: 2 },
                { enabled: true, id: 3 },
                { enabled: true, id: 4 },
                { enabled: true, id: 5 },
                { enabled: true, id: 6 },
                { enabled: true, id: 7 },
              ],
              endTime: '20:00:00',
              flowId: '1',
              startTime: '09:00:00',
            },
            setting: {
              lowBalanceThreshold: '10',
              criticalBalanceThreshold: '5',
              sendWarningMail: false,
              allowBotNumberUpdate: true,
            },
            regxFlow: {
              __typename: 'RegxFlow',
              flowId: '1',
              regx: 'unique_regex',
              regxOpt: null,
            },
            signaturePhrase: 'Please change me, NOW!',
            status: 'ACTIVE',
          },
        },
      },
    },
  },
];
export const getOrganizationSettings = {
  request: {
    query: GET_ORGANIZATION,
    variables: { id: '1' },
  },
  result: {
    data: {
      organization: {
        organization: {
          defaultLanguage: { id: 1, label: 'English (United States)' },
          activeLanguages: [
            {
              id: 1,
              label: 'English (United States)',
            },
          ],
          id: '1',
          newcontactFlowId: '5',
          outOfOffice: {
            enabled: true,
            defaultFlowId: 1,
            enabledDays: [
              { enabled: true, id: 1 },
              { enabled: true, id: 2 },
              { enabled: true, id: 3 },
              { enabled: true, id: 4 },
              { enabled: true, id: 5 },
              { enabled: false, id: 6 },
              { enabled: false, id: 7 },
            ],
            endTime: '12:30:27',
            flowId: 2,
            startTime: '12:31:27',
          },
          setting: {
            lowBalanceThreshold: '10',
            criticalBalanceThreshold: '5',
            sendWarningMail: false,
            allowBotNumberUpdate: false,
          },
          regxFlow: {
            __typename: 'RegxFlow',
            flowId: '1',
            regx: 'unique_regex',
            regxOpt: null,
          },
          name: 'Glific',
          signaturePhrase: 'Sample text',
          contact: {
            phone: 911111111111,
          },
          status: 'ACTIVE',
        },
      },
    },
  },
};
export const getOrganizationServicesQuery = {
  request: {
    query: GET_ORGANIZATION_SERVICES,
  },
  result: {
    data: {
      organizationServices: {
        dialogflow: true,
        googleCloudStorage: true,
        flowUuidDisplay: true,
        rolesAndPermission: true,
        contactProfileEnabled: true,
        ticketingEnabled: true,
        autoTranslationEnabled: true,
        whatsappGroupEnabled: true,
        promptGeneratorEnabled: false,
        templateV2Enabled: true,
        templateLibraryEnabled: true,
      },
    },
  },
};
export const getProvidersQuery = [
  {
    request: {
      query: GET_PROVIDERS,
    },
    result: {
      data: {
        providers: [
          {
            group: 'bsp',
            id: '1',
            isRequired: true,
            keys: '{"worker":{"view_only":true,"type":"string","label":"Outbound Message Worker","default":"Glific.Providers.Gupshup.Worker"},"url":{"view_only":true,"type":"string","label":"BSP Home Page","default":"https://gupshup.io/"},"handler":{"view_only":true,"type":"string","label":"Inbound Message Handler","default":"Glific.Providers.Gupshup.Message"},"api_end_point":{"view_only":false,"type":"string","label":"API End Point","default":"https://api.gupshup.io/sm/api/v1"}}',
            name: 'Gupshup',
            secrets:
              '{"app_name":{"view_only":false,"type":"string","label":"App Name","default":"Glific"},"api_key":{"view_only":false,"type":"string","label":"API Key","default":"Glific"}}',
            shortcode: 'gupshup',
            description: 'sample description',
          },
          {
            group: 'bsp',
            id: '2',
            isRequired: true,
            keys: '{"worker":{"view_only":true,"type":"string","label":"Outbound Message Worker","default":"Glific.Providers.Glifproxy.Worker"},"url":{"view_only":true,"type":"string","label":"BSP Home Page","default":"https://glific.io/"},"handler":{"view_only":true,"type":"string","label":"Inbound Message Handler","default":"Glific.Providers.Gupshup.Message"},"api_end_point":{"view_only":false,"type":"string","label":"API End Point","default":"https://glific.test:4000/"}}',
            name: 'Glifproxy',
            secrets: '{}',
            shortcode: 'glifproxy',
            description: 'sample description',
          },
        ],
      },
    },
  },
  {
    request: {
      query: GET_PROVIDERS,
      variables: { filter: { shortcode: null } },
    },
    result: {
      data: {
        providers: [
          {
            group: 'bsp',
            id: '1',
            isRequired: true,
            keys: '{"worker":{"view_only":true,"type":"string","label":"Outbound Message Worker","default":"Glific.Providers.Gupshup.Worker"},"url":{"view_only":true,"type":"string","label":"BSP Home Page","default":"https://gupshup.io/"},"handler":{"view_only":true,"type":"string","label":"Inbound Message Handler","default":"Glific.Providers.Gupshup.Message"},"api_end_point":{"view_only":false,"type":"string","label":"API End Point","default":"https://api.gupshup.io/sm/api/v1"}}',
            name: 'Gupshup',
            secrets:
              '{"app_name":{"view_only":false,"type":"string","label":"App Name","default":"Glific"},"api_key":{"view_only":false,"type":"string","label":"API Key","default":"Glific"}}',
            shortcode: 'gupshup',
            description: 'sample description',
          },
          {
            group: 'bsp',
            id: '2',
            isRequired: true,
            keys: '{"worker":{"view_only":true,"type":"string","label":"Outbound Message Worker","default":"Glific.Providers.Glifproxy.Worker"},"url":{"view_only":true,"type":"string","label":"BSP Home Page","default":"https://glific.io/"},"handler":{"view_only":true,"type":"string","label":"Inbound Message Handler","default":"Glific.Providers.Gupshup.Message"},"api_end_point":{"view_only":false,"type":"string","label":"API End Point","default":"https://glific.test:4000/"}}',
            name: 'Glifproxy',
            secrets: '{}',
            shortcode: 'glifproxy',
            description: 'sample description',
          },
        ],
      },
    },
  },
  {
    request: {
      query: GET_PROVIDERS,
      variables: { filter: { shortcode: 'gupshup' } },
    },
    result: {
      data: {
        providers: [
          {
            group: 'bsp',
            id: '1',
            isRequired: true,
            keys: '{"worker":{"view_only":true,"type":"string","label":"Outbound Message Worker","default":"Glific.Providers.Gupshup.Worker"},"url":{"view_only":true,"type":"string","label":"BSP Home Page","default":"https://gupshup.io/"},"handler":{"view_only":true,"type":"string","label":"Inbound Message Handler","default":"Glific.Providers.Gupshup.Message"},"api_end_point":{"view_only":false,"type":"string","label":"API End Point","default":"https://api.gupshup.io/sm/api/v1"}}',
            name: 'Gupshup',
            secrets:
              '{"app_name":{"view_only":false,"type":"string","label":"App Name","default":"Glific"},"api_key":{"view_only":false,"type":"string","label":"API Key","default":"Glific"}}',
            shortcode: 'gupshup',
            description: 'sample description',
          },
        ],
      },
    },
  },
  {
    request: {
      query: GET_PROVIDERS,
      variables: { filter: { shortcode: 'organization' } },
    },
    result: {
      data: {
        providers: [{}],
      },
    },
  },
  {
    request: {
      query: UPDATE_CREDENTIAL,
      variables: {
        id: '1',
        input: {
          shortcode: null,
          isActive: true,
          keys: '{"worker":"Glific.Providers.Gupshup.Worker","url":"https://gupshup.io/","handler":"Glific.Providers.Gupshup.Message","api_end_point":"https://api.gupshup.io/sm/api/v1"}',
          secrets: '{}',
        },
      },
    },
    result: {
      data: {
        updateCredential: {
          credential: {
            id: '1',
            keys: '{"worker":{"view_only":true,"type":"string","label":"Outbound Message Worker","default":"Glific.Providers.Gupshup.Worker"},"url":{"view_only":true,"type":"string","label":"BSP Home Page","default":"https://gupshup.io/"},"handler":{"view_only":true,"type":"string","label":"Inbound Message Handler","default":"Glific.Providers.Gupshup.Message"},"api_end_point":{"view_only":false,"type":"string","label":"API End Point","default":"https://api.gupshup.io/sm/api/v1"}}',
            provider: { shortcode: 'gupshup' },
            secrets: '{"app_name":"Please enter your App Name here","api_key":"Please enter your key here"}',
          },
          errors: null,
        },
      },
    },
  },
];

export const getCredential = [
  {
    request: {
      query: GET_CREDENTIAL,
    },
    result: {
      data: {
        credential: {
          credential: {
            id: '1',
            keys: '{"worker":"Glific.Providers.Gupshup.Worker","url":"https://gupshup.io/","handler":"Glific.Providers.Gupshup.Message","api_end_point":"https://api.gupshup.io/sm/api/v1"}',
            provider: {
              shortcode: 'gupshup',
            },
            secrets: '{"app_name":"Please enter your App Name here","api_key":"Please enter your key here"}',
            isActive: true,
          },
        },
      },
    },
  },
  {
    request: {
      query: GET_CREDENTIAL,
      variables: { shortcode: null },
    },
    result: {
      data: {
        credential: {
          credential: {
            id: '1',
            keys: '{"worker":"Glific.Providers.Gupshup.Worker","url":"https://gupshup.io/","handler":"Glific.Providers.Gupshup.Message","api_end_point":"https://api.gupshup.io/sm/api/v1"}',
            provider: {
              shortcode: 'gupshup',
            },
            secrets: '{"app_name":"Please enter your App Name here","api_key":"Please enter your key here"}',
            isActive: true,
          },
        },
      },
    },
  },
  {
    request: {
      query: GET_CREDENTIAL,
      variables: { shortcode: 'gupshup' },
    },
    result: {
      data: {
        credential: {
          credential: {
            id: '1',
            keys: '{"worker":"Glific.Providers.Gupshup.Worker","url":"https://gupshup.io/","handler":"Glific.Providers.Gupshup.Message","api_end_point":"https://api.gupshup.io/sm/api/v1"}',
            provider: {
              shortcode: 'gupshup',
            },
            secrets: '{"app_name":"Please enter your App Name here","api_key":"Please enter your key here"}',
            isActive: true,
          },
        },
      },
    },
  },
  {
    request: {
      query: GET_CREDENTIAL,
      variables: { shortcode: 'gupshup' },
    },
    result: {
      data: {
        credential: {
          credential: {
            id: '1',
            keys: '{"worker":"Glific.Providers.Gupshup.Worker","url":"https://gupshup.io/","handler":"Glific.Providers.Gupshup.Message","api_end_point":"https://api.gupshup.io/sm/api/v1"}',
            provider: {
              shortcode: 'gupshup',
            },
            secrets: '{"app_name":"Please enter your App Name here","api_key":"Please enter your key here"}',
            isActive: true,
          },
        },
      },
    },
  },
  {
    request: {
      query: GET_CREDENTIAL,
      variables: { filter: { shortcode: 'organization' } },
    },
    result: {
      data: {
        credential: {},
      },
    },
  },
];

export const getOrganizationLanguagesQuery = {
  request: {
    query: USER_LANGUAGES,
  },
  result: {
    data: {
      currentUser: {
        user: {
          organization: {
            activeLanguages: [
              {
                id: '1',
                label: 'English',
                localized: true,
                locale: 'en',
              },
              {
                id: '2',
                label: 'Hindi',
                localized: true,
                locale: 'hi',
              },
            ],
            defaultLanguage: {
              id: '1',
              label: 'English',
            },
          },
        },
      },
    },
  },
};

export const getOrganizationLanguagesQueryWithoutMatch = {
  request: {
    query: USER_LANGUAGES,
  },
  result: {
    data: {
      currentUser: {
        user: {
          organization: {
            activeLanguages: [{ id: '9', label: 'French', localized: true, locale: 'fr' }],
            defaultLanguage: { id: '9', label: 'French' },
          },
        },
      },
    },
  },
};

export const getOrganizationLanguagesQueryByOrder = {
  request: {
    query: USER_LANGUAGES,
    variables: { opts: { order: 'ASC' } },
  },
  result: {
    data: {
      currentUser: {
        user: {
          organization: {
            activeLanguages: [
              {
                id: '1',
                label: 'English',
                localized: true,
                locale: 'en',
              },
              {
                id: '2',
                label: 'Marathi',
                localized: true,
                locale: 'mr',
              },
            ],
            defaultLanguage: {
              id: '1',
              label: 'English',
            },
          },
        },
      },
    },
  },
};

export const getOrganizationLanguagesWithoutOrder = {
  request: {
    query: USER_LANGUAGES,
    variables: {},
  },
  result: {
    data: {
      currentUser: {
        user: {
          organization: {
            activeLanguages: [
              {
                id: '1',
                label: 'English',
                localized: true,
                locale: 'en',
              },
              {
                id: '2',
                label: 'Marathi',
                localized: true,
                locale: 'mr',
              },
            ],
            defaultLanguage: {
              id: '1',
              label: 'English',
            },
          },
        },
      },
    },
  },
};

export const walletBalanceSubscription = [
  {
    request: {
      query: BSP_BALANCE_SUBSCRIPTION,
      variables: { organizationId: null },
    },
    result: {
      data: {
        bspBalance: '{"balance":0.787}',
      },
    },
  },
  {
    request: {
      query: BSP_BALANCE_SUBSCRIPTION,
      variables: { organizationId: '1' },
    },
    result: {
      data: {
        bspBalance: '{"balance":0.787}',
      },
    },
  },
];

export const walletBalanceHighSubscription = [
  {
    request: {
      query: BSP_BALANCE_SUBSCRIPTION,
      variables: { organizationId: null },
    },
    result: {
      data: {
        bspBalance: '{"balance":10.379}',
      },
    },
  },
  {
    request: {
      query: BSP_BALANCE_SUBSCRIPTION,
      variables: { organizationId: '1' },
    },
    result: {
      data: {
        bspBalance: '{"balance":10.379}',
      },
    },
  },
];

export const walletBalanceQuery = [
  {
    request: {
      query: BSPBALANCE,
      variables: { organizationId: '1' },
    },
    result: {
      data: {
        bspbalance: '{"balance":0.628}',
      },
    },
  },
  {
    request: {
      query: BSPBALANCE,
      variables: { organizationId: null },
    },
    result: {
      data: {
        bspbalance: '{"balance":0.628}',
      },
    },
  },
];

export const walletBalanceHighQuery = [
  {
    request: {
      query: BSPBALANCE,
      variables: { organizationId: '1' },
    },
    result: {
      data: {
        bspbalance: '{"balance":10.379}',
      },
    },
  },
  {
    request: {
      query: BSPBALANCE,
      variables: { organizationId: null },
    },
    result: {
      data: {
        bspbalance: '{"balance":10.379}',
      },
    },
  },
];

export const errorBalanceQuery = [
  {
    request: {
      query: BSPBALANCE,
      variables: { organizationId: null },
    },
    result: {
      data: { bspbalance: null },
    },
    errors: [
      {
        message: 'Error while fetching the BSP balance',
        path: ['bspbalance'],
        locations: [
          {
            line: 2,
            column: 3,
          },
        ],
      },
    ],
  },
];

export const walletBalanceNull = [
  {
    request: {
      query: BSPBALANCE,
      variables: { organizationId: '1' },
    },
    result: {
      data: {
        bspbalance: '{"balance":null}',
      },
    },
  },
  {
    request: {
      query: BSPBALANCE,
      variables: { organizationId: null },
    },
    result: {
      data: {
        bspbalance: '{"balance":null}',
      },
    },
  },
  {
    request: {
      query: BSP_BALANCE_SUBSCRIPTION,
      variables: { organizationId: null },
    },
    result: {
      data: {
        bspBalance: '{"balance":null}',
      },
    },
  },
];

export const getAllOrganizations = [
  {
    request: {
      query: GET_ORGANIZATION_COUNT,
      variables: { filter: {} },
    },
    result: {
      data: {
        countOrganizations: 2,
      },
    },
  },
  {
    request: {
      query: FILTER_ORGANIZATIONS,
      variables: {
        filter: {},
        opts: {
          limit: 50,
          offset: 0,
          order: 'ASC',
          orderWith: 'name',
        },
      },
    },
    result: {
      data: {
        organizations: [
          {
            id: '2',
            insertedAt: '2021-04-28T05:19:51Z',
            status: 'READY_TO_DELETE',
            name: 'Foogle',
            __typename: 'Organization',
          },
          {
            id: '1',
            insertedAt: '2021-04-28T05:06:30Z',
            status: 'ACTIVE',
            name: 'Glific',
          },
          {
            id: '3',
            insertedAt: '2021-04-28T05:06:30Z',
            status: 'APPROVED',
            name: 'Test',
          },
        ],
      },
    },
  },
];

export const setOrganizationReadyToDelete = {
  request: {
    query: UPDATE_ORGANIZATION_STATUS,
    variables: { updateOrganizationId: '2', status: 'READY_TO_DELETE' },
  },
  result: {
    data: {
      updateOrganizationStatus: {
        organization: {
          id: '2',
          name: 'Foogle',
          status: 'READY_TO_DELETE',
          insertedAt: '2021-04-28T05:19:51Z',
        },
        errors: null,
      },
    },
  },
};

export const updateOrganizationStatusToSuspended = {
  request: {
    query: UPDATE_ORGANIZATION_STATUS,
    variables: { updateOrganizationId: '1', status: 'SUSPENDED' },
  },
  result: {
    data: {
      updateOrganizationStatus: {
        organization: {
          id: '1',
          name: 'Glific',
          status: 'SUSPENDED',
          insertedAt: '2021-04-28T05:06:30Z',
        },
        errors: null,
      },
    },
  },
};

export const updateOrganizationStatusToSuspendedPayloadError = {
  request: {
    query: UPDATE_ORGANIZATION_STATUS,
    variables: { updateOrganizationId: '1', status: 'SUSPENDED' },
  },
  result: {
    data: {
      updateOrganizationStatus: {
        organization: null,
        errors: [{ message: 'Unable to update organization status' }],
      },
    },
  },
};

export const updateOrganizationStatusToSuspendedNetworkError = {
  request: {
    query: UPDATE_ORGANIZATION_STATUS,
    variables: { updateOrganizationId: '1', status: 'SUSPENDED' },
  },
  error: new Error('An error occurred'),
};

export const deleteOrganization = {
  request: {
    query: DELETE_ORGANIZATION,
    variables: { id: '2' },
  },
  result: {
    data: {
      deleteOrganization: {
        errors: null,
      },
    },
  },
};

export const deleteOrganizationError = {
  request: {
    query: DELETE_ORGANIZATION,
    variables: { id: '2' },
  },
  error: new Error('Unable to delete organization'),
};

// Status transition resolves but returns a payload-level error.
export const setOrganizationReadyToDeletePayloadError = {
  request: {
    query: UPDATE_ORGANIZATION_STATUS,
    variables: { updateOrganizationId: '2', status: 'READY_TO_DELETE' },
  },
  result: {
    data: {
      updateOrganizationStatus: {
        organization: null,
        errors: [{ key: 'status', message: 'Unable to update organization status' }],
      },
    },
  },
};

// Deletion resolves but returns a payload-level error.
export const deleteOrganizationPayloadError = {
  request: {
    query: DELETE_ORGANIZATION,
    variables: { id: '2' },
  },
  result: {
    data: {
      deleteOrganization: {
        errors: [{ key: 'id', message: 'Organization is not in deletable status' }],
      },
    },
  },
};

export const getOrganizationBSP = {
  request: {
    query: GET_ORGANIZATION_PROVIDER,
  },
  result: {
    data: {
      organization: {
        organization: {
          bsp: { shortcode: 'gupshup_enterprise' },
        },
      },
    },
  },
};

export const getQualityRating = {
  request: {
    query: GET_QUALITY_RATING,
  },
  result: {
    data: {
      qualityRating: {
        currentLimit: 'TIER_1K',
      },
    },
  },
};

export const getOrganizationPhone = {
  request: {
    query: GET_ORGANIZATION_PHONE,
  },
  result: {
    data: {
      organization: {
        organization: {
          contact: { phone: '91987654321' },
        },
      },
    },
  },
};

export const OrganizationStateMock = {
  request: {
    query: GET_ORGANIZATION_STATUS,
    variables: {},
  },
  result: {
    data: {
      organization: {
        organization: {
          isSuspended: false,
        },
      },
    },
  },
};

export const trialOrganizationStatusQuery = [
  {
    request: {
      query: GET_ORGANIZATION_STATUS,
    },
    result: {
      data: {
        organization: {
          organization: {
            isTrialOrg: true,
            trialExpirationDate: '2025-02-15',
            isSuspended: false,
          },
        },
      },
    },
  },
];

export const nonTrialOrganizationStatusQuery = [
  {
    request: {
      query: GET_ORGANIZATION_STATUS,
    },
    result: {
      data: {
        organization: {
          organization: {
            isTrialOrg: false,
            trialExpirationDate: null,
            isSuspended: false,
          },
        },
      },
    },
  },
];

export const getOrganizationStatus = (status: string) => ({
  request: {
    query: GET_ORGANIZATION,
  },
  result: {
    data: {
      organization: {
        organization: {
          defaultLanguage: { id: 1, label: 'English (United States)' },
          activeLanguages: [
            {
              id: 1,
              label: 'English (United States)',
            },
          ],
          id: 1,
          newcontactFlowId: '5',
          optinFlowId: '2',
          outOfOffice: {
            enabled: true,
            defaultFlowId: 1,
            enabledDays: [
              { enabled: true, id: 1 },
              { enabled: true, id: 2 },
              { enabled: true, id: 3 },
              { enabled: true, id: 4 },
              { enabled: true, id: 5 },
              { enabled: false, id: 6 },
              { enabled: false, id: 7 },
            ],
            endTime: '12:30:27',
            flowId: 2,
            startTime: '12:31:27',
          },
          regxFlow: {
            __typename: 'RegxFlow',
            flowId: '1',
            regx: 'unique_regex',
            regxOpt: null,
          },
          setting: {
            lowBalanceThreshold: '10',
            criticalBalanceThreshold: '5',
            sendWarningMail: false,
            allowBotNumberUpdate: false,
          },
          name: 'Glific',
          signaturePhrase: 'Sample text',
          contact: {
            phone: 911111111111,
          },
          status,
        },
      },
    },
  },
});

const getCredentials = {
  request: {
    query: GET_CREDENTIAL,
    variables: { shortcode: 'maytapi' },
  },
  result: {
    data: {
      credential: {
        __typename: 'CredentialResult',
        credential: null,
      },
    },
  },
};

export const createMaytapiCredentialsMock = (error: boolean = false) => ({
  request: {
    query: CREATE_CREDENTIAL,
    variables: {
      input: {
        shortcode: 'maytapi',
        isActive: true,
        keys: '{}',
        secrets: '{"token":"token","product_id":"product_id"}',
      },
    },
  },
  result: {
    data: {
      createCredential: {
        credential: error
          ? null
          : {
              id: '3',
              keys: '{}',
              secrets: '{"token":"token","product_id":"product_id"}',
            },
        errors: error ? [new Error('Something went wrong')] : null,
      },
    },
  },
});

export const getSavedCredentials = {
  request: {
    query: GET_CREDENTIAL,
    variables: { shortcode: 'maytapi' },
  },
  result: {
    data: {
      credential: {
        credential: {
          id: '3',
          isActive: true,
          keys: '{}',
          provider: {
            shortcode: 'maytapi',
          },
          secrets: '{"token":"token","product_id":"product_id"}',
        },
      },
    },
  },
};

export const getMaytapiProvider = {
  request: {
    query: GET_PROVIDERS,
    variables: { filter: { shortcode: 'maytapi' } },
  },
  result: {
    data: {
      providers: [
        {
          description: 'Third party application to send message to WhatsApp group',
          group: null,
          id: '12',
          isRequired: false,
          keys: '{}',
          name: 'Maytapi',
          secrets:
            '{"token":{"view_only":false,"type":"string","label":"Token","is_required":true,"default":null},"product_id":{"view_only":false,"type":"string","label":"Product ID","default":null}}',
          shortcode: 'maytapi',
        },
      ],
    },
  },
};

// Deliberately declared out of order, so the `position` sort is what puts them right.
const SELECT_PROVIDER_KEYS = JSON.stringify({
  theme: {
    view_only: false,
    type: 'select',
    label: 'Theme',
    default: 'zinc',
    position: 3,
    options: [
      { id: 'violet', label: 'Violet', swatch: '#7f22fe' },
      { id: 'blue', label: 'Blue', swatch: '#155dfc' },
      { id: 'green', label: 'Green', swatch: '#008236' },
      { id: 'teal', label: 'Teal', swatch: '#00786f' },
      { id: 'rose', label: 'Rose', swatch: '#ec003f' },
      { id: 'orange', label: 'Orange', swatch: '#ff6900' },
      { id: 'amber', label: 'Amber', swatch: '#ffb900' },
      { id: 'zinc', label: 'Zinc', swatch: '#18181b' },
    ],
  },
  logo_url: {
    view_only: false,
    type: 'upload',
    label: 'Logo',
    default: null,
    position: 2,
    max_size_kb: 200,
    upload_folder: 'org_logo',
    accept: 'image/png,image/jpeg,image/webp,image/svg+xml',
    helper_text: 'PNG, JPEG, WEBP or SVG up to 200KB. Landscape works best.',
  },
  display_name: { view_only: false, type: 'string', label: 'Display Name', default: null, position: 1 },
});

const getSelectProviderCredential = {
  request: {
    query: GET_CREDENTIAL,
    variables: { shortcode: 'demo_select' },
  },
  result: {
    data: {
      credential: {
        __typename: 'CredentialResult',
        credential: null,
      },
    },
  },
};

const getSelectProviderProvider = {
  request: {
    query: GET_PROVIDERS,
    variables: { filter: { shortcode: 'demo_select' } },
  },
  result: {
    data: {
      providers: [
        {
          description: 'A provider whose keys exercise the select and upload controls',
          group: null,
          id: '14',
          isRequired: false,
          keys: SELECT_PROVIDER_KEYS,
          name: 'Demo Select',
          secrets: '{}',
          shortcode: 'demo_select',
        },
      ],
    },
  },
};

// A provider whose keys declare `type: "select"`, to prove the credential form renders a
// dropdown generically rather than needing a page of its own.
export const getSelectProviderMock = [
  getSelectProviderCredential,
  getSelectProviderCredential,
  getSelectProviderProvider,
];

export const updateMaytapiCredentials = (error: boolean = false) => ({
  request: {
    query: UPDATE_CREDENTIAL,
    variables: {
      id: '3',
      input: {
        shortcode: 'maytapi',
        isActive: true,
        keys: '{}',
        secrets: '{"token":"token2","product_id":"product_id2"}',
      },
    },
  },
  result: {
    data: {
      updateCredential: {
        credential: error
          ? null
          : {
              id: '3',
              provider: {
                shortcode: 'maytapi',
              },
              keys: '{}',
              secrets: '{"token":"token2","product_id":"product_id2"}',
            },
        errors: error ? [new Error('Something went wrong')] : null,
      },
    },
  },
});

export const getOrganizationSettingsAllowBot = [
  {
    request: {
      query: GET_ORGANIZATION,
    },
    result: {
      data: {
        organization: {
          organization: {
            defaultLanguage: { id: 1, label: 'English (United States)' },
            activeLanguages: [
              {
                id: 1,
                label: 'English (United States)',
              },
            ],
            id: 1,
            newcontactFlowId: '5',
            optinFlowId: '2',
            outOfOffice: {
              enabled: true,
              defaultFlowId: 1,
              enabledDays: [
                { enabled: true, id: 1 },
                { enabled: true, id: 2 },
                { enabled: true, id: 3 },
                { enabled: true, id: 4 },
                { enabled: true, id: 5 },
                { enabled: false, id: 6 },
                { enabled: false, id: 7 },
              ],
              endTime: '12:30:27',
              flowId: 2,
              startTime: '12:31:27',
            },
            regxFlow: {
              __typename: 'RegxFlow',
              flowId: '1',
              regx: 'unique_regex',
              regxOpt: null,
            },
            setting: {
              lowBalanceThreshold: '10',
              criticalBalanceThreshold: '5',
              sendWarningMail: false,
              allowBotNumberUpdate: false,
            },
            name: 'Glific',
            signaturePhrase: 'Sample text',
            contact: {
              phone: 911111111111,
            },
            status: 'ACTIVE',
          },
        },
      },
    },
  },
  {
    request: {
      query: GET_ORGANIZATION,
      variables: { id: 1 },
    },
    result: {
      data: {
        organization: {
          organization: {
            activeLanguages: [
              { id: '1', label: 'English' },
              { id: '2', label: 'Hindi' },
            ],
            contact: { phone: '911111111111' },
            defaultLanguage: { id: '1', label: 'English' },
            id: '1',
            name: 'Glific',
            newcontactFlowId: '5',
            optinFlowId: '1',
            outOfOffice: {
              defaultFlowId: '7',
              enabled: true,
              enabledDays: [
                { enabled: true, id: 1 },
                { enabled: true, id: 2 },
                { enabled: true, id: 3 },
                { enabled: true, id: 4 },
                { enabled: true, id: 5 },
                { enabled: true, id: 6 },
                { enabled: true, id: 7 },
              ],
              endTime: '20:00:00',
              flowId: '1',
              startTime: '09:00:00',
            },
            setting: {
              lowBalanceThreshold: '10',
              criticalBalanceThreshold: '5',
              sendWarningMail: false,
              allowBotNumberUpdate: false,
            },
            regxFlow: {
              __typename: 'RegxFlow',
              flowId: '1',
              regx: 'unique_regex',
              regxOpt: null,
            },
            signaturePhrase: 'Please change me, NOW!',
            status: 'ACTIVE',
          },
        },
      },
    },
  },
];

export const getMaytapiProviderMock = [getCredentials, getCredentials, getMaytapiProvider];

const WEB_CHANNEL_KEYS = JSON.stringify({
  logo_url: {
    view_only: false,
    type: 'upload',
    label: 'Display picture',
    default: null,
    position: 1,
    max_size_kb: 2048,
    upload_folder: 'org_logo',
    accept: 'image/png,image/jpeg',
    helper_text: 'PNG or JPG, square (1:1) and shown as a circle.',
  },
  display_name: { view_only: false, type: 'string', label: 'Display name', default: null, position: 2 },
  primary_color: { view_only: false, type: 'color', label: 'Primary', default: '#4c3bcf', position: 3 },
  secondary_color: { view_only: false, type: 'color', label: 'Secondary', default: '#ff8a3d', position: 4 },
  about_description: { view_only: false, type: 'text', label: 'Description', default: null, position: 5 },
  about_address: { view_only: false, type: 'string', label: 'Address', default: null, position: 6 },
  about_website: { view_only: false, type: 'string', label: 'Website', default: null, position: 7 },
  about_email: { view_only: false, type: 'string', label: 'Contact email', default: null, position: 8 },
  about_hours: { view_only: false, type: 'string', label: 'Hours', default: null, position: 9 },
});

const WEB_CHANNEL_SECRETS = JSON.stringify({
  jwt_signature_secrets: {
    view_only: false,
    type: 'list',
    label: 'JWT signature secrets',
    default: [],
    position: 1,
    helper_text:
      'Shared HS256 secrets your backend signs login tokens (JWT) with. A token signed by any of them is accepted.',
  },
});

export const getWebChannelProvider = {
  request: {
    query: GET_PROVIDERS,
    variables: { filter: { shortcode: 'web_channel' } },
  },
  result: {
    data: {
      providers: [
        {
          description: 'Branding shown to beneficiaries chatting from a browser',
          group: null,
          id: '15',
          isRequired: false,
          keys: WEB_CHANNEL_KEYS,
          name: 'Web Channel',
          secrets: WEB_CHANNEL_SECRETS,
          shortcode: 'web_channel',
        },
      ],
    },
  },
};

export const getWebChannelCredential = (keys: any = null, secrets: any = {}, isActive: boolean = true) => ({
  request: {
    query: GET_CREDENTIAL,
    variables: { shortcode: 'web_channel' },
  },
  result: {
    data: {
      credential: {
        __typename: 'CredentialResult',
        credential: keys
          ? {
              id: '9',
              isActive,
              keys: JSON.stringify(keys),
              secrets: JSON.stringify(secrets),
              provider: { shortcode: 'web_channel' },
            }
          : null,
      },
    },
  },
});

// `savedSecrets` is what the server answers with, which differs from what was sent when it
// generates a signing secret.
export const createWebChannelCredential = (keys: any, secrets: any, savedSecrets: any = secrets) => ({
  request: {
    query: CREATE_CREDENTIAL,
    variables: {
      input: {
        shortcode: 'web_channel',
        isActive: true,
        keys: JSON.stringify(keys),
        secrets: JSON.stringify(secrets),
      },
    },
  },
  result: {
    data: {
      createCredential: {
        credential: { id: '9', keys: JSON.stringify(keys), secrets: JSON.stringify(savedSecrets) },
        errors: null,
      },
    },
  },
});

export const updateWebChannelCredential = (
  keys: any,
  secrets: any,
  savedSecrets: any = secrets,
  isActive: boolean = true
) => ({
  request: {
    query: UPDATE_CREDENTIAL,
    variables: {
      id: '9',
      input: {
        shortcode: 'web_channel',
        isActive,
        keys: JSON.stringify(keys),
        secrets: JSON.stringify(secrets),
      },
    },
  },
  result: {
    data: {
      updateCredential: {
        credential: {
          id: '9',
          provider: { shortcode: 'web_channel' },
          keys: JSON.stringify(keys),
          secrets: JSON.stringify(savedSecrets),
          isActive,
        },
        errors: null,
      },
    },
  },
});

export const updateWebChannelCredentialError = (keys: any, secrets: any, message: string) => ({
  request: {
    query: UPDATE_CREDENTIAL,
    variables: {
      id: '9',
      input: {
        shortcode: 'web_channel',
        isActive: true,
        keys: JSON.stringify(keys),
        secrets: JSON.stringify(secrets),
      },
    },
  },
  result: {
    data: {
      updateCredential: {
        credential: null,
        errors: [{ key: 'secrets', message }],
      },
    },
  },
});

export const getOrganizationShortcode = {
  request: {
    query: GET_ORGANIZATION_SHORTCODE,
  },
  result: {
    data: {
      organization: {
        organization: {
          shortcode: 'tides',
        },
      },
    },
  },
};

const gupshupProviderWithAppId = {
  group: 'bsp',
  id: '1',
  isRequired: true,
  keys: '{"url":{"view_only":true,"type":"string","label":"BSP Home Page","default":"https://gupshup.io/"}}',
  name: 'Gupshup',
  secrets:
    '{"app_name":{"view_only":true,"type":"string","label":"App Name","default":""},"api_key":{"view_only":true,"type":"string","label":"API Key","default":""},"app_id":{"view_only":true,"type":"string","label":"App ID","default":""}}',
  shortcode: 'gupshup',
  description: 'sample description',
};

// Gupshup with all three credential fields already saved.
export const getSavedGupshupCredentialMocks = [
  {
    request: { query: GET_PROVIDERS, variables: { filter: { shortcode: 'gupshup' } } },
    maxUsageCount: Number.POSITIVE_INFINITY,
    result: { data: { providers: [gupshupProviderWithAppId] } },
  },
  {
    request: { query: GET_CREDENTIAL, variables: { shortcode: 'gupshup' } },
    maxUsageCount: Number.POSITIVE_INFINITY,
    result: {
      data: {
        credential: {
          credential: {
            id: '1',
            keys: '{"url":"https://gupshup.io/"}',
            provider: { shortcode: 'gupshup' },
            secrets: '{"app_name":"my-app","api_key":"my-key","app_id":"my-app-id"}',
            isActive: true,
          },
        },
      },
    },
  },
];
