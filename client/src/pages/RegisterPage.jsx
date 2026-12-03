import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AuthForm from './AuthForm.jsx';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  return (
    <AuthForm
      title="Create your account"
      submitLabel="Start Day 1"
      fields={[
        { name: 'name', label: 'Name', autoComplete: 'name' },
        { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
        { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', minLength: 8, help: 'At least 8 characters.' },
      ]}
      onSubmit={async (v) => {
        await register(v);
        navigate('/', { replace: true });
      }}
      footer={<>Already have an account? <Link className="text-indigo-600 hover:underline dark:text-indigo-400" to="/login">Log in</Link></>}
    />
  );
}
