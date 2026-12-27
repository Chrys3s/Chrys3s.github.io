import {
  ALERTS,
  ALERT_BY_ID,
  ALERT_IDS_IN_ORDER,
  VERDICT_LABEL,
  VERDICT_PHRASE,
  type AlertId,
  type TriageAlert,
  type Verdict,
} from './alerts';

export type Phase = 'shift' | 'handover';
export type FocusTarget = 'alert' | 'feedback' | 'handover';
export type CopyStatus = 'idle' | 'copied' | 'failed';

export interface Answer {
  verdict: Verdict;
  /** Ids of the context checks the visitor had not run when the verdict was committed. */
  skipped: readonly string[];
}

export interface TriageState {
  phase: Phase;
  currentId: AlertId;
  answers: Partial<Record<AlertId, Answer>>;
  /** Check ids currently expanded, per alert. */
  revealed: Partial<Record<AlertId, readonly string[]>>;
  /** Check ids ever expanded, per alert. A check that was opened and closed still counts as run. */
  seen: Partial<Record<AlertId, readonly string[]>>;
  copyStatus: CopyStatus;
  /** Text for the polite live region. */
  announcement: string;
  /** Which heading to move focus to after an action, with a sequence number so repeats still fire. */
  focus: { target: FocusTarget; seq: number };
}

export type TriageAction =
  | { type: 'select'; alertId: AlertId }
  | { type: 'toggle-check'; alertId: AlertId; checkId: string }
  | { type: 'commit'; alertId: AlertId; verdict: Verdict }
  | { type: 'next' }
  | { type: 'finish' }
  | { type: 'copy'; status: Exclude<CopyStatus, 'idle'> }
  | { type: 'restart' };

const TOTAL = ALERTS.length;

function alertPosition(alertId: AlertId): number {
  return ALERT_IDS_IN_ORDER.indexOf(alertId);
}

function introText(alert: TriageAlert): string {
  return `Alert ${alertPosition(alert.id) + 1} of ${TOTAL}: ${alert.title}.`;
}

function movedFocus(state: TriageState, target: FocusTarget): TriageState['focus'] {
  return { target, seq: state.focus.seq + 1 };
}

export function createInitialState(): TriageState {
  return {
    phase: 'shift',
    currentId: ALERT_IDS_IN_ORDER[0],
    answers: {},
    revealed: {},
    seen: {},
    copyStatus: 'idle',
    announcement: '',
    focus: { target: 'alert', seq: 0 },
  };
}

export function answeredCount(state: TriageState): number {
  return ALERTS.reduce((count, alert) => count + (state.answers[alert.id] ? 1 : 0), 0);
}

export function matchedCount(state: TriageState): number {
  return ALERTS.reduce((count, alert) => {
    const answer = state.answers[alert.id];
    return count + (answer && answer.verdict === alert.bestVerdict ? 1 : 0);
  }, 0);
}

export function skippedLabels(alert: TriageAlert, answer: Answer): string[] {
  return alert.checks.filter((check) => answer.skipped.includes(check.id)).map((check) => check.label);
}

/** Next alert in queue order that has no verdict yet, wrapping around, or null when all five are answered. */
export function getNextUnanswered(state: TriageState, fromId: AlertId): AlertId | null {
  const start = alertPosition(fromId);
  for (let offset = 1; offset <= TOTAL; offset += 1) {
    const candidate = ALERT_IDS_IN_ORDER[(start + offset) % TOTAL];
    if (!state.answers[candidate]) return candidate;
  }
  return null;
}

export function reducer(state: TriageState, action: TriageAction): TriageState {
  switch (action.type) {
    case 'select': {
      if (state.phase !== 'shift' || action.alertId === state.currentId) return state;
      const alert = ALERT_BY_ID[action.alertId];
      const answer = state.answers[alert.id];
      const status = answer ? `Your call: ${VERDICT_LABEL[answer.verdict]}.` : 'Not reviewed yet.';
      return {
        ...state,
        currentId: alert.id,
        announcement: `${introText(alert)} ${status}`,
        focus: movedFocus(state, 'alert'),
      };
    }

    case 'toggle-check': {
      const expanded = state.revealed[action.alertId] ?? [];
      const wasOpen = expanded.includes(action.checkId);
      const nextExpanded = wasOpen
        ? expanded.filter((id) => id !== action.checkId)
        : [...expanded, action.checkId];
      const seen = state.seen[action.alertId] ?? [];
      const nextSeen = wasOpen || seen.includes(action.checkId) ? seen : [...seen, action.checkId];
      return {
        ...state,
        revealed: { ...state.revealed, [action.alertId]: nextExpanded },
        seen: { ...state.seen, [action.alertId]: nextSeen },
      };
    }

    case 'commit': {
      const alert = ALERT_BY_ID[action.alertId];
      if (action.alertId !== state.currentId || state.answers[alert.id]) return state;
      const seen = state.seen[alert.id] ?? [];
      const skipped = alert.checks.filter((check) => !seen.includes(check.id)).map((check) => check.id);
      const answer: Answer = { verdict: action.verdict, skipped };
      const matched = action.verdict === alert.bestVerdict;
      const checkNote =
        skipped.length === 0
          ? `You ran all ${alert.checks.length} useful checks.`
          : `You skipped ${skipped.length} useful ${skipped.length === 1 ? 'check' : 'checks'}: ${skippedLabels(alert, answer).join('; ')}.`;
      const result = matched
        ? `Matches my call: ${VERDICT_LABEL[alert.bestVerdict]}.`
        : `Different call. You chose ${VERDICT_LABEL[action.verdict]}. I would ${VERDICT_PHRASE[alert.bestVerdict]}.`;
      return {
        ...state,
        answers: { ...state.answers, [alert.id]: answer },
        announcement: `${result} ${checkNote}`,
        focus: movedFocus(state, 'feedback'),
      };
    }

    case 'next': {
      if (state.phase !== 'shift' || !state.answers[state.currentId]) return state;
      const nextId = getNextUnanswered(state, state.currentId);
      if (!nextId) return state;
      const nextAlert = ALERT_BY_ID[nextId];
      return {
        ...state,
        currentId: nextId,
        announcement: `${introText(nextAlert)} Not reviewed yet.`,
        focus: movedFocus(state, 'alert'),
      };
    }

    case 'finish': {
      if (state.phase !== 'shift' || answeredCount(state) !== TOTAL) return state;
      return {
        ...state,
        phase: 'handover',
        copyStatus: 'idle',
        announcement: `Shift handover. You matched ${matchedCount(state)} of my ${TOTAL} calls.`,
        focus: movedFocus(state, 'handover'),
      };
    }

    case 'copy': {
      return {
        ...state,
        copyStatus: action.status,
        announcement:
          action.status === 'copied'
            ? 'Ticket copied to clipboard.'
            : 'Copy failed. Select the ticket text and copy it manually.',
      };
    }

    case 'restart': {
      const fresh = createInitialState();
      return {
        ...fresh,
        announcement: `Shift reset. ${introText(ALERT_BY_ID[fresh.currentId])} Not reviewed yet.`,
        focus: { target: 'alert', seq: state.focus.seq + 1 },
      };
    }

    default: {
      // Exhaustiveness guard: a new action added to the union must be handled above.
      const neverAction: never = action;
      return neverAction;
    }
  }
}
