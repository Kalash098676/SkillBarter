// Three rings, in the colours of a circle, that spread once around the children:
// a new swap started.
export default function Burst({ children, className = '' }) {
  return (
    <span className={`burst ${className}`}>
      {['border-coral', 'border-sun', 'border-teal'].map((color, i) => (
        <span key={color} className={`burst-ring ${color}`} style={{ '--delay': `${250 + i * 110}ms` }} aria-hidden="true" />
      ))}
      {children}
    </span>
  );
}
