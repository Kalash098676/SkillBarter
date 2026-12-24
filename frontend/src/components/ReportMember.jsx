import { useState } from 'react';
import { api } from '../api/client.js';
import { useAction } from '../hooks/useAction.js';
import ReasonForm from './ReasonForm.jsx';

export default function ReportMember({ userId, name }) {
  const [state, setState] = useState('closed'); // closed | open | sent
  const { busy, error, run } = useAction();

  if (state === 'sent') return <p role="status" className="text-sm text-ink-soft">Report about {name} sent. An admin will review it.</p>;
  if (state === 'closed') {
    return (
      <button type="button" className="min-h-9 justify-self-start text-sm text-ink-soft underline underline-offset-4" onClick={() => setState('open')}>
        Report {name}
      </button>
    );
  }
  return (
    <ReasonForm
      label={`Why are you reporting ${name}?`}
      note="Only admins can see this."
      busy={busy}
      error={error}
      onClose={() => setState('closed')}
      onSend={async (reason) => {
        if (await run(() => api.post(`/users/${userId}/report`, { reason }))) setState('sent');
      }}
    />
  );
}
