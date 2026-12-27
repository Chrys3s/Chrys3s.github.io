import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Minus, Plus, Send, TriangleAlert } from 'lucide-react';
import { logEvent } from '../../session';
import {
  CHAIN_KEY_DOMAIN,
  DH_G,
  DH_P,
  DH_PRIVATE_MAX,
  DH_PRIVATE_MIN,
  MESSAGE_KEY_DOMAIN,
  advanceChain,
  fingerprint,
  initialChainKey,
  publicValue,
  sharedValue,
  toHex,
} from './ratchet';
import styles from './RatchetDemo.module.css';

type ByteKey = Uint8Array<ArrayBuffer>;

interface SentStep {
  number: number;
  previousChain: string;
  messageKey: string;
}

function getSubtle(): SubtleCrypto | null {
  try {
    return typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle
      ? globalThis.crypto.subtle
      : null;
  } catch {
    return null;
  }
}

interface PrivateControlProps {
  id: string;
  person: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}

function PrivateControl({ id, person, value, min, max, onChange }: PrivateControlProps) {
  return (
    <div className={styles.control}>
      <label className={styles.controlLabel} htmlFor={id}>
        {person}'s private number
      </label>
      <div className={styles.stepperRow}>
        <button
          type="button"
          className={styles.stepButton}
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label={`Decrease ${person}'s private number`}
        >
          <Minus size={16} aria-hidden="true" />
        </button>
        <output className={styles.stepValue} htmlFor={id}>
          {value}
        </output>
        <button
          type="button"
          className={styles.stepButton}
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={`Increase ${person}'s private number`}
        >
          <Plus size={16} aria-hidden="true" />
        </button>
        <span className={styles.stepRange}>
          between {min} and {max}
        </span>
      </div>
      <input
        id={id}
        className={styles.range}
        type="range"
        min={min}
        max={max}
        step={1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

interface ChainColumnProps {
  title: string;
  currentKey: ByteKey | null;
  steps: SentStep[];
  pending: boolean;
}

function ChainColumn({ title, currentKey, steps, pending }: ChainColumnProps) {
  return (
    <div className={styles.chainCol}>
      <h4 className={styles.colTitle}>{title}</h4>
      <p className={styles.keyLabel}>Current chain key, CK {steps.length}</p>
      <p className={styles.currentKey}>
        <code>{currentKey ? fingerprint(currentKey) : pending ? 'deriving…' : 'not available'}</code>
      </p>
      {steps.length === 0 ? (
        <p className={styles.chainEmpty}>
          {pending
            ? 'Deriving the first chain key from the shared secret.'
            : 'No messages sent yet. Send one to advance the chain.'}
        </p>
      ) : (
        <>
          <p className={styles.keyLabel}>Discarded keys</p>
          <ol className={styles.discarded}>
            {steps
              .slice()
              .reverse()
              .map((step) => (
                <li key={step.number} className={styles.discardItem}>
                  <span className={styles.stepTag}>Message {step.number}</span>
                  <span className={styles.oldKey}>
                    <span className={styles.keyName}>CK {step.number - 1}</span>{' '}
                    <s>{step.previousChain}</s>
                    <span className="visually-hidden"> discarded</span>
                  </span>
                  <span className={styles.oldKey}>
                    <span className={styles.keyName}>MK {step.number}</span>{' '}
                    <s>{step.messageKey}</s>
                    <span className="visually-hidden"> used once, then discarded</span>
                  </span>
                </li>
              ))}
          </ol>
        </>
      )}
    </div>
  );
}

export function RatchetDemo() {
  const [a, setA] = useState(7);
  const [b, setB] = useState(12);

  const pubA = publicValue(a);
  const pubB = publicValue(b);
  // Each side derives its own copy: Asha uses her a and Ben's public value, Ben the other way round.
  const secretA = sharedValue(a, pubB);
  const secretB = sharedValue(b, pubA);
  const secretsMatch = secretA === secretB;

  const subtle = useMemo(getSubtle, []);

  const [chainA, setChainA] = useState<ByteKey | null>(null);
  const [chainB, setChainB] = useState<ByteKey | null>(null);
  const [stepsA, setStepsA] = useState<SentStep[]>([]);
  const [stepsB, setStepsB] = useState<SentStep[]>([]);
  const [chainBusy, setChainBusy] = useState(false);
  const [chainError, setChainError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const chainEpochRef = useRef(0);
  const touchedRef = useRef(false);
  const sendingRef = useRef(false);

  // A new pair of private numbers means a new shared secret, so both chains restart from it.
  useEffect(() => {
    if (!subtle) return;
    const epoch = chainEpochRef.current + 1;
    chainEpochRef.current = epoch;
    let cancelled = false;
    setChainBusy(true);
    setChainError(null);
    setAnnouncement('');
    setChainA(null);
    setChainB(null);
    setStepsA([]);
    setStepsB([]);

    Promise.all([
      initialChainKey(secretA, pubA, pubB, subtle),
      initialChainKey(secretB, pubA, pubB, subtle),
    ])
      .then(([keyA, keyB]) => {
        if (cancelled || chainEpochRef.current !== epoch) return;
        setChainA(keyA);
        setChainB(keyB);
        setChainBusy(false);
      })
      .catch(() => {
        if (cancelled || chainEpochRef.current !== epoch) return;
        setChainBusy(false);
        setChainError('The browser could not derive the first chain key with crypto.subtle.');
      });

    return () => {
      cancelled = true;
    };
  }, [subtle, secretA, secretB, pubA, pubB]);

  useEffect(() => {
    if (!touchedRef.current) return;
    const timer = window.setTimeout(() => {
      logEvent('demo.ratchet', `Private numbers a=${a}, b=${b}, shared secret ${secretA}`);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [a, b, secretA]);

  function updatePrivate(who: 'a' | 'b', value: number) {
    touchedRef.current = true;
    if (who === 'a') setA(value);
    else setB(value);
  }

  async function sendMessage() {
    if (!subtle || !chainA || !chainB || sendingRef.current) return;
    const epoch = chainEpochRef.current;
    const number = stepsA.length + 1;
    const previousA = fingerprint(chainA);
    const previousB = fingerprint(chainB);
    sendingRef.current = true;
    setSending(true);
    setChainError(null);
    try {
      const [stepA, stepB] = await Promise.all([advanceChain(chainA, subtle), advanceChain(chainB, subtle)]);
      if (chainEpochRef.current !== epoch) return;
      setStepsA((prev) => [...prev, { number, previousChain: previousA, messageKey: fingerprint(stepA.messageKey) }]);
      setStepsB((prev) => [...prev, { number, previousChain: previousB, messageKey: fingerprint(stepB.messageKey) }]);
      setChainA(stepA.nextChainKey);
      setChainB(stepB.nextChainKey);
      const agree =
        toHex(stepA.messageKey) === toHex(stepB.messageKey) &&
        toHex(stepA.nextChainKey) === toHex(stepB.nextChainKey);
      setAnnouncement(
        `Sent message ${number}. Both sides derived ${agree ? 'the same' : 'different'} keys and discarded the previous chain key.`,
      );
      logEvent('demo.ratchet', `Sent message ${number}; chain key and message key discarded`);
    } catch {
      if (chainEpochRef.current === epoch) {
        setChainError('The next keys could not be derived. Try sending another message.');
      }
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }

  const canSend = Boolean(subtle && chainA && chainB && !chainBusy && !sending);

  return (
    <div className={styles.demo}>
      <div className={styles.exchange}>
        <section className={styles.party} aria-labelledby="ratchet-asha">
          <h4 id="ratchet-asha" className={styles.colTitle}>
            Asha
          </h4>
          <PrivateControl
            id="ratchet-a"
            person="Asha"
            value={a}
            min={DH_PRIVATE_MIN}
            max={DH_PRIVATE_MAX}
            onChange={(value) => updatePrivate('a', value)}
          />
          <dl className={styles.facts}>
            <div className={styles.fact}>
              <dt>Public key A = g^a mod p</dt>
              <dd>
                <code>{pubA}</code>
              </dd>
            </div>
            <div className={styles.fact}>
              <dt>Receives Ben's public B</dt>
              <dd>
                <code>{pubB}</code>
              </dd>
            </div>
            <div className={`${styles.fact} ${styles.factSignal}`}>
              <dt>Shared secret S = B^a mod p</dt>
              <dd>
                <code>{secretA}</code>
              </dd>
            </div>
          </dl>
        </section>

        <div className={styles.channelCol}>
          <section className={styles.channel} aria-labelledby="ratchet-channel">
            <h4 id="ratchet-channel" className={styles.colTitle}>
              Public channel
            </h4>
            <p className={styles.colNote}>Everything sent here is visible to anyone listening.</p>
            <ul className={styles.transit}>
              <li>
                <span>Prime modulus p</span>
                <code>{DH_P}</code>
              </li>
              <li>
                <span>Generator g</span>
                <code>{DH_G}</code>
              </li>
              <li>
                <span>Asha sends A</span>
                <code>{pubA}</code>
              </li>
              <li>
                <span>Ben sends B</span>
                <code>{pubB}</code>
              </li>
            </ul>
            <p className={styles.match} data-ok={secretsMatch ? 'true' : 'false'} role="status">
              {secretsMatch ? (
                <Check size={18} aria-hidden="true" />
              ) : (
                <TriangleAlert size={18} aria-hidden="true" />
              )}
              <span>
                {secretsMatch
                  ? `Both sides derived the same secret, ${secretA}.`
                  : 'The two sides derived different secrets.'}
              </span>
            </p>
          </section>

          <section className={styles.listener} aria-labelledby="ratchet-listener">
            <h4 id="ratchet-listener" className={styles.colTitle}>
              What a listener sees
            </h4>
            <p className={styles.listenLine}>
              <code>p = {DH_P}</code>, <code>g = {DH_G}</code>, <code>A = {pubA}</code>, <code>B = {pubB}</code>
            </p>
            <p className={styles.colNote}>
              Only these public values. The private numbers a and b, and the shared secret, never cross the
              channel.
            </p>
            <p className={styles.smallNote}>
              These are toy numbers: a listener could try every private value in a moment. Real systems use
              numbers hundreds of digits long.
            </p>
          </section>
        </div>

        <section className={styles.party} aria-labelledby="ratchet-ben">
          <h4 id="ratchet-ben" className={styles.colTitle}>
            Ben
          </h4>
          <PrivateControl
            id="ratchet-b"
            person="Ben"
            value={b}
            min={DH_PRIVATE_MIN}
            max={DH_PRIVATE_MAX}
            onChange={(value) => updatePrivate('b', value)}
          />
          <dl className={styles.facts}>
            <div className={styles.fact}>
              <dt>Public key B = g^b mod p</dt>
              <dd>
                <code>{pubB}</code>
              </dd>
            </div>
            <div className={styles.fact}>
              <dt>Receives Asha's public A</dt>
              <dd>
                <code>{pubA}</code>
              </dd>
            </div>
            <div className={`${styles.fact} ${styles.factSignal}`}>
              <dt>Shared secret S = A^b mod p</dt>
              <dd>
                <code>{secretB}</code>
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <section className={styles.chain} aria-labelledby="ratchet-chain">
        <div className={styles.chainHead}>
          <div>
            <h4 id="ratchet-chain" className={styles.chainTitle}>
              The symmetric chain
            </h4>
            <p className={styles.chainIntro}>
              The shared secret seeds a chain key. Each message derives a message key and the next chain key
              from the current one with SHA-256, using a separate label for each. Old chain keys and used
              message keys are discarded at once, so someone who steals the current keys cannot work back to
              earlier messages: that is forward secrecy. This is the symmetric half of the Double Ratchet; the
              full algorithm adds new Diffie-Hellman steps.
            </p>
          </div>
          {subtle ? (
            <div className={styles.chainAction}>
              <button
                type="button"
                className={`button ${styles.sendButton}`}
                data-primary
                onClick={sendMessage}
                disabled={!canSend}
              >
                <Send size={16} aria-hidden="true" />
                Send a message
              </button>
              <p className={styles.smallNote}>Each press advances both chains by one message.</p>
            </div>
          ) : null}
        </div>

        {!subtle ? (
          <p className={styles.unavailable}>
            <TriangleAlert size={18} aria-hidden="true" />
            <span>
              The key chain needs crypto.subtle, which browsers only provide on HTTPS or localhost pages. The
              key exchange above still works.
            </span>
          </p>
        ) : (
          <>
            {chainError ? (
              <p className={styles.unavailable} role="alert">
                <TriangleAlert size={18} aria-hidden="true" />
                <span>{chainError}</span>
              </p>
            ) : null}
            <div className={styles.chainGrid}>
              <ChainColumn title="Asha's chain" currentKey={chainA} steps={stepsA} pending={chainBusy} />
              <section className={styles.chainMiddle} aria-labelledby="ratchet-chain-listener">
                <h4 id="ratchet-chain-listener" className={styles.colTitle}>
                  What a listener sees
                </h4>
                <p className={styles.colNote}>
                  {stepsA.length === 0
                    ? 'No messages sent yet.'
                    : `Only that ${stepsA.length} ${stepsA.length === 1 ? 'message was' : 'messages were'} sent.`}{' '}
                  Chain keys and message keys never cross the channel.
                </p>
              </section>
              <ChainColumn title="Ben's chain" currentKey={chainB} steps={stepsB} pending={chainBusy} />
            </div>
            <p className={styles.smallNote}>
              SHA-256 inputs are domain-separated: “{MESSAGE_KEY_DOMAIN}” prefixes message keys and “
              {CHAIN_KEY_DOMAIN}” prefixes chain keys. Keys appear as the first 8 bytes of the 32-byte digest.
              Changing a private number starts a new exchange and a fresh chain.
            </p>
          </>
        )}
        <p className="visually-hidden" role="status">
          {announcement}
        </p>
      </section>
    </div>
  );
}
