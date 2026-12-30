import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { profile } from '../../content';
import resumePdf from '../../../imports/Asmit_Resume.pdf';
import styles from './Chrome.module.css';

const NAV = [
  { label: 'Education', id: 'education' },
  { label: 'Experience', id: 'about' },
  { label: 'Skills', id: 'skills' },
  { label: 'Projects', id: 'projects' },
  { label: 'Contact', id: 'contact' },
];

export function Chrome() {
  const { pathname, hash, key } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [key]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  // Following a link to the hash already in the address bar does not navigate, so scroll by hand.
  const onNav = (id: string) => {
    setOpen(false);
    if (pathname === '/' && hash === `#${id}`) document.getElementById(id)?.scrollIntoView();
  };

  return (
    <>
      <a className={styles.skip} href="#main">
        Skip to content
      </a>
      <header className={styles.header}>
        <Link to="/#top" className={styles.brand} onClick={() => onNav('top')}>
          {profile.name}
        </Link>
        <button
          type="button"
          className={`button ${styles.toggle}`}
          aria-expanded={open}
          aria-controls="site-nav"
          onClick={() => setOpen(!open)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
        <nav id="site-nav" className={styles.nav} data-open={open || undefined} aria-label="Main">
          {NAV.map(({ label, id }) => (
            <Link key={id} to={`/#${id}`} onClick={() => onNav(id)}>
              {label}
            </Link>
          ))}
          <a className={`button ${styles.resume}`} href={resumePdf} target="_blank" rel="noopener noreferrer">
            Resume
          </a>
        </nav>
      </header>
    </>
  );
}
