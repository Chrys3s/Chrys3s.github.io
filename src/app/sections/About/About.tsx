import { certifications, education, experience, profile, publication } from '../../content';
import styles from './About.module.css';

const [current, earlier] = experience;

export function About() {
  return (
    <section id="about" className={`section ${styles.about}`}>
      <h2>Experience</h2>
      <p className={styles.lead}>{profile.summary}</p>

      <div className={styles.work}>
        <h3 className={styles.subhead}>Work</h3>
        <div className={styles.workBody}>
          {current && (
            <article className={`${styles.job} ${styles.current}`}>
              <p className={styles.meta}>
                <time>{current.period}</time>
                <span aria-hidden="true"> · </span>
                {current.org}
                <span aria-hidden="true"> · </span>
                {current.place}
              </p>
              <h4 className={styles.jobTitle}>{current.title}</h4>
              <ul className={styles.points}>
                {current.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </article>
          )}
          {earlier && (
            <article className={`${styles.job} ${styles.earlier}`}>
              <p className={styles.meta}>
                <time>{earlier.period}</time>
                <span aria-hidden="true"> · </span>
                {earlier.org}
                <span aria-hidden="true"> · </span>
                {earlier.place}
              </p>
              <h4 className={styles.earlierTitle}>{earlier.title}</h4>
              <ul className={styles.earlierPoints}>
                {earlier.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </article>
          )}
        </div>
      </div>

      <div className={styles.row}>
        <h3 className={styles.subhead}>Education</h3>
        <ul className={styles.entries}>
          {education.map((item) => (
            <li key={item.title} className={styles.entry}>
              <h4 className={styles.entryTitle}>{item.title}</h4>
              <p className={styles.meta}>
                {item.org}
                <span aria-hidden="true"> · </span>
                {item.place}
                <span aria-hidden="true"> · </span>
                <time>{item.period}</time>
              </p>
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.row}>
        <h3 className={styles.subhead}>Publication</h3>
        <article className={styles.publication}>
          <h4 className={styles.entryTitle}>{publication.title}</h4>
          <p className={styles.meta}>
            {publication.publisher}
            <span aria-hidden="true"> · </span>
            {publication.series}
          </p>
          <p className={styles.meta}>
            <span>{publication.event}</span>
          </p>
          <p className={styles.focus}>{publication.focus}</p>
        </article>
      </div>

      <div className={styles.row}>
        <h3 className={styles.subhead}>Certifications</h3>
        <ul className={styles.certs}>
          {certifications.map((cert) => (
            <li key={cert.name} className={styles.cert}>
              <span>{cert.name}</span>
              <span className={styles.certIssuer}>
                {cert.issuer}
                {cert.inProgress ? ', in progress' : ''}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
