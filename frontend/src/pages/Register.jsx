import { Link, useLocation } from 'react-router';
import AuthForm from '../components/AuthForm.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const fields = [
  { name: 'name', label: 'Name', autoComplete: 'name' },
  { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', hint: 'Other members never see this.' },
  { name: 'city', label: 'City', autoComplete: 'address-level2' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password', hint: 'At least 8 characters.' },
];

export default function Register() {
  const { register } = useAuth();
  const { state } = useLocation();
  return (
    <AuthForm
      title="Create your account"
      intro="You start with 2 free credits."
      fields={fields}
      submitLabel="Create account"
      busyLabel="Creating account"
      onSubmit={register}
      footer={<>Already a member? <Link to="/login" state={state} className="link">Log in</Link></>}
    />
  );
}
