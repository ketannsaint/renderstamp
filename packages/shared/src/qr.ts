/**
 * Dependency-free QR Code (ISO/IEC 18004) encoder that renders crisp inline SVG.
 *
 * - Runs identically in Cloudflare Workers, browsers and Node (no DOM, no canvas,
 *   no network, no eval).
 * - Supports numeric, alphanumeric and UTF-8 byte modes, versions 1-40,
 *   error correction levels L/M/Q/H and automatic mask selection.
 * - Output is deterministic, which keeps content-hash render caching stable.
 */

import { escapeHtml, isSafeHexColor } from "./sanitizer.js";

export type QrErrorCorrectionLevel = "L" | "M" | "Q" | "H";

export const QR_ERROR_CORRECTION_LEVELS: readonly QrErrorCorrectionLevel[] = ["L", "M", "Q", "H"];

export const QR_MIN_VERSION = 1;
export const QR_MAX_VERSION = 40;

/** Maximum UTF-8 byte length accepted by the encoder (version 40-L byte-mode capacity). */
export const QR_MAX_INPUT_BYTES = 2953;

export interface QrEncodeOptions {
  /** Requested minimum error correction level (default "M"). */
  errorCorrectionLevel?: QrErrorCorrectionLevel | undefined;
  /** Raise the error correction level when it fits in the same version (default true). */
  boostErrorCorrection?: boolean | undefined;
  /** Smallest version to consider (default 1). */
  minVersion?: number | undefined;
  /** Largest version to consider (default 40). */
  maxVersion?: number | undefined;
  /** Force a mask pattern 0-7 (default: automatic, lowest penalty). */
  mask?: number | undefined;
}

export interface QrMatrix {
  readonly version: number;
  readonly size: number;
  readonly errorCorrectionLevel: QrErrorCorrectionLevel;
  readonly mask: number;
  readonly mode: QrMode;
  /** modules[y][x] === true means a dark module. */
  readonly modules: ReadonlyArray<ReadonlyArray<boolean>>;
}

export interface QrSvgOptions extends QrEncodeOptions {
  /** Rendered width/height in CSS pixels (default 160, clamped 24-2048). */
  size?: number | undefined;
  /** Quiet zone in modules (default 4, clamped 0-16). */
  margin?: number | undefined;
  /** Dark module color as #rrggbb (default #000000). */
  dark?: string | undefined;
  /** Light/background color as #rrggbb or "transparent" (default #ffffff). */
  light?: string | undefined;
  /** Accessible label; defaults to "QR code". */
  title?: string | undefined;
  /** Optional CSS class added to the <svg> element (sanitized). */
  className?: string | undefined;
}

export type QrMode = "numeric" | "alphanumeric" | "byte";

export class QrCodeError extends Error {
  override name = "QrCodeError";
  readonly code: "EMPTY" | "TOO_LONG" | "INVALID_OPTION";

  constructor(code: "EMPTY" | "TOO_LONG" | "INVALID_OPTION", message: string) {
    super(message);
    this.code = code;
  }
}

/* ------------------------------------------------------------------ */
/* Specification tables (index 0 is unused padding)                    */
/* ------------------------------------------------------------------ */

const ECL_ORDINAL: Readonly<Record<QrErrorCorrectionLevel, number>> = { L: 0, M: 1, Q: 2, H: 3 };
const ECL_FORMAT_BITS: Readonly<Record<QrErrorCorrectionLevel, number>> = { L: 1, M: 0, Q: 3, H: 2 };

const ECC_CODEWORDS_PER_BLOCK: readonly (readonly number[])[] = [
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]
];

const NUM_ERROR_CORRECTION_BLOCKS: readonly (readonly number[])[] = [
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]
];

const ALPHANUMERIC_CHARSET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
const NUMERIC_REGEX = /^[0-9]*$/;
const ALPHANUMERIC_REGEX = /^[0-9A-Z $%*+./:-]*$/;

const MODE_INDICATOR: Readonly<Record<QrMode, number>> = { numeric: 0x1, alphanumeric: 0x2, byte: 0x4 };
const MODE_CHAR_COUNT_BITS: Readonly<Record<QrMode, readonly [number, number, number]>> = {
  numeric: [10, 12, 14],
  alphanumeric: [9, 11, 13],
  byte: [8, 16, 16]
};

const PENALTY_N1 = 3;
const PENALTY_N2 = 3;
const PENALTY_N3 = 40;
const PENALTY_N4 = 10;

/* ------------------------------------------------------------------ */
/* Small helpers                                                       */
/* ------------------------------------------------------------------ */

function tableValue(table: readonly (readonly number[])[], ecl: QrErrorCorrectionLevel, version: number): number {
  const row = table[ECL_ORDINAL[ecl]];
  const value = row === undefined ? undefined : row[version];
  if (value === undefined || value < 0) {
    throw new QrCodeError("INVALID_OPTION", `No QR table entry for version ${version}.`);
  }
  return value;
}

function getBit(value: number, index: number): boolean {
  return ((value >>> index) & 1) !== 0;
}

function charCountBits(mode: QrMode, version: number): number {
  const bits = MODE_CHAR_COUNT_BITS[mode];
  if (version <= 9) {
    return bits[0];
  }
  if (version <= 26) {
    return bits[1];
  }
  return bits[2];
}

function numRawDataModules(version: number): number {
  let result = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const numAlign = Math.floor(version / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (version >= 7) {
      result -= 36;
    }
  }
  return result;
}

function numDataCodewords(version: number, ecl: QrErrorCorrectionLevel): number {
  return (
    Math.floor(numRawDataModules(version) / 8) -
    tableValue(ECC_CODEWORDS_PER_BLOCK, ecl, version) * tableValue(NUM_ERROR_CORRECTION_BLOCKS, ecl, version)
  );
}

function alignmentPatternPositions(version: number): number[] {
  if (version === 1) {
    return [];
  }
  const size = version * 4 + 17;
  const numAlign = Math.floor(version / 7) + 2;
  const step = Math.floor((version * 8 + numAlign * 3 + 5) / (numAlign * 4 - 4)) * 2;
  const result: number[] = [6];
  for (let pos = size - 7; result.length < numAlign; pos -= step) {
    result.splice(1, 0, pos);
  }
  return result;
}

function clampInt(value: number | undefined, min: number, max: number, fallback: number): number {
  if (value === undefined || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
}

/* ------------------------------------------------------------------ */
/* Reed-Solomon over GF(2^8) with polynomial 0x11D                     */
/* ------------------------------------------------------------------ */

function gfMultiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z & 0xff;
}

const RS_DIVISOR_CACHE = new Map<number, Uint8Array>();

function reedSolomonDivisor(degree: number): Uint8Array {
  const cached = RS_DIVISOR_CACHE.get(degree);
  if (cached !== undefined) {
    return cached;
  }
  const result = new Uint8Array(degree);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < degree; j++) {
      const next = j + 1 < degree ? (result[j + 1] ?? 0) : 0;
      result[j] = gfMultiply(result[j] ?? 0, root) ^ next;
    }
    root = gfMultiply(root, 0x02);
  }
  RS_DIVISOR_CACHE.set(degree, result);
  return result;
}

function reedSolomonRemainder(data: readonly number[], divisor: Uint8Array): number[] {
  const result: number[] = new Array<number>(divisor.length).fill(0);
  for (const byte of data) {
    const factor = byte ^ (result.shift() ?? 0);
    result.push(0);
    for (let i = 0; i < divisor.length; i++) {
      result[i] = (result[i] ?? 0) ^ gfMultiply(divisor[i] ?? 0, factor);
    }
  }
  return result;
}

/* ------------------------------------------------------------------ */
/* Data encoding                                                       */
/* ------------------------------------------------------------------ */

class BitBuffer {
  readonly bits: number[] = [];

  append(value: number, length: number): void {
    if (length < 0 || length > 31 || value >>> length !== 0) {
      throw new QrCodeError("INVALID_OPTION", "Internal QR bit buffer overflow.");
    }
    for (let i = length - 1; i >= 0; i--) {
      this.bits.push((value >>> i) & 1);
    }
  }
}

function utf8Bytes(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

/**
 * Selects the most compact single-segment mode for the input.
 */
export function detectQrMode(value: string): QrMode {
  if (NUMERIC_REGEX.test(value)) {
    return "numeric";
  }
  if (ALPHANUMERIC_REGEX.test(value)) {
    return "alphanumeric";
  }
  return "byte";
}

interface EncodedSegment {
  mode: QrMode;
  charCount: number;
  data: BitBuffer;
}

function encodeSegment(value: string): EncodedSegment {
  const mode = detectQrMode(value);
  const data = new BitBuffer();
  if (mode === "numeric") {
    for (let i = 0; i < value.length; i += 3) {
      const chunk = value.slice(i, i + 3);
      data.append(Number.parseInt(chunk, 10), chunk.length * 3 + 1);
    }
    return { mode, charCount: value.length, data };
  }
  if (mode === "alphanumeric") {
    let i = 0;
    for (; i + 2 <= value.length; i += 2) {
      const first = ALPHANUMERIC_CHARSET.indexOf(value.charAt(i));
      const second = ALPHANUMERIC_CHARSET.indexOf(value.charAt(i + 1));
      data.append(first * 45 + second, 11);
    }
    if (i < value.length) {
      data.append(ALPHANUMERIC_CHARSET.indexOf(value.charAt(i)), 6);
    }
    return { mode, charCount: value.length, data };
  }
  const bytes = utf8Bytes(value);
  for (const byte of bytes) {
    data.append(byte, 8);
  }
  return { mode, charCount: bytes.length, data };
}

function segmentBitLength(segment: EncodedSegment, version: number): number | null {
  const countBits = charCountBits(segment.mode, version);
  if (segment.charCount >= 1 << countBits) {
    return null;
  }
  return 4 + countBits + segment.data.bits.length;
}

/* ------------------------------------------------------------------ */
/* Matrix construction                                                 */
/* ------------------------------------------------------------------ */

class QrBuilder {
  readonly size: number;
  readonly modules: boolean[][];
  readonly isFunction: boolean[][];

  constructor(
    readonly version: number,
    readonly ecl: QrErrorCorrectionLevel
  ) {
    this.size = version * 4 + 17;
    this.modules = [];
    this.isFunction = [];
    for (let y = 0; y < this.size; y++) {
      this.modules.push(new Array<boolean>(this.size).fill(false));
      this.isFunction.push(new Array<boolean>(this.size).fill(false));
    }
  }

  private row(grid: boolean[][], y: number): boolean[] {
    const r = grid[y];
    if (r === undefined) {
      throw new QrCodeError("INVALID_OPTION", "QR row out of range.");
    }
    return r;
  }

  getModule(x: number, y: number): boolean {
    return this.row(this.modules, y)[x] === true;
  }

  setFunctionModule(x: number, y: number, isDark: boolean): void {
    this.row(this.modules, y)[x] = isDark;
    this.row(this.isFunction, y)[x] = true;
  }

  drawFunctionPatterns(): void {
    for (let i = 0; i < this.size; i++) {
      this.setFunctionModule(6, i, i % 2 === 0);
      this.setFunctionModule(i, 6, i % 2 === 0);
    }
    this.drawFinderPattern(3, 3);
    this.drawFinderPattern(this.size - 4, 3);
    this.drawFinderPattern(3, this.size - 4);

    const positions = alignmentPatternPositions(this.version);
    const numAlign = positions.length;
    for (let i = 0; i < numAlign; i++) {
      for (let j = 0; j < numAlign; j++) {
        const isFinderCorner =
          (i === 0 && j === 0) || (i === 0 && j === numAlign - 1) || (i === numAlign - 1 && j === 0);
        if (!isFinderCorner) {
          this.drawAlignmentPattern(positions[i] ?? 0, positions[j] ?? 0);
        }
      }
    }
    this.drawFormatBits(0);
    this.drawVersion();
  }

  drawFormatBits(mask: number): void {
    const data = (ECL_FORMAT_BITS[this.ecl] << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    }
    const bits = ((data << 10) | rem) ^ 0x5412;

    for (let i = 0; i <= 5; i++) {
      this.setFunctionModule(8, i, getBit(bits, i));
    }
    this.setFunctionModule(8, 7, getBit(bits, 6));
    this.setFunctionModule(8, 8, getBit(bits, 7));
    this.setFunctionModule(7, 8, getBit(bits, 8));
    for (let i = 9; i < 15; i++) {
      this.setFunctionModule(14 - i, 8, getBit(bits, i));
    }

    for (let i = 0; i < 8; i++) {
      this.setFunctionModule(this.size - 1 - i, 8, getBit(bits, i));
    }
    for (let i = 8; i < 15; i++) {
      this.setFunctionModule(8, this.size - 15 + i, getBit(bits, i));
    }
    this.setFunctionModule(8, this.size - 8, true);
  }

  drawVersion(): void {
    if (this.version < 7) {
      return;
    }
    let rem = this.version;
    for (let i = 0; i < 12; i++) {
      rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    }
    const bits = (this.version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const bit = getBit(bits, i);
      const a = this.size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      this.setFunctionModule(a, b, bit);
      this.setFunctionModule(b, a, bit);
    }
  }

  drawFinderPattern(x: number, y: number): void {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const dist = Math.max(Math.abs(dx), Math.abs(dy));
        const xx = x + dx;
        const yy = y + dy;
        if (xx >= 0 && xx < this.size && yy >= 0 && yy < this.size) {
          this.setFunctionModule(xx, yy, dist !== 2 && dist !== 4);
        }
      }
    }
  }

  drawAlignmentPattern(x: number, y: number): void {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        this.setFunctionModule(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }
    }
  }

  addEccAndInterleave(data: readonly number[]): number[] {
    const numBlocks = tableValue(NUM_ERROR_CORRECTION_BLOCKS, this.ecl, this.version);
    const blockEccLen = tableValue(ECC_CODEWORDS_PER_BLOCK, this.ecl, this.version);
    const rawCodewords = Math.floor(numRawDataModules(this.version) / 8);
    const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
    const shortBlockLen = Math.floor(rawCodewords / numBlocks);

    const blocks: number[][] = [];
    const divisor = reedSolomonDivisor(blockEccLen);
    let k = 0;
    for (let i = 0; i < numBlocks; i++) {
      const dataLen = shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1);
      const dat = data.slice(k, k + dataLen);
      k += dat.length;
      const ecc = reedSolomonRemainder(dat, divisor);
      if (i < numShortBlocks) {
        dat.push(0);
      }
      blocks.push(dat.concat(ecc));
    }

    const result: number[] = [];
    const blockLength = blocks[0]?.length ?? 0;
    for (let i = 0; i < blockLength; i++) {
      for (let j = 0; j < blocks.length; j++) {
        if (i !== shortBlockLen - blockEccLen || j >= numShortBlocks) {
          result.push(blocks[j]?.[i] ?? 0);
        }
      }
    }
    return result;
  }

  drawCodewords(data: readonly number[]): void {
    let i = 0;
    const totalBits = data.length * 8;
    for (let right = this.size - 1; right >= 1; right -= 2) {
      if (right === 6) {
        right = 5;
      }
      for (let vert = 0; vert < this.size; vert++) {
        for (let j = 0; j < 2; j++) {
          const x = right - j;
          const upward = ((right + 1) & 2) === 0;
          const y = upward ? this.size - 1 - vert : vert;
          if (!this.row(this.isFunction, y)[x] && i < totalBits) {
            this.row(this.modules, y)[x] = getBit(data[i >>> 3] ?? 0, 7 - (i & 7));
            i++;
          }
        }
      }
    }
  }

  applyMask(mask: number): void {
    for (let y = 0; y < this.size; y++) {
      const moduleRow = this.row(this.modules, y);
      const functionRow = this.row(this.isFunction, y);
      for (let x = 0; x < this.size; x++) {
        let invert: boolean;
        switch (mask) {
          case 0:
            invert = (x + y) % 2 === 0;
            break;
          case 1:
            invert = y % 2 === 0;
            break;
          case 2:
            invert = x % 3 === 0;
            break;
          case 3:
            invert = (x + y) % 3 === 0;
            break;
          case 4:
            invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
            break;
          case 5:
            invert = ((x * y) % 2) + ((x * y) % 3) === 0;
            break;
          case 6:
            invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0;
            break;
          case 7:
            invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0;
            break;
          default:
            throw new QrCodeError("INVALID_OPTION", "Mask must be an integer from 0 to 7.");
        }
        if (!functionRow[x] && invert) {
          moduleRow[x] = !moduleRow[x];
        }
      }
    }
  }

  penaltyScore(): number {
    const size = this.size;
    let result = 0;

    // Rule 1: runs of 5+ same-colored modules in rows and columns.
    for (let y = 0; y < size; y++) {
      let runColor = false;
      let runLength = 0;
      for (let x = 0; x < size; x++) {
        const color = this.getModule(x, y);
        if (x === 0 || color !== runColor) {
          if (runLength >= 5) {
            result += PENALTY_N1 + (runLength - 5);
          }
          runColor = color;
          runLength = 1;
        } else {
          runLength++;
        }
      }
      if (runLength >= 5) {
        result += PENALTY_N1 + (runLength - 5);
      }
    }
    for (let x = 0; x < size; x++) {
      let runColor = false;
      let runLength = 0;
      for (let y = 0; y < size; y++) {
        const color = this.getModule(x, y);
        if (y === 0 || color !== runColor) {
          if (runLength >= 5) {
            result += PENALTY_N1 + (runLength - 5);
          }
          runColor = color;
          runLength = 1;
        } else {
          runLength++;
        }
      }
      if (runLength >= 5) {
        result += PENALTY_N1 + (runLength - 5);
      }
    }

    // Rule 2: 2x2 blocks of the same color.
    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const color = this.getModule(x, y);
        if (
          color === this.getModule(x + 1, y) &&
          color === this.getModule(x, y + 1) &&
          color === this.getModule(x + 1, y + 1)
        ) {
          result += PENALTY_N2;
        }
      }
    }

    // Rule 3: finder-like 1:1:3:1:1 patterns with a 4-module light border.
    const patternA = [true, false, true, true, true, false, true, false, false, false, false];
    const patternB = [false, false, false, false, true, false, true, true, true, false, true];
    const matchesAt = (get: (offset: number) => boolean, pattern: boolean[]): boolean => {
      for (let k = 0; k < pattern.length; k++) {
        if (get(k) !== pattern[k]) {
          return false;
        }
      }
      return true;
    };
    for (let y = 0; y < size; y++) {
      for (let x = 0; x + 11 <= size; x++) {
        const get = (offset: number): boolean => this.getModule(x + offset, y);
        if (matchesAt(get, patternA) || matchesAt(get, patternB)) {
          result += PENALTY_N3;
        }
      }
    }
    for (let x = 0; x < size; x++) {
      for (let y = 0; y + 11 <= size; y++) {
        const get = (offset: number): boolean => this.getModule(x, y + offset);
        if (matchesAt(get, patternA) || matchesAt(get, patternB)) {
          result += PENALTY_N3;
        }
      }
    }

    // Rule 4: balance of dark and light modules.
    let dark = 0;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (this.getModule(x, y)) {
          dark++;
        }
      }
    }
    const total = size * size;
    const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    result += Math.max(0, k) * PENALTY_N4;
    return result;
  }
}

/* ------------------------------------------------------------------ */
/* Public encoder                                                      */
/* ------------------------------------------------------------------ */

function isErrorCorrectionLevel(value: unknown): value is QrErrorCorrectionLevel {
  return value === "L" || value === "M" || value === "Q" || value === "H";
}

/**
 * Normalizes user input ("l", "medium", "HIGH" ...) into an error correction level.
 */
export function parseQrErrorCorrectionLevel(value: unknown, fallback: QrErrorCorrectionLevel = "M"): QrErrorCorrectionLevel {
  if (typeof value !== "string") {
    return fallback;
  }
  const normalized = value.trim().toUpperCase();
  if (isErrorCorrectionLevel(normalized)) {
    return normalized;
  }
  switch (normalized) {
    case "LOW":
      return "L";
    case "MEDIUM":
      return "M";
    case "QUARTILE":
      return "Q";
    case "HIGH":
      return "H";
    default:
      return fallback;
  }
}

/**
 * Encodes text into a QR module matrix.
 *
 * @throws QrCodeError when the input is empty, too long, or options are invalid.
 */
export function encodeQr(value: string, options: QrEncodeOptions = {}): QrMatrix {
  if (typeof value !== "string" || value.length === 0) {
    throw new QrCodeError("EMPTY", "QR code value must be a non-empty string.");
  }
  const requestedEcl = options.errorCorrectionLevel ?? "M";
  if (!isErrorCorrectionLevel(requestedEcl)) {
    throw new QrCodeError("INVALID_OPTION", "errorCorrectionLevel must be one of L, M, Q, H.");
  }
  const minVersion = clampInt(options.minVersion, QR_MIN_VERSION, QR_MAX_VERSION, QR_MIN_VERSION);
  const maxVersion = clampInt(options.maxVersion, minVersion, QR_MAX_VERSION, QR_MAX_VERSION);
  if (options.mask !== undefined && (!Number.isInteger(options.mask) || options.mask < 0 || options.mask > 7)) {
    throw new QrCodeError("INVALID_OPTION", "mask must be an integer from 0 to 7.");
  }

  const segment = encodeSegment(value);
  if (segment.mode === "byte" && segment.charCount > QR_MAX_INPUT_BYTES) {
    throw new QrCodeError("TOO_LONG", `QR code value exceeds ${QR_MAX_INPUT_BYTES} UTF-8 bytes.`);
  }

  let version = -1;
  let usedBits = 0;
  for (let v = minVersion; v <= maxVersion; v++) {
    const capacityBits = numDataCodewords(v, requestedEcl) * 8;
    const bits = segmentBitLength(segment, v);
    if (bits !== null && bits <= capacityBits) {
      version = v;
      usedBits = bits;
      break;
    }
  }
  if (version < 0) {
    throw new QrCodeError("TOO_LONG", "QR code value is too long for the requested error correction level.");
  }

  let ecl: QrErrorCorrectionLevel = requestedEcl;
  if (options.boostErrorCorrection !== false) {
    for (const candidate of QR_ERROR_CORRECTION_LEVELS) {
      if (ECL_ORDINAL[candidate] > ECL_ORDINAL[ecl] && usedBits <= numDataCodewords(version, candidate) * 8) {
        ecl = candidate;
      }
    }
  }

  const buffer = new BitBuffer();
  buffer.append(MODE_INDICATOR[segment.mode], 4);
  buffer.append(segment.charCount, charCountBits(segment.mode, version));
  for (const bit of segment.data.bits) {
    buffer.bits.push(bit);
  }

  const capacityBits = numDataCodewords(version, ecl) * 8;
  buffer.append(0, Math.min(4, capacityBits - buffer.bits.length));
  buffer.append(0, (8 - (buffer.bits.length % 8)) % 8);
  for (let pad = 0xec; buffer.bits.length < capacityBits; pad ^= 0xec ^ 0x11) {
    buffer.append(pad, 8);
  }

  const dataCodewords: number[] = new Array<number>(buffer.bits.length / 8).fill(0);
  buffer.bits.forEach((bit, index) => {
    const byteIndex = index >>> 3;
    dataCodewords[byteIndex] = (dataCodewords[byteIndex] ?? 0) | (bit << (7 - (index & 7)));
  });

  const builder = new QrBuilder(version, ecl);
  builder.drawFunctionPatterns();
  builder.drawCodewords(builder.addEccAndInterleave(dataCodewords));

  let mask = options.mask ?? -1;
  if (mask < 0) {
    let minPenalty = Number.POSITIVE_INFINITY;
    for (let candidate = 0; candidate < 8; candidate++) {
      builder.applyMask(candidate);
      builder.drawFormatBits(candidate);
      const penalty = builder.penaltyScore();
      if (penalty < minPenalty) {
        mask = candidate;
        minPenalty = penalty;
      }
      builder.applyMask(candidate);
    }
  }
  builder.applyMask(mask);
  builder.drawFormatBits(mask);

  return {
    version,
    size: builder.size,
    errorCorrectionLevel: ecl,
    mask,
    mode: segment.mode,
    modules: builder.modules.map((row) => row.slice())
  };
}

/* ------------------------------------------------------------------ */
/* SVG rendering                                                       */
/* ------------------------------------------------------------------ */

const MATRIX_CACHE_LIMIT = 64;
const MATRIX_CACHE = new Map<string, QrMatrix>();

function cachedEncode(value: string, options: QrEncodeOptions): QrMatrix {
  const key = [
    options.errorCorrectionLevel ?? "M",
    options.boostErrorCorrection === false ? "0" : "1",
    options.minVersion ?? "",
    options.maxVersion ?? "",
    options.mask ?? "",
    value
  ].join("\u0001");
  const hit = MATRIX_CACHE.get(key);
  if (hit !== undefined) {
    MATRIX_CACHE.delete(key);
    MATRIX_CACHE.set(key, hit);
    return hit;
  }
  const matrix = encodeQr(value, options);
  MATRIX_CACHE.set(key, matrix);
  if (MATRIX_CACHE.size > MATRIX_CACHE_LIMIT) {
    const oldest = MATRIX_CACHE.keys().next();
    if (oldest.done !== true) {
      MATRIX_CACHE.delete(oldest.value);
    }
  }
  return matrix;
}

function svgPathForMatrix(matrix: QrMatrix, margin: number): string {
  const parts: string[] = [];
  for (let y = 0; y < matrix.size; y++) {
    const row = matrix.modules[y];
    if (row === undefined) {
      continue;
    }
    let x = 0;
    while (x < matrix.size) {
      if (row[x] === true) {
        const start = x;
        while (x < matrix.size && row[x] === true) {
          x++;
        }
        const length = x - start;
        parts.push(`M${start + margin} ${y + margin}h${length}v1h-${length}z`);
      } else {
        x++;
      }
    }
  }
  return parts.join("");
}

function sanitizeClassName(value: string | undefined): string {
  if (value === undefined) {
    return "";
  }
  return value
    .split(/\s+/)
    .filter((token) => /^[A-Za-z_][A-Za-z0-9_-]{0,63}$/.test(token))
    .slice(0, 8)
    .join(" ");
}

/**
 * Renders a QR matrix as a crisp, scalable inline <svg>.
 */
export function qrMatrixToSvg(matrix: QrMatrix, options: QrSvgOptions = {}): string {
  const size = clampInt(options.size, 24, 2048, 160);
  const margin = clampInt(options.margin, 0, 16, 4);
  const dark = options.dark !== undefined && isSafeHexColor(options.dark) ? options.dark : "#000000";
  const light =
    options.light === "transparent"
      ? "transparent"
      : options.light !== undefined && isSafeHexColor(options.light)
        ? options.light
        : "#ffffff";
  const label = escapeHtml(options.title !== undefined && options.title.trim().length > 0 ? options.title.trim() : "QR code");
  const extraClass = sanitizeClassName(options.className);
  const className = extraClass.length > 0 ? `rc-qr ${extraClass}` : "rc-qr";
  const dimension = matrix.size + margin * 2;
  const background =
    light === "transparent" ? "" : `<rect width="${dimension}" height="${dimension}" fill="${light}"/>`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" class="${className}" width="${size}" height="${size}" ` +
    `viewBox="0 0 ${dimension} ${dimension}" shape-rendering="crispEdges" role="img" aria-label="${label}">` +
    `<title>${label}</title>` +
    background +
    `<path fill="${dark}" d="${svgPathForMatrix(matrix, margin)}"/>` +
    `</svg>`
  );
}

/**
 * Encodes text and renders it as an inline <svg> QR code.
 *
 * @throws QrCodeError when the value cannot be encoded.
 */
export function renderQrSvg(value: string, options: QrSvgOptions = {}): string {
  const encodeOptions: QrEncodeOptions = {
    errorCorrectionLevel: options.errorCorrectionLevel,
    boostErrorCorrection: options.boostErrorCorrection,
    minVersion: options.minVersion,
    maxVersion: options.maxVersion,
    mask: options.mask
  };
  return qrMatrixToSvg(cachedEncode(value, encodeOptions), options);
}

/**
 * Same as renderQrSvg, but never throws. Empty or invalid values produce an
 * empty, correctly sized placeholder so document layout stays intact.
 */
export function safeRenderQrSvg(
  value: unknown,
  options: QrSvgOptions = {}
): { svg: string; ok: boolean; error: string | null } {
  const text =
    typeof value === "string"
      ? value
      : typeof value === "number" && Number.isFinite(value)
        ? String(value)
        : typeof value === "boolean"
          ? String(value)
          : "";
  try {
    return { svg: renderQrSvg(text, options), ok: true, error: null };
  } catch (error: unknown) {
    const size = clampInt(options.size, 24, 2048, 160);
    const message = error instanceof Error ? error.message : "QR encoding failed.";
    return {
      svg:
        `<svg xmlns="http://www.w3.org/2000/svg" class="rc-qr rc-qr-empty" width="${size}" height="${size}" ` +
        `viewBox="0 0 ${size} ${size}" role="img" aria-label="QR code unavailable"></svg>`,
      ok: false,
      error: message
    };
  }
}
