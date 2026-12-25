import SkillIcon, { categoryClass } from './SkillIcon.jsx';

// The name of a skill in the colour of its category.
export default function SkillTag({ name, category, as: Tag = 'span' }) {
  return (
    <Tag className={`skill-tag ${categoryClass(name, category)}`}>
      <SkillIcon name={name} className="size-4 shrink-0" />
      {name}
    </Tag>
  );
}
