import type { ReactNode } from 'react';
import type { Project } from './projectTypes';
import styles from './Projects.module.css';

interface DemoHeaderProps {
  id: string;
  project: Project;
  children: ReactNode;
}

export function DemoHeader({ id, project, children }: DemoHeaderProps) {
  return (
    <header className={styles.demoHeader}>
      <div className={styles.demoTitleRow}>
        <h3 id={id} className={styles.demoName}>
          {project.name}
        </h3>
        <p className={styles.demoPeriod}>{project.period}</p>
      </div>
      <p className={styles.demoSummary}>{project.summary}</p>
      <p className={styles.demoTech}>{project.tech.join(', ')}</p>
      <p className={styles.demoHonesty}>{children}</p>
    </header>
  );
}
