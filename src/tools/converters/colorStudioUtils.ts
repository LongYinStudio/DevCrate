export interface RgbaColor {
  r: number; // 0..255
  g: number; // 0..255
  b: number; // 0..255
  a: number; // 0..1
}

export interface HslColor {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
  a: number; // 0..1
}

export interface HsvColor {
  h: number; // 0..360
  s: number; // 0..100
  v: number; // 0..100
  a: number; // 0..1
}

export interface CmykColor {
  c: number; // 0..100
  m: number; // 0..100
  y: number; // 0..100
  k: number; // 0..100
}

export interface OklabColor {
  l: number; // 0..1
  a: number;
  b: number;
}

export interface OklchColor {
  l: number; // 0..1
  c: number; // 0..~0.37
  h: number; // 0..360
  a: number; // 0..1
}

export interface FormattedColorStrings {
  hex: string;
  hex8: string;
  rgb: string;
  rgbModern: string;
  hsl: string;
  hslModern: string;
  oklch: string;
  hsv: string;
  cmyk: string;
  androidHex: string;
  swiftUi: string;
}

export interface PaletteShade {
  step: number;
  hex: string;
  oklchCss: string;
  rgba: RgbaColor;
  isBase: boolean;
  contrastWhite: number;
  contrastBlack: number;
  recommendedText: '#FFFFFF' | '#09090B';
}

export interface HarmonyGroup {
  id: 'complementary' | 'analogous' | 'triadic' | 'split' | 'tetradic' | 'monochromatic';
  colors: { hex: string; rgba: RgbaColor; label: string }[];
}

export interface ContrastAnalysis {
  ratio: number;
  ratioFormatted: string;
  apcaLc: number;
  apcaFormatted: string;
  aaNormal: boolean;
  aaLarge: boolean;
  aaaNormal: boolean;
  aaaLarge: boolean;
  grade: 'AAA' | 'AA' | 'AA Large' | 'Fail';
  suggestedAA: RgbaColor | null;
  suggestedAAA: RgbaColor | null;
}

export interface NearestTailwindMatch {
  name: string;
  hex: string;
  distance: number;
}

export type ScaleExportFormat = 'css' | 'tailwind-v4' | 'tailwind-v3' | 'json';

const CSS_NAMED_COLORS: Record<string, string> = {
  aliceblue: '#f0f8ff', antiquewhite: '#faebd7', aqua: '#00ffff', aquamarine: '#7fffd4',
  azure: '#f0ffff', beige: '#f5f5dc', bisque: '#ffe4c4', black: '#000000',
  blanchedalmond: '#ffebcd', blue: '#0000ff', blueviolet: '#8a2be2', brown: '#a52a2a',
  burlywood: '#deb887', cadetblue: '#5f9ea0', chartreuse: '#7fff00', chocolate: '#d2691e',
  coral: '#ff7f50', cornflowerblue: '#6495ed', cornsilk: '#fff8dc', crimson: '#dc143c',
  cyan: '#00ffff', darkblue: '#00008b', darkcyan: '#008b8b', darkgoldenrod: '#b8860b',
  darkgray: '#a9a9a9', darkgreen: '#006400', darkgrey: '#a9a9a9', darkkhaki: '#bdb76b',
  darkmagenta: '#8b008b', darkolivegreen: '#556b2f', darkorange: '#ff8c00', darkorchid: '#9932cc',
  darkred: '#8b0000', darksalmon: '#e9967a', darkseagreen: '#8fbc8f', darkslateblue: '#483d8b',
  darkslategray: '#2f4f4f', darkslategrey: '#2f4f4f', darkturquoise: '#00ced1', darkviolet: '#9400d3',
  deeppink: '#ff1493', deepskyblue: '#00bfff', dimgray: '#696969', dimgrey: '#696969',
  dodgerblue: '#1e90ff', firebrick: '#b22222', floralwhite: '#fffaf0', forestgreen: '#228b22',
  fuchsia: '#ff00ff', gainsboro: '#dcdcdc', ghostwhite: '#f8f8ff', gold: '#ffd700',
  goldenrod: '#daa520', gray: '#808080', green: '#008000', greenyellow: '#adff2f',
  grey: '#808080', honeydew: '#f0fff0', hotpink: '#ff69b4', indianred: '#cd5c5c',
  indigo: '#4b0082', ivory: '#fffff0', khaki: '#f0e68c', lavender: '#e6e6fa',
  lavenderblush: '#fff0f5', lawngreen: '#7cfc00', lemonchiffon: '#fffacd', lightblue: '#add8e6',
  lightcoral: '#f08080', lightcyan: '#e0ffff', lightgoldenrodyellow: '#fafad2', lightgray: '#d3d3d3',
  lightgreen: '#90ee90', lightgrey: '#d3d3d3', lightpink: '#ffb6c1', lightsalmon: '#ffa07a',
  lightseagreen: '#20b2aa', lightskyblue: '#87cefa', lightslategray: '#778899', lightslategrey: '#778899',
  lightsteelblue: '#b0c4de', lightyellow: '#ffffe0', lime: '#00ff00', limegreen: '#32cd32',
  linen: '#faf0e6', magenta: '#ff00ff', maroon: '#800000', mediumaquamarine: '#66cdaa',
  mediumblue: '#0000cd', mediumorchid: '#ba55d3', mediumpurple: '#9370db', mediumseagreen: '#3cb371',
  mediumslateblue: '#7b68ee', mediumspringgreen: '#00fa9a', mediumturquoise: '#48d1cc', mediumvioletred: '#c71585',
  midnightblue: '#191970', mintcream: '#f5fffa', mistyrose: '#ffe4e1', moccasin: '#ffe4b5',
  navajowhite: '#ffdead', navy: '#000080', oldlace: '#fdf5e6', olive: '#808000',
  olivedrab: '#6b8e23', orange: '#ffa500', orangered: '#ff4500', orchid: '#da70d6',
  palegoldenrod: '#eee8aa', palegreen: '#98fb98', paleturquoise: '#afeeee', palevioletred: '#db7093',
  papayawhip: '#ffefd5', peachpuff: '#ffdab9', peru: '#cd853f', pink: '#ffc0cb',
  plum: '#dda0dd', powderblue: '#b0e0e6', purple: '#800080', rebeccapurple: '#663399',
  red: '#ff0000', rosybrown: '#bc8f8f', royalblue: '#4169e1', saddlebrown: '#8b4513',
  salmon: '#fa8072', sandybrown: '#f4a460', seagreen: '#2e8b57', seashell: '#fff5ee',
  sienna: '#a0522d', silver: '#c0c0c0', skyblue: '#87ceeb', slateblue: '#6a5acd',
  slategray: '#708090', slategrey: '#708090', snow: '#fffafa', springgreen: '#00ff7f',
  steelblue: '#4682b4', tan: '#d2b48c', teal: '#008080', thistle: '#d8bfd8',
  tomato: '#ff6347', turquoise: '#40e0d0', violet: '#ee82ee', wheat: '#f5deb3',
  white: '#ffffff', whitesmoke: '#f5f5f5', yellow: '#ffff00', yellowgreen: '#9acd32',
};

const TAILWIND_REFERENCE_COLORS: [string, string][] = [
  ['slate-500', '#64748b'], ['slate-700', '#334155'], ['slate-900', '#0f172a'],
  ['zinc-200', '#e4e4e7'], ['zinc-500', '#71717a'], ['zinc-800', '#27272a'], ['zinc-950', '#09090b'],
  ['red-400', '#f87171'], ['red-500', '#ef4444'], ['red-600', '#dc2626'],
  ['orange-400', '#fb923c'], ['orange-500', '#f97316'], ['orange-600', '#ea580c'],
  ['amber-400', '#fbbf24'], ['amber-500', '#f59e0b'], ['amber-600', '#d97706'],
  ['yellow-400', '#facc15'], ['yellow-500', '#eab308'],
  ['lime-500', '#84cc16'], ['green-500', '#22c55e'], ['green-600', '#16a34a'],
  ['emerald-400', '#34d399'], ['emerald-500', '#10b981'], ['emerald-600', '#059669'],
  ['teal-500', '#14b8a6'], ['teal-600', '#0d9488'],
  ['cyan-400', '#22d3ee'], ['cyan-500', '#06b6d4'], ['cyan-600', '#0891b2'],
  ['sky-400', '#38bdf8'], ['sky-500', '#0ea5e9'], ['sky-600', '#0284c7'],
  ['blue-400', '#60a5fa'], ['blue-500', '#3b82f6'], ['blue-600', '#2563eb'], ['blue-700', '#1d4ed8'],
  ['indigo-400', '#818cf8'], ['indigo-500', '#6366f1'], ['indigo-600', '#4f46e5'],
  ['violet-500', '#8b5cf6'], ['violet-600', '#7c3aed'],
  ['purple-500', '#a855f7'], ['purple-600', '#9333ea'],
  ['fuchsia-500', '#d946ef'], ['pink-500', '#ec4899'], ['pink-600', '#db2777'],
  ['rose-500', '#f43f5e'], ['rose-600', '#e11d48'],
  ['white', '#ffffff'], ['black', '#000000'],
];

export const COLOR_PRESETS: { name: string; hex: string }[] = [
  { name: 'Blue 500', hex: '#3B82F6' },
  { name: 'Indigo 500', hex: '#6366F1' },
  { name: 'Violet 500', hex: '#8B5CF6' },
  { name: 'Emerald 500', hex: '#10B981' },
  { name: 'Cyan 500', hex: '#06B6D4' },
  { name: 'Amber 500', hex: '#F59E0B' },
  { name: 'Orange 500', hex: '#F97316' },
  { name: 'Rose 500', hex: '#F43F5E' },
  { name: 'Slate 800', hex: '#1E293B' },
];

export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function normalizeHue(h: number): number {
  const m = h % 360;
  return m < 0 ? m + 360 : m;
}

export function clampRgba(c: RgbaColor): RgbaColor {
  return {
    r: Math.round(clamp(c.r, 0, 255)),
    g: Math.round(clamp(c.g, 0, 255)),
    b: Math.round(clamp(c.b, 0, 255)),
    a: Math.round(clamp(c.a, 0, 1) * 1000) / 1000,
  };
}

// ==================== sRGB <-> Linear <-> OKLab <-> OKLCH ====================

function srgbChannelToLinear(c255: number): number {
  const v = clamp(c255 / 255, 0, 1);
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function linearChannelToSrgbFloat(lin: number): number {
  if (lin <= 0.0031308) return 12.92 * lin;
  return 1.055 * Math.pow(lin, 1 / 2.4) - 0.055;
}

export function rgbaToOklab(rgba: RgbaColor): OklabColor {
  const r = srgbChannelToLinear(rgba.r);
  const g = srgbChannelToLinear(rgba.g);
  const b = srgbChannelToLinear(rgba.b);

  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

function oklabToLinearSrgb(lab: OklabColor): [number, number, number] {
  const l_ = lab.l + 0.3963377774 * lab.a + 0.2158037573 * lab.b;
  const m_ = lab.l - 0.1055613458 * lab.a - 0.0638541728 * lab.b;
  const s_ = lab.l - 0.0894841775 * lab.a - 1.291485548 * lab.b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  return [
    +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

function isLinearInSrgbGamut(rgb: [number, number, number]): boolean {
  const eps = 1e-4;
  return (
    rgb[0] >= -eps && rgb[0] <= 1 + eps &&
    rgb[1] >= -eps && rgb[1] <= 1 + eps &&
    rgb[2] >= -eps && rgb[2] <= 1 + eps
  );
}

export function rgbaToOklch(rgba: RgbaColor): OklchColor {
  const lab = rgbaToOklab(rgba);
  const c = Math.hypot(lab.a, lab.b);
  let h = c < 1e-6 ? 0 : (Math.atan2(lab.b, lab.a) * 180) / Math.PI;
  if (h < 0) h += 360;
  return {
    l: clamp(lab.l, 0, 1),
    c: Math.max(0, c),
    h,
    a: clamp(rgba.a, 0, 1),
  };
}

/**
 * Converts OKLCH to sRGB with binary-search chroma gamut mapping so out-of-gamut OKLCH values preserve hue & lightness cleanly.
 */
export function oklchToRgba(oklch: OklchColor): RgbaColor {
  const L = clamp(oklch.l, 0, 1);
  const hRad = (normalizeHue(oklch.h) * Math.PI) / 180;
  const cosH = Math.cos(hRad);
  const sinH = Math.sin(hRad);

  let targetC = Math.max(0, oklch.c);
  let lin = oklabToLinearSrgb({ l: L, a: targetC * cosH, b: targetC * sinH });

  if (!isLinearInSrgbGamut(lin)) {
    let lo = 0;
    let hi = targetC;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) * 0.5;
      const test = oklabToLinearSrgb({ l: L, a: mid * cosH, b: mid * sinH });
      if (isLinearInSrgbGamut(test)) {
        lo = mid;
        lin = test;
      } else {
        hi = mid;
      }
    }
    targetC = lo;
    lin = oklabToLinearSrgb({ l: L, a: targetC * cosH, b: targetC * sinH });
  }

  return clampRgba({
    r: linearChannelToSrgbFloat(clamp(lin[0], 0, 1)) * 255,
    g: linearChannelToSrgbFloat(clamp(lin[1], 0, 1)) * 255,
    b: linearChannelToSrgbFloat(clamp(lin[2], 0, 1)) * 255,
    a: oklch.a,
  });
}

// ==================== RGB <-> HSL / HSV / CMYK / HEX ====================

export function rgbaToHsl(rgba: RgbaColor): HslColor {
  const r = clamp(rgba.r, 0, 255) / 255;
  const g = clamp(rgba.g, 0, 255) / 255;
  const b = clamp(rgba.b, 0, 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
        break;
      case g:
        h = ((b - r) / d + 2) * 60;
        break;
      default:
        h = ((r - g) / d + 4) * 60;
        break;
    }
  }
  return { h: normalizeHue(h), s: s * 100, l: l * 100, a: clamp(rgba.a, 0, 1) };
}

export function hslToRgba(hsl: HslColor): RgbaColor {
  const h = normalizeHue(hsl.h);
  const s = clamp(hsl.s, 0, 100) / 100;
  const l = clamp(hsl.l, 0, 100) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;

  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return clampRgba({
    r: (r + m) * 255,
    g: (g + m) * 255,
    b: (b + m) * 255,
    a: hsl.a,
  });
}

export function rgbaToHsv(rgba: RgbaColor): HsvColor {
  const r = clamp(rgba.r, 0, 255) / 255;
  const g = clamp(rgba.g, 0, 255) / 255;
  const b = clamp(rgba.b, 0, 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
    else if (max === g) h = ((b - r) / d + 2) * 60;
    else h = ((r - g) / d + 4) * 60;
  }
  const s = max === 0 ? 0 : d / max;
  return { h: normalizeHue(h), s: s * 100, v: max * 100, a: clamp(rgba.a, 0, 1) };
}

export function hsvToRgba(hsv: HsvColor): RgbaColor {
  const h = normalizeHue(hsv.h);
  const s = clamp(hsv.s, 0, 100) / 100;
  const v = clamp(hsv.v, 0, 100) / 100;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;

  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return clampRgba({
    r: (r + m) * 255,
    g: (g + m) * 255,
    b: (b + m) * 255,
    a: hsv.a,
  });
}

export function rgbaToCmyk(rgba: RgbaColor): CmykColor {
  const r = clamp(rgba.r, 0, 255) / 255;
  const g = clamp(rgba.g, 0, 255) / 255;
  const b = clamp(rgba.b, 0, 255) / 255;
  const k = 1 - Math.max(r, g, b);
  if (k >= 1 - 1e-6) return { c: 0, m: 0, y: 0, k: 100 };
  return {
    c: ((1 - r - k) / (1 - k)) * 100,
    m: ((1 - g - k) / (1 - k)) * 100,
    y: ((1 - b - k) / (1 - k)) * 100,
    k: k * 100,
  };
}

export function cmykToRgba(cmyk: CmykColor, a = 1): RgbaColor {
  const c = clamp(cmyk.c, 0, 100) / 100;
  const m = clamp(cmyk.m, 0, 100) / 100;
  const y = clamp(cmyk.y, 0, 100) / 100;
  const k = clamp(cmyk.k, 0, 100) / 100;
  return clampRgba({
    r: 255 * (1 - c) * (1 - k),
    g: 255 * (1 - m) * (1 - k),
    b: 255 * (1 - y) * (1 - k),
    a,
  });
}

export function rgbaToHex(rgba: RgbaColor, includeAlpha = false): string {
  const c = clampRgba(rgba);
  const to2 = (n: number) => n.toString(16).toUpperCase().padStart(2, '0');
  const base = `#${to2(c.r)}${to2(c.g)}${to2(c.b)}`;
  if (!includeAlpha) return base;
  return `${base}${to2(Math.round(c.a * 255))}`;
}

export function formatColorStrings(rgba: RgbaColor): FormattedColorStrings {
  const c = clampRgba(rgba);
  const hsl = rgbaToHsl(c);
  const hsv = rgbaToHsv(c);
  const oklch = rgbaToOklch(c);
  const cmyk = rgbaToCmyk(c);
  const hasAlpha = c.a < 0.999;
  const alphaStr = Number(c.a.toFixed(2)).toString();
  const alphaPct = `${Math.round(c.a * 100)}%`;

  const hex = rgbaToHex(c, false);
  const hex8 = rgbaToHex(c, true);
  const aHex = Math.round(c.a * 255).toString(16).toUpperCase().padStart(2, '0');

  return {
    hex,
    hex8,
    rgb: hasAlpha ? `rgba(${c.r}, ${c.g}, ${c.b}, ${alphaStr})` : `rgb(${c.r}, ${c.g}, ${c.b})`,
    rgbModern: hasAlpha ? `rgb(${c.r} ${c.g} ${c.b} / ${alphaPct})` : `rgb(${c.r} ${c.g} ${c.b})`,
    hsl: hasAlpha
      ? `hsla(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%, ${alphaStr})`
      : `hsl(${Math.round(hsl.h)}, ${Math.round(hsl.s)}%, ${Math.round(hsl.l)}%)`,
    hslModern: hasAlpha
      ? `hsl(${Math.round(hsl.h)} ${Math.round(hsl.s)}% ${Math.round(hsl.l)}% / ${alphaPct})`
      : `hsl(${Math.round(hsl.h)} ${Math.round(hsl.s)}% ${Math.round(hsl.l)}%)`,
    oklch: hasAlpha
      ? `oklch(${(oklch.l * 100).toFixed(2)}% ${oklch.c.toFixed(4)} ${oklch.h.toFixed(2)} / ${alphaPct})`
      : `oklch(${(oklch.l * 100).toFixed(2)}% ${oklch.c.toFixed(4)} ${oklch.h.toFixed(2)})`,
    hsv: `hsv(${Math.round(hsv.h)}, ${Math.round(hsv.s)}%, ${Math.round(hsv.v)}%)`,
    cmyk: `cmyk(${Math.round(cmyk.c)}%, ${Math.round(cmyk.m)}%, ${Math.round(cmyk.y)}%, ${Math.round(cmyk.k)}%)`,
    androidHex: `0x${aHex}${hex.slice(1)}`,
    swiftUi: hasAlpha
      ? `Color(red: ${(c.r / 255).toFixed(3)}, green: ${(c.g / 255).toFixed(3)}, blue: ${(c.b / 255).toFixed(3)}, opacity: ${alphaStr})`
      : `Color(red: ${(c.r / 255).toFixed(3)}, green: ${(c.g / 255).toFixed(3)}, blue: ${(c.b / 255).toFixed(3)})`,
  };
}

// ==================== Universal Color Parser ====================

function parseAlphaToken(token?: string): number {
  if (!token) return 1;
  const trimmed = token.trim();
  if (trimmed.endsWith('%')) {
    const v = parseFloat(trimmed.slice(0, -1));
    return Number.isFinite(v) ? clamp(v / 100, 0, 1) : 1;
  }
  const v = parseFloat(trimmed);
  return Number.isFinite(v) ? clamp(v, 0, 1) : 1;
}

function parseHexCore(rawHex: string): RgbaColor | null {
  const s = rawHex.replace(/^#/, '').trim();
  if (/^[0-9a-f]{3}$/i.test(s)) {
    return {
      r: parseInt(s[0] + s[0], 16),
      g: parseInt(s[1] + s[1], 16),
      b: parseInt(s[2] + s[2], 16),
      a: 1,
    };
  }
  if (/^[0-9a-f]{4}$/i.test(s)) {
    return {
      r: parseInt(s[0] + s[0], 16),
      g: parseInt(s[1] + s[1], 16),
      b: parseInt(s[2] + s[2], 16),
      a: parseInt(s[3] + s[3], 16) / 255,
    };
  }
  if (/^[0-9a-f]{6}$/i.test(s)) {
    return {
      r: parseInt(s.slice(0, 2), 16),
      g: parseInt(s.slice(2, 4), 16),
      b: parseInt(s.slice(4, 6), 16),
      a: 1,
    };
  }
  if (/^[0-9a-f]{8}$/i.test(s)) {
    return {
      r: parseInt(s.slice(0, 2), 16),
      g: parseInt(s.slice(2, 4), 16),
      b: parseInt(s.slice(4, 6), 16),
      a: parseInt(s.slice(6, 8), 16) / 255,
    };
  }
  return null;
}

export function parseColorInput(input: string): RgbaColor | null {
  const raw = input.trim();
  if (!raw) return null;

  const lower = raw.toLowerCase();
  if (lower in CSS_NAMED_COLORS) {
    return parseHexCore(CSS_NAMED_COLORS[lower]);
  }

  // Android / Flutter 0xAARRGGBB
  if (/^0x[0-9a-f]{8}$/i.test(raw)) {
    const a = parseInt(raw.slice(2, 4), 16) / 255;
    const r = parseInt(raw.slice(4, 6), 16);
    const g = parseInt(raw.slice(6, 8), 16);
    const b = parseInt(raw.slice(8, 10), 16);
    return clampRgba({ r, g, b, a });
  }

  // HEX (#RGB, #RGBA, #RRGGBB, #RRGGBBAA or bare 6/8-digit hex)
  if (raw.startsWith('#') || /^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(raw)) {
    const parsed = parseHexCore(raw);
    if (parsed) return clampRgba(parsed);
  }

  // rgb() / rgba()
  const rgbMatch = /^rgba?\(\s*([^)]+)\s*\)$/i.exec(raw);
  if (rgbMatch) {
    const [mainPart, alphaPart] = rgbMatch[1].split('/');
    const parts = mainPart.split(/[\s,]+/).filter(Boolean);
    if (parts.length >= 3) {
      const parseChannel = (tok: string) =>
        tok.endsWith('%') ? (parseFloat(tok) / 100) * 255 : parseFloat(tok);
      const r = parseChannel(parts[0]);
      const g = parseChannel(parts[1]);
      const b = parseChannel(parts[2]);
      const a = parseAlphaToken(alphaPart ?? parts[3]);
      if ([r, g, b].every(Number.isFinite)) {
        return clampRgba({ r, g, b, a });
      }
    }
  }

  // hsl() / hsla()
  const hslMatch = /^hsla?\(\s*([^)]+)\s*\)$/i.exec(raw);
  if (hslMatch) {
    const [mainPart, alphaPart] = hslMatch[1].split('/');
    const parts = mainPart.split(/[\s,]+/).filter(Boolean);
    if (parts.length >= 3) {
      const h = parseFloat(parts[0]);
      const s = parseFloat(parts[1]);
      const l = parseFloat(parts[2]);
      const a = parseAlphaToken(alphaPart ?? parts[3]);
      if ([h, s, l].every(Number.isFinite)) {
        return hslToRgba({ h, s, l, a });
      }
    }
  }

  // hsv() / hsb()
  const hsvMatch = /^hs[vb]\(\s*([^)]+)\s*\)$/i.exec(raw);
  if (hsvMatch) {
    const [mainPart, alphaPart] = hsvMatch[1].split('/');
    const parts = mainPart.split(/[\s,]+/).filter(Boolean);
    if (parts.length >= 3) {
      const h = parseFloat(parts[0]);
      const s = parseFloat(parts[1]);
      const v = parseFloat(parts[2]);
      const a = parseAlphaToken(alphaPart ?? parts[3]);
      if ([h, s, v].every(Number.isFinite)) {
        return hsvToRgba({ h, s, v, a });
      }
    }
  }

  // oklch()
  const oklchMatch = /^oklch\(\s*([^)]+)\s*\)$/i.exec(raw);
  if (oklchMatch) {
    const [mainPart, alphaPart] = oklchMatch[1].split('/');
    const parts = mainPart.split(/[\s,]+/).filter(Boolean);
    if (parts.length >= 3) {
      const lRaw = parts[0].endsWith('%') ? parseFloat(parts[0]) / 100 : parseFloat(parts[0]);
      const cRaw = parts[1].endsWith('%') ? (parseFloat(parts[1]) / 100) * 0.4 : parseFloat(parts[1]);
      const hRaw = parseFloat(parts[2]);
      const a = parseAlphaToken(alphaPart ?? parts[3]);
      if ([lRaw, cRaw, hRaw].every(Number.isFinite)) {
        return oklchToRgba({ l: lRaw, c: cRaw, h: hRaw, a });
      }
    }
  }

  // cmyk()
  const cmykMatch = /^cmyk\(\s*([^)]+)\s*\)$/i.exec(raw);
  if (cmykMatch) {
    const parts = cmykMatch[1].split(/[\s,]+/).filter(Boolean);
    if (parts.length >= 4) {
      const vals = parts.slice(0, 4).map((p) => (p.endsWith('%') ? parseFloat(p) : parseFloat(p) * 100));
      if (vals.every(Number.isFinite)) {
        return cmykToRgba({ c: vals[0], m: vals[1], y: vals[2], k: vals[3] });
      }
    }
  }

  return null;
}

// ==================== WCAG 2.1 & APCA Contrast ====================

export function compositeOver(fg: RgbaColor, bg: RgbaColor): RgbaColor {
  const alpha = clamp(fg.a, 0, 1);
  if (alpha >= 0.999) return clampRgba({ ...fg, a: 1 });
  return clampRgba({
    r: fg.r * alpha + bg.r * (1 - alpha),
    g: fg.g * alpha + bg.g * (1 - alpha),
    b: fg.b * alpha + bg.b * (1 - alpha),
    a: 1,
  });
}

export function getRelativeLuminance(rgba: RgbaColor): number {
  const r = srgbChannelToLinear(rgba.r);
  const g = srgbChannelToLinear(rgba.g);
  const b = srgbChannelToLinear(rgba.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getWcagContrastRatio(fg: RgbaColor, bg: RgbaColor): number {
  const effectiveBg = compositeOver(bg, { r: 255, g: 255, b: 255, a: 1 });
  const effectiveFg = compositeOver(fg, effectiveBg);
  const l1 = getRelativeLuminance(effectiveFg);
  const l2 = getRelativeLuminance(effectiveBg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * APCA W3 0.0.98G-4g perceptual lightness contrast (Lc, approx -108 to +106).
 */
export function getApcaContrast(fg: RgbaColor, bg: RgbaColor): number {
  const effectiveBg = compositeOver(bg, { r: 255, g: 255, b: 255, a: 1 });
  const effectiveFg = compositeOver(fg, effectiveBg);

  const toY = (c: RgbaColor) => {
    const r = Math.pow(clamp(c.r, 0, 255) / 255, 2.4);
    const g = Math.pow(clamp(c.g, 0, 255) / 255, 2.4);
    const b = Math.pow(clamp(c.b, 0, 255) / 255, 2.4);
    const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b;
    return y > 0.022 ? y : y + Math.pow(0.022 - y, 1.414);
  };

  const txtY = toY(effectiveFg);
  const bgY = toY(effectiveBg);
  if (Math.abs(bgY - txtY) < 0.0005) return 0;

  let sapc: number;
  if (bgY > txtY) {
    // Dark text on light background -> positive Lc
    sapc = (Math.pow(bgY, 0.56) - Math.pow(txtY, 0.57)) * 1.14;
    return sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  } else {
    // Light text on dark background -> negative Lc
    sapc = (Math.pow(bgY, 0.65) - Math.pow(txtY, 0.62)) * 1.14;
    return sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
  }
}

export function suggestAccessibleForeground(
  fg: RgbaColor,
  bg: RgbaColor,
  targetRatio: number,
): RgbaColor | null {
  if (getWcagContrastRatio(fg, bg) >= targetRatio) return null;

  const baseOklch = rgbaToOklch({ ...fg, a: 1 });
  let bestCandidate: RgbaColor | null = null;
  let bestDeltaL = Infinity;

  // Search both darker and lighter directions in OKLCH lightness
  for (let step = 0; step <= 200; step++) {
    const L = step / 200;
    const candidate = oklchToRgba({ l: L, c: baseOklch.c, h: baseOklch.h, a: 1 });
    if (getWcagContrastRatio(candidate, bg) >= targetRatio) {
      const delta = Math.abs(L - baseOklch.l);
      if (delta < bestDeltaL) {
        bestDeltaL = delta;
        bestCandidate = candidate;
      }
    }
  }
  return bestCandidate;
}

export function analyzeContrast(fg: RgbaColor, bg: RgbaColor): ContrastAnalysis {
  const ratio = getWcagContrastRatio(fg, bg);
  const apcaLc = getApcaContrast(fg, bg);
  const aaNormal = ratio >= 4.5;
  const aaLarge = ratio >= 3.0;
  const aaaNormal = ratio >= 7.0;
  const aaaLarge = ratio >= 4.5;

  let grade: ContrastAnalysis['grade'] = 'Fail';
  if (aaaNormal) grade = 'AAA';
  else if (aaNormal) grade = 'AA';
  else if (aaLarge) grade = 'AA Large';

  return {
    ratio,
    ratioFormatted: `${ratio.toFixed(2)} : 1`,
    apcaLc,
    apcaFormatted: `Lc ${Math.abs(apcaLc).toFixed(1)}`,
    aaNormal,
    aaLarge,
    aaaNormal,
    aaaLarge,
    grade,
    suggestedAA: aaNormal ? null : suggestAccessibleForeground(fg, bg, 4.5),
    suggestedAAA: aaaNormal ? null : suggestAccessibleForeground(fg, bg, 7.0),
  };
}

// ==================== OKLCH 50-950 Palette Generator ====================

const SCALE_STEPS: { step: number; targetL: number; chromaFactor: number }[] = [
  { step: 50, targetL: 0.972, chromaFactor: 0.14 },
  { step: 100, targetL: 0.935, chromaFactor: 0.28 },
  { step: 200, targetL: 0.872, chromaFactor: 0.48 },
  { step: 300, targetL: 0.785, chromaFactor: 0.72 },
  { step: 400, targetL: 0.695, chromaFactor: 0.92 },
  { step: 500, targetL: 0.605, chromaFactor: 1.0 },
  { step: 600, targetL: 0.525, chromaFactor: 0.98 },
  { step: 700, targetL: 0.445, chromaFactor: 0.88 },
  { step: 800, targetL: 0.365, chromaFactor: 0.74 },
  { step: 900, targetL: 0.285, chromaFactor: 0.58 },
  { step: 950, targetL: 0.205, chromaFactor: 0.44 },
];

export function generateColorScale(baseRgba: RgbaColor): PaletteShade[] {
  const opaque = clampRgba({ ...baseRgba, a: 1 });
  const baseOklch = rgbaToOklch(opaque);
  const white: RgbaColor = { r: 255, g: 255, b: 255, a: 1 };
  const dark: RgbaColor = { r: 9, g: 9, b: 11, a: 1 };

  // Find closest step by lightness so the base color sits naturally in the scale
  let closestIdx = 5;
  let minDiff = Infinity;
  for (let i = 0; i < SCALE_STEPS.length; i++) {
    const diff = Math.abs(SCALE_STEPS[i].targetL - baseOklch.l);
    if (diff < minDiff) {
      minDiff = diff;
      closestIdx = i;
    }
  }

  const baseChromaNorm =
    SCALE_STEPS[closestIdx].chromaFactor > 0
      ? baseOklch.c / SCALE_STEPS[closestIdx].chromaFactor
      : baseOklch.c;

  return SCALE_STEPS.map((cfg, idx) => {
    const isBase = idx === closestIdx;
    const rgba = isBase
      ? opaque
      : oklchToRgba({
          l: cfg.targetL,
          c: Math.min(0.32, baseChromaNorm * cfg.chromaFactor),
          h: baseOklch.h,
          a: 1,
        });
    const hex = rgbaToHex(rgba, false);
    const ok = rgbaToOklch(rgba);
    const contrastWhite = getWcagContrastRatio(white, rgba);
    const contrastBlack = getWcagContrastRatio(dark, rgba);

    return {
      step: cfg.step,
      hex,
      oklchCss: `oklch(${(ok.l * 100).toFixed(2)}% ${ok.c.toFixed(4)} ${ok.h.toFixed(2)})`,
      rgba,
      isBase,
      contrastWhite,
      contrastBlack,
      recommendedText: contrastWhite >= contrastBlack ? '#FFFFFF' : '#09090B',
    };
  });
}

export function exportScaleSnippet(
  shades: PaletteShade[],
  tokenName: string,
  format: ScaleExportFormat,
  useOklchValue = false,
): string {
  const safeName =
    tokenName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'brand';

  const val = (s: PaletteShade) => (useOklchValue ? s.oklchCss : s.hex);

  if (format === 'css') {
    const lines = shades.map((s) => `  --color-${safeName}-${s.step}: ${val(s)};`);
    return `:root {\n${lines.join('\n')}\n}`;
  }
  if (format === 'tailwind-v4') {
    const lines = shades.map((s) => `  --color-${safeName}-${s.step}: ${val(s)};`);
    return `@theme {\n${lines.join('\n')}\n}`;
  }
  if (format === 'tailwind-v3') {
    const lines = shades.map((s) => `  ${s.step}: '${val(s)}',`);
    return `// tailwind.config.js -> theme.extend.colors\n'${safeName}': {\n${lines.join('\n')}\n}`;
  }
  const obj: Record<string, string> = {};
  for (const s of shades) obj[String(s.step)] = val(s);
  return JSON.stringify({ [safeName]: obj }, null, 2);
}

// ==================== Color Harmonies & Nearest Tailwind ====================

export function generateColorHarmonies(baseRgba: RgbaColor): HarmonyGroup[] {
  const base = rgbaToOklch({ ...baseRgba, a: 1 });
  const makeEntry = (l: number, c: number, h: number, label: string) => {
    const rgba = oklchToRgba({ l: clamp(l, 0.08, 0.96), c, h: normalizeHue(h), a: 1 });
    return { hex: rgbaToHex(rgba, false), rgba, label };
  };

  return [
    {
      id: 'complementary',
      colors: [
        makeEntry(base.l, base.c, base.h, '0°'),
        makeEntry(base.l, base.c, base.h + 180, '+180°'),
      ],
    },
    {
      id: 'analogous',
      colors: [
        makeEntry(base.l, base.c, base.h - 30, '-30°'),
        makeEntry(base.l, base.c, base.h, '0°'),
        makeEntry(base.l, base.c, base.h + 30, '+30°'),
      ],
    },
    {
      id: 'triadic',
      colors: [
        makeEntry(base.l, base.c, base.h, '0°'),
        makeEntry(base.l, base.c, base.h + 120, '+120°'),
        makeEntry(base.l, base.c, base.h + 240, '+240°'),
      ],
    },
    {
      id: 'split',
      colors: [
        makeEntry(base.l, base.c, base.h, '0°'),
        makeEntry(base.l, base.c, base.h + 150, '+150°'),
        makeEntry(base.l, base.c, base.h + 210, '+210°'),
      ],
    },
    {
      id: 'tetradic',
      colors: [
        makeEntry(base.l, base.c, base.h, '0°'),
        makeEntry(base.l, base.c, base.h + 90, '+90°'),
        makeEntry(base.l, base.c, base.h + 180, '+180°'),
        makeEntry(base.l, base.c, base.h + 270, '+270°'),
      ],
    },
    {
      id: 'monochromatic',
      colors: [
        makeEntry(base.l + 0.24, base.c * 0.55, base.h, 'Lighter'),
        makeEntry(base.l + 0.12, base.c * 0.85, base.h, 'Light'),
        makeEntry(base.l, base.c, base.h, 'Base'),
        makeEntry(base.l - 0.14, base.c * 0.9, base.h, 'Dark'),
        makeEntry(base.l - 0.26, base.c * 0.72, base.h, 'Darker'),
      ],
    },
  ];
}

export function findNearestTailwindColor(rgba: RgbaColor): NearestTailwindMatch {
  const lab = rgbaToOklab(rgba);
  let best: NearestTailwindMatch = { name: 'blue-500', hex: '#3B82F6', distance: Infinity };

  for (const [name, hex] of TAILWIND_REFERENCE_COLORS) {
    const refRgba = parseHexCore(hex);
    if (!refRgba) continue;
    const refLab = rgbaToOklab(refRgba);
    const dist = Math.hypot(lab.l - refLab.l, lab.a - refLab.a, lab.b - refLab.b);
    if (dist < best.distance) {
      best = { name, hex: hex.toUpperCase(), distance: dist };
    }
  }
  return best;
}
