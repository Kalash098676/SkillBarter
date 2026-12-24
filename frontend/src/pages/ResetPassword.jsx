import { Link, useNavigate } from 'react-router';
import { api } from '../api/client.js';
import AuthCard from '../components/AuthCard.jsx';
import AuthForm from '../components/AuthForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useLinkToken } from '../hooks/useLinkToken.js';

const fields = [
  { name: 'password', label: 'New password', type: 'password', autoComplete: 'new-password', hint: 'At least 8 characters.' },
];
const footer = <Link to="/forgot-password" className="link">Send a new link</Link>;

export default function ResetPassword() {
  const token = useLinkToken();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();

  if (!token) return <AuthCard title="This link is not complete" intro="Open the link from your email again, or ask for a new one." footer={footer} />;
  return (
    <AuthForm
      title="Choose a new password"
      intro="You will be logged out on all your devices."
      fields={fields}
      submitLabel="Save password"
      busyLabel="Saving"
      onSubmit={async (form) => {
        await api.post('/auth/reset-password', { ...form, token });
        await refreshUser(); // this browser may have been logged in
        navigate('/login', { replace: true, state: { notice: 'Password changed. Log in with your new one.' } });
      }}
      footer={footer}
    />
  );
}
