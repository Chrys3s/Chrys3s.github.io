// Pure matching, highlighting and CSV logic for the Parser section.
// Kept free of DOM and React so it can run inside the worker and under a plain test script.

export interface MatchRequest {
  id: number;
  source: string;
  lines: readonly string[];
}

export interface GroupSpan {
  /** Zero-based index into MatchResult.columns. */
  column: number;
  start: number;
  end: number;
}

export interface MatchRow {
  key: string;
  /** Zero-based index into the raw log lines. */
  line: number;
  start: number;
  end: number;
  values: string[];
  spans: GroupSpan[];
}

export interface MatchResult {
  columns: string[];
  rows: MatchRow[];
}

export type MatchResponse =
  | { id: number; ok: true; result: MatchResult }
  | { id: number; ok: false; message: string };

export interface HighlightSegment {
  text: string;
  /** -1 outside any match, 0 inside a match but outside any capture group, 1..n capture group column + 1. */
  group: number;
}

export const MAX_MATCHES_PER_LINE = 200;
export const CSV_BOM = '\uFEFF';

const FORMULA_START = /^[=+\-@\t\r]/;
const NEEDS_QUOTING = /[",\r\n\t]|^\s|\s$/;

export function runMatch(source: string, lines: readonly string[]): MatchResult {
  // The "d" flag exposes capture group positions, which the log view needs, and does not change matching.
  const regex = new RegExp(source, 'gd');
  const rows: MatchRow[] = [];
  let columns: string[] | null = null;

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const text = lines[lineIndex];
    regex.lastIndex = 0;
    let found = 0;

    while (found < MAX_MATCHES_PER_LINE) {
      const match = regex.exec(text);
      if (!match) break;
      found += 1;

      const start = match.index;
      const end = start + match[0].length;

      if (columns === null) {
        columns = match.groups ? Object.keys(match.groups) : [];
      }

      let values: string[];
      let spans: GroupSpan[];
      if (columns.length > 0 && match.groups) {
        const groups = match.groups;
        const indices = match.indices?.groups;
        values = columns.map((name) => groups[name] ?? '');
        spans = [];
        columns.forEach((name, column) => {
          const span = indices?.[name];
          if (span) spans.push({ column, start: span[0], end: span[1] });
        });
      } else {
        // Without named groups the whole match is the only column.
        values = [match[0]];
        spans = [{ column: 0, start, end }];
      }

      rows.push({
        key: `${lineIndex}:${start}:${rows.length}`,
        line: lineIndex,
        start,
        end,
        values,
        spans,
      });

      if (end === start) {
        // A zero-length match leaves lastIndex in place; step over one character so exec can progress.
        regex.lastIndex = start + 1;
      }
    }
  }

  return { columns: columns && columns.length > 0 ? columns : ['Match'], rows };
}

export function highlightLine(text: string, rows: readonly MatchRow[]): HighlightSegment[] {
  const length = text.length;
  if (length === 0 || rows.length === 0) return [{ text, group: -1 }];

  const group = new Int16Array(length).fill(-1);
  const size = new Int32Array(length);

  for (const row of rows) {
    const start = Math.max(0, Math.min(length, row.start));
    const end = Math.max(start, Math.min(length, row.end));
    const span = end - start;
    if (span <= 0) continue;

    for (let i = start; i < end; i += 1) {
      if (group[i] === -1) {
        group[i] = 0;
        size[i] = span;
      }
    }

    for (const part of row.spans) {
      const partStart = Math.max(0, Math.min(length, part.start));
      const partEnd = Math.max(partStart, Math.min(length, part.end));
      const partSpan = partEnd - partStart;
      if (partSpan <= 0) continue;
      for (let i = partStart; i < partEnd; i += 1) {
        // Narrower groups win, so nested groups read as the innermost one.
        if (group[i] === 0 || partSpan < size[i]) {
          group[i] = part.column + 1;
          size[i] = partSpan;
        }
      }
    }
  }

  const segments: HighlightSegment[] = [];
  let segStart = 0;
  for (let i = 1; i <= length; i += 1) {
    if (i === length || group[i] !== group[segStart]) {
      segments.push({ text: text.slice(segStart, i), group: group[segStart] });
      segStart = i;
    }
  }
  return segments;
}

export function isFormulaStart(value: string): boolean {
  return FORMULA_START.test(value);
}

function csvCell(value: string): string {
  // Spreadsheets evaluate cells that begin with these characters, so make the cell literal text first.
  const safe = isFormulaStart(value) ? `'${value}` : value;
  return NEEDS_QUOTING.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function toCsv(header: readonly string[], rows: readonly (readonly string[])[]): string {
  return [header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export function describeRegexError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  // V8 formats syntax errors as "Invalid regular expression: /<pattern>/<flags>: <reason>".
  // Drop the echoed pattern, which repeats what the visitor already typed.
  const parsed = /^Invalid regular expression: \/[\s\S]*\/[a-z]*: ([\s\S]+)$/.exec(raw);
  const detail = parsed ? parsed[1] : raw;
  const trimmed = detail.trim().replace(/\.+$/, '');
  if (trimmed.length === 0) return 'The browser could not parse this pattern.';
  return `The pattern could not be parsed: ${trimmed.charAt(0).toLowerCase()}${trimmed.slice(1)}.`;
}
