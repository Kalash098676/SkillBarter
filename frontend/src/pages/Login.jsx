import { Link, useLocation } from 'react-router';
import AuthForm from '../components/AuthForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const fields = [
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
];

export default function Login() {
  const { login } = useAuth();
  const { state } = useLocation();
  return (
    <AuthForm
      title="Welcome back"
      intro="Log in to see your circle."
      notice={state?.notice}
      fields={fields}
      submitLabel="Log in"
      busyLabel="Logging in"
      onSubmit={login}
      footer={
        <>
          New here? <Link to="/register" state={state} className="link">Create an account</Link>
          <br />
          <Link to="/forgot-password" className="link mt-1 inline-flex min-h-11 items-center">Forgot your password?</Link>
        </>
      }
    />
  );
}
