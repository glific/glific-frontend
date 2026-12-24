import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Field, Formik } from 'formik';
import * as Yup from 'yup';

import { SecretInput } from './SecretInput';

const renderSecretInput = (value: string, onChange = vi.fn()) =>
  render(
    <Formik
      initialValues={{ token: value }}
      validationSchema={Yup.object({ token: Yup.string().required('Token is required.') })}
      onSubmit={vi.fn()}
    >
      <Field component={SecretInput} name="token" placeholder="Token" onChange={onChange} />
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

  it('puts the mask back when nothing was typed, so the saved secret is kept', async () => {
    const onChange = vi.fn();
    renderSecretInput('********abcd', onChange);
    const input = screen.getByRole('textbox');

    fireEvent.focus(input);
    fireEvent.blur(input);

    expect(input).toHaveValue('********abcd');
    expect(onChange).toHaveBeenCalledWith('********abcd');
    await waitFor(() => expect(screen.queryByText('Token is required.')).not.toBeInTheDocument());
  });

  it('does not let Enter submit the cleared field', () => {
    renderSecretInput('********');
    const input = screen.getByRole('textbox');

    fireEvent.focus(input);
    const notCancelled = fireEvent.keyDown(input, { key: 'Enter' });

    expect(notCancelled).toBe(false);
  });

  it('leaves a value that is not masked as it is on focus', () => {
    renderSecretInput('plain-value');
    const input = screen.getByRole('textbox');

    fireEvent.focus(input);

    expect(input).toHaveValue('plain-value');
  });
});
