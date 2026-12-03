import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AuthForm, { rules } from './AuthForm.jsx';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from ?? '/';
  return (
    <AuthForm
      title="Log in"
      subtitle="Welcome back. Pick up where you left off."
      submitLabel="Log in"
      fields={[
        { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', validate: rules.email },
        { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password', validate: rules.required('Password') },
      ]}
      onSubmit={async (v) => {
        await login({ email: v.email.trim(), password: v.password });
        navigate(from, { replace: true });
      }}
      footer={<>New here? <Link className="text-indigo-600 hover:underline dark:text-indigo-400" to="/register">Create an account</Link></>}
    />
  );
}
