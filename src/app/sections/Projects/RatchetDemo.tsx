import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, RotateCcw, Send, TriangleAlert } from 'lucide-react';
import {
  bytesEqual,
  fingerprint,
  performHandshake,
  ratchetDecrypt,
  ratchetEncrypt,
  textEncoder,
  toHex,
  type Bytes,
  type Header,
  type Keypair,
  type RatchetState,
} from './ratchet';
import styles from './RatchetDemo.module.css';

type Side = 'asha' | 'ben';

interface HandshakeView {
  ashaEphemeral: Keypair;
  benEphemeral: Keypair;
  benRatchet: Keypair;
  ashaRatchetPublic: Bytes;
  sharedA: Bytes;
  sharedB: Bytes;
}

interface ChainEvent {
  id: string;
  messageNumber: number;
  role: 'sent' | 'received';
  previousChainKey: Bytes;
  nextChainKey: Bytes;
  messageKey: Bytes;
  dhRatchet: boolean;
}

interface WireMessage {
  id: number;
  from: Side;
  header: Header;
  headerBytes: number;
  ciphertextBytes: number;
}

interface Session {
  handshake: HandshakeView;
  stateA: RatchetState;
  stateB: RatchetState;
  historyA: ChainEvent[];
  historyB: ChainEvent[];
  sent: WireMessage[];
  nextSender: Side;
  nextNumber: number;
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

const NAME: Record<Side, string> = { asha: 'Asha', ben: 'Ben' };

function other(side: Side): Side {
  return side === 'asha' ? 'ben' : 'asha';
}

function plaintextFor(from: Side, number: number): string {
  return from === 'asha'
    ? `Message ${number} from Asha: meet me at the usual place.`
    : `Message ${number} from Ben: on my way.`;
}

async function createSession(subtle: SubtleCrypto): Promise<Session> {
  const handshake = await performHandshake(subtle);
  return {
    handshake: {
      ashaEphemeral: handshake.ashaEphemeral,
      benEphemeral: handshake.benEphemeral,
      benRatchet: handshake.benRatchet,
      ashaRatchetPublic: handshake.ashaRatchetPublic,
      sharedA: handshake.sharedA,
      sharedB: handshake.sharedB,
    },
    stateA: handshake.stateA,
    stateB: handshake.stateB,
    historyA: [],
    historyB: [],
    sent: [],
    nextSender: 'asha',
    nextNumber: 1,
  };
}

interface ChainColumnProps {
  title: string;
  state: RatchetState;
  history: ChainEvent[];
}

function ChainColumn({ title, state, history }: ChainColumnProps) {
  return (
    <div className={styles.chainCol}>
      <h4 className={styles.colTitle}>{title}</h4>
      <p className={styles.keyLabel}>Root chain, RK</p>
      <p className={styles.currentKey}>
        <code title={toHex(state.rootKey)}>{fingerprint(state.rootKey)}</code>
      </p>
      <p className={styles.keyLabel}>Sending chain, CKs · N {state.nSend}</p>
      <p className={styles.currentKey}>
        <code title={state.ckSend ? toHex(state.ckSend) : undefined}>
          {state.ckSend ? fingerprint(state.ckSend) : 'not started'}
        </code>
      </p>
      <p className={styles.keyLabel}>Receiving chain, CKr · N {state.nRecv}</p>
      <p className={styles.currentKey}>
        <code title={state.ckRecv ? toHex(state.ckRecv) : undefined}>
          {state.ckRecv ? fingerprint(state.ckRecv) : 'not started'}
        </code>
      </p>
      {history.length === 0 ? (
        <p className={styles.chainEmpty}>
          No messages yet. Send one to advance a chain.
        </p>
      ) : (
        <>
          <p className={styles.keyLabel}>Discarded keys</p>
          <ol className={styles.discarded}>
            {history
              .slice()
              .reverse()
              .map((event) => (
                <li key={event.id} className={styles.discardItem}>
                  <span className={styles.stepTag}>
                    Message {event.messageNumber} · {event.role}
                    {event.dhRatchet ? ' · DH ratchet' : ''}
                  </span>
                  <span className={styles.oldKey}>
                    <span className={styles.keyName}>CK</span>{' '}
                    <s title={`${toHex(event.previousChainKey)} → ${toHex(event.nextChainKey)}`}>
                      {fingerprint(event.previousChainKey)}
                    </s>
                    <span className="visually-hidden"> discarded</span>
                  </span>
                  <span className={styles.oldKey}>
                    <span className={styles.keyName}>MK</span>{' '}
                    <s title={toHex(event.messageKey)}>{fingerprint(event.messageKey)}</s>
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
  const subtle = useMemo(getSubtle, []);
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const epochRef = useRef(0);

  useEffect(() => {
    if (!subtle) {
      setBusy(false);
      return;
    }
    const epoch = epochRef.current + 1;
    epochRef.current = epoch;
    let cancelled = false;
    setBusy(true);
    setError(null);

    createSession(subtle)
      .then((next) => {
        if (cancelled || epochRef.current !== epoch) return;
        setSession(next);
        setBusy(false);
        setAnnouncement('New X25519 handshake. Both sides derived the same shared secret.');
      })
      .catch(() => {
        if (cancelled || epochRef.current !== epoch) return;
        setBusy(false);
        setError('The browser could not derive the X25519 handshake with crypto.subtle.');
      });

    return () => {
      cancelled = true;
    };
  }, [subtle]);

  async function newHandshake() {
    if (!subtle || busy) return;
    const epoch = epochRef.current + 1;
    epochRef.current = epoch;
    setBusy(true);
    setError(null);
    setAnnouncement('');
    try {
      const next = await createSession(subtle);
      if (epochRef.current !== epoch) return;
      setSession(next);
      setAnnouncement('New X25519 handshake. Both sides derived the same shared secret.');
    } catch {
      if (epochRef.current === epoch) {
        setError('The browser could not derive a new X25519 handshake.');
      }
    } finally {
      if (epochRef.current === epoch) setBusy(false);
    }
  }

  async function sendMessage() {
    if (!subtle || !session || busy) return;
    const epoch = epochRef.current;
    const from = session.nextSender;
    const to = other(from);
    const number = session.nextNumber;
    const plaintext = textEncoder.encode(plaintextFor(from, number));
    setBusy(true);
    setError(null);

    try {
      let ratchetStep = false;
      if (from === 'asha') {
        const encrypted = await ratchetEncrypt(session.stateA, plaintext, subtle);
        const decrypted = await ratchetDecrypt(session.stateB, encrypted.headerBytes, encrypted.ciphertext, subtle);
        if (!bytesEqual(decrypted.plaintext, plaintext)) {
          throw new Error("Ben could not decrypt Asha's message.");
        }
        if (
          !bytesEqual(encrypted.nextChainKey, decrypted.nextChainKey) ||
          !bytesEqual(encrypted.messageKey, decrypted.messageKey)
        ) {
          throw new Error('The two sides derived different keys.');
        }
        ratchetStep = decrypted.dhRatchet;
        if (epochRef.current !== epoch) return;
        setSession({
          ...session,
          stateA: encrypted.state,
          stateB: decrypted.state,
          historyA: [
            ...session.historyA,
            {
              id: `${number}-asha-sent`,
              messageNumber: number,
              role: 'sent',
              previousChainKey: encrypted.previousChainKey,
              nextChainKey: encrypted.nextChainKey,
              messageKey: encrypted.messageKey,
              dhRatchet: encrypted.dhRatchet,
            },
          ],
          historyB: [
            ...session.historyB,
            {
              id: `${number}-ben-received`,
              messageNumber: number,
              role: 'received',
              previousChainKey: decrypted.previousChainKey,
              nextChainKey: decrypted.nextChainKey,
              messageKey: decrypted.messageKey,
              dhRatchet: decrypted.dhRatchet,
            },
          ],
          sent: [
            ...session.sent,
            {
              id: number,
              from,
              header: encrypted.header,
              headerBytes: encrypted.headerBytes.length,
              ciphertextBytes: encrypted.ciphertext.length,
            },
          ],
          nextSender: 'ben',
          nextNumber: number + 1,
        });
      } else {
        const encrypted = await ratchetEncrypt(session.stateB, plaintext, subtle);
        const decrypted = await ratchetDecrypt(session.stateA, encrypted.headerBytes, encrypted.ciphertext, subtle);
        if (!bytesEqual(decrypted.plaintext, plaintext)) {
          throw new Error("Asha could not decrypt Ben's message.");
        }
        if (
          !bytesEqual(encrypted.nextChainKey, decrypted.nextChainKey) ||
          !bytesEqual(encrypted.messageKey, decrypted.messageKey)
        ) {
          throw new Error('The two sides derived different keys.');
        }
        ratchetStep = decrypted.dhRatchet;
        if (epochRef.current !== epoch) return;
        setSession({
          ...session,
          stateA: decrypted.state,
          stateB: encrypted.state,
          historyA: [
            ...session.historyA,
            {
              id: `${number}-asha-received`,
              messageNumber: number,
              role: 'received',
              previousChainKey: decrypted.previousChainKey,
              nextChainKey: decrypted.nextChainKey,
              messageKey: decrypted.messageKey,
              dhRatchet: decrypted.dhRatchet,
            },
          ],
          historyB: [
            ...session.historyB,
            {
              id: `${number}-ben-sent`,
              messageNumber: number,
              role: 'sent',
              previousChainKey: encrypted.previousChainKey,
              nextChainKey: encrypted.nextChainKey,
              messageKey: encrypted.messageKey,
              dhRatchet: encrypted.dhRatchet,
            },
          ],
          sent: [
            ...session.sent,
            {
              id: number,
              from,
              header: encrypted.header,
              headerBytes: encrypted.headerBytes.length,
              ciphertextBytes: encrypted.ciphertext.length,
            },
          ],
          nextSender: 'asha',
          nextNumber: number + 1,
        });
      }
      if (epochRef.current !== epoch) return;
      setAnnouncement(
        `Message ${number} sent from ${NAME[from]} to ${NAME[to]} and decrypted.${
          ratchetStep ? ' A DH ratchet step rotated the ratchet key and root chain.' : ''
        }`,
      );
    } catch (err) {
      if (epochRef.current === epoch) {
        setError(err instanceof Error ? err.message : 'The message could not be sent.');
      }
    } finally {
      if (epochRef.current === epoch) setBusy(false);
    }
  }

  if (!subtle) {
    return (
      <div className={styles.demo}>
        <p className={styles.unavailable}>
          <TriangleAlert size={18} aria-hidden="true" />
          <span>
            The BlueVault demo needs crypto.subtle, which browsers only provide on HTTPS or localhost pages.
          </span>
        </p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className={styles.demo}>
        {error ? (
          <p className={styles.unavailable} role="alert">
            <TriangleAlert size={18} aria-hidden="true" />
            <span>{error}</span>
          </p>
        ) : (
          <p className={styles.unavailable} aria-live="polite">
            <span>Generating X25519 keypairs and the initial Double Ratchet chains…</span>
          </p>
        )}
      </div>
    );
  }

  const { handshake } = session;
  const sharedMatches = bytesEqual(handshake.sharedA, handshake.sharedB);
  const ashaPub = handshake.ashaEphemeral.publicKey;
  const benPub = handshake.benEphemeral.publicKey;

  return (
    <div className={styles.demo}>
      <div className={styles.exchange}>
        <section className={styles.party} aria-labelledby="ratchet-asha">
          <h4 id="ratchet-asha" className={styles.colTitle}>
            Asha
          </h4>
          <div className={styles.control}>
            <span className={styles.controlLabel}>Asha's ephemeral private key</span>
            <p className={styles.currentKey}>
              <code title={toHex(handshake.ashaEphemeral.privateKey)}>
                {fingerprint(handshake.ashaEphemeral.privateKey)}
              </code>
            </p>
            <span className={styles.stepRange}>X25519 · stays on device</span>
          </div>
          <dl className={styles.facts}>
            <div className={styles.fact}>
              <dt>Public key A = X25519(priv)</dt>
              <dd>
                <code title={toHex(ashaPub)}>{fingerprint(ashaPub)}</code>
              </dd>
            </div>
            <div className={styles.fact}>
              <dt>Receives Ben's public B</dt>
              <dd>
                <code title={toHex(benPub)}>{fingerprint(benPub)}</code>
              </dd>
            </div>
            <div className={`${styles.fact} ${styles.factSignal}`}>
              <dt>Shared secret S = X25519(a, B)</dt>
              <dd>
                <code title={toHex(handshake.sharedA)}>{fingerprint(handshake.sharedA)}</code>
              </dd>
            </div>
          </dl>
        </section>

        <div className={styles.channelCol}>
          <section className={styles.channel} aria-labelledby="ratchet-channel">
            <h4 id="ratchet-channel" className={styles.colTitle}>
              Public channel
            </h4>
            <ul className={styles.transit}>
              <li>
                <span>Asha sends ephemeral A</span>
                <code title={toHex(ashaPub)}>{fingerprint(ashaPub)}</code>
              </li>
              <li>
                <span>Ben sends ephemeral B</span>
                <code title={toHex(benPub)}>{fingerprint(benPub)}</code>
              </li>
              <li>
                <span>Ben sends ratchet key</span>
                <code title={toHex(handshake.benRatchet.publicKey)}>
                  {fingerprint(handshake.benRatchet.publicKey)}
                </code>
              </li>
              <li>
                <span>Asha sends ratchet key</span>
                <code title={toHex(handshake.ashaRatchetPublic)}>
                  {fingerprint(handshake.ashaRatchetPublic)}
                </code>
              </li>
            </ul>
            <p className={styles.match} data-ok={sharedMatches ? 'true' : 'false'} role="status">
              {sharedMatches ? (
                <Check size={18} aria-hidden="true" />
              ) : (
                <TriangleAlert size={18} aria-hidden="true" />
              )}
              <span>
                {sharedMatches ? (
                  <>
                    Both sides derived the same secret,{' '}
                    <code title={toHex(handshake.sharedA)}>{fingerprint(handshake.sharedA)}</code>
                  </>
                ) : (
                  'The two sides derived different secrets.'
                )}
              </span>
            </p>
            <button
              type="button"
              className={`button ${styles.handshakeButton}`}
              onClick={() => void newHandshake()}
              disabled={busy}
            >
              <RotateCcw size={16} aria-hidden="true" />
              New handshake
            </button>
          </section>
        </div>

        <section className={styles.party} aria-labelledby="ratchet-ben">
          <h4 id="ratchet-ben" className={styles.colTitle}>
            Ben
          </h4>
          <div className={styles.control}>
            <span className={styles.controlLabel}>Ben's ephemeral private key</span>
            <p className={styles.currentKey}>
              <code title={toHex(handshake.benEphemeral.privateKey)}>
                {fingerprint(handshake.benEphemeral.privateKey)}
              </code>
            </p>
            <span className={styles.stepRange}>X25519 · stays on device</span>
          </div>
          <dl className={styles.facts}>
            <div className={styles.fact}>
              <dt>Public key B = X25519(priv)</dt>
              <dd>
                <code title={toHex(benPub)}>{fingerprint(benPub)}</code>
              </dd>
            </div>
            <div className={styles.fact}>
              <dt>Receives Asha's public A</dt>
              <dd>
                <code title={toHex(ashaPub)}>{fingerprint(ashaPub)}</code>
              </dd>
            </div>
            <div className={`${styles.fact} ${styles.factSignal}`}>
              <dt>Shared secret S = X25519(b, A)</dt>
              <dd>
                <code title={toHex(handshake.sharedB)}>{fingerprint(handshake.sharedB)}</code>
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <section className={styles.chain} aria-labelledby="ratchet-chain">
        <div className={styles.chainHead}>
          <div>
            <h4 id="ratchet-chain" className={styles.chainTitle}>
              The double ratchet
            </h4>
            <p className={styles.chainIntro}>Every message gets a new key. The old one is thrown away.</p>
          </div>
          <div className={styles.chainAction}>
            <button
              type="button"
              className={`button ${styles.sendButton}`}
              data-primary
              onClick={() => void sendMessage()}
              disabled={busy}
            >
              <Send size={16} aria-hidden="true" />
              Send a message
            </button>
            <span className={styles.smallNote}>
              Next: {NAME[session.nextSender]} → {NAME[other(session.nextSender)]}
            </span>
          </div>
        </div>

        {error ? (
          <p className={styles.unavailable} role="alert">
            <TriangleAlert size={18} aria-hidden="true" />
            <span>{error}</span>
          </p>
        ) : null}

        <div className={styles.chainGrid}>
          <ChainColumn
            title="Asha's ratchet"
            state={session.stateA}
            history={session.historyA}
          />
          <section className={styles.chainMiddle} aria-labelledby="ratchet-chain-listener">
            <h4 id="ratchet-chain-listener" className={styles.colTitle}>
              What a listener sees
            </h4>
            {session.sent.length === 0 ? (
              <p className={styles.colNote}>
                No messages sent yet. Chain keys and message keys never cross the channel.
              </p>
            ) : (
              <>
                <p className={styles.colNote}>
                  Only ratchet headers and AES-256-GCM ciphertext cross the channel. Chain keys and message keys
                  never do.
                </p>
                <ol className={styles.discarded}>
                  {session.sent
                    .slice()
                    .reverse()
                    .map((message) => (
                      <li key={message.id} className={styles.discardItem}>
                        <span className={styles.stepTag}>
                          Message {message.id} · {NAME[message.from]} → {NAME[other(message.from)]}
                        </span>
                        <span className={styles.oldKey}>
                          header {message.headerBytes} B · DH{' '}
                          <span title={toHex(message.header.dhPublic)}>{fingerprint(message.header.dhPublic, 8)}</span>
                        </span>
                        <span className={styles.oldKey}>
                          PN {message.header.pn} · N {message.header.n} · ciphertext {message.ciphertextBytes} B
                        </span>
                      </li>
                    ))}
                </ol>
              </>
            )}
          </section>
          <ChainColumn
            title="Ben's ratchet"
            state={session.stateB}
            history={session.historyB}
          />
        </div>
        <p className="visually-hidden" role="status">
          {announcement}
        </p>
      </section>
    </div>
  );
}
