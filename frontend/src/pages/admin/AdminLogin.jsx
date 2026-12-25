import { Link, useNavigate } from 'react-router';
import { api } from '../../api/client.js';
import AuthForm from '../../components/AuthForm.jsx';

const fields = [
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'username' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'current-password' },
];

export default function AdminLogin() {
  const navigate = useNavigate();
  return (
    <AuthForm
      title="Admin login"
      intro="For the people who run SkillCircle."
      fields={fields}
      submitLabel="Log in as admin"
      busyLabel="Logging in"
      onSubmit={async (form) => {
        await api.post('/admin/login', form);
        navigate('/admin', { replace: true });
      }}
      footer={<Link to="/" className="link">Back to SkillCircle</Link>}
    />
  );
}
