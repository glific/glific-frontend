import { useState } from 'react';
import { Navigate } from 'react-router';
import * as Yup from 'yup';
import { useTranslation } from 'react-i18next';

import { PhoneInput } from 'components/UI/Form/PhoneInput/PhoneInput';
import { useCaptchaToken } from 'components/UI/Form/Captcha/Captcha';
import { sendOTP } from 'services/AuthService';
import { Auth } from '../Auth';

export const ResetPasswordPhone = () => {
  const [values, setValues] = useState({ phoneNumber: '' });
  const [redirect, setRedirect] = useState(false);
  const [authError, setAuthError] = useState('');
  const { t } = useTranslation();
  const getCaptchaToken = useCaptchaToken('reset_password');

  if (redirect) {
    // The API returns the same success response whether or not an account exists (to avoid
    // account enumeration); the OTP screen shows a neutral note explaining what to expect.
    const stateObject = {
      phoneNumber: values.phoneNumber,
    };
    return <Navigate to="/resetpassword-confirmotp" state={stateObject} />;
  }

  const onSubmitPhone = async (data: any) => {
    const captchaToken = await getCaptchaToken();
    sendOTP(data.phoneNumber, { captchaToken, timeout: 7000 })
      .then(() => {
        setValues(data);
        setRedirect(true);
      })
      .catch((error) => {
        const errorData = error?.response?.data?.error;
        let errorMsg = typeof errorData === 'string' ? errorData : errorData?.message;
        if (!errorMsg) {
          errorMsg = 'We are unable to generate an OTP, kindly contact your technical team.';
        }
        setAuthError(errorMsg);
      });
  };

  const formFields = [
    {
      component: PhoneInput,
      name: 'phoneNumber',
      type: 'phone',
      placeholder: t('Phone number'),
      helperText: t('Please enter a phone number.'),
    },
  ];

  const FormSchema = Yup.object().shape({
    phoneNumber: Yup.string().required(t('Input required')),
  });

  const initialFormValues = { phoneNumber: '' };

  return (
    <Auth
      pageTitle={t('Reset your password')}
      buttonText={t('Generate OTP to confirm')}
      alternateLink="login"
      alternateText={t('Go to login')}
      mode="firstreset"
      formFields={formFields}
      titleSubText={t('Please confirm your phone number to proceed')}
      validationSchema={FormSchema}
      saveHandler={onSubmitPhone}
      initialFormValues={initialFormValues}
      errorMessage={authError}
    />
  );
};

export default ResetPasswordPhone;
