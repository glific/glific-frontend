import { useRef } from 'react';
import { useTranslation } from 'react-i18next';

import { Input, InputProps } from 'components/UI/Form/Input/Input';

// The server returns saved secrets masked and keeps the stored value when the mask is sent back.
const MASK = '********';

interface SecretInputProps extends Omit<InputProps, 'form'> {
  form: InputProps['form'] & { setFieldValue: (name: string, value: any) => void };
}

export const SecretInput = ({ field, form, placeholder, inputProp, ...props }: SecretInputProps) => {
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
  };

  const onBlur = (event: any) => {
    if (!field.value && savedMask.current) {
      form.setFieldValue(field.name, savedMask.current);
    }
    savedMask.current = null;
    field.onBlur(event);
  };

  return (
    <Input
      {...props}
      form={form}
      field={{ ...field, onBlur }}
      inputProp={focusProp}
      placeholder={savedMask.current ? t('Type the new value') : placeholder}
    />
  );
};
