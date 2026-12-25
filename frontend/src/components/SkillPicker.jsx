import ChipPicker from './ChipPicker.jsx';
import SkillIcon, { categoryClass } from './SkillIcon.jsx';

// blocked: skills already chosen in the other list (teach vs learn).
export default function SkillPicker({ skills, selected, blocked, blockedReason, max, onToggle, fresh, color }) {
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

  return (
    <div className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
      {[...byCategory].map(([category, items]) => (
        <div key={category}>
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
  );
}
