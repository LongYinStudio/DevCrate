export type ChineseVariant = 'cn' | 't' | 'tw' | 'twp' | 'hk';

export interface VariantConversionDiff {
  converted: string;
  changedCount: number;
  segments: { text: string; changed: boolean }[];
}

export type PinyinToneStyle = 'symbol' | 'num' | 'none';
export type PinyinOutputKind = 'full' | 'initials' | 'slug-kebab' | 'slug-snake' | 'slug-camel' | 'ruby';
export type PinyinCaseStyle = 'lower' | 'capitalize' | 'upper';
export type PinyinMode = 'normal' | 'surname';

export interface PinyinOptions {
  toneStyle: PinyinToneStyle;
  outputKind: PinyinOutputKind;
  caseStyle: PinyinCaseStyle;
  mode: PinyinMode;
  separator: string;
  vForUmlaut: boolean;
  keepNonZh: boolean;
}

export interface PinyinCharPair {
  char: string;
  pinyin: string;
  isHanzi: boolean;
  polyphonic: string[];
}

export interface PinyinResult {
  output: string;
  initials: string;
  pairs: PinyinCharPair[];
  polyphonicItems: { char: string; readings: string[] }[];
}

export interface RmbDigitCell {
  unit: string;
  char: string;
  digit: string;
  active: boolean;
}

export interface RmbConversionResult {
  valid: boolean;
  error?: string;
  normalizedNumber: string;
  formattedCurrency: string;
  rmbUppercase: string;
  chinesePlain: string;
  isNegative: boolean;
  ledgerCells: RmbDigitCell[];
}

export interface ReverseRmbResult {
  valid: boolean;
  error?: string;
  amount: string;
  formattedCurrency: string;
}

// ==================== 1. 简繁互转 (OpenCC 懒加载缓存) ====================

type OpenCcConverterFn = (input: string) => string;

let openCcModulePromise: Promise<typeof import('opencc-js')> | null = null;
const converterCache = new Map<string, OpenCcConverterFn>();

async function loadOpenCc() {
  if (!openCcModulePromise) {
    openCcModulePromise = import('opencc-js');
  }
  return openCcModulePromise;
}

export async function convertChineseVariant(
  text: string,
  from: ChineseVariant,
  to: ChineseVariant,
): Promise<VariantConversionDiff> {
  if (!text) {
    return { converted: '', changedCount: 0, segments: [] };
  }
  if (from === to) {
    return {
      converted: text,
      changedCount: 0,
      segments: [{ text, changed: false }],
    };
  }

  const key = `${from}->${to}`;
  let fn = converterCache.get(key);
  if (!fn) {
    const OpenCC = await loadOpenCc();
    fn = OpenCC.Converter({ from, to });
    converterCache.set(key, fn);
  }

  const converted = fn(text);
  const srcChars = Array.from(text);
  const dstChars = Array.from(converted);
  const segments: { text: string; changed: boolean }[] = [];
  let changedCount = 0;

  if (srcChars.length === dstChars.length) {
    for (let i = 0; i < dstChars.length; i++) {
      const isDiff = srcChars[i] !== dstChars[i];
      if (isDiff) changedCount++;
      const last = segments[segments.length - 1];
      if (last && last.changed === isDiff) {
        last.text += dstChars[i];
      } else {
        segments.push({ text: dstChars[i], changed: isDiff });
      }
    }
  } else {
    // 地区惯用词转换可能导致字数变化（如 2 字变 3 字），按词块做简易公共前后缀标注
    let prefix = 0;
    while (prefix < srcChars.length && prefix < dstChars.length && srcChars[prefix] === dstChars[prefix]) {
      prefix++;
    }
    let suffix = 0;
    while (
      suffix < srcChars.length - prefix &&
      suffix < dstChars.length - prefix &&
      srcChars[srcChars.length - 1 - suffix] === dstChars[dstChars.length - 1 - suffix]
    ) {
      suffix++;
    }
    if (prefix > 0) segments.push({ text: dstChars.slice(0, prefix).join(''), changed: false });
    const mid = dstChars.slice(prefix, dstChars.length - suffix).join('');
    if (mid) {
      segments.push({ text: mid, changed: true });
      changedCount = Array.from(mid).length;
    }
    if (suffix > 0) {
      segments.push({ text: dstChars.slice(dstChars.length - suffix).join(''), changed: false });
    }
  }

  return { converted, changedCount, segments };
}

// ==================== 2. 汉字转拼音 (pinyin-pro 懒加载) ====================

let pinyinProPromise: Promise<typeof import('pinyin-pro')> | null = null;

async function loadPinyinPro() {
  if (!pinyinProPromise) {
    pinyinProPromise = import('pinyin-pro');
  }
  return pinyinProPromise;
}

const HANZI_REGEX = /[\u3400-\u9fff\uf900-\ufaff]/;

function applyCase(token: string, style: PinyinCaseStyle): string {
  if (!token) return token;
  if (style === 'upper') return token.toUpperCase();
  if (style === 'capitalize') return token.charAt(0).toUpperCase() + token.slice(1).toLowerCase();
  return token.toLowerCase();
}

export async function convertHanziToPinyin(
  text: string,
  options: PinyinOptions,
): Promise<PinyinResult> {
  if (!text) {
    return { output: '', initials: '', pairs: [], polyphonicItems: [] };
  }

  const { pinyin, polyphonic } = await loadPinyinPro();

  const isSlug =
    options.outputKind === 'slug-kebab' ||
    options.outputKind === 'slug-snake' ||
    options.outputKind === 'slug-camel';

  const effectiveTone: PinyinToneStyle = isSlug ? 'none' : options.toneStyle;

  const lines = text.split(/\r?\n/);
  const outLines: string[] = [];
  const initLines: string[] = [];

  for (const line of lines) {
    if (!line.trim()) {
      outLines.push('');
      initLines.push('');
      continue;
    }

    const tokens = pinyin(line, {
      toneType: effectiveTone,
      mode: options.mode,
      type: 'array',
      v: options.vForUmlaut,
      nonZh: options.keepNonZh ? 'consecutive' : 'removed',
    });

    const cleanTokens = tokens
      .map((tk) => tk.trim())
      .filter((tk) => tk.length > 0);

    const firstLetters = pinyin(line, {
      pattern: 'first',
      toneType: 'none',
      mode: options.mode,
      type: 'array',
      nonZh: options.keepNonZh ? 'consecutive' : 'removed',
    })
      .map((tk) => tk.trim())
      .filter(Boolean);

    const lineInitials = firstLetters
      .map((tk) => (options.caseStyle === 'upper' ? tk.toUpperCase() : tk.toLowerCase()))
      .join('');
    initLines.push(lineInitials);

    if (options.outputKind === 'initials') {
      outLines.push(
        firstLetters
          .map((tk) => applyCase(tk, options.caseStyle))
          .join(options.separator),
      );
    } else if (options.outputKind === 'slug-kebab') {
      const slug = cleanTokens
        .map((tk) => tk.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase())
        .filter(Boolean)
        .join('-');
      outLines.push(slug);
    } else if (options.outputKind === 'slug-snake') {
      const slug = cleanTokens
        .map((tk) => tk.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase())
        .filter(Boolean)
        .join('_');
      outLines.push(options.caseStyle === 'upper' ? slug.toUpperCase() : slug);
    } else if (options.outputKind === 'slug-camel') {
      const words = cleanTokens
        .flatMap((tk) => tk.replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(/\s+/))
        .filter(Boolean);
      const camel = words
        .map((w, idx) =>
          idx === 0 && options.caseStyle !== 'capitalize'
            ? w.toLowerCase()
            : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(),
        )
        .join('');
      outLines.push(camel);
    } else {
      outLines.push(
        cleanTokens
          .map((tk) => applyCase(tk, options.caseStyle))
          .join(options.separator),
      );
    }
  }

  // 逐字注音与多音字分析（限制前 240 字以保证大段文本顺滑响应）
  const sampleChars = Array.from(text).slice(0, 240);
  const sampleStr = sampleChars.join('');
  const charPinyins = pinyin(sampleStr, {
    toneType: options.toneStyle,
    mode: options.mode,
    type: 'array',
    v: options.vForUmlaut,
    nonZh: 'spaced',
  });
  const polyArrays = polyphonic(sampleStr, {
    toneType: 'symbol',
    type: 'array',
  });

  const pairs: PinyinCharPair[] = [];
  const polySeen = new Set<string>();
  const polyphonicItems: { char: string; readings: string[] }[] = [];

  for (let i = 0; i < sampleChars.length; i++) {
    const ch = sampleChars[i];
    const isHanzi = HANZI_REGEX.test(ch);
    const py = isHanzi ? applyCase(charPinyins[i] ?? '', options.caseStyle) : '';
    const rawPoly = isHanzi && Array.isArray(polyArrays[i]) ? polyArrays[i].filter(Boolean) : [];
    const uniquePoly = Array.from(new Set(rawPoly));

    pairs.push({
      char: ch,
      pinyin: py,
      isHanzi,
      polyphonic: uniquePoly,
    });

    if (isHanzi && uniquePoly.length > 1 && !polySeen.has(ch)) {
      polySeen.add(ch);
      polyphonicItems.push({ char: ch, readings: uniquePoly });
    }
  }

  return {
    output: outLines.join('\n'),
    initials: initLines.join('\n'),
    pairs,
    polyphonicItems,
  };
}

// ==================== 3. 人民币金额大写 & 中文数字双向转换 ====================

const RMB_DIGITS = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'];
const PLAIN_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const RMB_SMALL_UNITS = ['', '拾', '佰', '仟'];
const PLAIN_SMALL_UNITS = ['', '十', '百', '千'];
const BIG_UNITS = ['', '万', '亿', '兆'];

const LEDGER_HEADERS = [
  '仟亿', '佰亿', '拾亿', '亿',
  '仟万', '佰万', '拾万', '万',
  '仟', '佰', '拾', '元', '角', '分',
];

function formatWithCommas(intStr: string): string {
  return intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function convertFourDigits(
  groupStr: string,
  digits: string[],
  smallUnits: string[],
  isHighestGroup: boolean,
  isPlainChinese: boolean,
): string {
  const padded = groupStr.padStart(4, '0');
  let out = '';
  let zeroPending = false;

  for (let i = 0; i < 4; i++) {
    const d = Number(padded[i]);
    const unitIdx = 3 - i;
    if (d === 0) {
      if (out.length > 0 || !isHighestGroup) {
        zeroPending = true;
      }
    } else {
      if (zeroPending) {
        out += digits[0];
        zeroPending = false;
      }
      // 普通中文最高位如 "12" 读作 "十二"，财务大写仍保留 "壹拾贰"
      if (isPlainChinese && isHighestGroup && d === 1 && unitIdx === 1 && out.length === 0) {
        out += smallUnits[unitIdx];
      } else {
        out += digits[d] + smallUnits[unitIdx];
      }
    }
  }
  return out;
}

function convertIntegerPart(intStr: string, financial: boolean): string {
  const trimmed = intStr.replace(/^0+/, '') || '0';
  if (trimmed === '0') return financial ? RMB_DIGITS[0] : PLAIN_DIGITS[0];

  const digits = financial ? RMB_DIGITS : PLAIN_DIGITS;
  const smallUnits = financial ? RMB_SMALL_UNITS : PLAIN_SMALL_UNITS;

  const groups: string[] = [];
  for (let end = trimmed.length; end > 0; end -= 4) {
    groups.unshift(trimmed.slice(Math.max(0, end - 4), end));
  }

  let result = '';
  let prevGroupHadTrailingZero = false;

  for (let g = 0; g < groups.length; g++) {
    const grp = groups[g];
    const bigUnitIdx = groups.length - 1 - g;
    const grpVal = Number(grp);
    const isHighest = g === 0;

    if (grpVal === 0) {
      if (result.length > 0) prevGroupHadTrailingZero = true;
      continue;
    }

    const padded = grp.padStart(4, '0');
    const startsWithZero = !isHighest && padded[0] === '0';

    if (result.length > 0 && (prevGroupHadTrailingZero || startsWithZero)) {
      if (!result.endsWith(digits[0])) {
        result += digits[0];
      }
    }

    const part = convertFourDigits(grp, digits, smallUnits, isHighest, !financial);
    // 去掉 convertFourDigits 开头可能重复添加的零
    const cleanPart = !isHighest && part.startsWith(digits[0]) ? part.slice(1) : part;
    result += cleanPart + (BIG_UNITS[bigUnitIdx] ?? '');
    prevGroupHadTrailingZero = grp.endsWith('0');
  }

  return result;
}

function buildLedgerCells(intStr: string, jiao: number, fen: number): RmbDigitCell[] {
  const paddedInt = intStr.slice(-12).padStart(12, ' ');
  const combined = paddedInt + String(jiao) + String(fen);
  const firstActive = combined.search(/[1-9]/);

  return LEDGER_HEADERS.map((unit, idx) => {
    const ch = combined[idx];
    const isEmpty = ch === ' ';
    const active = !isEmpty && (firstActive !== -1 ? idx >= firstActive : idx >= 11);
    return {
      unit,
      digit: isEmpty ? '' : ch,
      char: isEmpty ? '' : RMB_DIGITS[Number(ch)],
      active,
    };
  });
}

export function numberToRmbUppercase(
  rawInput: string,
  options: { zhengAfterJiao?: boolean } = {},
): RmbConversionResult {
  const zhengAfterJiao = options.zhengAfterJiao ?? true;
  const cleaned = rawInput
    .trim()
    .replace(/^[¥￥$]/, '')
    .replace(/[,_\s]/g, '');

  if (!cleaned) {
    return {
      valid: false,
      error: 'empty',
      normalizedNumber: '',
      formattedCurrency: '',
      rmbUppercase: '',
      chinesePlain: '',
      isNegative: false,
      ledgerCells: [],
    };
  }

  const match = /^([+-])?(\d+)(?:\.(\d*))?$/.exec(cleaned);
  if (!match) {
    return {
      valid: false,
      error: 'invalid',
      normalizedNumber: '',
      formattedCurrency: '',
      rmbUppercase: '',
      chinesePlain: '',
      isNegative: false,
      ledgerCells: [],
    };
  }

  const isNegative = match[1] === '-';
  const rawInt = (match[2] || '0').replace(/^0+/, '') || '0';
  const rawDec = match[3] || '';

  if (rawInt.length > 16) {
    return {
      valid: false,
      error: 'overflow',
      normalizedNumber: '',
      formattedCurrency: '',
      rmbUppercase: '',
      chinesePlain: '',
      isNegative,
      ledgerCells: [],
    };
  }

  // 精确到分（四舍五入至 2 位小数，使用 BigInt 避免浮点精度丢失）
  let intBig = BigInt(rawInt);
  let cents: number;
  if (rawDec.length === 0) {
    cents = 0;
  } else if (rawDec.length === 1) {
    cents = Number(rawDec) * 10;
  } else {
    cents = Number(rawDec.slice(0, 2));
    const third = Number(rawDec[2] || '0');
    if (third >= 5) {
      cents += 1;
      if (cents >= 100) {
        cents -= 100;
        intBig += 1n;
      }
    }
  }

  const finalInt = intBig.toString();
  const jiao = Math.floor(cents / 10);
  const fen = cents % 10;
  const decStr = `${jiao}${fen}`;
  const isZeroAll = finalInt === '0' && cents === 0;
  const negPrefix = isNegative && !isZeroAll ? '负' : '';
  const signPrefix = isNegative && !isZeroAll ? '-' : '';

  let rmb = '';
  if (isZeroAll) {
    rmb = '零元整';
  } else {
    const intCn = finalInt === '0' ? '' : `${convertIntegerPart(finalInt, true)}元`;
    let decCn = '';
    if (jiao === 0 && fen === 0) {
      decCn = '整';
    } else if (jiao > 0 && fen === 0) {
      decCn = `${RMB_DIGITS[jiao]}角${zhengAfterJiao ? '整' : ''}`;
    } else if (jiao === 0 && fen > 0) {
      decCn = `${intCn ? '零' : ''}${RMB_DIGITS[fen]}分`;
    } else {
      decCn = `${RMB_DIGITS[jiao]}角${RMB_DIGITS[fen]}分`;
    }
    rmb = `${negPrefix}${intCn}${decCn}`;
  }

  const plainInt = convertIntegerPart(finalInt, false);
  const trimmedDec = rawDec.replace(/0+$/, '');
  const plainDec = trimmedDec
    ? `点${Array.from(trimmedDec, (c) => PLAIN_DIGITS[Number(c)]).join('')}`
    : '';

  return {
    valid: true,
    normalizedNumber: `${signPrefix}${finalInt}.${decStr}`,
    formattedCurrency: `${signPrefix}¥${formatWithCommas(finalInt)}.${decStr}`,
    rmbUppercase: rmb,
    chinesePlain: `${negPrefix}${plainInt}${plainDec}`,
    isNegative: isNegative && !isZeroAll,
    ledgerCells: buildLedgerCells(finalInt, jiao, fen),
  };
}

const CN_DIGIT_MAP: Record<string, number> = {
  零: 0, 〇: 0,
  一: 1, 壹: 1,
  二: 2, 贰: 2, 两: 2, 貳: 2,
  三: 3, 叁: 3, 參: 3,
  四: 4, 肆: 4,
  五: 5, 伍: 5,
  六: 6, 陆: 6, 陸: 6,
  七: 7, 柒: 7,
  八: 8, 捌: 8,
  九: 9, 玖: 9,
};

const CN_SMALL_UNIT_MAP: Record<string, number> = {
  十: 10, 拾: 10,
  百: 100, 佰: 100,
  千: 1000, 仟: 1000,
};

const CN_BIG_UNIT_MAP: Record<string, bigint> = {
  万: 10000n, 萬: 10000n,
  亿: 100000000n, 億: 100000000n,
  兆: 1000000000000n,
};

export function rmbUppercaseToNumber(rawInput: string): ReverseRmbResult {
  const s = rawInput.trim().replace(/\s+/g, '').replace(/^人民币/, '');
  if (!s) {
    return { valid: false, error: 'empty', amount: '', formattedCurrency: '' };
  }

  let body = s;
  let isNegative = false;
  if (body.startsWith('负') || body.startsWith('負') || body.startsWith('-')) {
    isNegative = true;
    body = body.slice(1);
  }
  body = body.replace(/[整正]$/g, '');

  // 分离整数（元/圆前）与角分部分
  let intPartStr = body;
  let decPartStr = '';
  const yuanIdx = Math.max(body.indexOf('元'), body.indexOf('圆'), body.indexOf('圓'));
  if (yuanIdx !== -1) {
    intPartStr = body.slice(0, yuanIdx);
    decPartStr = body.slice(yuanIdx + 1);
  } else if (/[角分]/.test(body)) {
    intPartStr = '';
    decPartStr = body;
  }

  let totalInt = 0n;
  if (intPartStr) {
    let section = 0n;
    let currentNum = 0n;
    let hasDigit = false;
    let matchedAny = false;

    for (const ch of intPartStr) {
      if (ch in CN_DIGIT_MAP) {
        currentNum = BigInt(CN_DIGIT_MAP[ch]);
        hasDigit = true;
        matchedAny = true;
      } else if (ch in CN_SMALL_UNIT_MAP) {
        const unit = BigInt(CN_SMALL_UNIT_MAP[ch]);
        section += (hasDigit ? currentNum : 1n) * unit;
        currentNum = 0n;
        hasDigit = false;
        matchedAny = true;
      } else if (ch in CN_BIG_UNIT_MAP) {
        const big = CN_BIG_UNIT_MAP[ch];
        section += currentNum;
        if (section === 0n && totalInt === 0n) section = 1n;
        if (big >= 100000000n) {
          totalInt = (totalInt + section) * big;
        } else {
          totalInt += section * big;
        }
        section = 0n;
        currentNum = 0n;
        hasDigit = false;
        matchedAny = true;
      } else {
        return { valid: false, error: 'invalid', amount: '', formattedCurrency: '' };
      }
    }
    if (!matchedAny) {
      return { valid: false, error: 'invalid', amount: '', formattedCurrency: '' };
    }
    totalInt += section + currentNum;
  }

  let jiao = 0;
  let fen = 0;
  if (decPartStr) {
    let pendingDigit: number | null = null;
    for (const ch of decPartStr) {
      if (ch in CN_DIGIT_MAP) {
        pendingDigit = CN_DIGIT_MAP[ch];
      } else if (ch === '角') {
        jiao = pendingDigit ?? 0;
        pendingDigit = null;
      } else if (ch === '分') {
        fen = pendingDigit ?? 0;
        pendingDigit = null;
      } else if (ch === '整' || ch === '正') {
        continue;
      } else {
        return { valid: false, error: 'invalid', amount: '', formattedCurrency: '' };
      }
    }
  }

  const intStr = totalInt.toString();
  const decStr = `${jiao}${fen}`;
  const isZero = intStr === '0' && jiao === 0 && fen === 0;
  const sign = isNegative && !isZero ? '-' : '';

  return {
    valid: true,
    amount: `${sign}${intStr}.${decStr}`,
    formattedCurrency: `${sign}¥${formatWithCommas(intStr)}.${decStr}`,
  };
}

export const RMB_PRESETS: { label: string; value: string }[] = [
  { label: '整万元', value: '10000' },
  { label: '跨零含分', value: '10005.08' },
  { label: '拾万含角', value: '100500.5' },
  { label: '亿级跨零', value: '100000005.00' },
  { label: '大额精度', value: '123456789012.34' },
  { label: '纯角分', value: '0.05' },
  { label: '负数金额', value: '-8800.50' },
];
