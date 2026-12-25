import { useState } from 'react';
import { api } from '../../api/client.js';
import ChipPicker from '../../components/ChipPicker.jsx';
import { EmptyState, ErrorState, Loading } from '../../components/States.jsx';
import { usePopup } from '../../context/PopupContext.jsx';
import { useAction } from '../../hooks/useAction.js';
import { useApi } from '../../hooks/useApi.js';
import { formatDayTime } from '../../utils/time.js';

function Report({ report, onChange }) {
  const { busy, error, run } = useAction();
  const { ask } = usePopup();
  const { session, reportedUser } = report;
  const isOpen = report.status === 'open';

  const act = async (question, path, body) => {
    if (!(await ask(question))) return;
    run(async () => {
      await api.post(path, body);
      await onChange();
    });
  };
  const close = (question, action) => act(question, `/admin/reports/${report.id}/close`, { action });

  return (
    <li className="rounded-3xl border border-line bg-white p-5 sm:p-6">
      <h3 className="text-xl break-words">{reportedUser.name}{reportedUser.isBlocked && ' (blocked)'}</h3>
      <p className="text-sm text-ink-soft">Reported by {report.reporter.name}, {formatDayTime(report.createdAt)}</p>
      <blockquote className="mt-3 border-l-4 border-coral-soft pl-4 break-words whitespace-pre-line">{report.reason}</blockquote>
      {session && (
        <p className="mt-3">
          Class: <strong>{session.skill}</strong>, {session.teacher} taught {session.student}, {formatDayTime(session.startTime)}
        </p>
      )}

      {isOpen ? (
        <div className="mt-5 flex flex-wrap gap-3">
          {session ? (
            <>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => close({ title: `Give the credit to ${session.teacher}?`, text: 'This cannot be changed later.', yes: 'Give credit' }, 'pay')}>Pay {session.teacher}</button>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => close({ title: `Return the credit to ${session.student}?`, text: 'This cannot be changed later.', yes: 'Return credit' }, 'refund')}>Refund {session.student}</button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-primary" disabled={busy} onClick={() => close({ title: 'Mark this report as resolved?', yes: 'Mark resolved', isRisky: false }, 'resolve')}>Resolve</button>
              <button type="button" className="btn btn-quiet" disabled={busy} onClick={() => close({ title: 'Dismiss this report?', yes: 'Dismiss report', isRisky: false }, 'dismiss')}>Dismiss</button>
            </>
          )}
          {!reportedUser.isBlocked && reportedUser.role !== 'admin' && (
            <button
              type="button"
              className="btn btn-quiet text-danger"
              disabled={busy}
              onClick={() => act({ title: `Block ${reportedUser.name}?`, text: 'Their open swaps end and held credits are returned.', yes: 'Block' }, `/admin/users/${reportedUser.id}/block`)}
            >
              Block {reportedUser.name}
            </button>
          )}
        </div>
      ) : (
        <p className="mt-3 font-semibold">{report.status === 'dismissed' ? 'Dismissed' : 'Resolved'}</p>
      )}
      {error && <p role="alert" className="mt-3 text-danger">{error}</p>}
    </li>
  );
}

function ReportList({ status }) {
  const { data, error, reload, refresh } = useApi(`/admin/reports?status=${status}`);
  if (error) return <ErrorState title="Reports did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Loading reports" />;
  if (data.reports.length === 0) return <EmptyState>{status === 'open' ? 'No reports are waiting.' : 'No closed reports yet.'}</EmptyState>;
  return (
    <ul className="grid gap-4">
      {data.reports.map((report) => <Report key={report.id} report={report} onChange={refresh} />)}
    </ul>
  );
}

export default function Reports() {
  const [status, setStatus] = useState('open');
  return (
    <section>
      <div className="mb-5">
        <ChipPicker label="Report status" options={[{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }]} selected={[status]} onToggle={setStatus} color="teal" />
      </div>
      <ReportList key={status} status={status} />
    </section>
  );
}
