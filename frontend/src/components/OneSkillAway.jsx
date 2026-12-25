import { useAuth } from '../context/AuthContext.jsx';
import { useApi } from '../hooks/useApi.js';
import SkillIcon from './SkillIcon.jsx';
import { EmptyState, ErrorState, Loading } from './States.jsx';

export default function OneSkillAway({ onFindTeacher }) {
  const { user } = useAuth();
  const { data, error, reload } = useApi('/matches/suggestions');

  let content;
  if (error) content = <ErrorState title="Suggestions did not load" message={error} onRetry={reload} />;
  else if (!data) content = <Loading label="Looking for useful skills" />;
  else if (data.suggestions.length === 0) {
    content = (
      <div className="mt-5">
        <EmptyState>
          {user.wants.length === 0
            ? 'Add something you want to learn, and suggestions will appear here.'
            : 'No single skill opens a new match right now.'}
        </EmptyState>
      </div>
    );
  } else {
    content = (
      <ul className="mt-5">
        {data.suggestions.map((skill) => (
          <li key={skill.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-4">
            <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-teal">
              <SkillIcon name={skill.name} className="size-10" />
            </span>
            <div className="min-w-0 flex-1 basis-40">
              <p className="font-display text-xl font-semibold">{skill.name}</p>
              <p className="text-sm text-ink-soft">
                {skill.newMatches} new {skill.newMatches === 1 ? 'match' : 'matches'} if you could teach it
              </p>
            </div>
            {skill.teachers > 0 ? (
              <button type="button" className="btn btn-quiet" onClick={() => onFindTeacher(skill.id)}>Find a teacher</button>
            ) : (
              <span className="text-sm text-ink-soft">No teacher here yet</span>
            )}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="rounded-3xl border border-line bg-white p-5 sm:p-8">
      <h2 className="text-3xl">One skill away</h2>
      <p className="mt-1 text-ink-soft">Learn one of these, teach it, and more circles open up.</p>
      {content}
    </section>
  );
}
