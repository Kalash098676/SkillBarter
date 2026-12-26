import AddSkill from './AddSkill.jsx';
import ChipPicker from './ChipPicker.jsx';
import SkillIcon, { categoryClass } from './SkillIcon.jsx';

const MANY = 8; // a longer list gets the whole width

// blocked: skills already chosen in the other list (teach vs learn).
// onNew(skill): a skill that was not in the list before.
export default function SkillPicker({ skills, categories, selected, blocked, blockedReason, max, onToggle, onNew, fresh, color }) {
  const byCategory = new Map();
  for (const skill of skills) {
    byCategory.set(skill.category, [...(byCategory.get(skill.category) ?? []), skill]);
  }
  const isFull = selected.length >= max;

  const reason = (id) => {
    if (blocked.includes(id)) return blockedReason;
    if (isFull) return `You can choose up to ${max}`;
    return undefined;
  };

  // Chooses the added skill as well, if it still fits.
  function handleAdd(skill) {
    onNew(skill);
    if (selected.includes(skill._id)) return `${skill.name} is already chosen.`;
    if (blocked.includes(skill._id)) return `${skill.name} is already in your other list.`;
    if (isFull) return `${skill.name} is in the list now. You already chose ${max} skills, so remove one first.`;
    onToggle(skill._id);
    return `${skill.name} is chosen. Save your profile to keep it.`;
  }

  return (
    <>
    <div className="grid grid-flow-dense gap-x-8 gap-y-5 sm:grid-cols-2">
      {[...byCategory].map(([category, items]) => (
        <div key={category} className={items.length > MANY ? 'sm:col-span-2' : ''}>
          <h3 className={`mb-2 flex items-center gap-2 text-sm text-(--cat) ${categoryClass('', category)}`}><span className="size-2 rounded-full bg-current" aria-hidden="true" />{category}</h3>
          <ChipPicker
            label={category}
            options={items.map((skill) => ({ value: skill._id, label: skill.name, icon: <SkillIcon name={skill.name} className={`size-5 shrink-0 text-(--cat) ${categoryClass(skill.name, category)}`} />, disabledReason: reason(skill._id) }))}
            selected={selected}
            onToggle={onToggle}
            fresh={fresh}
            color={color}
          />
        </div>
      ))}
    </div>
    <div className="mt-5"><AddSkill categories={categories} onAdd={handleAdd} /></div>
    </>
  );
}
