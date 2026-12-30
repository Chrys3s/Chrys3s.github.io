import '@fontsource-variable/geist-mono/index.css';
import { useEffect } from 'react';
import { NavLink, useParams } from 'react-router';
import { usePageTitle } from '../hooks/usePageTitle';
import { Chrome } from '../sections/Chrome/Chrome';
import { Parser } from '../sections/Parser/Parser';
import { RatchetDemo } from '../sections/Projects/RatchetDemo';
import { StegoDemo } from '../sections/Projects/StegoDemo';
import { Triage } from '../sections/Triage/Triage';
import NotFound from './NotFound';
import styles from './Lab.module.css';

const DEMOS = [
  { id: 'triage', label: 'Triage', title: 'Alert triage', field: 'watch' },
  { id: 'parser', label: 'Parser', title: 'Log parser', field: 'watch' },
  { id: 'm-stego', label: 'M-Stego', title: 'M-Stego', field: 'test' },
  { id: 'bluevault', label: 'BlueVault', title: 'BlueVault', field: 'network' },
];

export default function Lab() {
  const { demo } = useParams();
  const current = DEMOS.find((item) => item.id === demo);
  usePageTitle(current?.title ?? 'Page not found');
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [demo]);

  if (!current) return <NotFound />;

  return (
    <>
      <Chrome />
      <main id="main" tabIndex={-1} className={styles.lab} data-field={current.field}>
        <nav aria-label="Demos" className={styles.tabs}>
          {DEMOS.map((item) => (
            <NavLink key={item.id} to={`/lab/${item.id}`}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        {demo === 'triage' && <Triage />}
        {demo === 'parser' && <Parser />}
        {demo === 'm-stego' && (
          <section className="section">
            <header className={styles.intro}>
              <h1>Hide a message in a picture.</h1>
              <p>One still image here. The project worked on video.</p>
            </header>
            <StegoDemo />
          </section>
        )}
        {demo === 'bluevault' && (
          <section className="section">
            <header className={styles.intro}>
              <h1>Agree a secret in public.</h1>
              <p>X25519 key exchange, then a Double Ratchet with AES-256-GCM. The same flow as the BlueVault app.</p>
            </header>
            <RatchetDemo />
          </section>
        )}
      </main>
    </>
  );
}
