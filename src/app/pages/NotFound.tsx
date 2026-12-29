import { Link } from 'react-router';
import { usePageTitle } from '../hooks/usePageTitle';
import styles from './NotFound.module.css';

export default function NotFound() {
  usePageTitle('Page not found');

  return (
    <main className={`section ${styles.page}`}>
      <h1 className={styles.heading}>Page not found</h1>
      <Link to="/" className="button" data-primary="">
        Back home
      </Link>
    </main>
  );
}
