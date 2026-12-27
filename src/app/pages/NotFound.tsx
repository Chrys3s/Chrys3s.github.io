import { Link } from 'react-router';
import { usePageTitle } from '../hooks/usePageTitle';
import styles from './NotFound.module.css';

export default function NotFound() {
  usePageTitle('Page not found');

  return (
    <main className={`section ${styles.page}`}>
      <h1 className={styles.heading}>Page not found</h1>
      <p className={styles.line}>
        That address matches nothing here. Try one of these instead.
      </p>
      <nav aria-label="Helpful links" className={styles.links}>
        <Link to="/">Home</Link>
        <Link to="/projects">Projects</Link>
        <Link to="/contact">Contact</Link>
      </nav>
    </main>
  );
}
