import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { usePopup } from '../context/PopupContext.jsx';
import { clearStored } from '../utils/storage.js';
import FormField from './FormField.jsx';

// Shown inside the pop-up.
function DeleteForm() {
  const { deleteAccount } = useAuth();
  const { show } = usePopup();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState({ field: '', message: '' });

  async function handleSubmit(event) {
    event.preventDefault();
    const dialog = event.currentTarget.closest('dialog');
    if (busy) return;
    if (!password) return setError({ field: 'Enter your password', message: '' });
    setBusy(true);
    setError({ field: '', message: '' });
    try {
      await deleteAccount(password);
      clearStored();
      dialog.close(); // RequireLogin has already opened the login page
      show({ title: 'Your account was deleted', text: 'You can join again at any time with a new account.' });
    } catch (err) {
      setError(err.fields?.password ? { field: err.fields.password, message: '' } : { field: '', message: err.message });
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <ul className="mb-5 grid list-disc gap-1.5 pl-5">
        <li>Your profile, credits, the messages you sent and the reviews about you are removed.</li>
        <li>Your open swaps and future classes are cancelled, also for the other members.</li>
        <li>Finished classes and the reviews you wrote stay, under the name “Deleted member”.</li>
      </ul>
      <FormField label="Your password" type="password" autoComplete="current-password" value={password} error={error.field} onChange={(event) => setPassword(event.target.value)} />
      {error.message && <p role="alert" className="mt-3 text-danger">{error.message}</p>}
      <button type="submit" className="btn btn-danger mt-4" disabled={busy}>{busy ? 'Deleting' : 'Delete my account'}</button>
    </form>
  );
}

export default function DeleteAccount() {
  const { show } = usePopup();
  const open = () => show({
    isQuestion: true, // the member asked for it, so it opens at once
    title: 'Delete your account?',
    text: 'This cannot be undone.',
    content: <DeleteForm />,
    actions: [{ label: 'Keep my account', focus: true }],
  });
  return (
    <section className="card mt-10 flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
      <div>
        <h2 className="text-xl">Delete account</h2>
        <p className="mt-1 text-ink-soft">Removes your personal data for good.</p>
      </div>
      <button type="button" className="btn btn-quiet text-danger" onClick={open}>Delete account</button>
    </section>
  );
}
