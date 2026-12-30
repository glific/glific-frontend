import { usePostHog } from '@posthog/react';
import axios from 'axios';
import type { ParseKeys, TFunction } from 'i18next';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import * as Yup from 'yup';

import { setErrorMessage } from 'common/notification';
import { Input } from 'components/UI/Form/Input/Input';
import { USER_SESSION } from 'config';
import setLogs from 'config/logs';
import { Auth } from '../Auth';

const RESEND_SUCCESS_TIMEOUT = 5000;

export interface LoginCredentials {
  phone: string;
  password: string;
}

interface LoginConfirmOTPProps {
  credentials: LoginCredentials;
  sentTo: string[];
  onVerified: (session: object) => void;
  onInvalidCredentials: (message: string) => void;
}

export const getLoginError = (error: any, t: TFunction): string => {
  const backendMessage = error?.response?.data?.error?.message;
  // i18next returns the message itself when it has no translation.
  if (backendMessage) return t(backendMessage as ParseKeys);
  // The per-minute login limit replies in plain text.
  if (error?.response?.status === 429) return t('Too many attempts. Please wait a minute and try again.');
  return t('Something went wrong. Please contact the Glific team.');
};

const getOTPNote = (sentTo: string[], t: TFunction): string => {
  const whatsapp = sentTo.includes('whatsapp');
  const email = sentTo.includes('email');

  if (whatsapp && email) return t('We are sending an OTP to your WhatsApp number and email. Enter it below to login.');
  if (email) return t('We are sending an OTP to your email. Enter it below to login.');
  return t('We are sending an OTP to your WhatsApp number. Enter it below to login.');
};

export const LoginConfirmOTP = ({
  credentials,
  sentTo: initialSentTo,
  onVerified,
  onInvalidCredentials,
}: LoginConfirmOTPProps) => {
  const posthog = usePostHog();
  const { t } = useTranslation();
  const [sentTo, setSentTo] = useState(initialSentTo);
  const [authError, setAuthError] = useState('');
  const [resendNote, setResendNote] = useState<{ message: string; variant: 'success' | 'warning' }>();

  useEffect(() => {
    if (resendNote?.variant !== 'success') return undefined;
    const timer = setTimeout(() => setResendNote(undefined), RESEND_SUCCESS_TIMEOUT);
    return () => clearTimeout(timer);
  }, [resendNote]);

  const handleResend = () => {
    axios
      .post(USER_SESSION, { user: credentials })
      .then(({ data: { data } }) => {
        if (!data.mfa_required) {
          onVerified(data);
          return;
        }
        setSentTo(data.sent_to);
        setResendNote({
          message: t('We are sending you a new OTP. The earlier OTP will not work.'),
          variant: 'success',
        });
      })
      .catch((error) => {
        const status = error?.response?.status;
        if (status === 401) {
          onInvalidCredentials(getLoginError(error, t));
        } else if (status === 403) {
          setErrorMessage(error.response.data?.error);
        } else {
          setResendNote({ message: getLoginError(error, t), variant: 'warning' });
        }
        setLogs(error, 'error', true);
      });
  };

  const onSubmitOTP = ({ OTP }: { OTP: string }) => {
    setAuthError('');
    axios
      .post(USER_SESSION, { user: { ...credentials, otp: OTP.trim() } })
      .then(({ data }) => onVerified(data.data))
      .catch((error) => {
        const status = error?.response?.status;
        if (status === 401) {
          onInvalidCredentials(getLoginError(error, t));
        } else if (status === 403) {
          setErrorMessage(error.response.data?.error);
          // Auth stops its loading state only when it gets a non-empty error.
          setAuthError(' ');
        } else {
          setAuthError(getLoginError(error, t));
        }
        posthog?.capture('user_login_failed', {
          error: error?.response?.data?.error?.message || 'Unknown error',
          status,
        });
        setLogs(error, 'error', true);
      });
  };

  const formFields = [
    {
      component: Input,
      type: 'otp',
      name: 'OTP',
      placeholder: 'OTP',
      autoComplete: 'one-time-code',
      inputProp: { inputMode: 'numeric' },
      endAdornmentCallback: handleResend,
    },
  ];

  const FormSchema = Yup.object().shape({
    OTP: Yup.string().trim().required(t('Input required')),
  });

  return (
    <Auth
      pageTitle={t('Login to your account')}
      buttonText={t('Login')}
      alternateLink="login"
      alternateText={t('Go to login')}
      mode="secondreset"
      formFields={formFields}
      infoMessage={resendNote?.message ?? getOTPNote(sentTo, t)}
      infoVariant={resendNote?.variant}
      validationSchema={FormSchema}
      saveHandler={onSubmitOTP}
      initialFormValues={{ OTP: '' }}
      errorMessage={authError}
      onFormChange={() => setAuthError('')}
    />
  );
};
