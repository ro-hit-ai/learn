import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AuthForm, { rules } from './AuthForm.jsx';

const fields = [
  { name: 'email', label: 'Email', type: 'email', validate: rules.email },
  { name: 'password', label: 'Password', type: 'password', validate: rules.newPassword },
];

function setup(onSubmit = vi.fn()) {
  render(<AuthForm title="Sign up" submitLabel="Go" fields={fields} onSubmit={onSubmit} footer="" />);
  return onSubmit;
}

// The form calls GET /api/health on mount. Stub fetch with plain functions (not vi.fn spies:
// their result tracking leaves rejected promises unhandled, which fails the "API down" test).
const realFetch = globalThis.fetch;
const healthReturns = (body) => {
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => body });
};
beforeEach(() => healthReturns({ status: 'ok', db: 'up' }));
afterEach(() => {
  globalThis.fetch = realFetch;
});

it('shows field errors and does not submit invalid input', async () => {
  const onSubmit = setup();
  await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
  await userEvent.type(screen.getByLabelText('Password'), 'short');
  await userEvent.click(screen.getByRole('button', { name: 'Go' }));
  expect(screen.getByText(/Enter a valid email/)).toBeInTheDocument();
  expect(screen.getByText(/at least 8 characters \(5\/8\)/)).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

it('submits valid input and puts server field errors next to the field', async () => {
  const err = Object.assign(new Error('An account with this email already exists'), {
    details: { fields: { email: 'This email is already registered' } },
  });
  const onSubmit = setup(vi.fn().mockRejectedValue(err));
  await userEvent.type(screen.getByLabelText('Email'), 'me@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'password123');
  await userEvent.click(screen.getByRole('button', { name: 'Go' }));
  expect(onSubmit).toHaveBeenCalledWith({ email: 'me@example.com', password: 'password123' });
  expect(await screen.findByText('This email is already registered')).toBeInTheDocument();
});

it('can show and hide the password', async () => {
  setup();
  const input = screen.getByLabelText('Password');
  expect(input).toHaveAttribute('type', 'password');
  await userEvent.click(screen.getByRole('button', { name: 'Show password' }));
  expect(input).toHaveAttribute('type', 'text');
});

it('warns when the database is down', async () => {
  healthReturns({ status: 'ok', db: 'down' });
  setup();
  expect(await screen.findByText(/cannot reach MongoDB/)).toBeInTheDocument();
});

it('warns when the API is down', async () => {
  globalThis.fetch = () => Promise.reject(new TypeError('Failed to fetch'));
  setup();
  expect(await screen.findByText(/API server is not running/)).toBeInTheDocument();
});
