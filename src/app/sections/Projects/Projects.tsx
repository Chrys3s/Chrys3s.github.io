import { projects } from '../../content';
import { DemoHeader } from './DemoHeader';
import { RatchetDemo } from './RatchetDemo';
import { StegoDemo } from './StegoDemo';
import styles from './Projects.module.css';

export function Projects() {
  const stego = projects.find((project) => project.demo === 'stego');
  const ratchet = projects.find((project) => project.demo === 'ratchet');
  const written = projects.filter((project) => project.demo === null);

  return (
    <section id="projects" className={`section ${styles.projects}`} aria-labelledby="projects-title">
      <div className={styles.intro}>
        <h2 id="projects-title">Projects</h2>
        <p className={styles.lead}>
          Two of these come with a small demo of the idea behind them, running in your browser.
        </p>
      </div>

      {stego ? (
        <article className={styles.demo} aria-labelledby="project-m-stego">
          <DemoHeader id="project-m-stego" project={stego}>
            The original project worked on video and compared several algorithms. This is a small illustration
            on one still image, using one algorithm: least-significant-bit substitution.
          </DemoHeader>
          <StegoDemo />
        </article>
      ) : null}

      {ratchet ? (
        <article className={styles.demo} aria-labelledby="project-bluevault">
          <DemoHeader id="project-bluevault" project={ratchet}>
            This is a small illustration of BlueVault's two ideas with toy numbers: first the key exchange,
            then the symmetric half of the Double Ratchet. Real systems use far larger numbers.
          </DemoHeader>
          <RatchetDemo />
        </article>
      ) : null}

      <ul className={styles.list} aria-label="More projects">
        {written.map((project) => (
          <li key={project.id} className={styles.item}>
            <div className={styles.itemHead}>
              <h3 className={styles.itemName}>{project.name}</h3>
              <p className={styles.itemPeriod}>{project.period}</p>
            </div>
            <div className={styles.itemBody}>
              <p className={styles.itemSummary}>{project.summary}</p>
              <p className={styles.itemTech}>{project.tech.join(', ')}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
