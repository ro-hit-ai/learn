import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import AuthForm, { rules } from './AuthForm.jsx';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  return (
    <AuthForm
      title="Create your account"
      subtitle="The day you sign up becomes Day 1 of your 30-day plan."
      submitLabel="Start Day 1"
      fields={[
        { name: 'name', label: 'Name', autoComplete: 'name', validate: rules.required('Name') },
        { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', validate: rules.email },
        { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', help: 'At least 8 characters.', validate: rules.newPassword },
      ]}
      onSubmit={async (v) => {
        await register({ name: v.name.trim(), email: v.email.trim(), password: v.password });
        navigate('/', { replace: true });
      }}
      footer={<>Already have an account? <Link className="text-indigo-600 hover:underline dark:text-indigo-400" to="/login">Log in</Link></>}
    />
  );
}
