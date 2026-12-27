import { useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { interests, skillGroups } from '../../content';
import styles from './Skills.module.css';

function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

// Sentence case for the run of practices, leaving acronyms such as SIEM alone.
function joinPractices(practices: readonly string[]): string {
  return practices
    .map((practice, index) =>
      index === 0 || /^[A-Z]{2}/.test(practice)
        ? practice
        : practice.charAt(0).toLowerCase() + practice.slice(1),
    )
    .join(', ');
}

export function Skills() {
  const [selected, setSelected] = useState(0);

  return (
    <section id="skills" className={`section ${styles.skills}`}>
      <h2>What I reach for</h2>
      <ol className={styles.groups}>
        {skillGroups.map((group, index) => {
          const isSelected = index === selected;
          return (
            <li
              key={group.job}
              className={`${styles.group} ${isSelected ? styles.selected : ''}`}
            >
              <h3>
                <button
                  type="button"
                  className={styles.jobButton}
                  aria-pressed={isSelected}
                  aria-label={
                    isSelected
                      ? `${group.job}, selected`
                      : `Bring ${group.job} to the front`
                  }
                  onClick={() => setSelected(index)}
                >
                  <span aria-hidden="true" className={styles.jobMark}>
                    {isSelected ? <Check size={20} /> : <Plus size={20} />}
                  </span>
                  {group.job}
                </button>
              </h3>
              <div className={styles.groupBody}>
                <ul className={styles.tools}>
                  {group.tools.map((tool) => (
                    <li key={tool} className={styles.tool}>
                      {tool}
                    </li>
                  ))}
                </ul>
                <p className={styles.practices}>{joinPractices(group.practices)}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className={styles.interests}>
        Beyond that, I spend time on {joinList(interests.map((interest) => interest.toLowerCase()))}.
      </p>
    </section>
  );
}
