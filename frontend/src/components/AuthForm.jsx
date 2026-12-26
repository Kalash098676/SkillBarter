import { useEffect, useRef, useState } from 'react';
import { checkField, checkFields } from '../utils/checkField.js';
import AuthCard from './AuthCard.jsx';
import FormField from './FormField.jsx';

// A login-type page with a form. `fields` is a list of FormField props.
// Email and password are checked when a field is left, everything else on submit.
// onSubmit moves to another page or view when it succeeds.
export default function AuthForm({ title, intro, notice, fields, submitLabel, busyLabel, onSubmit, footer }) {
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [failures, setFailures] = useState(0); // goes up with every submit that did not work
  const formRef = useRef(null);

  // The first field to correct, or the button again if no field is to blame.
  useEffect(() => {
    if (failures > 0) (formRef.current.querySelector('[aria-invalid=true]') ?? formRef.current.querySelector('[type=submit]')).focus();
  }, [failures]);

  const setError = (name, text) => setErrors((old) => ({ ...old, [name]: text }));

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const form = Object.fromEntries(new FormData(event.currentTarget));
    const problems = checkFields(fields, form);
    setErrors(problems);
    setMessage('');
    if (Object.keys(problems).length > 0) {
      setFailures(failures + 1);
      return;
    }
    setBusy(true);
    try {
      await onSubmit(form);
    } catch (err) {
      setErrors(err.fields ?? {});
      setMessage(err.message);
      setBusy(false);
      setFailures(failures + 1);
    }
  }

  return (
    <AuthCard title={title} intro={intro} footer={footer}>
      <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-6 grid gap-5">
        {notice && !message && <p role="status" className="rounded-lg bg-brand-soft px-4 py-3">{notice}</p>}
        {message && <p key={failures} role="alert" className="shake rounded-lg bg-danger-soft px-4 py-3 text-danger">{message}</p>}
        {fields.map((field, i) => (
          <div key={field.name} className="rise" style={{ '--delay': `${100 + i * 60}ms` }}>
            <FormField
              error={errors[field.name]}
              onChange={() => errors[field.name] && setError(field.name, '')}
              // A field that is still empty is only passed by, so it gets no complaint.
              onBlur={(event) => event.target.value && ['email', 'password'].includes(field.type) && setError(field.name, checkField(field, event.target.value))}
              {...field}
            />
          </div>
        ))}
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? busyLabel : submitLabel}
        </button>
      </form>
    </AuthCard>
  );
}
