import { Link } from 'react-router';
import { projects } from '../../content';
import styles from './Projects.module.css';

export function Projects() {
  return (
    <section id="projects" className={`section ${styles.projects}`}>
      <h2 className="eyebrow">Projects</h2>

      <div className={styles.feature}>
        <p className="statement">Five alerts. Which are real?</p>
        <Link className="button" data-primary="" to="/lab/triage">
          Take the shift
        </Link>
      </div>

      <ul className={styles.list}>
        {projects.map((project) => (
          <li key={project.id} data-field={project.field}>
            <h3>{project.name}</h3>
            <p className={styles.brief}>{project.brief}</p>
            <p className={styles.field}>{project.field}</p>
            {project.demo ? (
              <Link className="button" to={`/lab/${project.demo}`} aria-label={`Try ${project.name}`}>
                Try it
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
