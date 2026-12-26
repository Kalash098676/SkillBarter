import { useState } from 'react';
import { api } from '../api/client.js';
import { useAction } from '../hooks/useAction.js';
import ReasonForm from './ReasonForm.jsx';

// Opened from the menu of a card. onClose: closed without sending.
export default function ReportMember({ userId, name, onClose }) {
  const [isSent, setSent] = useState(false);
  const { busy, error, run } = useAction();

  if (isSent) return <p role="status" className="mt-4 text-ink-soft">Report about {name} sent. An admin will review it.</p>;
  return (
    <ReasonForm
      label={`Why are you reporting ${name}?`}
      note="Only admins can see this."
      busy={busy}
      error={error}
      onClose={onClose}
      onSend={async (reason) => {
        if (await run(() => api.post(`/users/${userId}/report`, { reason }))) setSent(true);
      }}
    />
  );
}
