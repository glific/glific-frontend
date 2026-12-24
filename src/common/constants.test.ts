import * as Yup from 'yup';
import { passwordContainsName, passwordContainsPhone, yupPasswordValidation } from './constants';

const t = (text: string) => text;
const STRONG_PASSWORD = 'Secret12345!';

const errorsFor = async (schema: Yup.AnyObjectSchema, values: Record<string, string>) => {
  try {
    await schema.validate(values, { abortEarly: false });
    return [];
  } catch (error: any) {
    return error.errors as string[];
  }
};

const passwordErrors = (password: string) =>
  errorsFor(Yup.object({ password: yupPasswordValidation(t) }), { password });

describe('yupPasswordValidation', () => {
  test('accepts a password that meets every rule', async () => {
    expect(await passwordErrors(STRONG_PASSWORD)).toEqual([]);
  });

  test('requires a password', async () => {
    expect(await passwordErrors('')).toContain('Input required');
  });

  test('enforces the length limits', async () => {
    expect(await passwordErrors('Secret1234!')).toEqual(['Password must be at least 12 characters long.']);
    expect(await passwordErrors(`${STRONG_PASSWORD}${'a'.repeat(19)}`)).toEqual([
      'Password must be at most 30 characters long.',
    ]);
    expect(await passwordErrors(`Ab1!${'x'.repeat(26)}`)).toEqual([]);
  });

  test('allows only printable ASCII characters', async () => {
    const message = 'Password can only contain English letters, numbers, spaces and keyboard symbols.';

    expect(await passwordErrors('Secret 12345!')).toEqual([]);
    expect(await passwordErrors('Aa1 !"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~')).toEqual([
      'Password must be at most 30 characters long.',
    ]);
    expect(await passwordErrors('Aa1 !"#$%&\'()*+,-./:;<=>?@[')).toEqual([]);
    expect(await passwordErrors('Aa1\\]^_`{|}~xxxx')).toEqual([]);

    const nonPrintable = [
      '\u00E9',
      'e\u0301',
      '\u20AC',
      '\u{1F600}',
      '\u0915\u093F\u0930\u0923',
      '\t',
      '\n',
      '\u00A0',
      '\u200B',
      '\u0000',
      '\u007F',
    ];

    for (const character of nonPrintable) {
      expect(await passwordErrors(`${STRONG_PASSWORD}${character}`)).toEqual([message]);
    }
  });

  test('reports each missing character class', async () => {
    expect(await passwordErrors('SECRET12345!')).toEqual(['Password must contain at least one lowercase letter.']);
    expect(await passwordErrors('secret12345!')).toEqual(['Password must contain at least one uppercase letter.']);
    expect(await passwordErrors('SecretSecret!')).toEqual(['Password must contain at least one number.']);
    expect(await passwordErrors('Secret123456')).toEqual(['Password must contain at least one special character.']);
  });

  test('does not count whitespace as a special character', async () => {
    expect(await passwordErrors('Secret 123456')).toEqual(['Password must contain at least one special character.']);
  });

  test('rejects a password containing a sibling phone or name field', async () => {
    const schema = Yup.object({
      phone: Yup.string(),
      name: Yup.string(),
      password: yupPasswordValidation(t, { phoneField: 'phone', nameField: 'name' }),
    });

    expect(
      await errorsFor(schema, { phone: '+919876543210', name: 'Priya Sharma', password: 'Pass!9876543210' })
    ).toEqual(['Password must not contain your phone number.']);
    expect(
      await errorsFor(schema, { phone: '+919876543210', name: 'Priya Sharma', password: 'SHARMA@pass123' })
    ).toEqual(['Password must not contain your name.']);
    expect(
      await errorsFor(schema, { phone: '+919876543210', name: 'Priya Sharma', password: STRONG_PASSWORD })
    ).toEqual([]);
  });

  test('rejects a password containing a fixed phone or name', async () => {
    const schema = Yup.object({
      password: yupPasswordValidation(t, { phone: '919876543210', name: 'Priya Sharma' }),
    });

    expect(await errorsFor(schema, { password: 'Pw!919876543210' })).toEqual([
      'Password must not contain your phone number.',
    ]);
    expect(await errorsFor(schema, { password: 'Priya#Pass2468' })).toEqual(['Password must not contain your name.']);
  });
});

describe('password identity helpers', () => {
  test('passwordContainsPhone matches the full number or its last 10 digits', () => {
    expect(passwordContainsPhone('x919876543210', '+91 98765 43210')).toBe(true);
    expect(passwordContainsPhone('x9876543210', '919876543210')).toBe(true);
    expect(passwordContainsPhone(STRONG_PASSWORD, '919876543210')).toBe(false);
    expect(passwordContainsPhone(STRONG_PASSWORD, undefined)).toBe(false);
  });

  test('passwordContainsName ignores case and short name parts', () => {
    expect(passwordContainsName('xxPRIYAxx', 'Priya Sharma')).toBe(true);
    expect(passwordContainsName('Al#Secret1234', 'Al Li')).toBe(false);
    expect(passwordContainsName(STRONG_PASSWORD, undefined)).toBe(false);
    expect(passwordContainsName('किरण#Secret12345', 'किरण')).toBe(false);
    expect(passwordContainsName('Renée#Secret123', 'Renée')).toBe(true);
  });
});
