import { Link } from 'react-router';
import { hasClips } from '../utils/clips.js';

const linkClass = 'inline-flex min-h-11 items-center text-ink-soft underline-offset-4 hover:text-ink hover:underline';

export default function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-8">
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6">
            <li><Link to="/about" className={linkClass}>About</Link></li>
            <li><Link to="/privacy" className={linkClass}>Privacy</Link></li>
            <li><Link to="/contact" className={linkClass}>Contact</Link></li>
            <li><a href="https://github.com/Kalash098676/SkillBarter" target="_blank" rel="noreferrer" className={linkClass}>GitHub</a></li>
          </ul>
        </nav>
        <p className="text-sm text-ink-soft">
          Photos from <a href="https://www.pexels.com" target="_blank" rel="noreferrer" className="link">Pexels</a>.{hasClips && ' Videos made with AI.'} The people in them are not SkillCircle members.
        </p>
      </div>
    </footer>
  );
}
