import { useState } from 'react';
import AuthCard from './AuthCard.jsx';
import FormField from './FormField.jsx';

// A login-type page with a form. `fields` is a list of FormField props.
// onSubmit moves to another page or view when it succeeds.
export default function AuthForm({ title, intro, notice, fields, submitLabel, busyLabel, onSubmit, footer }) {
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setErrors({});
    setMessage('');
    try {
      await onSubmit(form);
    } catch (err) {
      setErrors(err.fields ?? {});
      setMessage(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthCard title={title} intro={intro} footer={footer}>
      <form onSubmit={handleSubmit} noValidate className="mt-6 grid gap-5">
        {notice && !message && <p role="status" className="rounded-lg bg-brand-soft px-4 py-3">{notice}</p>}
        {message && <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-danger">{message}</p>}
        {fields.map((field, i) => (
          <div key={field.name} className="rise" style={{ '--delay': `${100 + i * 60}ms` }}><FormField error={errors[field.name]} {...field} /></div>
        ))}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? busyLabel : submitLabel}
        </button>
      </form>
    </AuthCard>
  );
}
