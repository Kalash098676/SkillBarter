import { useState } from 'react';

const MIN = 10;

// A short text box with send and close, for reports and disputes.
export default function ReasonForm({ label, note, onSend, onClose, busy, error }) {
  const [reason, setReason] = useState('');
  return (
    <form className="mt-4 grid gap-3" onSubmit={(event) => { event.preventDefault(); onSend(reason); }}>
      <label className="grid gap-1.5">
        <span className="font-semibold">{label}</span>
        <textarea rows="3" maxLength={1000} className="rounded-2xl border border-line bg-white px-4 py-3" value={reason} onChange={(event) => setReason(event.target.value)} />
      </label>
      <p className="text-sm text-ink-soft">{note} Write at least {MIN} characters.</p>
      {error && <p role="alert" className="text-danger">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn btn-primary" disabled={busy || reason.trim().length < MIN}>{busy ? 'Sending' : 'Send report'}</button>
        <button type="button" className="btn btn-quiet" onClick={onClose}>Close</button>
      </div>
    </form>
  );
}
