import { useState } from 'react';
import { api } from '../../api/client.js';
import FormField from '../../components/FormField.jsx';
import { EmptyState, ErrorState, Loading } from '../../components/States.jsx';
import { usePopup } from '../../context/PopupContext.jsx';
import { useAction } from '../../hooks/useAction.js';
import { useApi } from '../../hooks/useApi.js';

function Member({ user, onChange }) {
  const { busy, error, run } = useAction();
  const { ask } = usePopup();
  async function toggle() {
    const question = user.isBlocked
      ? { title: `Unblock ${user.name}?`, text: 'They can log in and swap again.', yes: 'Unblock', isRisky: false }
      : { title: `Block ${user.name}?`, text: 'Their open swaps end and held credits are returned.', yes: 'Block' };
    if (!(await ask(question))) return;
    run(async () => {
      await api.post(`/admin/users/${user.id}/${user.isBlocked ? 'unblock' : 'block'}`);
      await onChange();
    });
  }
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-4 first:border-0">
      <div className="min-w-0">
        <p className="font-semibold break-words">{user.name}</p>
        <p className="text-sm text-ink-soft">
          {[user.city, user.role === 'admin' && 'Admin', user.isBlocked && 'Blocked'].filter(Boolean).join(', ')}
        </p>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      </div>
      {user.role !== 'admin' && (
        <button type="button" className={`btn btn-quiet ${user.isBlocked ? '' : 'text-danger'}`} disabled={busy} onClick={toggle}>
          {user.isBlocked ? 'Unblock' : 'Block'}
        </button>
      )}
    </li>
  );
}

function MemberList({ search }) {
  const { data, error, reload, refresh } = useApi(`/admin/users?q=${encodeURIComponent(search)}`);
  if (error) return <ErrorState title="Members did not load" message={error} onRetry={reload} />;
  if (!data) return <Loading label="Loading members" />;
  if (data.users.length === 0) return <EmptyState>No member has “{search}” in their name.</EmptyState>;
  return (
    <>
      <ul>{data.users.map((user) => <Member key={user.id} user={user} onChange={refresh} />)}</ul>
      {data.hasMore && <p className="pt-4 text-ink-soft">Only the newest 50 are shown. Search by name to find others.</p>}
    </>
  );
}

export default function Members() {
  const [search, setSearch] = useState('');
  return (
    <section className="rounded-3xl border border-line bg-white p-5 sm:p-8">
      <form
        className="mb-4 flex flex-wrap items-end gap-3"
        onSubmit={(event) => { event.preventDefault(); setSearch(new FormData(event.currentTarget).get('q').trim()); }}
      >
        <div className="min-w-0 flex-1 basis-52"><FormField label="Search by name" name="q" type="search" /></div>
        <button type="submit" className="btn btn-quiet">Search</button>
      </form>
      <MemberList key={search} search={search} />
    </section>
  );
}
