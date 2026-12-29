import { useCallback } from 'react';
import { useGoogleReCaptcha } from 'react-google-recaptcha-v3';

export interface CaptchaProps {
  action: string;
  children: any;
  component: any;
  onClick: any;
  [key: string]: any;
}

// Returns a function that mints a reCAPTCHA token for `action`, or null when reCAPTCHA is not
// loaded; the backend then refuses the request with its own message.
export const useCaptchaToken = (action: string) => {
  const { executeRecaptcha } = useGoogleReCaptcha();

  return useCallback(async (): Promise<string | null> => {
    if (!executeRecaptcha) {
      return null;
    }
    try {
      return (await executeRecaptcha(action)) || null;
    } catch {
      return null;
    }
  }, [executeRecaptcha, action]);
};

export const Captcha = ({ component: Component, action, children, onClick, ...rest }: CaptchaProps) => {
  const getCaptchaToken = useCaptchaToken(action);

  return (
    <Component
      onClick={async () => {
        const token = await getCaptchaToken();

        onClick(token);
      }}
      {...rest}
    >
      {children}
    </Component>
  );
};
