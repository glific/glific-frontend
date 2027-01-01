import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { GoogleReCaptchaProvider } from 'react-google-recaptcha-v3';
import * as Recaptcha from 'react-google-recaptcha-v3';
import { Button } from '../Button/Button';

import { Captcha } from './Captcha';

const onClickMock = vi.fn();

describe('<Captcha />', () => {
  const props = {
    action: 'register',
    children: <div>Button</div>,
    component: Button,
    onClick: onClickMock,
    'data-testid': 'captcha-button',
  };

  const wrapper = (
    <GoogleReCaptchaProvider reCaptchaKey="fake_key">
      <Captcha {...props} />
    </GoogleReCaptchaProvider>
  );

  it('should render captcha correctly', async () => {
    render(wrapper);
    const button = screen.getByTestId('captcha-button');
    expect(button).toBeInTheDocument();
  });

  it('onClick event handler should be called if we click on button', async () => {
    render(wrapper);
    const button = screen.getByTestId('captcha-button');
    fireEvent.click(button);
    await waitFor(() => {
      expect(onClickMock).toHaveBeenCalled();
    });
  });

  it('passes null to onClick when reCAPTCHA fails to mint a token', async () => {
    vi.spyOn(Recaptcha, 'useGoogleReCaptcha').mockImplementation(() => ({
      executeRecaptcha: () => Promise.reject(new Error('not loaded')),
    }));
    const onClick = vi.fn();
    render(<Captcha {...props} onClick={onClick} />);
    fireEvent.click(screen.getByTestId('captcha-button'));
    await waitFor(() => {
      expect(onClick).toHaveBeenCalledTimes(1);
    });
    expect(onClick).toHaveBeenCalledWith(null);
  });

  it('passes null to onClick when reCAPTCHA returns an empty token', async () => {
    vi.spyOn(Recaptcha, 'useGoogleReCaptcha').mockImplementation(() => ({
      executeRecaptcha: () => Promise.resolve(''),
    }));
    const onClick = vi.fn();
    render(<Captcha {...props} onClick={onClick} />);
    fireEvent.click(screen.getByTestId('captcha-button'));
    await waitFor(() => {
      expect(onClick).toHaveBeenCalledWith(null);
    });
  });
});
