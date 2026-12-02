export type FloatWidth = 32 | 64;
export type FloatClassification = 'zero' | 'subnormal' | 'normal' | 'infinity' | 'nan';

export interface FloatBreakdown {
  width: FloatWidth;
  signBit: 0 | 1;
  exponentBits: number[]; // MSB first
  mantissaBits: number[]; // MSB first
  rawBits: bigint;
  hexBigEndian: string;
  hexLittleEndian: string;
  binaryGrouped: string;
  exponentRaw: number;
  exponentBias: number;
  exponentUnbiased: number;
  mantissaRaw: bigint;
  classification: FloatClassification;
  jsNumber: number;
  displayValue: string;
  exactDecimal: string;
  ulpText: string;
  prevFloat: string;
  nextFloat: string;
  formulaExpr: string;
}

export interface FloatPresetItem {
  id: string;
  labelKey: string;
  expr: string;
}

export const FLOAT_PRESETS: FloatPresetItem[] = [
  { id: 'zero-point-one', labelKey: 'tools.floatBitwise.presets.pointOne', expr: '0.1' },
  { id: 'sum-trap', labelKey: 'tools.floatBitwise.presets.sumTrap', expr: '0.1 + 0.2' },
  { id: 'zero-point-three', labelKey: 'tools.floatBitwise.presets.pointThree', expr: '0.3' },
  { id: 'neg-zero', labelKey: 'tools.floatBitwise.presets.negZero', expr: '-0' },
  { id: 'pi', labelKey: 'tools.floatBitwise.presets.pi', expr: '3.141592653589793' },
  { id: 'subnormal', labelKey: 'tools.floatBitwise.presets.subnormal', expr: '1e-40' },
  { id: 'infinity', labelKey: 'tools.floatBitwise.presets.infinity', expr: 'Infinity' },
  { id: 'nan', labelKey: 'tools.floatBitwise.presets.nan', expr: 'NaN' },
];

export function numberToBits(value: number, width: FloatWidth): bigint {
  const buf = new ArrayBuffer(width / 8);
  const view = new DataView(buf);
  if (width === 32) {
    view.setFloat32(0, value, false);
    return BigInt(view.getUint32(0, false));
  }
  view.setFloat64(0, value, false);
  return view.getBigUint64(0, false);
}

export function bitsToNumber(bits: bigint, width: FloatWidth): number {
  const buf = new ArrayBuffer(width / 8);
  const view = new DataView(buf);
  if (width === 32) {
    view.setUint32(0, Number(bits & 0xffffffffn), false);
    return view.getFloat32(0, false);
  }
  view.setBigUint64(0, bits & 0xffffffffffffffffn, false);
  return view.getFloat64(0, false);
}

/**
 * Safely evaluate simple arithmetic float input like "0.1 + 0.2", "2**53 + 1", "-0", "NaN", "Infinity", "1e-40"
 */
export function parseFloatInputExpression(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^nan$/i.test(trimmed)) return NaN;
  if (/^\+?inf(inity)?$/i.test(trimmed)) return Infinity;
  if (/^-inf(inity)?$/i.test(trimmed)) return -Infinity;
  if (/^-0(?:\.0+)?$/.test(trimmed)) return -0;

  // Allow safe numeric math expressions (+, -, *, /, **, parentheses, scientific notation, pi, e)
  const sanitized = trimmed
    .replace(/\bpi\b/gi, String(Math.PI))
    .replace(/\^/g, '**');

  if (!/^[0-9eE.+\-*/()\s_]+$/.test(sanitized)) {
    return null;
  }

  try {
    const clean = sanitized.replace(/_/g, '');
    // Safe isolated expression evaluator without external bindings
    const fn = new Function(`"use strict"; return (${clean});`);
    const out = fn();
    if (typeof out === 'number') return out;
    return null;
  } catch {
    return null;
  }
}

export function parseHexToFloatBits(rawHex: string, width: FloatWidth): bigint | null {
  const cleaned = rawHex.trim().replace(/^0x/i, '').replace(/[\s_]/g, '');
  const expectedDigits = width / 4;
  if (!cleaned || cleaned.length > expectedDigits || !/^[0-9a-fA-F]+$/.test(cleaned)) {
    return null;
  }
  const mask = width === 32 ? 0xffffffffn : 0xffffffffffffffffn;
  return BigInt(`0x${cleaned}`) & mask;
}

/**
 * Exact dyadic decimal expansion for finite IEEE-754 float values using BigInt.
 * Reveals exact stored representation (e.g. 0.1 -> 0.1000000000000000055511151231257827021181583404541015625).
 */
export function computeExactDecimalFromMantissa(
  sign: 0 | 1,
  expUnbiased: number,
  mantissaRaw: bigint,
  isSubnormal: boolean,
  mantissaBitCount: number
): string {
  const significand = isSubnormal
    ? mantissaRaw
    : (1n << BigInt(mantissaBitCount)) | mantissaRaw;
  if (significand === 0n) return sign ? '-0' : '0';

  const shift = expUnbiased - mantissaBitCount;
  const signPrefix = sign ? '-' : '';

  if (shift >= 0) {
    const intVal = significand << BigInt(shift);
    return `${signPrefix}${intVal.toString()}`;
  }

  const k = -shift; // value = significand / 2^k = (significand * 5^k) / 10^k
  if (k > 1100) {
    // Subnormal float64 goes down to ~2^-1074
    const num = significand * 5n ** BigInt(k);
    const digits = num.toString();
    const trimmed = digits.replace(/0+$/, '');
    const fracLen = k;
    if (digits.length <= fracLen) {
      const leadingZeros = fracLen - digits.length;
      const frac = `${'0'.repeat(leadingZeros)}${trimmed}`;
      return `${signPrefix}0.${frac.slice(0, 72)}${frac.length > 72 ? '...' : ''}`;
    }
  }

  const scaled = significand * 5n ** BigInt(k);
  const str = scaled.toString();
  if (str.length <= k) {
    const padded = '0'.repeat(k - str.length) + str;
    const trimmedFrac = padded.replace(/0+$/, '');
    return `${signPrefix}0.${trimmedFrac || '0'}`;
  }
  const splitPos = str.length - k;
  const intPart = str.slice(0, splitPos);
  const fracPart = str.slice(splitPos).replace(/0+$/, '');
  return fracPart ? `${signPrefix}${intPart}.${fracPart}` : `${signPrefix}${intPart}`;
}

export function formatNumberDisplay(val: number): string {
  if (Number.isNaN(val)) return 'NaN';
  if (Object.is(val, -0)) return '-0';
  if (val === Infinity) return '+Infinity';
  if (val === -Infinity) return '-Infinity';
  return String(val);
}

export function stepFloatBitsByUlp(bits: bigint, delta: -1 | 1, width: FloatWidth): bigint {
  const mask = width === 32 ? 0xffffffffn : 0xffffffffffffffffn;
  const signMask = 1n << BigInt(width - 1);
  const sign = (bits & signMask) !== 0n;
  const mag = bits & ~signMask;

  // NaN stays untouched
  const expBits = width === 32 ? 8 : 11;
  const mantBits = width === 32 ? 23 : 52;
  const expMask = ((1n << BigInt(expBits)) - 1n) << BigInt(mantBits);
  const mantMask = (1n << BigInt(mantBits)) - 1n;
  if ((bits & expMask) === expMask && (bits & mantMask) !== 0n) {
    return bits;
  }

  if (mag === 0n) {
    return delta > 0 ? 1n : signMask | 1n;
  }

  if ((!sign && delta > 0) || (sign && delta < 0)) {
    // Move away from zero
    if ((bits & expMask) === expMask) return bits; // already Infinity
    return (bits + 1n) & mask;
  } else {
    // Move toward zero
    if (mag === 1n) return sign ? signMask : 0n;
    return (bits - 1n) & mask;
  }
}

export function inspectFloatBits(bits: bigint, width: FloatWidth): FloatBreakdown {
  const mask = width === 32 ? 0xffffffffn : 0xffffffffffffffffn;
  const normalizedBits = bits & mask;
  const expBitCount = width === 32 ? 8 : 11;
  const mantBitCount = width === 32 ? 23 : 52;
  const expBias = width === 32 ? 127 : 1023;

  const signBit = Number((normalizedBits >> BigInt(width - 1)) & 1n) as 0 | 1;
  const expMask = (1n << BigInt(expBitCount)) - 1n;
  const mantMask = (1n << BigInt(mantBitCount)) - 1n;

  const exponentRaw = Number((normalizedBits >> BigInt(mantBitCount)) & expMask);
  const mantissaRaw = normalizedBits & mantMask;

  const exponentBits: number[] = [];
  for (let i = expBitCount - 1; i >= 0; i--) {
    exponentBits.push(Number((BigInt(exponentRaw) >> BigInt(i)) & 1n));
  }

  const mantissaBits: number[] = [];
  for (let i = mantBitCount - 1; i >= 0; i--) {
    mantissaBits.push(Number((mantissaRaw >> BigInt(i)) & 1n));
  }

  const hexDigits = width / 4;
  const hexRaw = normalizedBits.toString(16).toUpperCase().padStart(hexDigits, '0');
  const hexBigEndian = `0x${hexRaw}`;
  const byteChunks: string[] = [];
  for (let i = 0; i < hexRaw.length; i += 2) {
    byteChunks.push(hexRaw.slice(i, i + 2));
  }
  const hexLittleEndian = byteChunks.slice().reverse().join(' ');
  const binaryGrouped = `${signBit} ${exponentBits.join('')} ${mantissaBits.join('').replace(/(.{4})/g, '$1 ').trim()}`;

  const allOnesExp = (1 << expBitCount) - 1;
  let classification: FloatClassification = 'normal';
  let exponentUnbiased = exponentRaw - expBias;

  if (exponentRaw === allOnesExp) {
    classification = mantissaRaw === 0n ? 'infinity' : 'nan';
  } else if (exponentRaw === 0) {
    classification = mantissaRaw === 0n ? 'zero' : 'subnormal';
    exponentUnbiased = 1 - expBias;
  }

  const jsNumber = bitsToNumber(normalizedBits, width);
  const displayValue = formatNumberDisplay(jsNumber);

  let exactDecimal = displayValue;
  let ulpText = 'N/A';
  let formulaExpr = displayValue;

  if (classification === 'normal' || classification === 'subnormal' || classification === 'zero') {
    const isSub = classification === 'subnormal';
    exactDecimal = computeExactDecimalFromMantissa(
      signBit,
      exponentUnbiased,
      mantissaRaw,
      isSub,
      mantBitCount
    );

    if (classification === 'zero') {
      const smallestSub = Math.pow(2, 1 - expBias - mantBitCount);
      ulpText = `${smallestSub.toExponential(4)}`;
      formulaExpr = `${signBit ? '-' : '+'}0`;
    } else {
      const ulp = Math.pow(2, exponentUnbiased - mantBitCount);
      ulpText = ulp >= 0.001 && ulp < 1e6 ? String(ulp) : ulp.toExponential(4);
      const hidden = isSub ? '0' : '1';
      const fracRatio = Number(mantissaRaw) / Math.pow(2, mantBitCount);
      const fracStr = fracRatio.toFixed(Math.min(12, mantBitCount)).replace(/\.?0+$/, '') || '0';
      const significandStr = hidden === '1'
        ? (fracStr === '0' ? '1' : `1.${fracStr.split('.')[1] ?? ''}`)
        : fracStr;
      formulaExpr = `${signBit ? '-1' : '+1'} × ${significandStr} × 2^(${exponentUnbiased})`;
    }
  }

  const prevBits = stepFloatBitsByUlp(normalizedBits, -1, width);
  const nextBits = stepFloatBitsByUlp(normalizedBits, 1, width);

  return {
    width,
    signBit,
    exponentBits,
    mantissaBits,
    rawBits: normalizedBits,
    hexBigEndian,
    hexLittleEndian,
    binaryGrouped,
    exponentRaw,
    exponentBias: expBias,
    exponentUnbiased,
    mantissaRaw,
    classification,
    jsNumber,
    displayValue,
    exactDecimal,
    ulpText,
    prevFloat: formatNumberDisplay(bitsToNumber(prevBits, width)),
    nextFloat: formatNumberDisplay(bitsToNumber(nextBits, width)),
    formulaExpr,
  };
}

// ==================== 64-Bit Bitwise Expression Evaluator ====================
export type BitWidth = 8 | 16 | 32 | 64;

export interface BitwiseSummary {
  width: BitWidth;
  unsigned: bigint;
  signed: bigint;
  hex: string;
  binary: string;
  octal: string;
  bits: number[]; // MSB first
  popcount: number;
  clz: number;
  ctz: number;
  byteSwappedHex: string;
}

export function widthMask(width: BitWidth): bigint {
  return (1n << BigInt(width)) - 1n;
}

export function toUnsigned(val: bigint, width: BitWidth): bigint {
  return val & widthMask(width);
}

export function toSigned(val: bigint, width: BitWidth): bigint {
  const u = toUnsigned(val, width);
  const signBit = 1n << BigInt(width - 1);
  return (u & signBit) !== 0n ? u - (1n << BigInt(width)) : u;
}

export function summarizeBigInt(val: bigint, width: BitWidth): BitwiseSummary {
  const u = toUnsigned(val, width);
  const s = toSigned(val, width);
  const bits: number[] = [];
  let popcount = 0;

  for (let i = width - 1; i >= 0; i--) {
    const bit = Number((u >> BigInt(i)) & 1n);
    bits.push(bit);
    if (bit === 1) popcount++;
  }

  let clz = 0;
  for (const b of bits) {
    if (b === 0) clz++;
    else break;
  }

  let ctz = 0;
  for (let i = bits.length - 1; i >= 0; i--) {
    if (bits[i] === 0) ctz++;
    else break;
  }

  const hexDigits = width / 4;
  const hexRaw = u.toString(16).toUpperCase().padStart(hexDigits, '0');
  const byteChunks: string[] = [];
  for (let i = 0; i < hexRaw.length; i += 2) {
    byteChunks.push(hexRaw.slice(i, i + 2));
  }

  return {
    width,
    unsigned: u,
    signed: s,
    hex: `0x${hexRaw}`,
    binary: `0b${bits.join('')}`,
    octal: `0o${u.toString(8)}`,
    bits,
    popcount,
    clz,
    ctz,
    byteSwappedHex: `0x${byteChunks.reverse().join('')}`,
  };
}

export function parseIntegerLiteral(raw: string): bigint {
  const cleaned = raw.trim().replace(/_/g, '');
  if (!cleaned) throw new Error('Empty integer input');
  if (/^[+-]?0x[0-9a-f]+$/i.test(cleaned)) {
    return cleaned.startsWith('-') ? -BigInt(cleaned.slice(1)) : BigInt(cleaned.replace(/^\+/, ''));
  }
  if (/^[+-]?0b[01]+$/i.test(cleaned)) {
    return cleaned.startsWith('-') ? -BigInt(cleaned.slice(1)) : BigInt(cleaned.replace(/^\+/, ''));
  }
  if (/^[+-]?0o[0-7]+$/i.test(cleaned)) {
    return cleaned.startsWith('-') ? -BigInt(cleaned.slice(1)) : BigInt(cleaned.replace(/^\+/, ''));
  }
  if (/^[+-]?\d+$/.test(cleaned)) {
    return BigInt(cleaned);
  }
  throw new Error(`Invalid integer literal: "${raw}"`);
}

// Tokenizer & recursive-descent evaluator supporting ~, &, |, ^, <<, >>, >>>, +, -, *, /, % and helper functions
type Token =
  | { type: 'num'; value: bigint }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'paren'; value: '(' | ')' }
  | { type: 'comma' };

function tokenizeBitExpr(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '(' || ch === ')') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }

    // Multi-char operators
    if (expr.startsWith('>>>', i)) {
      tokens.push({ type: 'op', value: '>>>' });
      i += 3;
      continue;
    }
    if (expr.startsWith('>>', i) || expr.startsWith('<<', i)) {
      tokens.push({ type: 'op', value: expr.slice(i, i + 2) });
      i += 2;
      continue;
    }
    if ('~&|^+-*/%'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    // Numeric literal (hex, bin, oct, dec)
    if (/\d/.test(ch)) {
      let end = i;
      while (end < expr.length && /[0-9a-fA-FxXbBoO_]/.test(expr[end])) end++;
      const rawNum = expr.slice(i, end);
      tokens.push({ type: 'num', value: parseIntegerLiteral(rawNum) });
      i = end;
      continue;
    }

    // Identifiers (variables like A/B or functions like popcnt/clz/ctz/rotl/rotr/bswap)
    if (/[a-zA-Z_]/.test(ch)) {
      let end = i;
      while (end < expr.length && /[a-zA-Z0-9_]/.test(expr[end])) end++;
      tokens.push({ type: 'ident', value: expr.slice(i, end) });
      i = end;
      continue;
    }

    throw new Error(`Unexpected character "${ch}" at position ${i + 1}`);
  }

  return tokens;
}

export function evaluateBitwiseExpression(
  expr: string,
  width: BitWidth,
  signed: boolean,
  vars: Record<string, bigint> = {}
): bigint {
  const trimmed = expr.trim();
  if (!trimmed) throw new Error('Expression is empty');
  const tokens = tokenizeBitExpr(trimmed);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const wrap = (v: bigint) => (signed ? toSigned(v, width) : toUnsigned(v, width));

  function parseOr(): bigint {
    let left = parseXor();
    while (peek()?.type === 'op' && (peek() as { value: string }).value === '|') {
      consume();
      left = wrap(toUnsigned(left, width) | toUnsigned(parseXor(), width));
    }
    return left;
  }

  function parseXor(): bigint {
    let left = parseAnd();
    while (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
      consume();
      left = wrap(toUnsigned(left, width) ^ toUnsigned(parseAnd(), width));
    }
    return left;
  }

  function parseAnd(): bigint {
    let left = parseShift();
    while (peek()?.type === 'op' && (peek() as { value: string }).value === '&') {
      consume();
      left = wrap(toUnsigned(left, width) & toUnsigned(parseShift(), width));
    }
    return left;
  }

  function parseShift(): bigint {
    let left = parseAddSub();
    while (
      peek()?.type === 'op' &&
      ['<<', '>>', '>>>'].includes((peek() as { value: string }).value)
    ) {
      const op = (consume() as { value: string }).value;
      const right = parseAddSub();
      const shiftAmt = BigInt(Number(toUnsigned(right, width) % BigInt(width)));
      if (op === '<<') {
        left = wrap(toUnsigned(left, width) << shiftAmt);
      } else if (op === '>>>') {
        left = wrap(toUnsigned(left, width) >> shiftAmt);
      } else {
        // >> respects signedness toggle
        const base = signed ? toSigned(left, width) : toUnsigned(left, width);
        left = wrap(base >> shiftAmt);
      }
    }
    return left;
  }

  function parseAddSub(): bigint {
    let left = parseMulDiv();
    while (peek()?.type === 'op' && ['+', '-'].includes((peek() as { value: string }).value)) {
      const op = (consume() as { value: string }).value;
      const right = parseMulDiv();
      left = wrap(op === '+' ? left + right : left - right);
    }
    return left;
  }

  function parseMulDiv(): bigint {
    let left = parseUnary();
    while (peek()?.type === 'op' && ['*', '/', '%'].includes((peek() as { value: string }).value)) {
      const op = (consume() as { value: string }).value;
      const right = parseUnary();
      if ((op === '/' || op === '%') && right === 0n) {
        throw new Error('Division by zero');
      }
      if (op === '*') left = wrap(left * right);
      else if (op === '/') left = wrap(left / right);
      else left = wrap(left % right);
    }
    return left;
  }

  function parseUnary(): bigint {
    const tok = peek();
    if (tok?.type === 'op' && (tok.value === '~' || tok.value === '-' || tok.value === '+')) {
      consume();
      const inner = parseUnary();
      if (tok.value === '~') return wrap(~toUnsigned(inner, width));
      if (tok.value === '-') return wrap(-inner);
      return wrap(inner);
    }
    return parsePrimary();
  }

  function parsePrimary(): bigint {
    const tok = consume();
    if (!tok) throw new Error('Unexpected end of expression');
    if (tok.type === 'num') return wrap(tok.value);
    if (tok.type === 'paren' && tok.value === '(') {
      const val = parseOr();
      const close = consume();
      if (close?.type !== 'paren' || close.value !== ')') {
        throw new Error('Missing closing ")"');
      }
      return val;
    }
    if (tok.type === 'ident') {
      const name = tok.value;
      const next = peek();
      if (next?.type === 'paren' && next.value === '(') {
        consume();
        const args: bigint[] = [];
        if (!(peek()?.type === 'paren' && (peek() as { value: ')' }).value === ')')) {
          args.push(parseOr());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseOr());
          }
        }
        const close = consume();
        if (close?.type !== 'paren' || close.value !== ')') {
          throw new Error(`Missing closing ")" after ${name}(...)`);
        }
        return callBuiltin(name.toLowerCase(), args);
      }
      if (Object.prototype.hasOwnProperty.call(vars, name)) {
        return wrap(vars[name]);
      }
      if (Object.prototype.hasOwnProperty.call(vars, name.toUpperCase())) {
        return wrap(vars[name.toUpperCase()]);
      }
      throw new Error(`Unknown identifier "${name}"`);
    }
    throw new Error('Invalid syntax in bitwise expression');
  }

  function callBuiltin(fn: string, args: bigint[]): bigint {
    if (args.length < 1) throw new Error(`${fn}() expects at least 1 argument`);
    const summary = summarizeBigInt(args[0], width);
    switch (fn) {
      case 'popcnt':
      case 'popcount':
        return wrap(BigInt(summary.popcount));
      case 'clz':
        return wrap(BigInt(summary.clz));
      case 'ctz':
        return wrap(BigInt(summary.ctz));
      case 'bswap': {
        const u = summary.unsigned;
        const byteCount = width / 8;
        let out = 0n;
        for (let b = 0; b < byteCount; b++) {
          const byte = (u >> BigInt(b * 8)) & 0xffn;
          out |= byte << BigInt((byteCount - 1 - b) * 8);
        }
        return wrap(out);
      }
      case 'rotl': {
        if (args.length < 2) throw new Error('rotl(x, n) expects 2 arguments');
        const n = Number(toUnsigned(args[1], width) % BigInt(width));
        const u = summary.unsigned;
        if (n === 0) return wrap(u);
        return wrap((u << BigInt(n)) | (u >> BigInt(width - n)));
      }
      case 'rotr': {
        if (args.length < 2) throw new Error('rotr(x, n) expects 2 arguments');
        const n = Number(toUnsigned(args[1], width) % BigInt(width));
        const u = summary.unsigned;
        if (n === 0) return wrap(u);
        return wrap((u >> BigInt(n)) | (u << BigInt(width - n)));
      }
      default:
        throw new Error(`Unknown function "${fn}()"`);
    }
  }

  const finalVal = parseOr();
  if (pos < tokens.length) {
    throw new Error('Unexpected trailing tokens in expression');
  }
  return toUnsigned(finalVal, width);
}
