// Pure least-significant-bit steganography for the M-Stego demo.
// Bits are written into the least significant bit of each R, G and B channel value in turn,
// after a 16-bit big-endian byte-length header. Alpha is never touched.

export interface RgbaImage {
  data: Uint8ClampedArray<ArrayBuffer>;
  width: number;
  height: number;
}

export const STEGO_LIMIT = 120;
export const STEGO_WIDTH = 144;
export const STEGO_HEIGHT = 96;

const HEADER_BITS = 16;
const HEADER_BYTES = HEADER_BITS / 8;

export interface EmbedOutcome {
  image: RgbaImage;
  /** UTF-8 payload bytes, not counting the 2-byte length header. */
  bytes: number;
  /** Header plus payload, in bits. */
  payloadBits: number;
  /** Pixels whose channels carry the header or the payload. */
  pixelsUsed: number;
  /** Of those pixels, the ones with at least one channel value that actually changed. */
  pixelsChanged: number;
  /** Largest absolute change to any channel value, computed between the two images. */
  maxChannelDelta: number;
  capacityBytes: number;
}

export function capacityBytes(width: number, height: number): number {
  return Math.floor((width * height * 3 - HEADER_BITS) / 8);
}

export function countCodePoints(value: string): number {
  return Array.from(value).length;
}

/** Slices by code point so an emoji counts once, not as two UTF-16 units. */
export function truncateCodePoints(value: string, limit: number = STEGO_LIMIT): string {
  const points = Array.from(value);
  return points.length <= limit ? value : points.slice(0, limit).join('');
}

export function embedMessage(cover: RgbaImage, message: string): EmbedOutcome {
  const { data, width, height } = cover;
  if (data.length !== width * height * 4) {
    throw new RangeError('Image data does not match its dimensions.');
  }

  const payload = new TextEncoder().encode(message);
  if (payload.length > 0xffff) {
    throw new RangeError('The message is too long for a 16-bit length header.');
  }
  const capacity = capacityBytes(width, height);
  if (payload.length > capacity) {
    throw new RangeError(`This image holds ${capacity} bytes; the message needs ${payload.length}.`);
  }

  const framed = new Uint8Array(HEADER_BYTES + payload.length);
  framed[0] = payload.length >> 8;
  framed[1] = payload.length & 0xff;
  framed.set(payload, HEADER_BYTES);

  const totalBits = framed.length * 8;
  if (totalBits > width * height * 3) {
    throw new RangeError('This image does not have enough channels for the message.');
  }

  const out = new Uint8ClampedArray(data);
  let bitIndex = 0;
  for (let byteIndex = 0; byteIndex < framed.length; byteIndex += 1) {
    const byte = framed[byteIndex];
    for (let bit = 7; bit >= 0; bit -= 1) {
      const offset = Math.floor(bitIndex / 3) * 4 + (bitIndex % 3);
      out[offset] = (out[offset] & 0xfe) | ((byte >> bit) & 1);
      bitIndex += 1;
    }
  }

  const pixelsUsed = Math.ceil(totalBits / 3);
  let pixelsChanged = 0;
  let maxChannelDelta = 0;
  for (let pixel = 0; pixel < pixelsUsed; pixel += 1) {
    let changed = false;
    for (let channel = 0; channel < 3; channel += 1) {
      const offset = pixel * 4 + channel;
      const delta = Math.abs(out[offset] - data[offset]);
      if (delta > 0) changed = true;
      if (delta > maxChannelDelta) maxChannelDelta = delta;
    }
    if (changed) pixelsChanged += 1;
  }

  return {
    image: { data: out, width, height },
    bytes: payload.length,
    payloadBits: totalBits,
    pixelsUsed,
    pixelsChanged,
    maxChannelDelta,
    capacityBytes: capacity,
  };
}

export function decodeMessage(image: RgbaImage): string {
  const { data, width, height } = image;
  if (data.length < width * height * 4) {
    throw new Error('The image data is incomplete.');
  }
  const capacity = capacityBytes(width, height);

  const readByte = (startBit: number): number => {
    let value = 0;
    for (let i = 0; i < 8; i += 1) {
      const bitIndex = startBit + i;
      const offset = Math.floor(bitIndex / 3) * 4 + (bitIndex % 3);
      value = (value << 1) | (data[offset] & 1);
    }
    return value;
  };

  const length = (readByte(0) << 8) | readByte(8);
  if (length > capacity) {
    throw new Error(`The lowest bits do not hold a readable length header: it claims ${length} bytes, more than this image can carry.`);
  }

  const payload = new Uint8Array(length);
  for (let i = 0; i < length; i += 1) {
    payload[i] = readByte(HEADER_BITS + i * 8);
  }

  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(payload);
  } catch {
    throw new Error('The lowest bits decode to bytes that are not valid UTF-8 text.');
  }
}

/** Maps each channel's lowest bit to black or white so the hidden bits stand out. */
export function amplifyLowestBits(image: RgbaImage): RgbaImage {
  const { data, width, height } = image;
  const out = new Uint8ClampedArray(data.length);
  for (let offset = 0; offset < data.length; offset += 4) {
    out[offset] = (data[offset] & 1) === 1 ? 255 : 0;
    out[offset + 1] = (data[offset + 1] & 1) === 1 ? 255 : 0;
    out[offset + 2] = (data[offset + 2] & 1) === 1 ? 255 : 0;
    out[offset + 3] = 255;
  }
  return { data: out, width, height };
}
