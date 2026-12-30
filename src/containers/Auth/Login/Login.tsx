import { useLazyQuery } from '@apollo/client';
import axios from 'axios';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import * as Yup from 'yup';

import { usePostHog } from '@posthog/react';
import { setErrorMessage } from 'common/notification';
import { Input } from 'components/UI/Form/Input/Input';
import { PhoneInput } from 'components/UI/Form/PhoneInput/PhoneInput';
import { USER_SESSION } from 'config';
import setLogs from 'config/logs';
import { setUserRolePermissions } from 'context/role';
import { GET_ORGANIZATION_SERVICES } from 'graphql/queries/Organization';
import { GET_CURRENT_USER } from 'graphql/queries/User';
import {
  clearAuthSession,
  clearUserSession,
  getAuthSession,
  setAuthSession,
  setOrganizationServices,
  setUserSession,
} from 'services/AuthService';
import { setupPostHogUserAndOrganization } from 'services/PostHogService';
import { Auth } from '../Auth';
import { getLoginError, LoginConfirmOTP } from './LoginConfirmOTP';
import type { LoginCredentials } from './LoginConfirmOTP';

const notApprovedMsg = 'Your account is not approved yet. Please contact your organization admin.';

export const Login = () => {
  const posthog = usePostHog();
  const [authError, setAuthError] = useState('');
  const [otpStep, setOtpStep] = useState<{ credentials: LoginCredentials; sentTo: string[] }>();
  const { i18n, t } = useTranslation();
  const location: any = useLocation();

  // function to unauthorize access
  const accessDenied = () => {
    setOtpStep(undefined);
    setAuthError(notApprovedMsg);
    clearAuthSession();
    clearUserSession();
  };

  const [organizationServicesSettled, setOrganizationServicesSettled] = useState(false);

  // get the information on current user
  const [getCurrentUser, { data: userData, error: userError }] = useLazyQuery(GET_CURRENT_USER);
  const [getOrganizationServices] = useLazyQuery(GET_ORGANIZATION_SERVICES);

  const fetchOrganizationServices = () => {
    getOrganizationServices()
      .then((result) => {
        if (result.data) {
          setOrganizationServices(JSON.stringify(result.data.organizationServices));
        }
      })
      .catch(() => {})
      .finally(() => {
        setOrganizationServicesSettled(true);
      });
  };

  useEffect(() => {
    if (userData && organizationServicesSettled) {
      const { user } = userData.currentUser;
      const userCopy = JSON.parse(JSON.stringify(user));
      userCopy.roles = user.accessRoles;
      // set the current user object
      setUserSession(JSON.stringify(userCopy));

      // get the roles
      const { accessRoles } = userData.currentUser.user;

      const userAccessRoles = accessRoles.map((role: any) => role.label);

      // check for user role none or empty
      if ((userAccessRoles.includes('None') && userAccessRoles.length === 1) || userAccessRoles.length === 0) {
        accessDenied();
      } else {
        // role & access permissions
        setUserRolePermissions();

        // set the language
        if (i18n.changeLanguage) {
          i18n.changeLanguage(userData.currentUser.user?.language.locale);
        }

        const isTrial = getAuthSession('is_trial');
        setupPostHogUserAndOrganization(
          posthog,
          { id: user.id, accessRoleLabels: userAccessRoles },
          {
            id: user.organization.id,
            isTrial: isTrial === null || isTrial === undefined ? undefined : Boolean(isTrial),
          }
        );
        posthog?.capture('user_logged_in');

        // Full page navigation so PostHog reinitialises and re-runs onLoad,
        // which re-evaluates banners/site-apps for the newly authenticated user.
        const targetPath = location.state?.to || '/chat';
        window.location.replace(targetPath);
      }
    }
    if (userError) {
      accessDenied();
    }
  }, [userData, userError, organizationServicesSettled]);

  // "Go to login" on the OTP step links to this same route, so it does not remount this component.
  useEffect(() => {
    setOtpStep(undefined);
  }, [location.key]);

  const formFields = [
    {
      component: PhoneInput,
      name: 'phoneNumber',
      type: 'phone',
      placeholder: t('Your phone number'),
      helperText: t('Please enter a phone number.'),
    },
    {
      component: Input,
      name: 'password',
      type: 'password',
      placeholder: t('Password'),
      autoComplete: 'on',
    },
  ];

  const FormSchema = Yup.object().shape({
    phoneNumber: Yup.string().required(t('Input required')),
    password: Yup.string().required(t('Input required')),
  });

  const initialFormValues = { phoneNumber: '', password: '' };

  const completeLogin = (session: object) => {
    getCurrentUser();
    fetchOrganizationServices();
    setAuthSession(session);
  };

  const handleInvalidCredentials = (message: string) => {
    setOtpStep(undefined);
    setAuthError(message);
  };

  const onSubmitLogin = (values: any) => {
    setAuthError('');
    const credentials = { phone: values.phoneNumber, password: values.password };
    axios
      .post(USER_SESSION, { user: credentials })
      .then((response: any) => {
        const { data } = response.data;
        if (data.mfa_required) {
          setOtpStep({ credentials, sentTo: data.sent_to });
        } else {
          completeLogin(data);
        }
      })
      .catch((error) => {
        if (error?.response?.status === 403) {
          setErrorMessage(error?.response?.data?.error);
          setAuthError(' ');
        } else {
          setAuthError(getLoginError(error, t));
        }
        posthog?.capture('user_login_failed', {
          error: error?.response?.data?.error?.message || 'Unknown error',
          status: error?.response?.status,
        });
        setLogs(error, 'error', true);
      });
  };

  if (otpStep) {
    return <LoginConfirmOTP {...otpStep} onVerified={completeLogin} onInvalidCredentials={handleInvalidCredentials} />;
  }

  return (
    <Auth
      pageTitle={t('Login to your account')}
      buttonText={t('Login')}
      alternateLink="registration"
      alternateText={t('Create a new account')}
      mode="login"
      formFields={formFields}
      linkText={t('Forgot Password?')}
      linkURL="resetpassword-phone"
      validationSchema={FormSchema}
      saveHandler={onSubmitLogin}
      initialFormValues={initialFormValues}
      errorMessage={authError}
    />
  );
};

export default Login;
