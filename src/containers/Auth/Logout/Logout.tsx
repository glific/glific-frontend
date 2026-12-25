// eslint-disable-next-line
import { useApolloClient } from '@apollo/client';
import axios from 'axios';
import { CSSProperties, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';

import { usePostHog } from '@posthog/react';
import { DialogBox } from 'components/UI/DialogBox/DialogBox';
import { USER_SESSION } from 'config';
import setLogs from 'config/logs';
import { clearAllSandboxChats } from 'containers/AIEvaluation/services/sandboxChatCache';
import { resetRolePermissions } from 'context/role';
import { clearAuthSession, clearUserSession, getAuthSession } from 'services/AuthService';
import { clearListSession } from 'services/ListService';

const divStyle: CSSProperties = {
  fontFamily: 'Heebo',
  fontStyle: 'normal',
  fontWeight: 'normal',
  fontSize: '16px',
  lineHeight: '20px',
  textAlign: 'center',
  color: '#073F24',
};

export const Logout = () => {
  const posthog = usePostHog();
  const client = useApolloClient();
  const { t } = useTranslation();
  const params = useParams();

  // let's notify the backend when user logs out
  const userLogout = async () => {
    // get the auth token from session
    axios.defaults.headers.common.authorization = getAuthSession('access_token');
    // A failed request must not keep the old session in this browser.
    try {
      await axios.delete(USER_SESSION);
    } catch (error) {
      setLogs(`logout error ${JSON.stringify(error)}`, 'error');
    }
  };

  const clearLocalSession = () => {
    clearAuthSession();
    clearUserSession();
    resetRolePermissions();
    clearListSession();
    clearAllSandboxChats();
  };

  const handleLogout = async () => {
    posthog?.capture('user_logged_out');
    posthog?.reset();

    await userLogout();

    // clear local storage session
    clearLocalSession();

    // clear apollo cache
    await client.clearStore();

    // Full page navigation so PostHog reinitialises on the login page and any
    // site-app banners are cleanly torn down without manual DOM cleanup.
    window.location.replace('/login');
  };

  useEffect(() => {
    // if user click on logout menu
    if (params.mode === 'user') {
      handleLogout();
    }
  }, []);

  const dialog = (
    <DialogBox
      title={t('Your session has expired!')}
      buttonOk={t('Login')}
      handleOk={handleLogout}
      handleCancel={handleLogout}
      skipCancel
      alignButtons="center"
    >
      <div style={divStyle}>{t('Please login again to continue.')}</div>
    </DialogBox>
  );

  return dialog;
};

export default Logout;
