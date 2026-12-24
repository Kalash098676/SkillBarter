import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import AuthCard from '../components/AuthCard.jsx';
import AuthForm from '../components/AuthForm.jsx';

const fields = [{ name: 'email', label: 'Email', type: 'email', autoComplete: 'email' }];
const footer = <Link to="/login" className="link">Back to log in</Link>;

export default function ForgotPassword() {
  const [sentTo, setSentTo] = useState('');

  if (sentTo) {
    return (
      <AuthCard title="Check your email" footer={footer} intro={`If ${sentTo} has an account, a link is on its way. It works for 1 hour.`}>
        <p className="mt-4 text-ink-soft">Nothing after a few minutes? Look in spam, or check the spelling and try again.</p>
        <button type="button" className="btn btn-quiet mt-5" onClick={() => setSentTo('')}>Try again</button>
      </AuthCard>
    );
  }
  return (
    <AuthForm
      title="Forgot your password?"
      intro="Enter your email and we will send you a link to choose a new one."
      fields={fields}
      submitLabel="Send link"
      busyLabel="Sending"
      onSubmit={async (form) => {
        await api.post('/auth/forgot-password', form);
        setSentTo(form.email.trim());
      }}
      footer={footer}
    />
  );
}
