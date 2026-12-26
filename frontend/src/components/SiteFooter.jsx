import { Link } from 'react-router';
import Logo from './Logo.jsx';

const linkClass = 'inline-flex min-h-11 min-w-11 items-center text-ink-soft underline-offset-4 hover:text-ink hover:underline';

export default function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-4 px-4 py-8">
        <div>
          <Logo />
          <p className="text-ink-soft">Teach an hour, learn an hour.</p>
        </div>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-6">
            <li><Link to="/about" className={linkClass}>About</Link></li>
            <li><Link to="/privacy" className={linkClass}>Privacy</Link></li>
            <li><Link to="/contact" className={linkClass}>Contact</Link></li>
            <li><a href="https://github.com/Kalash098676/SkillBarter" target="_blank" rel="noreferrer" className={linkClass}>GitHub</a></li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
