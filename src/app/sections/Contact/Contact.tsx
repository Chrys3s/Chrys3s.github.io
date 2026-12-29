import { useEffect, useState } from 'react';
import { Padlock } from '../../components/Padlock';
import { profile } from '../../content';
import resumePdf from '../../../imports/Asmit_Resume.pdf';
import styles from './Contact.module.css';

export function Contact() {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2500);
    return () => window.clearTimeout(timer);
  }, [copied]);

  // The link still opens the mail app. Copying covers visitors who have none set up.
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section id="contact" className={`section ${styles.contact}`}>
      <h2 className="eyebrow">Contact</h2>
      <Padlock className={styles.lock} open />
      <div className={styles.body}>
        <p className="statement">Open to SOC roles.</p>
        <p className={styles.places}>Bangalore, Pune, NCR and Mumbai</p>
        <ul>
          <li>
            <a
              className={`button ${styles.email}`}
              data-primary=""
              href={`mailto:${profile.email}`}
              onClick={copyEmail}
            >
              {copied ? 'Copied' : 'Email'}
            </a>
            <span className="visually-hidden" role="status">
              {copied ? 'Email address copied' : ''}
            </span>
          </li>
          <li>
            <a className="button" href={profile.linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
          </li>
          <li>
            <a className="button" href={profile.github} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </li>
          <li>
            <a className="button" href={resumePdf} target="_blank" rel="noopener noreferrer">
              Resume
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
