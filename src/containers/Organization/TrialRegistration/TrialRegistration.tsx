import { useState, useRef, useEffect } from 'react';
import * as Yup from 'yup';
import axios from 'axios';
import { Auth } from '../../Auth/Auth';
import { Input } from 'components/UI/Form/Input/Input';
import { PhoneInput } from 'components/UI/Form/PhoneInput/PhoneInput';
import { TRIAL_CREATE_USER_API, TRIAL_ALLOCATE_ACCOUNT_API } from 'config/index';
import { yupPasswordValidation } from 'common/constants';
import { useTranslation } from 'react-i18next';
import { IconButton, InputAdornment } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import { Captcha, useCaptchaToken } from 'components/UI/Form/Captcha/Captcha';
import otpStyles from '../../Auth/ConfirmOTP/ConfirmOTP.module.css';

interface TrialFormValues {
  organizationName: string;
  username: string;
  email: string;
  phoneNumber: string;
  password: string;
  otp: string;
}

export const TrialRegistration = () => {
  const [authError, setAuthError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [formValues, setFormValues] = useState<TrialFormValues | null>(null);
  const getCaptchaToken = useCaptchaToken('trial');

  const successMessageTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (successMessageTimeoutRef.current) {
        clearTimeout(successMessageTimeoutRef.current);
      }
    };
  }, []);

  const initialFormValues: TrialFormValues = {
    organizationName: '',
    username: '',
    email: '',
    phoneNumber: '',
    password: '',
    otp: '',
  };

  const { t } = useTranslation();

  const FormSchema = Yup.object().shape({
    organizationName: Yup.string()
      .required('Organization name is required')
      .trim()
      .matches(
        /^[A-Za-z0-9 &.,-]+$/,
        'Organization name can only contain letters, numbers, spaces, and special characters (&, ., -, ,)'
      )
      .min(2, 'Organization must be at least 2 characters'),
    username: Yup.string()
      .required('Your name is required')
      .matches(/^[A-Za-z\s]+$/, 'Name can only contain alphabets and spaces')
      .min(3, 'Username must be at least 3 characters'),
    email: Yup.string().email('Invalid email').required('Email is required'),
    phoneNumber: Yup.string().required('Phone number is required'),
    password: yupPasswordValidation(t, { phoneField: 'phoneNumber', nameField: 'username' }),
    otp: otpSent ? Yup.string().required('OTP is required') : Yup.string(),
  });

  const sendOTP = async (values: TrialFormValues, token: string | null) => {
    const payload = {
      organization_name: values.organizationName,
      username: values.username,
      email: values.email,
      phone: values.phoneNumber,
      password: values.password,
      token,
    };

    try {
      const { data } = await axios.post(TRIAL_CREATE_USER_API, payload);

      if (data.data?.message || (!data.error && data.data)) {
        setSuccessMessage(`OTP sent successfully to ${values.email}`);

        if (successMessageTimeoutRef.current) {
          clearTimeout(successMessageTimeoutRef.current);
        }
        successMessageTimeoutRef.current = setTimeout(() => {
          setSuccessMessage('');
        }, 3000);
        return true;
      } else {
        const errorMessage = data.error || 'Failed to send OTP';
        setAuthError(errorMessage);
        return false;
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string; message?: string } }; message?: string };
      const errorMessage =
        err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to send OTP';
      setAuthError(errorMessage);
      return false;
    }
  };

  const handleSendOTP = async (values: TrialFormValues) => {
    setAuthError('');
    setLoading(true);

    setFormValues(values);

    const success = await sendOTP(values, await getCaptchaToken());
    setLoading(false);

    if (success) {
      setOtpSent(true);
    }
  };

  const handleResendOTP = async (token: string) => {
    if (!formValues) {
      return;
    }

    setAuthError('');
    await sendOTP(formValues, token);
  };

  const handleSubmit = async (values: TrialFormValues) => {
    if (!otpSent) {
      handleSendOTP(values);
      return;
    }

    if (loading) return;

    setAuthError('');
    setLoading(true);

    const payload = {
      organization_name: values.organizationName,
      username: values.username,
      email: values.email,
      phone: values.phoneNumber,
      password: values.password,
      otp: values.otp,
    };

    try {
      const { data } = await axios.post(TRIAL_ALLOCATE_ACCOUNT_API, payload);

      if (data.success && data.data?.login_url) {
        window.location.href = data.data.login_url;
      } else {
        const errorMessage = data.error || 'Failed to create trial account';
        setAuthError(errorMessage);
        setLoading(false);
      }
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string; message?: string } }; message?: string };
      const errorMessage =
        err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to create trial account';
      setAuthError(errorMessage);
      setLoading(false);
    }
  };

  const resendEndAdornment = (
    <InputAdornment position="end">
      <Captcha
        component={IconButton}
        aria-label="resend otp"
        data-testid="resendOtp"
        onClick={handleResendOTP}
        edge="end"
        action="resend"
      >
        <p className={otpStyles.Resend}>Resend</p>
        <RefreshIcon classes={{ root: otpStyles.ResendButton }} />
      </Captcha>
    </InputAdornment>
  );

  const formFields: Array<any> = [
    {
      component: Input,
      name: 'organizationName',
      type: 'text',
      placeholder: 'Organization Name',
      styles: 'Spacing',
      disabled: otpSent,
      autoComplete: 'off',
    },
    {
      component: Input,
      name: 'username',
      type: 'text',
      placeholder: 'Your name',
      styles: 'Spacing',
      disabled: otpSent,
      autoComplete: 'off',
    },
    {
      component: Input,
      name: 'email',
      type: 'email',
      placeholder: 'Email',
      styles: 'Spacing',
      disabled: otpSent,
      autoComplete: 'off',
    },
    {
      component: PhoneInput,
      name: 'phoneNumber',
      type: 'phone',
      placeholder: 'Phone Number',
      helperText: 'Include country code (e.g., +919876543210)',
      styles: 'Spacing',
      disabled: otpSent,
      autoComplete: 'off',
    },
    {
      component: Input,
      name: 'password',
      type: 'password',
      placeholder: 'Create password',
      styles: 'Spacing',
      disabled: otpSent,
      autoComplete: 'off',
    },
  ];

  if (otpSent) {
    formFields.push({
      component: Input,
      name: 'otp',
      type: 'text',
      placeholder: 'Enter OTP',
      helperText: 'Check your email for the OTP',
      styles: 'Spacing',
      endAdornment: resendEndAdornment,
    });
  }

  return (
    <Auth
      pageTitle="Start Your Glific Trial"
      titleSubText="Create your trial account and explore Glific for free"
      buttonText={otpSent ? 'Start Trial' : 'Get OTP'}
      mode="trialregistration"
      initialFormValues={initialFormValues}
      validationSchema={FormSchema}
      formFields={formFields}
      saveHandler={handleSubmit}
      errorMessage={authError}
      loading={loading}
      inlineSuccessMessage={successMessage}
    />
  );
};

export default TrialRegistration;
