import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { Check, TriangleAlert } from 'lucide-react';
import { logEvent } from '../../session';
import { paintCover } from './cover';
import {
  STEGO_HEIGHT,
  STEGO_LIMIT,
  STEGO_WIDTH,
  amplifyLowestBits,
  countCodePoints,
  decodeMessage,
  embedMessage,
  truncateCodePoints,
} from './stego';
import type { RgbaImage } from './stego';
import styles from './StegoDemo.module.css';

const DEFAULT_MESSAGE = 'The signal is in the lowest bit.';

interface Metrics {
  maxDelta: number;
  pixelsChanged: number;
  pixelsUsed: number;
  bytes: number;
  capacity: number;
}

type ReadBack = { ok: true; text: string } | { ok: false; error: string };

export function StegoDemo() {
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [embedError, setEmbedError] = useState<string | null>(null);
  const [readBack, setReadBack] = useState<ReadBack | null>(null);

  const originalRef = useRef<HTMLCanvasElement>(null);
  const stegoRef = useRef<HTMLCanvasElement>(null);
  const bitsRef = useRef<HTMLCanvasElement>(null);
  const coverRef = useRef<RgbaImage | null>(null);
  const metricsRef = useRef<Metrics | null>(null);
  const logTimerRef = useRef<number | null>(null);

  // The cover only depends on the palette, so paint it once and reuse its pixels for every message.
  useEffect(() => {
    const canvas = originalRef.current;
    if (!canvas) return;
    try {
      coverRef.current = paintCover(canvas);
      setEmbedError(null);
    } catch (error) {
      setEmbedError(error instanceof Error ? error.message : 'The cover image could not be drawn.');
    }
    return () => {
      if (logTimerRef.current !== null) window.clearTimeout(logTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const cover = coverRef.current;
    const stegoCanvas = stegoRef.current;
    const bitsCanvas = bitsRef.current;
    if (!cover || !stegoCanvas || !bitsCanvas) return;

    const stegoContext = stegoCanvas.getContext('2d', { willReadFrequently: true });
    const bitsContext = bitsCanvas.getContext('2d', { willReadFrequently: true });
    if (!stegoContext || !bitsContext) {
      setEmbedError('This browser could not create the canvases needed for the demo.');
      return;
    }

    try {
      const outcome = embedMessage(cover, message);
      stegoContext.putImageData(
        new ImageData(outcome.image.data, outcome.image.width, outcome.image.height),
        0,
        0,
      );
      const amplified = amplifyLowestBits(outcome.image);
      bitsContext.putImageData(new ImageData(amplified.data, amplified.width, amplified.height), 0, 0);
      const next: Metrics = {
        maxDelta: outcome.maxChannelDelta,
        pixelsChanged: outcome.pixelsChanged,
        pixelsUsed: outcome.pixelsUsed,
        bytes: outcome.bytes,
        capacity: outcome.capacityBytes,
      };
      metricsRef.current = next;
      setMetrics(next);
      setEmbedError(null);
    } catch (error) {
      metricsRef.current = null;
      setMetrics(null);
      setEmbedError(error instanceof Error ? error.message : 'The message could not be embedded.');
    }
  }, [message]);

  function handleMessageChange(event: ChangeEvent<HTMLInputElement>) {
    const next = truncateCodePoints(event.target.value, STEGO_LIMIT);
    setMessage(next);
    // The decoded line belongs to the previous message, so clear it until asked again.
    setReadBack(null);
    if (logTimerRef.current !== null) window.clearTimeout(logTimerRef.current);
    logTimerRef.current = window.setTimeout(() => {
      logTimerRef.current = null;
      const current = metricsRef.current;
      if (current) logEvent('demo.stego', `Hid ${countCodePoints(next)} characters in ${current.pixelsChanged} pixels`);
    }, 1000);
  }

  function handleReadBack() {
    const canvas = stegoRef.current;
    if (!canvas) return;
    // Decode from the drawn pixels of the second canvas, not from the input or from saved state.
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) {
      setReadBack({ ok: false, error: 'The canvas could not be read in this browser.' });
      return;
    }
    try {
      const pixels = context.getImageData(0, 0, STEGO_WIDTH, STEGO_HEIGHT);
      const text = decodeMessage({ data: pixels.data, width: pixels.width, height: pixels.height });
      setReadBack({ ok: true, text });
      logEvent('demo.stego', 'Read the message back from the pixels');
    } catch (error) {
      setReadBack({
        ok: false,
        error: error instanceof Error ? error.message : 'The message could not be read back.',
      });
      logEvent('demo.stego', 'Read back failed');
    }
  }

  const count = countCodePoints(message);

  return (
    <div className={styles.demo}>
      <div className={styles.controls}>
        <label className={styles.label} htmlFor="stego-message">
          Message to hide
        </label>
        <div className={styles.inputRow}>
          <input
            id="stego-message"
            type="text"
            className={styles.input}
            value={message}
            onChange={handleMessageChange}
            autoComplete="off"
            spellCheck={false}
            aria-describedby="stego-message-hint"
          />
          <span className={styles.counter} aria-hidden="true">
            {count} / {STEGO_LIMIT}
          </span>
        </div>
        <p id="stego-message-hint" className={styles.hint}>
          Up to {STEGO_LIMIT} characters, stored as UTF-8. A 2-byte length goes in first, then each bit replaces
          the lowest bit of one red, green or blue channel value. The image updates as you type.
        </p>
        {embedError ? (
          <p className={styles.error} role="alert">
            <TriangleAlert size={16} aria-hidden="true" />
            <span>{embedError}</span>
          </p>
        ) : null}
      </div>

      <div className={styles.stage}>
        <figure className={styles.figure}>
          <div className={styles.frame}>
            <canvas
              ref={originalRef}
              width={STEGO_WIDTH}
              height={STEGO_HEIGHT}
              className={styles.canvas}
              role="img"
              aria-label="Cover image: a pixel-art dusk landscape with stars, a low sun over water, layered mountains and pine trees on a small shore."
            >
              A pixel-art dusk landscape used as the cover image.
            </canvas>
          </div>
          <figcaption className={styles.caption}>
            <span className={styles.captionTitle}>Original</span>
            The cover image. Every colour value is even, so its lowest bits all start at zero.
          </figcaption>
        </figure>

        <figure className={styles.figure}>
          <div className={styles.frame}>
            <canvas
              ref={stegoRef}
              width={STEGO_WIDTH}
              height={STEGO_HEIGHT}
              className={styles.canvas}
              role="img"
              aria-label="The same cover image with the current message embedded in the lowest bits of its colour channels. It looks identical to the original."
            >
              The same cover image with the message hidden in its lowest bits.
            </canvas>
          </div>
          <figcaption className={styles.caption}>
            <span className={styles.captionTitle}>With the message</span>
            The image that holds the message. It looks the same as the original.
          </figcaption>
        </figure>

        <figure className={styles.figure}>
          <div className={styles.frame}>
            <canvas
              ref={bitsRef}
              width={STEGO_WIDTH}
              height={STEGO_HEIGHT}
              className={styles.canvas}
              role="img"
              aria-label="Amplified lowest bits of the second image: a black field with a band of coloured noise across the top rows where the message is stored."
            >
              Amplified lowest bits of the second image: a band of noise in the top rows.
            </canvas>
          </div>
          <figcaption className={styles.caption}>
            <span className={styles.captionTitle}>Lowest bits, amplified</span>
            Each channel's lowest bit is blown up to black or white, which turns the hidden bits into a noisy
            band. A longer message, or UTF-8 characters that take more bytes, makes a taller band.
          </figcaption>
        </figure>
      </div>

      <div className={styles.below}>
        <div className={styles.readArea}>
          <button type="button" className="button" data-primary onClick={handleReadBack}>
            Read the message back
          </button>
          <p className={styles.readHint}>
            Decodes the message from the pixels of the middle image, not from the input above.
          </p>
          <div className={styles.readResult} role="status">
            {readBack ? (
              readBack.ok ? (
                <p className={styles.readOk}>
                  <Check size={16} aria-hidden="true" />
                  {readBack.text === '' ? (
                    <span>The pixels hold an empty message.</span>
                  ) : (
                    <span>
                      From the pixels: <span className={styles.decoded}>“{readBack.text}”</span>
                    </span>
                  )}
                </p>
              ) : (
                <p className={styles.readError}>
                  <TriangleAlert size={16} aria-hidden="true" />
                  <span>{readBack.error}</span>
                </p>
              )
            ) : null}
          </div>
        </div>

        <div className={styles.stats}>
          {metrics ? (
            <dl className={styles.statList}>
              <div className={styles.stat}>
                <dt>Largest change to any channel</dt>
                <dd>{metrics.maxDelta} of 255</dd>
              </div>
              <div className={styles.stat}>
                <dt>Pixels changed</dt>
                <dd>{metrics.pixelsChanged}</dd>
              </div>
              <div className={styles.stat}>
                <dt>Pixels carrying the message</dt>
                <dd>{metrics.pixelsUsed}</dd>
              </div>
              <div className={styles.stat}>
                <dt>Payload bytes, plus a 2-byte header</dt>
                <dd>{metrics.bytes} + 2</dd>
              </div>
            </dl>
          ) : null}
        </div>
      </div>
    </div>
  );
}
