import { profile } from '../../content';
import { Padlock } from '../../components/Padlock';
import styles from './Hero.module.css';

const [first, last] = profile.name.split(' ');

export function Hero() {
  return (
    <section id="top" className={styles.hero}>
      <div className={styles.stage}>
        <h1 className={styles.name}>
          <span>{first}</span> <span>{last}</span>
        </h1>
        <Padlock className={styles.lock} />
      </div>
      <div className={styles.foot}>
        <p className="eyebrow">{profile.role}</p>
        <a className="button" data-primary="" href="#contact">
          Get in touch
        </a>
      </div>
    </section>
  );
}
