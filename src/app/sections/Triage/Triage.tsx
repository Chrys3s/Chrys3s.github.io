import { useEffect, useReducer, useRef, type KeyboardEvent, type RefObject } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronRight,
  Circle,
  Copy,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { logEvent } from '../../session';
import {
  ALERTS,
  ALERT_BY_ID,
  TICKET_ALERT,
  VERDICT_LABEL,
  VERDICT_ORDER,
  VERDICT_PHRASE,
  buildTicketText,
  type TriageAlert,
  type Verdict,
} from './alerts';
import {
  answeredCount,
  createInitialState,
  getNextUnanswered,
  matchedCount,
  reducer,
  skippedLabels,
  type Answer,
  type TriageState,
} from './state';
import styles from './Triage.module.css';

export function Triage() {
  const [state, dispatch] = useReducer(reducer, undefined, createInitialState);
  const prefersReducedMotion = usePrefersReducedMotion();

  const headingRef = useRef<HTMLHeadingElement>(null);
  const feedbackHeadingRef = useRef<HTMLHeadingElement>(null);
  const handoverHeadingRef = useRef<HTMLHeadingElement>(null);
  const queueListRef = useRef<HTMLOListElement>(null);
  const activeStepRef = useRef<HTMLButtonElement | null>(null);

  const currentAlert = ALERT_BY_ID[state.currentId];
  const currentIndex = ALERTS.findIndex((alert) => alert.id === state.currentId);
  const currentAnswer = state.answers[state.currentId];

  useEffect(() => {
    if (state.focus.seq === 0) return;
    const target =
      state.focus.target === 'feedback'
        ? feedbackHeadingRef.current
        : state.focus.target === 'handover'
          ? handoverHeadingRef.current
          : headingRef.current;
    target?.focus();
  }, [state.focus]);

  // The narrow queue is a horizontal stepper. Keep the open alert in view without moving the page.
  useEffect(() => {
    if (state.phase !== 'shift') return;
    const list = queueListRef.current;
    const step = activeStepRef.current;
    if (!list || !step || list.scrollWidth <= list.clientWidth) return;
    const left = step.offsetLeft - (list.clientWidth - step.offsetWidth) / 2;
    list.scrollTo({ left: Math.max(0, left), behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }, [state.currentId, state.phase, prefersReducedMotion]);

  const commit = (verdict: Verdict) => {
    if (currentAnswer) return;
    logEvent('triage.verdict', `${currentAlert.title}: ${VERDICT_LABEL[verdict]}`);
    dispatch({ type: 'commit', alertId: currentAlert.id, verdict });
  };

  const nextAlertId = currentAnswer ? getNextUnanswered(state, currentAlert.id) : null;

  const advance = () => {
    if (!currentAnswer || state.phase !== 'shift') return;
    if (nextAlertId) {
      dispatch({ type: 'next' });
      return;
    }
    logEvent('triage.complete', `${matchedCount(state)} of 5 matched`);
    dispatch({ type: 'finish' });
  };

  const copyTicket = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard is not available');
      await navigator.clipboard.writeText(buildTicketText(TICKET_ALERT));
      dispatch({ type: 'copy', status: 'copied' });
    } catch {
      dispatch({ type: 'copy', status: 'failed' });
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    if (state.phase !== 'shift' || currentAnswer) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select'))) {
      return;
    }
    const verdict = VERDICT_ORDER.find((_, index) => String(index + 1) === event.key);
    if (!verdict) return;
    event.preventDefault();
    commit(verdict);
  };

  return (
    <section
      id="triage"
      className={`section ${styles.section}`}
      data-tone="night"
      aria-labelledby="triage-heading"
      onKeyDown={handleKeyDown}
    >
      <header className={styles.header}>
        <h2 id="triage-heading">Take a five-alert shift</h2>
        <p className={styles.intro}>
          These are five simulated alerts of the kind I triage in Google Workspace and Wazuh. Most alerts are not
          attacks; the work is reading the context before deciding which ones are.
        </p>
        <p className={styles.note}>
          Simulated data from one overnight shift. Names, hosts and addresses are reserved examples.
        </p>
      </header>

      <p className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {state.announcement}
      </p>

      <div className={styles.surface}>
        {state.phase === 'handover' ? (
          <Handover
            state={state}
            headingRef={handoverHeadingRef}
            onCopy={() => void copyTicket()}
            onRestart={() => dispatch({ type: 'restart' })}
          />
        ) : (
          <>
            <nav className={styles.queue} aria-label="Shift queue">
              <p className={styles.queueHead}>
                <span>Shift queue</span>
                <span className={styles.queueCount}>{answeredCount(state)} of 5 reviewed</span>
              </p>
              <ol className={styles.queueList} ref={queueListRef}>
                {ALERTS.map((alert, index) => {
                  const answer = state.answers[alert.id];
                  const isCurrent = alert.id === state.currentId;
                  const matched = answer !== undefined && answer.verdict === alert.bestVerdict;
                  const statusText = !answer
                    ? 'Not reviewed'
                    : `${matched ? 'Matches' : 'Different'}: ${VERDICT_LABEL[answer.verdict]}`;
                  return (
                    <li key={alert.id} className={styles.queueItem}>
                      <button
                        type="button"
                        ref={isCurrent ? activeStepRef : undefined}
                        className={styles.queueButton}
                        aria-current={isCurrent ? 'true' : undefined}
                        onClick={() => dispatch({ type: 'select', alertId: alert.id })}
                      >
                        <span className={styles.queueTitleRow}>
                          <span className={styles.queueIndex} aria-hidden="true">
                            {index + 1}
                          </span>
                          <span className={styles.queueTitle}>{alert.title}</span>
                        </span>
                        <span className={styles.queueMeta}>
                          {alert.source} · {alert.time}
                        </span>
                        <span className={styles.queueSeverity}>Tool severity: {alert.severity}</span>
                        <span className={styles.queueStatus}>
                          {!answer ? (
                            <Circle size={14} aria-hidden="true" />
                          ) : matched ? (
                            <Check size={14} aria-hidden="true" />
                          ) : (
                            <X size={14} aria-hidden="true" />
                          )}
                          {statusText}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            <div className={styles.detail}>
              <header className={styles.detailHeader}>
                <h3 ref={headingRef} tabIndex={-1} className={`${styles.detailTitle} ${styles.focusTarget}`}>
                  {currentAlert.title}
                </h3>
                <p className={styles.detailMeta}>
                  Alert {currentIndex + 1} of 5 · {currentAlert.source} · {currentAlert.time} · Tool severity:{' '}
                  {currentAlert.severity}
                </p>
              </header>

              <AlertLog alert={currentAlert} verdictRevealed={currentAnswer !== undefined} />

              <AlertChecks
                alert={currentAlert}
                expanded={state.revealed[currentAlert.id] ?? []}
                onToggle={(checkId) => dispatch({ type: 'toggle-check', alertId: currentAlert.id, checkId })}
              />

              <div className={styles.decision}>
                {currentAnswer ? (
                  <Feedback
                    alert={currentAlert}
                    answer={currentAnswer}
                    headingRef={feedbackHeadingRef}
                    hasNext={nextAlertId !== null}
                    onAdvance={advance}
                  />
                ) : (
                  <>
                    <h4 className={styles.blockTitle}>Your call</h4>
                    <p className={styles.blockHint}>
                      Run any checks you want first, then commit. Keys 1, 2 and 3 work while focus is inside this
                      section.
                    </p>
                    <div className={styles.verdicts}>
                      {VERDICT_ORDER.map((verdict, index) => (
                        <button
                          key={verdict}
                          type="button"
                          className={`button ${styles.verdictButton}`}
                          onClick={() => commit(verdict)}
                        >
                          <kbd className={styles.key}>{index + 1}</kbd>
                          <span>{VERDICT_LABEL[verdict]}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function AlertLog({ alert, verdictRevealed }: { alert: TriageAlert; verdictRevealed: boolean }) {
  return (
    <div className={styles.logBlock}>
      <ol className={styles.log} aria-label={`Raw log lines from ${alert.source}`}>
        {alert.lines.map((line, index) => {
          const evidence = verdictRevealed && line.malicious === true;
          return (
            <li key={index} className={styles.logLine} data-evidence={evidence ? 'true' : undefined}>
              {evidence && <span className={styles.evidenceTag}>Key evidence</span>}
              <span className={styles.logText}>{line.text}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

interface AlertChecksProps {
  alert: TriageAlert;
  expanded: readonly string[];
  onToggle: (checkId: string) => void;
}

function AlertChecks({ alert, expanded, onToggle }: AlertChecksProps) {
  return (
    <section className={styles.checks} aria-labelledby="triage-checks-heading">
      <h4 id="triage-checks-heading" className={styles.blockTitle}>
        Context checks
      </h4>
      <p className={styles.blockHint}>
        Optional. Each check reveals one fact the tools already hold. You can commit without them.
      </p>
      <ul className={styles.checkList}>
        {alert.checks.map((check) => {
          const open = expanded.includes(check.id);
          const factId = `triage-${alert.id}-${check.id}-fact`;
          return (
            <li key={check.id} className={styles.checkItem}>
              <button
                type="button"
                className={styles.checkButton}
                aria-expanded={open}
                aria-controls={open ? factId : undefined}
                onClick={() => onToggle(check.id)}
              >
                <ChevronRight className={styles.checkIcon} size={16} aria-hidden="true" />
                <span className={styles.checkLabel}>{check.label}</span>
                <span className={styles.checkAction} aria-hidden="true">
                  {open ? 'Hide' : 'Show'}
                </span>
              </button>
              {open && (
                <p id={factId} className={styles.checkFact}>
                  {check.fact}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

interface FeedbackProps {
  alert: TriageAlert;
  answer: Answer;
  headingRef: RefObject<HTMLHeadingElement>;
  hasNext: boolean;
  onAdvance: () => void;
}

function Feedback({ alert, answer, headingRef, hasNext, onAdvance }: FeedbackProps) {
  const matched = answer.verdict === alert.bestVerdict;
  const alternative = matched ? undefined : alert.alternatives[answer.verdict];
  const skipped = skippedLabels(alert, answer);
  const checkCount = alert.checks.length;
  const checksLine =
    skipped.length === 0
      ? `You ran all ${checkCount} useful ${checkCount === 1 ? 'check' : 'checks'}.`
      : `You skipped ${skipped.length} of ${checkCount} useful ${checkCount === 1 ? 'check' : 'checks'}: ${skipped.join(', ')}. You can still run ${skipped.length === 1 ? 'it' : 'them'} above.`;
  const title = matched
    ? `Matches my call: ${VERDICT_LABEL[alert.bestVerdict]}`
    : alternative?.reasonable
      ? 'A reasonable call, but not the one I would make'
      : 'Not the call I would make';

  return (
    <>
      <h4 ref={headingRef} tabIndex={-1} className={`${styles.blockTitle} ${styles.resultTitle} ${styles.focusTarget}`}>
        {title}
      </h4>
      {!matched && (
        <p className={styles.mismatch}>
          You chose <strong>{VERDICT_LABEL[answer.verdict]}</strong>. I would {VERDICT_PHRASE[alert.bestVerdict]}.
        </p>
      )}
      {!matched && alternative && <p className={styles.altNote}>{alternative.note}</p>}
      <p className={styles.outcome} data-nature={alert.outcome}>
        {alert.outcome === 'benign' ? (
          <ShieldCheck size={16} aria-hidden="true" />
        ) : (
          <ShieldAlert size={16} aria-hidden="true" />
        )}
        <span>{alert.outcome === 'benign' ? 'Benign activity' : 'Malicious activity'}</span>
      </p>
      <dl className={styles.findings}>
        <div className={styles.finding}>
          <dt>My reasoning</dt>
          <dd>{alert.reasoning}</dd>
        </div>
        <div className={styles.finding}>
          <dt>{alert.technique.id ? 'ATT&CK' : 'What the rule looked for'}</dt>
          <dd>
            {alert.technique.id && alert.technique.name && (
              <span className={styles.techId}>
                {alert.technique.id} {alert.technique.name}
              </span>
            )}
            {alert.technique.note}
          </dd>
        </div>
        <div className={styles.finding}>
          <dt>Next step</dt>
          <dd>{alert.nextStep}</dd>
        </div>
        <div className={styles.finding}>
          <dt>Useful checks</dt>
          <dd>{checksLine}</dd>
        </div>
      </dl>
      <div className={styles.actions}>
        <button type="button" className={`button ${styles.primaryButton}`} data-primary onClick={onAdvance}>
          {hasNext ? 'Next alert' : 'Finish shift'}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </div>
    </>
  );
}

interface HandoverProps {
  state: TriageState;
  headingRef: RefObject<HTMLHeadingElement>;
  onCopy: () => void;
  onRestart: () => void;
}

function Handover({ state, headingRef, onCopy, onRestart }: HandoverProps) {
  const matched = matchedCount(state);
  const { ticket, technique } = TICKET_ALERT;
  if (!ticket) return null;

  return (
    <div className={styles.handover}>
      <header className={styles.handoverHead}>
        <h3 ref={headingRef} tabIndex={-1} className={`${styles.handoverTitle} ${styles.focusTarget}`}>
          Shift handover
        </h3>
        <p className={styles.handoverLead}>
          You matched {matched} of my 5 calls. The table compares your calls with mine, and the ticket below is ready
          for the SSH alert I would escalate.
        </p>
      </header>

      <section className={styles.handoverBlock} aria-labelledby="triage-handover-table">
        <h4 id="triage-handover-table" className={styles.blockTitle}>
          Your calls against mine
        </h4>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className="visually-hidden">Your call and my call for each alert</caption>
            <thead>
              <tr>
                <th scope="col">Alert</th>
                <th scope="col">Your call</th>
                <th scope="col">My call</th>
              </tr>
            </thead>
            <tbody>
              {ALERTS.map((alert) => {
                const answer = state.answers[alert.id];
                if (!answer) return null;
                return (
                  <tr key={alert.id}>
                    <th scope="row">{alert.title}</th>
                    <td>{VERDICT_LABEL[answer.verdict]}</td>
                    <td>{VERDICT_LABEL[alert.bestVerdict]}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.handoverBlock} aria-labelledby="triage-handover-ticket">
        <h4 id="triage-handover-ticket" className={styles.blockTitle}>
          Escalation ticket: {ticket.subject}
        </h4>
        <div className={styles.ticket}>
          <dl className={styles.ticketFields}>
            <div className={styles.ticketRow}>
              <dt>Summary</dt>
              <dd>{ticket.summary}</dd>
            </div>
            <div className={styles.ticketRow}>
              <dt>Evidence</dt>
              <dd>{ticket.evidence}</dd>
            </div>
            <div className={styles.ticketRow}>
              <dt>Technique</dt>
              <dd>
                {technique.id && technique.name && (
                  <span className={styles.techId}>
                    {technique.id} {technique.name}
                  </span>
                )}
                {technique.note}
              </dd>
            </div>
            <div className={styles.ticketRow}>
              <dt>Recommended action</dt>
              <dd>{ticket.action}</dd>
            </div>
          </dl>
        </div>
        <div className={styles.actions}>
          <button type="button" className={`button ${styles.primaryButton}`} data-primary onClick={onCopy}>
            <Copy size={18} aria-hidden="true" />
            Copy ticket
          </button>
          <button type="button" className="button" onClick={onRestart}>
            <RotateCcw size={18} aria-hidden="true" />
            Start again
          </button>
          {state.copyStatus !== 'idle' && (
            <p className={styles.copyStatus}>
              {state.copyStatus === 'copied' ? (
                <>
                  <Check size={16} aria-hidden="true" />
                  <span>Copied to clipboard.</span>
                </>
              ) : (
                <>
                  <AlertTriangle size={16} aria-hidden="true" />
                  <span>Copy failed. Select the ticket text above and copy it manually.</span>
                </>
              )}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
