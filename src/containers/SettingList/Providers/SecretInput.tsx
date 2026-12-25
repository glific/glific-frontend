import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { Input, InputProps } from 'components/UI/Form/Input/Input';

// The server returns saved secrets masked and keeps the stored value when the mask is sent back.
const MASK = '********';

interface SecretInputProps extends Omit<InputProps, 'form'> {
  form: InputProps['form'] & {
    setFieldValue: (name: string, value: any) => void;
    setFieldTouched: (name: string, touched?: boolean, shouldValidate?: boolean) => void;
  };
}

export const SecretInput = ({ field, form, placeholder, inputProp, onChange, ...props }: SecretInputProps) => {
  const { t } = useTranslation();
  const savedMask = useRef<string | null>(null);

  const isMasked = typeof field.value === 'string' && field.value.startsWith(MASK);

  const focusProp = {
    ...inputProp,
    onFocus: () => {
      if (isMasked) {
        savedMask.current = field.value;
        form.setFieldValue(field.name, '');
      }
    },
    onKeyDown: (event: any) => {
      // Enter would submit the empty value and the save would drop the stored secret.
      if (event.key === 'Enter' && !field.value && savedMask.current) {
        event.preventDefault();
      }
      inputProp?.onKeyDown?.(event);
    },
  };

  const onBlur = (event: any) => {
    const mask = savedMask.current;
    savedMask.current = null;

    if (!field.value && mask) {
      // Validating on this blur would check the empty value the mask is replacing.
      form.setFieldTouched(field.name, true, false);
      form.setFieldValue(field.name, mask);
      onChange?.(mask);
      return;
    }
    field.onBlur(event);
  };

  return (
    <Input
      {...props}
      onChange={onChange}
      form={form}
      field={{ ...field, onBlur }}
      inputProp={focusProp}
      placeholder={savedMask.current ? t('Type the new value') : placeholder}
    />
  );
};
