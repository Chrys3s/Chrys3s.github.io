import { experience } from '../../content';
import styles from './About.module.css';

export function About() {
  return (
    <section id="about" className={`section ${styles.about}`}>
      <h2 className="eyebrow">Experience</h2>
      <ul className={styles.jobs}>
        {experience.map((job) => (
          <li key={job.org}>
            <h3>{job.org}</h3>
            <div>
              <p className={styles.title}>{job.title}</p>
              <p>{job.brief}</p>
              <p className={styles.period}>{job.period}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
