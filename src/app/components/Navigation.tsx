import { Link, useLocation } from 'react-router';
import resumePdf from '../../imports/Asmit_Resume.pdf';

export function Navigation() {
  const location = useLocation();
  // Deep links served from dist/<route>/index.html arrive with a trailing slash,
  // so normalise before comparing against the nav entries.
  const pathname = location.pathname.replace(/\/+$/, '') || '/';

  const navItems = [
    { path: '/home', label: 'HOME', icon: '~' },
    { path: '/about', label: 'ABOUT', icon: 'i' },
    { path: '/skills', label: 'SKILLS', icon: '*' },
    { path: '/projects', label: 'PROJECTS', icon: '#' },
    { path: '/contact', label: 'CONTACT', icon: '@' },
  ];

  return (
    <nav aria-label="Main navigation" className="mb-8 border border-[#00ff00]/30 p-4 bg-black/50">
      <div className="text-xs text-[#00ff00]/90 mb-3">$ ls /navigation/</div>
      <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            aria-current={pathname === item.path ? 'page' : undefined}
            className={`
              font-terminal text-base md:text-lg px-3 md:px-4 py-2 border transition-colors text-center
              ${pathname === item.path
                ? 'border-[#00ff00] bg-[#00ff00]/20 text-[#00ff00]'
                : 'border-[#00ff00]/50 hover:bg-[#00ff00]/10 text-[#00ff00]/90'
              }
            `}
          >
            [{item.icon}] {item.label}
          </Link>
        ))}
        <a
          href={resumePdf}
          target="_blank"
          rel="noopener noreferrer"
          className="font-terminal text-base md:text-lg px-3 md:px-4 py-2 border border-[#00ff00]/50 text-center text-[#00ff00]/90 transition-colors hover:bg-[#00ff00]/10"
        >
          [v] RESUME.PDF
        </a>
      </div>
      <div className="mt-3 text-xs text-[#00ff00]/90">
        Current directory: {pathname}
      </div>
    </nav>
  );
}
