import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Menu, Search, X } from 'lucide-react';
import { profile } from '../../content';
import { logEvent } from '../../session';
import resumePdf from '../../../imports/Asmit_Resume.pdf';
import styles from './Chrome.module.css';

const NAV = [
  { label: 'Triage', id: 'triage' },
  { label: 'Parser', id: 'parser' },
  { label: 'Projects', id: 'projects' },
  { label: 'Experience', id: 'about' },
  { label: 'Skills', id: 'skills' },
  { label: 'Contact', id: 'contact' },
] as const;

type NavId = (typeof NAV)[number]['id'];

interface Command {
  id: string;
  label: string;
  hint: string;
  keywords: string;
  run: () => void;
}

function isMac(): boolean {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
}

export function Chrome() {
  const location = useLocation();
  const navigate = useNavigate();
  const [current, setCurrent] = useState<string>('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [copyStatus, setCopyStatus] = useState<string>('');
  const [copyFailed, setCopyFailed] = useState(false);

  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const searchButtonRef = useRef<HTMLButtonElement | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const mac = useMemo(isMac, []);
  const shortcutLabel = mac ? '⌘ K' : 'Ctrl K';
  const shortcutKey = mac ? 'Meta+K' : 'Control+K';

  // Track the section in the middle band of the viewport, matching Site.tsx.
  useEffect(() => {
    const ids = ['top', ...NAV.map((item) => item.id)];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setCurrent(entry.target.id);
        });
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  const goToSection = useCallback(
    (id: string) => {
      setMenuOpen(false);
      if (location.pathname === '/' && location.hash === `#${id}`) {
        // Delay so a closing dialog does not swallow the scroll.
        window.setTimeout(() => document.getElementById(id)?.scrollIntoView(), 80);
        return;
      }
      navigate({ pathname: '/', hash: `#${id}` });
      if (location.pathname === '/') {
        // Site.tsx also scrolls on hash change; do it now in case the hash is unchanged.
        window.setTimeout(() => document.getElementById(id)?.scrollIntoView(), 0);
      }
    },
    [location.hash, location.pathname, navigate],
  );

  const openExternal = useCallback((url: string, detail: string) => {
    logEvent('link.open', detail);
    window.open(url, '_blank', 'noopener,noreferrer');
  }, []);

  const commands = useMemo<Command[]>(() => {
    const list: Command[] = NAV.map((item) => ({
      id: `go-${item.id}`,
      label: `Go to ${item.label}`,
      hint: 'Section',
      keywords: `${item.label.toLowerCase()} ${item.id}`,
      run: () => goToSection(item.id),
    }));
    list.push(
      {
        id: 'go-top',
        label: 'Go to top',
        hint: 'Section',
        keywords: 'home top hero start',
        run: () => goToSection('top'),
      },
      {
        id: 'open-resume',
        label: 'Open resume',
        hint: 'PDF',
        keywords: 'resume cv pdf download',
        run: () => openExternal(resumePdf, 'Resume PDF from command palette'),
      },
      {
        id: 'copy-email',
        label: 'Copy email address',
        hint: profile.email,
        keywords: `email mail contact ${profile.email}`,
        run: () => {
          // Handled inline in runCommand so the palette stays open to confirm.
        },
      },
      {
        id: 'open-linkedin',
        label: 'Open LinkedIn',
        hint: 'External',
        keywords: 'linkedin profile social',
        run: () => openExternal(profile.linkedin, 'LinkedIn from command palette'),
      },
      {
        id: 'open-github',
        label: 'Open GitHub',
        hint: 'External',
        keywords: 'github code profile social',
        run: () => openExternal(profile.github, 'GitHub from command palette'),
      },
    );
    return list;
  }, [goToSection, openExternal]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) => `${c.label} ${c.keywords}`.toLowerCase().includes(q));
  }, [commands, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, paletteOpen]);

  const closePalette = useCallback(() => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
  }, []);

  const openPalette = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    setQuery('');
    setCopyStatus('');
    setCopyFailed(false);
    logEvent('palette.open', 'Command palette opened');
    dialog.showModal();
    setPaletteOpen(true);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (dialogRef.current?.open) closePalette();
        else openPalette();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [closePalette, openPalette]);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopyFailed(false);
      setCopyStatus(`Email copied: ${profile.email}`);
    } catch {
      setCopyFailed(true);
      setCopyStatus(`Copy did not work. The address is ${profile.email}`);
    }
  };

  const runCommand = (command: Command) => {
    if (command.id === 'copy-email') {
      void copyEmail();
      return;
    }
    closePalette();
    command.run();
  };

  const onDialogClose = () => {
    setPaletteOpen(false);
    searchButtonRef.current?.focus();
  };

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (filtered.length) setActiveIndex((i) => (i + 1) % filtered.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (filtered.length) setActiveIndex((i) => (i - 1 + filtered.length) % filtered.length);
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      if (filtered.length) setActiveIndex(filtered.length - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const command = filtered[activeIndex];
      if (command) runCommand(command);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closePalette();
    }
  };

  const onMenuKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    }
  };

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [menuOpen]);

  const navLink = (item: (typeof NAV)[number], extraClass?: string) => {
    const isCurrent = current === item.id;
    const handleClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
      setMenuOpen(false);
      if (location.pathname === '/' && location.hash === `#${item.id}`) {
        event.preventDefault();
        document.getElementById(item.id)?.scrollIntoView();
      }
    };
    return (
      <Link
        key={item.id}
        to={`/#${item.id}`}
        className={extraClass}
        data-current={isCurrent || undefined}
        aria-current={isCurrent ? 'true' : undefined}
        onClick={handleClick}
      >
        {item.label}
      </Link>
    );
  };

  const activeId = filtered[activeIndex]?.id;

  return (
    <>
      <a className={styles.skipLink} href="#main">
        Skip to main content
      </a>
      <header className={styles.header} onKeyDown={onMenuKeyDown}>
        <div className={styles.bar}>
          <Link
            to="/#top"
            className={styles.brand}
            aria-current={current === 'top' ? 'true' : undefined}
            onClick={(event) => {
              if (location.pathname === '/' && (location.hash === '#top' || location.hash === '')) {
                event.preventDefault();
                window.scrollTo({ top: 0 });
              }
            }}
          >
            {profile.name}
          </Link>

          <nav className={styles.nav} aria-label="Primary">
            {NAV.map((item) => navLink(item, styles.navLink))}
          </nav>

          <div className={styles.actions}>
            <button
              ref={searchButtonRef}
              type="button"
              className={styles.searchButton}
              onClick={openPalette}
              aria-haspopup="dialog"
              aria-keyshortcuts={shortcutKey}
            >
              <Search aria-hidden="true" />
              <span>Search</span>
              <kbd className={styles.kbd}>{shortcutLabel}</kbd>
            </button>
            <button
              ref={menuButtonRef}
              type="button"
              className={styles.menuButton}
              aria-expanded={menuOpen}
              aria-controls="primary-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((value) => !value)}
            >
              {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div ref={menuRef} id="primary-menu" className={styles.menuPanel} hidden={!menuOpen}>
          <nav aria-label="Primary" className={styles.menuNav}>
            {NAV.map((item) => navLink(item, styles.menuLink))}
          </nav>
        </div>
      </header>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby="palette-title"
        onClose={onDialogClose}
        onClick={(event) => {
          if (event.target === dialogRef.current) closePalette();
        }}
      >
        <div className={styles.palette}>
          <p id="palette-title" className={styles.paletteTitle}>
            Search commands
          </p>
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={paletteOpen}
            aria-controls="palette-listbox"
            aria-activedescendant={activeId ? `palette-option-${activeId}` : undefined}
            aria-label="Search commands"
            placeholder="Type a command, for example resume or triage"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            className={styles.paletteInput}
          />
          {copyStatus ? (
            <p className={styles.copyStatus} role="status" data-failed={copyFailed || undefined}>
              {copyStatus}
            </p>
          ) : null}
          {filtered.length > 0 ? (
            <ul id="palette-listbox" role="listbox" aria-label="Commands" className={styles.listbox}>
              {filtered.map((command, index) => {
                const selected = index === activeIndex;
                return (
                  <li
                    key={command.id}
                    id={`palette-option-${command.id}`}
                    role="option"
                    aria-selected={selected}
                    className={selected ? styles.optionActive : styles.option}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => runCommand(command)}
                  >
                    <span>{command.label}</span>
                    <span className={styles.optionHint}>{command.hint}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className={styles.empty} role="status">
              No matching commands. Try “resume” or “triage”.
            </p>
          )}
          <p className={styles.paletteHint}>
            Use the arrow keys to move, Enter to run, and Escape to close.
          </p>
        </div>
      </dialog>
    </>
  );
}
