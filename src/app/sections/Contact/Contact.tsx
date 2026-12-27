import { useState, type FormEvent } from 'react';
import { profile } from '../../content';
import { logEvent, useSession } from '../../session';
import resumeUrl from '../../../imports/Asmit_Resume.pdf';
import styles from './Contact.module.css';

const REASONS = ['SOC role', 'Project or research', 'Something else'] as const;
const VISIBLE = 12;

function formatTime(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

function joinList(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

export function Contact() {
  const events = useSession();
  const [showAll, setShowAll] = useState(false);
  const [reason, setReason] = useState<(typeof REASONS)[number]>('SOC role');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const recent = [...events].reverse();
  const shown = showAll ? recent : recent.slice(0, VISIBLE);
  const hasMore = recent.length > VISIBLE;

  function openLink(kind: string) {
    logEvent('link.open', kind);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) {
      setError('Write a short message first, then open it in your email app.');
      document.getElementById('contact-message')?.focus();
      return;
    }
    setError('');
    const subject = `${reason} enquiry from your portfolio`;
    const body = `${trimmed}\n\nReason: ${reason}`;
    const href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = href;
  }

  const helperId = 'contact-helper';
  const errorId = 'contact-error';

  return (
    <section id="contact" className={`section ${styles.contact}`}>
      <h2>Your visit, as a log</h2>
      <p className={styles.intro}>
        Everything you did on this site was recorded only in this page&apos;s memory. It was
        never sent anywhere, and it disappears when you close it.
      </p>

      <div
        className={styles.logRegion}
        tabIndex={0}
        role="region"
        aria-label="Your visit, recorded as a log"
      >
        <table className={styles.logTable}>
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Event</th>
              <th scope="col">Detail</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr>
                <td colSpan={3}>No events recorded yet.</td>
              </tr>
            ) : (
              shown.map((entry) => (
                <tr key={entry.id}>
                  <td className={styles.time}>{formatTime(entry.at)}</td>
                  <td className={styles.kind}>{entry.kind}</td>
                  <td>{entry.detail}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {hasMore && (
        <button
          type="button"
          className={`button ${styles.logToggle}`}
          aria-expanded={showAll}
          onClick={() => setShowAll((value) => !value)}
        >
          {showAll ? 'Show fewer' : 'Show all'}
        </button>
      )}

      <div className={styles.closing}>
        <div className={styles.ticket}>
          <h3>Open a ticket with me</h3>
          <p className={styles.ticketLine}>
            I am looking for SOC Analyst roles in {joinList(profile.openTo)}.
          </p>
          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.field}>
              <label htmlFor="contact-reason">Reason</label>
              <select
                id="contact-reason"
                name="reason"
                value={reason}
                onChange={(event) =>
                  setReason(event.target.value as (typeof REASONS)[number])
                }
              >
                {REASONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.field}>
              <label htmlFor="contact-message">Message</label>
              <textarea
                id="contact-message"
                name="message"
                rows={5}
                value={message}
                onChange={(event) => {
                  setMessage(event.target.value);
                  if (error) setError('');
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={`${helperId}${error ? ` ${errorId}` : ''}`}
              />
            </div>
            {error && (
              <p id={errorId} className={styles.error} role="alert">
                {error}
              </p>
            )}
            <p id={helperId} className={styles.helper}>
              This opens your email app with the message filled in. Nothing is sent from this page.
            </p>
            <button type="submit" className="button" data-primary="">
              Open in your email app
            </button>
          </form>
        </div>

        <div className={styles.links}>
          <p className={styles.linksHeading}>Or reach me directly</p>
          <ul className={styles.linkList}>
            <li>
              <a
                className={styles.bigLink}
                href={`mailto:${profile.email}`}
                onClick={() => openLink('Email')}
              >
                {profile.email}
              </a>
            </li>
            <li>
              <a
                className={styles.bigLink}
                href={profile.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => openLink('LinkedIn')}
              >
                LinkedIn
              </a>
            </li>
            <li>
              <a
                className={styles.bigLink}
                href={profile.github}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => openLink('GitHub')}
              >
                GitHub
              </a>
            </li>
            <li>
              <a
                className={styles.bigLink}
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => openLink('Resume')}
              >
                Resume (PDF)
              </a>
            </li>
          </ul>
        </div>
      </div>

      <footer className={styles.footer}>
        <p>
          {profile.name} · {profile.location} · {new Date().getFullYear()}
        </p>
      </footer>
    </section>
  );
}
