import { fireEvent, render, screen } from '@testing-library/react';
import { Field, Formik } from 'formik';

import { SecretInput } from './SecretInput';

const renderSecretInput = (value: string) =>
  render(
    <Formik initialValues={{ token: value }} onSubmit={vi.fn()}>
      <Field component={SecretInput} name="token" placeholder="Token" />
    </Formik>
  );

describe('<SecretInput />', () => {
  it('clears a masked secret on focus so a new value starts from scratch', () => {
    renderSecretInput('********');
    const input = screen.getByRole('textbox');

    fireEvent.focus(input);

    expect(input).toHaveValue('');
    expect(input).toHaveAttribute('placeholder', 'Type the new value');
  });

  it('keeps what was typed in place of the masked secret', () => {
    renderSecretInput('********');
    const input = screen.getByRole('textbox');

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: 'new-token' } });
    fireEvent.blur(input);

    expect(input).toHaveValue('new-token');
  });

  it('puts the mask back when nothing was typed, so the saved secret is kept', () => {
    renderSecretInput('********abcd');
    const input = screen.getByRole('textbox');

    fireEvent.focus(input);
    fireEvent.blur(input);

    expect(input).toHaveValue('********abcd');
  });

  it('leaves a value that is not masked as it is on focus', () => {
    renderSecretInput('plain-value');
    const input = screen.getByRole('textbox');

    fireEvent.focus(input);

    expect(input).toHaveValue('plain-value');
  });
});
