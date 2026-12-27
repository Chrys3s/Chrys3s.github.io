import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, CSSProperties, KeyboardEvent } from 'react';
import { Check, TriangleAlert } from 'lucide-react';
import { profile, publication } from '../../content';
import { logEvent } from '../../session';
import { PARSER_LINES, PRESETS } from './logs';
import type { ParserPreset } from './logs';
import { CSV_BOM, describeRegexError, highlightLine, toCsv } from './parserCore';
import type { HighlightSegment, MatchRequest, MatchResponse, MatchResult, MatchRow } from './parserCore';
import styles from './Parser.module.css';

const DEBOUNCE_MS = 120;
const TIMEOUT_MS = 300;
const SETTLE_LOG_MS = 1000;
const COLUMN_SWATCHES = 5;
const DEFAULT_PRESET = PRESETS[0];

const EMPTY_PATTERN_MESSAGE = 'Enter a pattern to run.';
const TIMEOUT_MESSAGE =
  'This pattern took longer than 300 ms, so the match was stopped and the matcher was restarted. Some patterns backtrack badly; try making the wildcards more specific.';

interface RunMeta {
  source: string;
  animate: boolean;
  presetLabel?: string;
}

interface DisplayResult {
  columns: string[];
  rows: MatchRow[];
  /** Bumped only for animated results so untouched rows keep their DOM node. */
  generation: number;
  animated: boolean;
}

interface Outcome {
  ok: boolean;
  detail: string;
}

function shorten(source: string, limit = 48): string {
  return source.length > limit ? `${source.slice(0, limit - 1)}…` : source;
}

function describeOutcome(result: MatchResult, label: string): string {
  const linesHit = new Set(result.rows.map((row) => row.line)).size;
  const rowWord = result.rows.length === 1 ? 'row' : 'rows';
  const lineWord = linesHit === 1 ? 'line' : 'lines';
  return `${label}: ${result.rows.length} ${rowWord} from ${linesHit} ${lineWord}`;
}

function countLabel(rows: readonly MatchRow[]): string {
  const linesHit = new Set(rows.map((row) => row.line)).size;
  const rowWord = rows.length === 1 ? 'row' : 'rows';
  const lineWord = linesHit === 1 ? 'line' : 'lines';
  return `${rows.length} ${rowWord} from ${linesHit} ${lineWord}`;
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** A line sample drawn in the same stroke style as the matching capture group in the log. */
function Swatch({ styleIndex }: { styleIndex: number }) {
  const base = {
    className: styles.swatch,
    width: 24,
    height: 8,
    viewBox: '0 0 24 8',
    'aria-hidden': true,
    focusable: 'false' as const,
  };
  switch (styleIndex) {
    case 2:
      return (
        <svg {...base}>
          <line x1="1" y1="4" x2="23" y2="4" strokeDasharray="5 2.5" />
        </svg>
      );
    case 3:
      return (
        <svg {...base}>
          <line x1="1.5" y1="4" x2="22.5" y2="4" strokeDasharray="0.1 4" strokeLinecap="round" />
        </svg>
      );
    case 4:
      return (
        <svg {...base}>
          <line x1="1" y1="2.5" x2="23" y2="2.5" />
          <line x1="1" y1="5.5" x2="23" y2="5.5" />
        </svg>
      );
    case 5:
      return (
        <svg {...base}>
          <path d="M1 4 Q 2.5 1 4 4 T 7 4 T 10 4 T 13 4 T 16 4 T 19 4 T 22 4 T 25 4" />
        </svg>
      );
    default:
      return (
        <svg {...base}>
          <line x1="1" y1="4" x2="23" y2="4" />
        </svg>
      );
  }
}

export function Parser() {
  const [pattern, setPattern] = useState(DEFAULT_PRESET.pattern);
  const [display, setDisplay] = useState<DisplayResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<{ line: number; rowKey?: string } | null>(null);
  const [exported, setExported] = useState<string | null>(null);

  const workerRef = useRef<Worker | null>(null);
  const seqRef = useRef(0);
  const timeoutRef = useRef<number | null>(null);
  const debounceRef = useRef<number | null>(null);
  const logTimerRef = useRef<number | null>(null);
  const outcomeRef = useRef<Outcome | null>(null);
  const generationRef = useRef(0);
  const metaRef = useRef<RunMeta>({ source: DEFAULT_PRESET.pattern, animate: false });

  const handleMessage = useCallback((event: MessageEvent<MatchResponse>) => {
    const data = event.data;
    if (data.id !== seqRef.current) return;
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    const meta = metaRef.current;
    if (!data.ok) {
      outcomeRef.current = { ok: false, detail: '' };
      setError(data.message);
      return;
    }

    const { result } = data;
    const label = meta.presetLabel ? `Preset "${meta.presetLabel}"` : `Pattern "${shorten(meta.source)}"`;
    outcomeRef.current = { ok: true, detail: describeOutcome(result, label) };

    setError(null);
    setActive(null);
    setExported(null);
    const animated = meta.animate && !prefersReducedMotion();
    if (animated) generationRef.current += 1;
    setDisplay({
      columns: result.columns,
      rows: result.rows,
      generation: generationRef.current,
      animated,
    });
    if (meta.presetLabel) logEvent('parser.match', outcomeRef.current.detail);
  }, []);

  const attachWorker = useCallback(() => {
    const worker = new Worker(new URL('./match.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = handleMessage;
    worker.onerror = () => {
      if (workerRef.current === worker) {
        worker.terminate();
        workerRef.current = null;
      }
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      // Invalidate the crashed request so a late reply cannot land on a newer one.
      seqRef.current += 1;
      outcomeRef.current = { ok: false, detail: '' };
      setError('The matcher stopped unexpectedly and was restarted. Try a simpler pattern.');
    };
    return worker;
  }, [handleMessage]);

  const cancelInFlight = useCallback(() => {
    seqRef.current += 1;
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const clearLogTimer = useCallback(() => {
    if (logTimerRef.current !== null) {
      window.clearTimeout(logTimerRef.current);
      logTimerRef.current = null;
    }
  }, []);

  const dispatch = useCallback(
    (source: string, animate: boolean, presetLabel?: string) => {
      if (debounceRef.current !== null) {
        window.clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      cancelInFlight();
      outcomeRef.current = null;

      if (!workerRef.current) workerRef.current = attachWorker();
      const id = seqRef.current;
      metaRef.current = { source, animate, presetLabel };
      setError(null);
      const request: MatchRequest = { id, source, lines: PARSER_LINES };
      workerRef.current.postMessage(request);

      timeoutRef.current = window.setTimeout(() => {
        if (seqRef.current !== id) return;
        timeoutRef.current = null;
        // Stop the runaway worker and drop it; the next request starts a fresh one.
        seqRef.current += 1;
        const stuck = workerRef.current;
        workerRef.current = null;
        stuck?.terminate();
        outcomeRef.current = { ok: false, detail: '' };
        setError(TIMEOUT_MESSAGE);
      }, TIMEOUT_MS);
    },
    [attachWorker, cancelInFlight],
  );

  useEffect(() => {
    dispatch(DEFAULT_PRESET.pattern, true);
    return () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current);
      if (logTimerRef.current !== null) window.clearTimeout(logTimerRef.current);
      workerRef.current?.terminate();
      workerRef.current = null;
    };
  }, [dispatch]);

  function scheduleSettledLog() {
    clearLogTimer();
    logTimerRef.current = window.setTimeout(() => {
      logTimerRef.current = null;
      const outcome = outcomeRef.current;
      if (outcome?.ok) logEvent('parser.match', outcome.detail);
    }, SETTLE_LOG_MS);
  }

  function handlePatternChange(event: ChangeEvent<HTMLTextAreaElement>) {
    const value = event.target.value;
    setPattern(value);
    setError(null);
    outcomeRef.current = null;
    clearLogTimer();
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }

    if (value.trim() === '') {
      // An empty pattern matches at every position, which is noise rather than a useful result.
      cancelInFlight();
      setExported(null);
      setError(EMPTY_PATTERN_MESSAGE);
      return;
    }

    setExported(null);
    debounceRef.current = window.setTimeout(() => {
      debounceRef.current = null;
      dispatch(value, false);
    }, DEBOUNCE_MS);
    scheduleSettledLog();
  }

  function handlePatternKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey) return;
    event.preventDefault();
    if (pattern.trim() === '') {
      setError(EMPTY_PATTERN_MESSAGE);
      return;
    }
    dispatch(pattern, false);
    if (logTimerRef.current === null) scheduleSettledLog();
  }

  function choosePreset(preset: ParserPreset) {
    clearLogTimer();
    setPattern(preset.pattern);
    setExported(null);
    dispatch(preset.pattern, true, preset.label);
  }

  function exportCsv() {
    if (!display || display.rows.length === 0) return;
    const csv = CSV_BOM + toCsv(display.columns, display.rows.map((row) => row.values));
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'parsed-logs.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    // Give the download a moment to start reading the blob before releasing it.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    const rowWord = display.rows.length === 1 ? 'row' : 'rows';
    const columnWord = display.columns.length === 1 ? 'column' : 'columns';
    logEvent('parser.export', `Exported ${display.rows.length} ${rowWord} and ${display.columns.length} ${columnWord} to parsed-logs.csv`);
    setExported(`Exported ${display.rows.length} ${rowWord} to parsed-logs.csv.`);
  }

  const rowsByLine = useMemo(() => {
    const map = new Map<number, MatchRow[]>();
    if (!display) return map;
    for (const row of display.rows) {
      const list = map.get(row.line);
      if (list) list.push(row);
      else map.set(row.line, [row]);
    }
    return map;
  }, [display]);

  const markLine = (line: number) =>
    setActive((prev) => (prev && prev.rowKey === undefined && prev.line === line ? prev : { line }));
  const unmarkLine = (line: number) =>
    setActive((prev) => (prev && prev.rowKey === undefined && prev.line === line ? null : prev));
  const markRow = (row: MatchRow) => setActive({ line: row.line, rowKey: row.key });
  const unmarkRow = (row: MatchRow) => setActive((prev) => (prev?.rowKey === row.key ? null : prev));

  const hasRows = Boolean(display && display.rows.length > 0);
  const describedBy = error ? 'parser-error parser-hint' : 'parser-hint';
  const statusText = error && display
    ? `Last working pattern: ${countLabel(display.rows)}.`
    : display
      ? `${countLabel(display.rows)}.`
      : error
        ? 'No result yet.'
        : 'Matching…';

  return (
    <section id="parser" className={`section ${styles.parser}`} aria-labelledby="parser-title">
      <div className={styles.intro}>
        <h2 id="parser-title">The paper, running</h2>
        <div className={styles.introText}>
          <p className={styles.lead}>
            In 2021 I published a systematic approach for analysing log files using string matching and regular
            expressions. This is a small illustration of the idea: a pattern turns the raw log into a table.
          </p>
          <p className={styles.citation}>
            {profile.name}. <cite>{publication.title}</cite>. {publication.publisher}, {publication.series}.{' '}
            {publication.event}.
          </p>
          <p className={styles.demoNote}>
            The log is made up for this demo and uses reserved example addresses. Patterns run in your browser,
            and nothing you type leaves the page.
          </p>
        </div>
      </div>

      <div className={styles.presets} role="group" aria-label="Preset patterns">
        {PRESETS.map((preset) => {
          const pressed = preset.pattern === pattern;
          return (
            <button
              key={preset.id}
              type="button"
              className={styles.preset}
              aria-pressed={pressed}
              onClick={() => choosePreset(preset)}
            >
              <span className={styles.presetMark} aria-hidden="true">
                {pressed ? <Check size={16} strokeWidth={2.5} /> : null}
              </span>
              {preset.label}
            </button>
          );
        })}
      </div>

      <div className={styles.workbench}>
        <div className={styles.engine}>
          <label className={styles.panelTitle} htmlFor="parser-pattern">
            Pattern
          </label>
          <textarea
            id="parser-pattern"
            className={styles.patternInput}
            value={pattern}
            onChange={handlePatternChange}
            onKeyDown={handlePatternKeyDown}
            rows={5}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
          />
          {error ? (
            <p id="parser-error" className={styles.error} role="alert">
              <TriangleAlert size={16} aria-hidden="true" />
              <span>
                {error}
                {display ? ' The log and table still show the last working pattern.' : ''}
              </span>
            </p>
          ) : null}
          <p id="parser-hint" className={styles.hint}>
            Named groups such as <code>{'(?<user>…)'}</code> become table columns. Changes run as you type;
            press Enter to run at once.
          </p>
        </div>

        <div className={`${styles.panel} ${styles.logPanel}`}>
          <h3 className={styles.panelTitle}>Raw log</h3>
          <ol className={styles.rawLog} aria-label="Raw log lines">
            {PARSER_LINES.map((line, lineIndex) => {
              const lineRows = rowsByLine.get(lineIndex);
              const segmented = lineRows && lineRows.length > 0;
              const segments: HighlightSegment[] =
                display && segmented ? highlightLine(line, lineRows) : [{ text: line, group: -1 }];
              return (
                <li
                  key={lineIndex}
                  className={styles.rawLine}
                  data-active={active?.line === lineIndex ? 'true' : undefined}
                  tabIndex={hasRows && segmented ? 0 : undefined}
                  onMouseEnter={() => segmented && markLine(lineIndex)}
                  onMouseLeave={() => segmented && unmarkLine(lineIndex)}
                  onFocus={() => segmented && markLine(lineIndex)}
                  onBlur={() => segmented && unmarkLine(lineIndex)}
                >
                  <span className={styles.lineNo} aria-hidden="true">
                    {String(lineIndex + 1).padStart(2, '0')}
                  </span>
                  <code className={styles.rawText}>
                    {segments.map((segment, segIndex) => {
                      if (segment.group === -1) return segment.text;
                      const styleIndex = segment.group === 0 ? 0 : ((segment.group - 1) % COLUMN_SWATCHES) + 1;
                      const className = styleIndex === 0
                        ? `${styles.segMatch} ${styles.segPlain}`
                        : `${styles.segMatch} ${styles[`u${styleIndex}`]}`;
                      return (
                        <span key={segIndex} className={className} data-group={segment.group}>
                          {segment.text}
                        </span>
                      );
                    })}
                  </code>
                </li>
              );
            })}
          </ol>
        </div>

        <div className={`${styles.panel} ${styles.tablePanel}`}>
          <div className={styles.tableHead}>
            <h3 className={styles.panelTitle}>Table</h3>
            <p className={styles.count} aria-live="polite">
              {statusText}
            </p>
          </div>

          {hasRows && display ? (
            <div className={styles.tableScroll}>
              <table className={styles.table}>
                <caption className="visually-hidden">
                  Captured groups for each match in the raw log, with the source line marked on hover or focus
                </caption>
                <thead>
                  <tr>
                    {display.columns.map((name, column) => (
                      <th key={column} scope="col" className={styles.th}>
                        <span className={styles.thInner}>
                          <Swatch styleIndex={(column % COLUMN_SWATCHES) + 1} />
                          <span>{name}</span>
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {display.rows.map((row, index) => {
                    const rowActive = active?.rowKey !== undefined
                      ? active.rowKey === row.key
                      : active?.line === row.line;
                    const className = display.animated
                      ? `${styles.row} ${styles.rowEnter}`
                      : styles.row;
                    return (
                      <tr
                        key={`${display.generation}:${row.key}`}
                        className={className}
                        style={{ '--row-index': Math.min(index, 4) } as CSSProperties}
                        tabIndex={0}
                        data-active={rowActive ? 'true' : undefined}
                        onMouseEnter={() => markRow(row)}
                        onMouseLeave={() => unmarkRow(row)}
                        onFocus={() => markRow(row)}
                        onBlur={() => unmarkRow(row)}
                      >
                        {row.values.map((value, column) => (
                          <td key={column} className={styles.cell}>
                            {value === '' ? <span className={styles.emptyValue}>empty</span> : value}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : display ? (
            <p className={styles.empty}>
              No matches in this log. Try a preset above, for example Failed logins, or widen the pattern.
            </p>
          ) : (
            <p className={styles.empty}>
              {error ? 'No result yet. Fix the pattern and it will run as you type.' : 'Reading the log…'}
            </p>
          )}

          <div className={styles.exportRow}>
            <button
              type="button"
              className="button"
              data-primary
              onClick={exportCsv}
              disabled={!hasRows}
              aria-describedby="parser-export-note"
            >
              Export CSV
            </button>
            <p id="parser-export-note" className={styles.exportNote}>
              Cells that start with =, +, -, @, tab or carriage return get a leading apostrophe so spreadsheets
              treat them as text, and quotes and commas are escaped.
            </p>
            {exported ? (
              <p className={styles.exportStatus} role="status">
                {exported}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
