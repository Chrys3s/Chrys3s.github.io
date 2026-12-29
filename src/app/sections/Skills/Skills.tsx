import { certifications, skillGroups } from '../../content';
import { Tube } from '../../components/Tube';
import styles from './Skills.module.css';

// One mark per field: an eye, a cross, a link and a stair, all bent from the same tube.
const MARKS = {
  watch: { d: 'M60 22A38 38 0 1 1 59.9 22', from: '#0ae448', to: '#abff84' },
  test: { d: 'M26 26L94 94M94 26L26 94', from: '#ff8709', to: '#ffb45e' },
  network: { d: 'M60 60C44 28 16 32 16 60S44 92 60 60S104 32 104 60S76 92 60 60', from: '#00bae2', to: '#86e4f7' },
  build: { d: 'M18 94H46V62H74V30H102', from: '#f79df2', to: '#fee0fc' },
};

export function Skills() {
  return (
    <section id="skills" className={`section ${styles.skills}`}>
      <h2 className="eyebrow">Skills</h2>
      <ul className={styles.fields}>
        {skillGroups.map((group) => {
          const mark = MARKS[group.field];
          return (
            <li key={group.field} data-field={group.field}>
              <svg viewBox="6 6 108 108" aria-hidden="true">
                <Tube d={mark.d} width={22} from={mark.from} to={mark.to} span={[10, 110]} />
              </svg>
              <h3>{group.field}</h3>
              <p>{group.tools.join(', ')}</p>
            </li>
          );
        })}
      </ul>

      <h3 className={styles.certTitle}>Certifications</h3>
      <ul className={styles.certs}>
        {certifications.map((cert) => (
          <li key={cert.name}>
            {cert.name}
            <span>
              {cert.issuer}
              {cert.inProgress ? ', in progress' : ''}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
