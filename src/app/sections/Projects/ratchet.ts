// Toy Diffie-Hellman and the symmetric hash chain for the BlueVault demo.
// The chain uses real SHA-256 through crypto.subtle and domain-separates message keys from chain keys.

export const DH_P = 23;
export const DH_G = 5;
export const DH_PRIVATE_MIN = 2;
export const DH_PRIVATE_MAX = 21;

export const CHAIN_KEY_DOMAIN = 'bluevault-demo/v1/chain-key';
export const MESSAGE_KEY_DOMAIN = 'bluevault-demo/v1/message-key';

export interface ChainStep {
  messageKey: Uint8Array<ArrayBuffer>;
  nextChainKey: Uint8Array<ArrayBuffer>;
}

export function modPow(base: number, exponent: number, modulus: number): number {
  let result = 1;
  let b = ((base % modulus) + modulus) % modulus;
  let e = exponent;
  while (e > 0) {
    if (e % 2 === 1) result = (result * b) % modulus;
    b = (b * b) % modulus;
    e = Math.floor(e / 2);
  }
  return result;
}

/** g^private mod p: what each side sends across the channel. */
export function publicValue(privateValue: number, p: number = DH_P, g: number = DH_G): number {
  return modPow(g, privateValue, p);
}

/** otherPublic^private mod p: the shared secret each side derives locally. */
export function sharedValue(privateValue: number, otherPublic: number, p: number = DH_P): number {
  return modPow(otherPublic, privateValue, p);
}

const encoder = new TextEncoder();

function concat(prefix: Uint8Array<ArrayBuffer>, body: Uint8Array<ArrayBuffer>): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(prefix.length + body.length);
  out.set(prefix, 0);
  out.set(body, prefix.length);
  return out;
}

function requireSubtle(subtle: SubtleCrypto | undefined): SubtleCrypto {
  if (!subtle) {
    throw new Error('crypto.subtle is not available in this browser context.');
  }
  return subtle;
}

async function sha256(input: Uint8Array<ArrayBuffer>, subtle: SubtleCrypto): Promise<Uint8Array<ArrayBuffer>> {
  const digest = await subtle.digest('SHA-256', input);
  return new Uint8Array(digest);
}

/** Seeds each side's chain key from the shared secret and the two public values. */
export async function initialChainKey(
  sharedSecret: number,
  publicA: number,
  publicB: number,
  subtle: SubtleCrypto | undefined = globalThis.crypto?.subtle,
): Promise<Uint8Array<ArrayBuffer>> {
  const seed = encoder.encode(`${CHAIN_KEY_DOMAIN}|seed|${sharedSecret}|${publicA}|${publicB}|`);
  return sha256(seed, requireSubtle(subtle));
}

/**
 * Derives both keys from the current chain key in one step:
 *   messageKey = SHA-256(MESSAGE_KEY_DOMAIN | 0x7c | chainKey)
 *   nextChainKey = SHA-256(CHAIN_KEY_DOMAIN | 0x7c | chainKey)
 */
export async function advanceChain(
  chainKey: Uint8Array<ArrayBuffer>,
  subtle: SubtleCrypto | undefined = globalThis.crypto?.subtle,
): Promise<ChainStep> {
  const algorithm = requireSubtle(subtle);
  const messageKey = await sha256(concat(encoder.encode(`${MESSAGE_KEY_DOMAIN}|`), chainKey), algorithm);
  const nextChainKey = await sha256(concat(encoder.encode(`${CHAIN_KEY_DOMAIN}|`), chainKey), algorithm);
  return { messageKey, nextChainKey };
}

export function toHex(bytes: Uint8Array): string {
  let hex = '';
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

/** First few bytes of a key as hex, with an ellipsis to show the full key is longer. */
export function fingerprint(bytes: Uint8Array, hexChars = 16): string {
  return `${toHex(bytes.slice(0, Math.ceil(hexChars / 2)))}…`;
}
