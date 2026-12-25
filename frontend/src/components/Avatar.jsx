const COLORS = ['cat-music', 'cat-tech', 'cat-creative', 'cat-languages', 'cat-fitness', 'cat-lifestyle', 'cat-career'];

// The first letter of a name, always in the same colour for the same name.
export default function Avatar({ name, className = 'size-11' }) {
  const sum = [...name].reduce((total, letter) => total + letter.codePointAt(0), 0);
  return (
    <span aria-hidden="true" className={`avatar ${COLORS[sum % COLORS.length]} ${className}`}>
      {name[0].toUpperCase()}
    </span>
  );
}
