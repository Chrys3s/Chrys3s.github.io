import { useSyncExternalStore } from 'react';

export type SessionKind =
  | 'session.start'
  | 'section.view'
  | 'triage.verdict'
  | 'triage.complete'
  | 'parser.match'
  | 'parser.export'
  | 'demo.stego'
  | 'demo.ratchet'
  | 'palette.open'
  | 'link.open';

export interface SessionEvent {
  id: number;
  at: Date;
  kind: SessionKind;
  detail: string;
}

const LIMIT = 200;

// Held in memory only: the site tells visitors that nothing they do leaves the page.
let events: SessionEvent[] = [
  { id: 0, at: new Date(), kind: 'session.start', detail: 'Page opened' },
];
const listeners = new Set<() => void>();

export function logEvent(kind: SessionKind, detail: string) {
  const last = events[events.length - 1];
  if (last && last.kind === kind && last.detail === detail) return;
  events = [...events, { id: (last?.id ?? 0) + 1, at: new Date(), kind, detail }].slice(-LIMIT);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSession(): SessionEvent[] {
  return useSyncExternalStore(subscribe, () => events);
}
