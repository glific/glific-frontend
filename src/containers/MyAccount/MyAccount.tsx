import { useState } from 'react';
import * as Yup from 'yup';
import { Typography } from '@mui/material';
import { Formik, Form, Field } from 'formik';
import { useQuery, useMutation, useApolloClient } from '@apollo/client';
import { Navigate } from 'react-router';
import { useTranslation } from 'react-i18next';

import { UPDATE_CURRENT_USER } from 'graphql/mutations/User';
import { GET_CURRENT_USER } from 'graphql/queries/User';
import { USER_LANGUAGES } from 'graphql/queries/Organization';
import { Input } from 'components/UI/Form/Input/Input';
import { Button } from 'components/UI/Form/Button/Button';
import { Loading } from 'components/UI/Layout/Loading/Loading';
import { Dropdown } from 'components/UI/Form/Dropdown/Dropdown';
import { sendOTP } from 'services/AuthService';
import { yupPasswordValidation } from 'common/constants';
import { setNotification } from 'common/notification';
import styles from './MyAccount.module.css';
import { Heading } from 'components/UI/Heading/Heading';

export const MyAccount = () => {
  // set the trigger to show next step
  const [showOTPButton, setShowOTPButton] = useState(true);

  // set redirection to chat
  const [redirectToChat, setRedirectToChat] = useState(false);
  const [redirectToLogout, setRedirectToLogout] = useState(false);

  // handle visibility for the password field
  const [showPassword, setShowPassword] = useState(false);

  // user language selection
  const [userLanguage, setUserLanguage] = useState('');

  const client = useApolloClient();

  // get the information on current user
  const { data: userData, loading: userDataLoading } = useQuery(GET_CURRENT_USER);

  // get available languages for the logged in users organization
  const { data: organizationData, loading: organizationDataLoading } = useQuery(USER_LANGUAGES);

  const { t, i18n } = useTranslation();

  // set the mutation to update the logged in user password
  const [updateCurrentUser] = useMutation(UPDATE_CURRENT_USER);

  const handleUpdateCurrentUser = async (input: any, successMessage: string) => {
    try {
      const { data } = await updateCurrentUser({ variables: { input } });
      if (data?.updateCurrentUser?.errors) {
        const [error] = data.updateCurrentUser.errors;
        if (error.key === 'password') {
          setNotification(error.message, 'error');
        } else if (error.message === 'incorrect_code') {
          setNotification(t('Please enter a valid OTP'), 'error');
        } else {
          setNotification(t('Too many attempts, please retry after sometime.'), 'error');
        }
        return false;
      }
      setNotification(successMessage, 'success');
      return true;
    } catch (error: any) {
      setNotification(t('Sorry! An error occurred!'), 'error');
      return false;
    }
  };

  // return loading till we fetch the data
  if (userDataLoading || organizationDataLoading) return <Loading />;

  const userName = userData.currentUser.user.name;
  const userPhone = userData.currentUser.user.phone;
  const userEmail = userData.currentUser.user.email;
  // filter languages that support localization
  const languageOptions = organizationData.currentUser.user.organization.activeLanguages
    .filter((lang: any) => lang.localized)
    .map((lang: any) => {
      // restructure language array
      const lanObj = { id: lang.locale, label: lang.label };
      return lanObj;
    });

  // callback function to send otp to the logged user
  const sendOTPHandler = () => {
    // set the phone of logged in user that will be used to send the OTP
    const loggedInUserPhone = userData?.currentUser.user.phone;
    sendOTP(loggedInUserPhone, { signedIn: true })
      .then(() => {
        setShowOTPButton(false);
      })
      .catch(() => {
        setNotification(`Unable to send an OTP to ${loggedInUserPhone}.`, 'error');
      });
  };

  // cancel handler if cancel is clicked
  const cancelHandler = () => {
    setRedirectToChat(true);
  };

  // save the form if data is valid
  const saveHandler = async (item: any) => {
    const updated = await handleUpdateCurrentUser(item, t('Password updated successfully!'));
    if (updated) {
      setRedirectToLogout(true);
    }
  };

  const handlePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  // setup form schema base on Yup
  const FormSchema = Yup.object().shape({
    otp: Yup.string().required(t('Input required')),
    password: yupPasswordValidation(t, { phone: userPhone, name: userName }),
  });

  const userformFields = [
    {
      component: Input,
      name: 'name',
      label: t('Name'),
      disabled: true,
    },
    {
      component: Input,
      name: 'phone',
      label: t('Phone number'),
      disabled: true,
    },
    {
      component: Input,
      name: 'email',
      label: t('Email'),
      disabled: true,
    },
  ];

  const userForm = (
    <Formik initialValues={{ name: userName, phone: userPhone, email: userEmail }} onSubmit={() => {}}>
      <Form>
        {userformFields.map((field) => (
          <div className={styles.UserField} key={field.name}>
            {field.label && (
              <Typography data-testid="formLabel" variant="h5" className={styles.FieldLabel}>
                {field.label}
              </Typography>
            )}
            <Field key={field.name} {...field}></Field>
          </div>
        ))}
      </Form>
    </Formik>
  );

  // for configuration that needs to be rendered
  const formFields = [
    {
      component: Input,
      type: 'otp',
      name: 'otp',
      placeholder: 'OTP',
      helperText: t('Please confirm the OTP received at your WhatsApp number.'),
      endAdornmentCallback: sendOTPHandler,
    },
    {
      component: Input,
      name: 'password',
      type: 'password',
      placeholder: t('Change Password'),
      endAdornmentCallback: handlePasswordVisibility,
      togglePassword: showPassword,
    },
  ];

  // the server ends every session once the password changes
  if (redirectToLogout) {
    return <Navigate to="/logout/user" replace />;
  }

  // redirect to chat
  if (redirectToChat) {
    return <Navigate to="/chat" />;
  }

  // build form fields
  let formFieldLayout: any;
  if (!showOTPButton) {
    formFieldLayout = formFields.map((field: any, index) => (
      <div className={styles.ChangePasswordField} key={index}>
        <Field {...field} />
      </div>
    ));
  }

  // form component
  const form = (
    <Formik
      enableReinitialize
      initialValues={{ otp: '', password: '' }}
      validationSchema={FormSchema}
      onSubmit={(values, { resetForm }) => {
        saveHandler(values);
        resetForm();
      }}
    >
      {({ submitForm }) => (
        <Form className={styles.Form}>
          {formFieldLayout}
          <div className={styles.Buttons}>
            {showOTPButton ? (
              <>
                <Button
                  variant="contained"
                  color="primary"
                  onClick={sendOTPHandler}
                  className={styles.Button}
                  data-testid="generateOTP"
                >
                  {t('Generate OTP')}
                </Button>
                <div className={styles.HelperText}>{t('To change first please generate OTP')}</div>
              </>
            ) : (
              <>
                <Button variant="contained" color="primary" onClick={submitForm} className={styles.Button}>
                  {t('Save')}
                </Button>
                <Button variant="contained" onClick={cancelHandler}>
                  {t('Cancel')}
                </Button>
              </>
            )}
          </div>
        </Form>
      )}
    </Formik>
  );

  // set only for the first time
  if (!userLanguage && userData.currentUser.user.language) {
    setUserLanguage(userData.currentUser.user.language.locale);
  }

  const changeLanguage = async (event: any) => {
    const locale = event.target.value;

    // get language id
    const languageID = organizationData.currentUser.user.organization.activeLanguages.filter(
      (lang: any) => lang.locale === locale
    );

    // update user's language
    const updated = await handleUpdateCurrentUser(
      { languageId: languageID[0].id },
      t('Language changed successfully!')
    );
    if (!updated) {
      return;
    }

    setUserLanguage(locale);

    // change the user interface
    i18n.changeLanguage(locale);

    // writing cache to restore value
    const userDataCopy = JSON.parse(JSON.stringify(userData));
    const language = languageID[0];
    userDataCopy.currentUser.user.language = language;

    client.writeQuery({
      query: GET_CURRENT_USER,
      data: userDataCopy,
    });
  };

  const languageField = {
    onChange: changeLanguage,
    value: userLanguage,
  };

  const languageSwitcher = (
    <div className={styles.Form}>
      <Dropdown options={languageOptions} placeholder={t('Available languages')} field={languageField} />
    </div>
  );

  return (
    <div>
      <Heading formTitle={t('My Account')} />
      <div className={styles.MyAccount} data-testid="MyAccount">
        {userForm}
        <Typography variant="h6" className={styles.Title}>
          {t('Change Interface Language')}
        </Typography>
        {languageSwitcher}
        <Typography variant="h6" className={styles.Title}>
          {t('Change Password')}
        </Typography>
        {form}
      </div>
    </div>
  );
};

export default MyAccount;
