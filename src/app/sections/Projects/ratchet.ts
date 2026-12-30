// BlueVault's cryptography, transcribed from crypto_engine.py for the browser demo.
// X25519 handshake and DH ratchet, HKDF-SHA256 root KDF, HMAC-SHA256 chain KDF,
// AES-256-GCM per-message encryption, and a Double Ratchet state machine.

export const INFO_ROOT = new TextEncoder().encode('BlueChatRootRatchet');
export const MAX_SKIP = 256;

export type Bytes = Uint8Array<ArrayBuffer>;

export interface Keypair {
  privateKey: Bytes;
  publicKey: Bytes;
}

export interface Header {
  dhPublic: Bytes;
  pn: number;
  n: number;
}

export interface RootStep {
  rootKey: Bytes;
  chainKey: Bytes;
}

export interface ChainStep {
  chainKey: Bytes;
  messageKey: Bytes;
}

export interface RatchetState {
  dhSelfPrivate: Bytes | null;
  dhSelfPublic: Bytes;
  dhRemotePublic: Bytes | null;
  rootKey: Bytes;
  ckSend: Bytes | null;
  nSend: number;
  ckRecv: Bytes | null;
  nRecv: number;
  pn: number;
  skipped: Map<string, Bytes>;
}

export interface EncryptResult {
  state: RatchetState;
  header: Header;
  headerBytes: Bytes;
  ciphertext: Bytes;
  plaintext: Bytes;
  previousChainKey: Bytes;
  nextChainKey: Bytes;
  messageKey: Bytes;
  dhRatchet: boolean;
}

export interface DecryptResult {
  state: RatchetState;
  header: Header;
  plaintext: Bytes;
  previousChainKey: Bytes;
  nextChainKey: Bytes;
  messageKey: Bytes;
  dhRatchet: boolean;
  fromSkipped: boolean;
}

// ---------------------------------------------------------------------------
// X25519 (RFC 7748) — small BigInt implementation, enough for a demo page.
// ---------------------------------------------------------------------------

const FIELD_PRIME = (1n << 255n) - 19n;
const BASE_POINT = (() => {
  const point = new Uint8Array(32);
  point[0] = 9;
  return point;
})();

function mod(value: bigint): bigint {
  const remainder = value % FIELD_PRIME;
  return remainder >= 0n ? remainder : remainder + FIELD_PRIME;
}

function modPow(base: bigint, exponent: bigint): bigint {
  let result = 1n;
  let factor = mod(base);
  let power = exponent;
  while (power > 0n) {
    if (power & 1n) result = (result * factor) % FIELD_PRIME;
    factor = (factor * factor) % FIELD_PRIME;
    power >>= 1n;
  }
  return result;
}

function bytesToBigIntLE(bytes: Uint8Array): bigint {
  let value = 0n;
  for (let i = bytes.length - 1; i >= 0; i -= 1) {
    value = (value << 8n) | BigInt(bytes[i]);
  }
  return value;
}

function bigIntToBytesLE(value: bigint, length: number): Bytes {
  const out = new Uint8Array(length);
  let remaining = value;
  for (let i = 0; i < length; i += 1) {
    out[i] = Number(remaining & 255n);
    remaining >>= 8n;
  }
  return out;
}

function decodeScalar(privateKey: Uint8Array): bigint {
  const clamped = new Uint8Array(privateKey);
  clamped[0] &= 248;
  clamped[31] &= 127;
  clamped[31] |= 64;
  return bytesToBigIntLE(clamped);
}

function decodeUCoordinate(u: Uint8Array): bigint {
  const copy = new Uint8Array(u);
  copy[31] &= 127;
  return bytesToBigIntLE(copy) % FIELD_PRIME;
}

/** X25519 scalar multiplication: DH(privateKey, peerPublicKey). */
export function x25519(privateKey: Uint8Array, peerPublicKey: Uint8Array): Bytes {
  if (privateKey.length !== 32 || peerPublicKey.length !== 32) {
    throw new Error('X25519 keys must be 32 bytes.');
  }
  const scalar = decodeScalar(privateKey);
  const x1 = decodeUCoordinate(peerPublicKey);
  let x2 = 1n;
  let z2 = 0n;
  let x3 = x1;
  let z3 = 1n;
  let swap = 0n;

  for (let t = 254; t >= 0; t -= 1) {
    const bit = (scalar >> BigInt(t)) & 1n;
    swap ^= bit;
    if (swap) {
      [x2, x3] = [x3, x2];
      [z2, z3] = [z3, z2];
    }
    swap = bit;

    const a = mod(x2 + z2);
    const aa = mod(a * a);
    const b = mod(x2 - z2);
    const bb = mod(b * b);
    const e = mod(aa - bb);
    const c = mod(x3 + z3);
    const d = mod(x3 - z3);
    const da = mod(d * a);
    const cb = mod(c * b);
    x3 = mod((da + cb) ** 2n);
    z3 = mod(x1 * ((da - cb) ** 2n));
    x2 = mod(aa * bb);
    z2 = mod(e * (aa + 121665n * e));
  }

  if (swap) {
    [x2, x3] = [x3, x2];
    [z2, z3] = [z3, z2];
  }

  const result = mod(x2 * modPow(z2, FIELD_PRIME - 2n));
  return bigIntToBytesLE(result, 32);
}

export function generateKeypair(): Keypair {
  const privateKey = new Uint8Array(32);
  crypto.getRandomValues(privateKey);
  return { privateKey, publicKey: x25519(privateKey, BASE_POINT) };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

export function toHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i += 1) difference |= a[i] ^ b[i];
  return difference === 0;
}

/** First few bytes of a key as hex, with an ellipsis to show the full key is longer. */
export function fingerprint(bytes: Uint8Array, hexChars = 16): string {
  return `${toHex(bytes.slice(0, Math.ceil(hexChars / 2)))}…`;
}

const encoder = new TextEncoder();

function asBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function requireSubtle(subtle: SubtleCrypto | undefined): SubtleCrypto {
  if (!subtle) {
    throw new Error('crypto.subtle is not available in this browser context.');
  }
  return subtle;
}

function concat(...parts: Uint8Array[]): Bytes {
  const length = parts.reduce((total, part) => total + part.length, 0);
  const out = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

// ---------------------------------------------------------------------------
// KDFs and AEAD — matching crypto_engine.py
// ---------------------------------------------------------------------------

async function hmacSha256(key: Uint8Array, data: Uint8Array, subtle: SubtleCrypto): Promise<Bytes> {
  const imported = await subtle.importKey(
    'raw',
    asBuffer(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await subtle.sign('HMAC', imported, asBuffer(data));
  return new Uint8Array(signature);
}

/**
 * Root chain KDF from crypto_engine.py:
 *   HKDF-SHA256(ikm = dh_output, salt = root_key, info = "BlueChatRootRatchet", length = 64)
 *   -> (new root key, chain key)
 */
export async function kdfRoot(
  rootKey: Bytes,
  dhOutput: Bytes,
  subtle: SubtleCrypto | undefined = globalThis.crypto?.subtle,
): Promise<RootStep> {
  const algorithm = requireSubtle(subtle);
  const hkdfKey = await algorithm.importKey('raw', asBuffer(dhOutput), 'HKDF', false, ['deriveBits']);
  const derived = new Uint8Array(
    await algorithm.deriveBits(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: asBuffer(rootKey),
        info: asBuffer(INFO_ROOT),
      },
      hkdfKey,
      512,
    ),
  );
  return {
    rootKey: derived.slice(0, 32),
    chainKey: derived.slice(32, 64),
  };
}

/**
 * Symmetric chain KDF from crypto_engine.py:
 *   new chain key = HMAC-SHA256(chain_key, 0x01)
 *   message key   = HMAC-SHA256(chain_key, 0x02)
 */
export async function kdfChain(
  chainKey: Bytes,
  subtle: SubtleCrypto | undefined = globalThis.crypto?.subtle,
): Promise<ChainStep> {
  const algorithm = requireSubtle(subtle);
  const nextChainKey = await hmacSha256(chainKey, Uint8Array.of(1), algorithm);
  const messageKey = await hmacSha256(chainKey, Uint8Array.of(2), algorithm);
  return { chainKey: nextChainKey, messageKey };
}

/** AES-256-GCM: returns nonce (12 bytes) || ciphertext || tag. */
export async function encryptMessage(
  messageKey: Bytes,
  plaintext: Uint8Array,
  associatedData: Uint8Array,
  subtle: SubtleCrypto | undefined = globalThis.crypto?.subtle,
): Promise<Bytes> {
  const algorithm = requireSubtle(subtle);
  const nonce = new Uint8Array(12);
  crypto.getRandomValues(nonce);
  const key = await algorithm.importKey('raw', asBuffer(messageKey), 'AES-GCM', false, ['encrypt']);
  const ciphertext = new Uint8Array(
    await algorithm.encrypt(
      {
        name: 'AES-GCM',
        iv: asBuffer(nonce),
        additionalData: asBuffer(associatedData),
        tagLength: 128,
      },
      key,
      asBuffer(plaintext),
    ),
  );
  return concat(nonce, ciphertext);
}

/** AES-256-GCM decrypt: expects nonce (12 bytes) || ciphertext || tag. */
export async function decryptMessage(
  messageKey: Bytes,
  data: Uint8Array,
  associatedData: Uint8Array,
  subtle: SubtleCrypto | undefined = globalThis.crypto?.subtle,
): Promise<Bytes> {
  const algorithm = requireSubtle(subtle);
  if (data.length < 12 + 16) throw new Error('Ciphertext is too short.');
  const nonce = data.slice(0, 12);
  const ciphertext = data.slice(12);
  const key = await algorithm.importKey('raw', asBuffer(messageKey), 'AES-GCM', false, ['decrypt']);
  const plaintext = await algorithm.decrypt(
    {
      name: 'AES-GCM',
      iv: asBuffer(nonce),
      additionalData: asBuffer(associatedData),
      tagLength: 128,
    },
    key,
    asBuffer(ciphertext),
  );
  return new Uint8Array(plaintext);
}

// ---------------------------------------------------------------------------
// Header serialization: dh_public (32) || pn (uint32 BE) || n (uint32 BE)
// ---------------------------------------------------------------------------

export function serializeHeader(header: Header): Bytes {
  if (header.dhPublic.length !== 32) throw new Error('Header DH public key must be 32 bytes.');
  const out = new Uint8Array(40);
  out.set(header.dhPublic, 0);
  const view = new DataView(out.buffer);
  view.setUint32(32, header.pn, false);
  view.setUint32(36, header.n, false);
  return out;
}

export function deserializeHeader(data: Uint8Array): Header {
  if (data.length < 40) throw new Error('Header must be 40 bytes.');
  const dhPublic = data.slice(0, 32);
  const view = new DataView(data.buffer, data.byteOffset, 40);
  return {
    dhPublic,
    pn: view.getUint32(32, false),
    n: view.getUint32(36, false),
  };
}

// ---------------------------------------------------------------------------
// Double Ratchet — mirrors DoubleRatchet in crypto_engine.py
// ---------------------------------------------------------------------------

function cloneState(state: RatchetState): RatchetState {
  return {
    dhSelfPrivate: state.dhSelfPrivate ? state.dhSelfPrivate.slice() : null,
    dhSelfPublic: state.dhSelfPublic.slice(),
    dhRemotePublic: state.dhRemotePublic ? state.dhRemotePublic.slice() : null,
    rootKey: state.rootKey.slice(),
    ckSend: state.ckSend ? state.ckSend.slice() : null,
    nSend: state.nSend,
    ckRecv: state.ckRecv ? state.ckRecv.slice() : null,
    nRecv: state.nRecv,
    pn: state.pn,
    skipped: new Map(state.skipped),
  };
}

/** Initiator (Asha): performs the first DH ratchet and opens the sending chain. */
export async function initAlice(
  sharedSecret: Bytes,
  bobRatchetPublic: Bytes,
  subtle: SubtleCrypto | undefined = globalThis.crypto?.subtle,
): Promise<RatchetState> {
  const keypair = generateKeypair();
  const dhOutput = x25519(keypair.privateKey, bobRatchetPublic);
  const { rootKey, chainKey } = await kdfRoot(sharedSecret, dhOutput, subtle);
  return {
    dhSelfPrivate: keypair.privateKey,
    dhSelfPublic: keypair.publicKey,
    dhRemotePublic: bobRatchetPublic.slice(),
    rootKey,
    ckSend: chainKey,
    nSend: 0,
    ckRecv: null,
    nRecv: 0,
    pn: 0,
    skipped: new Map(),
  };
}

/** Responder (Ben): waits for Asha's first message before its first DH ratchet. */
export function initBob(sharedSecret: Bytes, bobPrivate: Bytes, bobPublic: Bytes): RatchetState {
  return {
    dhSelfPrivate: bobPrivate.slice(),
    dhSelfPublic: bobPublic.slice(),
    dhRemotePublic: null,
    rootKey: sharedSecret.slice(),
    ckSend: null,
    nSend: 0,
    ckRecv: null,
    nRecv: 0,
    pn: 0,
    skipped: new Map(),
  };
}

export async function ratchetEncrypt(
  state: RatchetState,
  plaintext: Uint8Array,
  subtle: SubtleCrypto | undefined = globalThis.crypto?.subtle,
): Promise<EncryptResult> {
  const s = cloneState(state);
  let dhRatchet = false;

  // Bob's first send if he has no sending chain yet.
  if (!s.ckSend) {
    s.pn = 0;
    if (!s.dhRemotePublic) throw new Error('Cannot start a sending chain without a remote ratchet key.');
    const keypair = generateKeypair();
    s.dhSelfPrivate = keypair.privateKey;
    s.dhSelfPublic = keypair.publicKey;
    const dhOutput = x25519(keypair.privateKey, s.dhRemotePublic);
    const step = await kdfRoot(s.rootKey, dhOutput, subtle);
    s.rootKey = step.rootKey;
    s.ckSend = step.chainKey;
    dhRatchet = true;
  }

  const previousChainKey = s.ckSend;
  const step = await kdfChain(previousChainKey, subtle);
  s.ckSend = step.chainKey;

  const header: Header = {
    dhPublic: s.dhSelfPublic.slice(),
    pn: s.pn,
    n: s.nSend,
  };
  const headerBytes = serializeHeader(header);
  s.nSend += 1;

  const ciphertext = await encryptMessage(step.messageKey, plaintext, headerBytes, subtle);
  return {
    state: s,
    header,
    headerBytes,
    ciphertext,
    plaintext: plaintext.slice(),
    previousChainKey,
    nextChainKey: step.chainKey,
    messageKey: step.messageKey,
    dhRatchet,
  };
}

async function skipMessageKeys(s: RatchetState, until: number, subtle: SubtleCrypto): Promise<void> {
  if (!s.ckRecv) return;
  if (until - s.nRecv > MAX_SKIP) throw new Error('Too many skipped messages.');
  while (s.nRecv < until) {
    const step = await kdfChain(s.ckRecv, subtle);
    s.ckRecv = step.chainKey;
    const remoteHex = s.dhRemotePublic ? toHex(s.dhRemotePublic) : '';
    s.skipped.set(`${remoteHex}:${s.nRecv}`, step.messageKey);
    s.nRecv += 1;
  }
}

async function dhRatchetStep(
  s: RatchetState,
  header: Header,
  subtle: SubtleCrypto,
): Promise<void> {
  if (!s.dhSelfPrivate) throw new Error('Missing local ratchet private key.');
  s.pn = s.nSend;
  s.nSend = 0;
  s.nRecv = 0;
  s.dhRemotePublic = header.dhPublic.slice();

  // Receiving chain from the current ratchet keypair.
  const receiveOutput = x25519(s.dhSelfPrivate, s.dhRemotePublic);
  const receiveStep = await kdfRoot(s.rootKey, receiveOutput, subtle);
  s.rootKey = receiveStep.rootKey;
  s.ckRecv = receiveStep.chainKey;

  // Fresh keypair for the next sending chain.
  const keypair = generateKeypair();
  s.dhSelfPrivate = keypair.privateKey;
  s.dhSelfPublic = keypair.publicKey;
  const sendOutput = x25519(keypair.privateKey, s.dhRemotePublic);
  const sendStep = await kdfRoot(s.rootKey, sendOutput, subtle);
  s.rootKey = sendStep.rootKey;
  s.ckSend = sendStep.chainKey;
}

export async function ratchetDecrypt(
  state: RatchetState,
  headerBytes: Uint8Array,
  ciphertext: Uint8Array,
  subtle: SubtleCrypto | undefined = globalThis.crypto?.subtle,
): Promise<DecryptResult> {
  const algorithm = requireSubtle(subtle);
  const s = cloneState(state);
  const header = deserializeHeader(headerBytes);

  // Try skipped message keys first (out-of-order delivery).
  const skippedKey = `${toHex(header.dhPublic)}:${header.n}`;
  const skippedMessageKey = s.skipped.get(skippedKey);
  if (skippedMessageKey) {
    s.skipped.delete(skippedKey);
    const plaintext = await decryptMessage(skippedMessageKey, ciphertext, headerBytes, algorithm);
    return {
      state: s,
      header,
      plaintext,
      previousChainKey: skippedMessageKey,
      nextChainKey: skippedMessageKey,
      messageKey: skippedMessageKey,
      dhRatchet: false,
      fromSkipped: true,
    };
  }

  let dhRatchet = false;
  if (!s.dhRemotePublic || !bytesEqual(header.dhPublic, s.dhRemotePublic)) {
    await skipMessageKeys(s, header.pn, algorithm);
    await dhRatchetStep(s, header, algorithm);
    dhRatchet = true;
  }

  await skipMessageKeys(s, header.n, algorithm);
  if (!s.ckRecv) throw new Error('Missing receiving chain key.');

  const previousChainKey = s.ckRecv;
  const step = await kdfChain(previousChainKey, algorithm);
  s.ckRecv = step.chainKey;
  s.nRecv += 1;

  const plaintext = await decryptMessage(step.messageKey, ciphertext, headerBytes, algorithm);
  return {
    state: s,
    header,
    plaintext,
    previousChainKey,
    nextChainKey: step.chainKey,
    messageKey: step.messageKey,
    dhRatchet,
    fromSkipped: false,
  };
}

// ---------------------------------------------------------------------------
// Initial handshake — mirrors perform_initial_key_exchange_* in crypto_engine.py
// ---------------------------------------------------------------------------

export interface Handshake {
  ashaEphemeral: Keypair;
  benEphemeral: Keypair;
  sharedA: Bytes;
  sharedB: Bytes;
  benRatchet: Keypair;
  ashaRatchetPublic: Bytes;
  stateA: RatchetState;
  stateB: RatchetState;
}

export async function performHandshake(
  subtle: SubtleCrypto | undefined = globalThis.crypto?.subtle,
): Promise<Handshake> {
  const ashaEphemeral = generateKeypair();
  const benEphemeral = generateKeypair();
  const sharedA = x25519(ashaEphemeral.privateKey, benEphemeral.publicKey);
  const sharedB = x25519(benEphemeral.privateKey, ashaEphemeral.publicKey);
  if (!bytesEqual(sharedA, sharedB)) {
    throw new Error('X25519 shared secrets did not match.');
  }

  const benRatchet = generateKeypair();
  const stateA = await initAlice(sharedA, benRatchet.publicKey, subtle);
  const stateB = initBob(sharedB, benRatchet.privateKey, benRatchet.publicKey);

  return {
    ashaEphemeral,
    benEphemeral,
    sharedA,
    sharedB,
    benRatchet,
    ashaRatchetPublic: stateA.dhSelfPublic,
    stateA,
    stateB,
  };
}

export const textEncoder = encoder;
