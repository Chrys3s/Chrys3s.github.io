import { describeRegexError, runMatch } from './parserCore';
import type { MatchRequest, MatchResponse } from './parserCore';

// The project's tsconfig targets the DOM, so describe just the worker surface we use here.
interface WorkerScope {
  onmessage: ((event: MessageEvent<MatchRequest>) => void) | null;
  postMessage(message: MatchResponse): void;
}

const scope = self as unknown as WorkerScope;

scope.onmessage = (event) => {
  const { id, source, lines } = event.data;
  try {
    scope.postMessage({ id, ok: true, result: runMatch(source, lines) });
  } catch (error) {
    // Syntax errors happen before any matching starts, so the reply is immediate.
    scope.postMessage({ id, ok: false, message: describeRegexError(error) });
  }
};
