import { education, publication } from '../../content';
import { Tube } from '../../components/Tube';
import styles from './Education.module.css';

const W = 1360;
const H = 540;
const DECK = 420;
const CENTRE = W / 2;
const HALF = 616;
const PEAK = 40;
const FOOT = 520;

const archY = (x: number) => PEAK + (FOOT - PEAK) * ((x - CENTRE) / HALF) ** 2;
// The control point of a parabola sits as far above its peak as the feet sit below.
const arch = `M${CENTRE - HALF} ${FOOT}Q${CENTRE} ${2 * PEAK - FOOT} ${CENTRE + HALF} ${FOOT}`;
const hangers = Array.from({ length: 21 }, (_, i) => CENTRE + (i - 10) * 52).filter((x) => archY(x) < DECK - 20);

const [masters, bachelors] = education;

export function Education() {
  return (
    <section id="education" className={`section ${styles.education}`}>
      <h2 className="eyebrow">Education</h2>

      <div className={styles.bridge}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Line drawing of the Tyne Bridge in Newcastle">
          <g className={styles.steel}>
            {hangers.map((x) => (
              <path key={x} d={`M${x} ${archY(x)}V${DECK}`} />
            ))}
            <path d={`M0 ${DECK}H${W}`} />
          </g>
          <Tube d={arch} width={40} from="#7a70f0" to="#c9c4ff" span={[60, 1300]} draw="scroll" />
        </svg>
        <p className={styles.city}>Newcastle</p>
      </div>

      <div className={styles.degree}>
        <h3 className="statement">
          M.Sc. in <span className={styles.subject}>Cyber Security</span>
        </h3>
        <p>
          {masters.org}, UK
          <br />
          <span>2022 to 2023</span>
        </p>
      </div>

      <div className={styles.more}>
        <div>
          <h3>B.Tech. with Honors, Cyber Security and Forensics</h3>
          <p>{bachelors.org}</p>
          <p>2018 to 2022</p>
        </div>
        <div>
          <h3>{publication.title}</h3>
          <p>Published by {publication.publisher}</p>
          <p>ICCSDF 2021</p>
        </div>
      </div>
    </section>
  );
}
