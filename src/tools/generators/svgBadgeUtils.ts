export type BadgeStyle = 'flat' | 'flat-square' | 'plastic' | 'for-the-badge' | 'social';

export type BadgeExportMode = 'svg' | 'markdown-shields' | 'markdown-data-uri' | 'html';

export interface BadgeConfig {
  id: string;
  label: string;
  message: string;
  labelColor: string;
  messageColor: string;
  style: BadgeStyle;
  logoId: string;
  logoColor: string; // '' = auto contrast
  customRadius: number | null; // null = style default
  scale: number; // 1 | 1.25 | 1.5 | 2
  linkUrl: string;
}

export interface BadgeLogoDef {
  id: string;
  name: string;
  viewBox: string;
  path: string;
  shieldsSlug?: string;
}

export const BADGE_COLOR_PRESETS: { name: string; hex: string }[] = [
  { name: 'brightgreen', hex: '#44CC11' },
  { name: 'emerald', hex: '#10B981' },
  { name: 'green', hex: '#97CA00' },
  { name: 'blue', hex: '#007EC6' },
  { name: 'sky', hex: '#0EA5E9' },
  { name: 'indigo', hex: '#6366F1' },
  { name: 'violet', hex: '#8B5CF6' },
  { name: 'pink', hex: '#EC4899' },
  { name: 'red', hex: '#E05D44' },
  { name: 'orange', hex: '#FE7D37' },
  { name: 'yellow', hex: '#DFB317' },
  { name: 'zinc', hex: '#27272A' },
  { name: 'dark', hex: '#555555' },
  { name: 'lightgrey', hex: '#9F9F9F' },
];

export const BADGE_LOGOS: BadgeLogoDef[] = [
  { id: 'none', name: 'None', viewBox: '0 0 24 24', path: '' },
  {
    id: 'github',
    name: 'GitHub',
    viewBox: '0 0 24 24',
    shieldsSlug: 'github',
    path: 'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12',
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    viewBox: '0 0 24 24',
    shieldsSlug: 'typescript',
    path: 'M1.125 0C.502 0 0 .502 0 1.125v21.75C0 23.498.502 24 1.125 24h21.75c.623 0 1.125-.502 1.125-1.125V1.125C24 .502 23.498 0 22.875 0zm17.363 9.75c.612 0 1.154.037 1.627.111a6.38 6.38 0 0 1 1.306.34v2.458a3.95 3.95 0 0 0-.643-.361 5.093 5.093 0 0 0-.717-.26 5.453 5.453 0 0 0-1.426-.2c-.3 0-.573.028-.819.086a2.1 2.1 0 0 0-.623.242c-.17.104-.3.229-.393.374a.888.888 0 0 0-.14.49c0 .196.053.373.156.529.104.156.252.304.443.444s.423.276.696.41c.273.135.582.274.926.416.47.197.892.407 1.266.628.374.222.695.473.963.753.268.279.472.598.614.957.142.359.214.776.214 1.253 0 .657-.125 1.21-.373 1.656a3.033 3.033 0 0 1-1.012 1.085 4.38 4.38 0 0 1-1.487.596c-.566.12-1.163.18-1.79.18a9.916 9.916 0 0 1-1.84-.164 5.544 5.544 0 0 1-1.512-.493v-2.63a5.033 5.033 0 0 0 3.237 1.2c.333 0 .624-.03.872-.09.249-.06.456-.144.623-.25.166-.108.29-.234.373-.38a1.023 1.023 0 0 0-.074-1.089 2.12 2.12 0 0 0-.537-.5 5.597 5.597 0 0 0-.807-.444 27.72 27.72 0 0 0-1.007-.436c-.918-.383-1.602-.852-2.053-1.405-.45-.553-.676-1.222-.676-2.005 0-.614.123-1.141.369-1.582.246-.441.58-.804 1.004-1.089a4.494 4.494 0 0 1 1.47-.629 7.536 7.536 0 0 1 1.77-.201zm-15.113.188h9.563v2.166H9.506v9.646H6.789v-9.646H3.375z',
  },
  {
    id: 'vue',
    name: 'Vue.js',
    viewBox: '0 0 24 24',
    shieldsSlug: 'vuedotjs',
    path: 'M24 1.61h-9.94L12 5.16 9.94 1.61H0l12 20.78ZM12 14.08 5.16 2.23h4.43L12 6.41l2.41-4.18h4.43Z',
  },
  {
    id: 'react',
    name: 'React',
    viewBox: '0 0 24 24',
    shieldsSlug: 'react',
    path: 'M14.23 12.004a2.236 2.236 0 0 1-2.235 2.236 2.236 2.236 0 0 1-2.236-2.236 2.236 2.236 0 0 1 2.235-2.236 2.236 2.236 0 0 1 2.236 2.236zm2.648-10.69c-1.346 0-3.107.96-4.888 2.622-1.78-1.653-3.542-2.602-4.887-2.602-.41 0-.783.093-1.106.278-1.375.793-1.683 3.264-.973 6.365C1.98 8.917 0 10.42 0 12.004c0 1.59 1.99 3.097 4.994 4.035-.705 3.1-.397 5.565.98 6.357.322.185.696.278 1.105.278 1.347 0 3.108-.95 4.888-2.603 1.78 1.662 3.543 2.622 4.89 2.622.41 0 .784-.093 1.107-.278 1.374-.792 1.682-3.263.972-6.365C22.02 15.089 24 13.588 24 12.004c0-1.59-1.99-3.097-4.994-4.036.705-3.1.397-5.565-.98-6.357a2.184 2.184 0 0 0-1.148-.297z',
  },
  {
    id: 'rust',
    name: 'Rust',
    viewBox: '0 0 24 24',
    shieldsSlug: 'rust',
    path: 'M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm0 2.3a7.2 7.2 0 1 1 0 14.4 7.2 7.2 0 0 1 0-14.4ZM7.5 8v2.2h1.3v4.1H7.5v2.2h5.2v-2.2h-1.3v-1.2h1.5l1.6 3.4H17v-2.2h-.9l-1.2-2.4c.9-.4 1.5-1.2 1.5-2.1 0-1.5-1.2-1.8-2.8-1.8H7.5Zm3.9 2.2h1.8c.5 0 .8.2.8.6s-.3.6-.8.6h-1.8v-1.2Z',
  },
  {
    id: 'tauri',
    name: 'Tauri',
    viewBox: '0 0 24 24',
    shieldsSlug: 'tauri',
    path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-3.1 4.6a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6Zm6.2 6.2a2.3 2.3 0 1 1 0 4.6 2.3 2.3 0 0 1 0-4.6Zm-7.6 1.5c1.5 2.4 4.1 3.7 6.8 3.6a6.8 6.8 0 0 1-8.5-7.4 6.5 6.5 0 0 0 1.7 3.8Zm9-4.6c-1.5-2.4-4.1-3.7-6.8-3.6a6.8 6.8 0 0 1 8.5 7.4 6.5 6.5 0 0 0-1.7-3.8Z',
  },
  {
    id: 'vite',
    name: 'Vite',
    viewBox: '0 0 24 24',
    shieldsSlug: 'vite',
    path: 'M23.7 3.7 12.7 23.3a.8.8 0 0 1-1.4 0L.3 3.7A.8.8 0 0 1 1.1 2.5L12 4.5l10.9-2a.8.8 0 0 1 .8 1.2Zm-7.2-2.5L9.7 2.6l-.5 8.1 2.9-.7-.8 4.4 5.7-8.7-3 .8 2.5-5.3Z',
  },
  {
    id: 'tailwind',
    name: 'Tailwind',
    viewBox: '0 0 24 24',
    shieldsSlug: 'tailwindcss',
    path: 'M12 6c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.12 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C15.61 7.15 14.47 6 12 6ZM7 12c-2.67 0-4.33 1.33-5 4 1-1.33 2.17-1.83 3.5-1.5.76.19 1.31.74 1.91 1.35.98 1 2.12 2.15 4.59 2.15 2.67 0 4.33-1.33 5-4-1 1.33-2.17 1.83-3.5 1.5-.76-.19-1.31-.74-1.91-1.35C10.61 13.15 9.47 12 7 12Z',
  },
  {
    id: 'docker',
    name: 'Docker',
    viewBox: '0 0 24 24',
    shieldsSlug: 'docker',
    path: 'M13.98 11.08h2.12v-1.9h-2.12v1.9Zm-2.63 0h2.12v-1.9h-2.12v1.9Zm-2.64 0h2.12v-1.9H8.71v1.9Zm-2.63 0h2.12v-1.9H6.08v1.9Zm0-2.37h2.12v-1.9H6.08v1.9Zm2.63 0h2.12v-1.9H8.71v1.9Zm2.64 0h2.12v-1.9h-2.12v1.9Zm0-2.37h2.12v-1.9h-2.12v1.9Zm9.84 5.28c-.55-.37-1.81-.5-2.79-.32-.12-.89-.63-1.67-1.26-2.18l-.43-.33-.35.42c-.47.57-.61 1.51-.55 2.24.04.53.21 1.07.52 1.5-.24.14-.52.25-.78.34-.51.18-1.06.28-1.61.28H.33l-.06.38c-.11 1.36.08 2.71.66 3.94l.25.49.03.05c1.73 2.86 4.78 4.06 8.11 4.06 6.45 0 11.75-2.8 14.18-9.19.95.05 2.98.01 4.02-1.99l.2-.39-.37-.24Z',
  },
  {
    id: 'python',
    name: 'Python',
    viewBox: '0 0 24 24',
    shieldsSlug: 'python',
    path: 'M11.9 1C6.3 1 6.7 3.4 6.7 3.4l.01 2.5h5.3v.8H4.6S1 6.3 1 12s3.1 5.5 3.1 5.5h1.9v-2.6s-.1-3.1 3.1-3.1h5.3s3 0 3-2.9V4s.5-3-5.5-3Zm-2.9 1.7a1 1 0 1 1 0 2 1 1 0 0 1 0-2Zm3.1 20.3c5.6 0 5.2-2.4 5.2-2.4l-.01-2.5h-5.3v-.8h7.4s3.6.4 3.6-5.3-3.1-5.5-3.1-5.5H18v2.6s.1 3.1-3.1 3.1H9.6s-3 0-3 2.9V20s-.5 3 5.5 3Zm2.9-1.7a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z',
  },
  {
    id: 'go',
    name: 'Go',
    viewBox: '0 0 24 24',
    shieldsSlug: 'go',
    path: 'M1.8 10.6c-.1 0-.1 0-.1-.1l.6-.7c0-.1.1-.1.2-.1h3.9c.1 0 .1 0 .1.1l-.3.7c0 .1-.1.1-.2.1H1.8Zm-1.7 1.7c-.1 0-.1 0-.1-.1l.6-.7c0-.1.1-.1.2-.1h5c.1 0 .1 0 .1.1l-.2.7c0 .1-.1.1-.2.1H.1Zm2.6 1.7c-.1 0-.1 0-.1-.1l.5-.7c0-.1.1-.1.2-.1h2.4c.1 0 .1 0 .1.1l-.1.7c0 .1-.1.1-.2.1H2.7Zm12.4-4.2c-.8.2-1.4.4-2.2.6-.2 0-.2 0-.4-.1-.2-.2-.4-.4-.7-.5-1-.5-2-.4-2.8.2-.9.6-1.4 1.5-1.4 2.5 0 1.1.8 1.9 1.9 2.1.9.1 1.7-.2 2.3-.9.1-.1.2-.3.4-.5h-2.5c-.3 0-.3-.2-.2-.4l.4-1c0-.1.2-.2.3-.2h4.7c0 .4 0 .7-.1 1.1-.1.9-.5 1.8-1.1 2.5-1 1.3-2.3 2.1-3.9 2.3-1.3.2-2.5-.1-3.5-.9-1-.7-1.5-1.7-1.7-2.9-.2-1.4.2-2.7 1.1-3.8 1-1.3 2.2-2.1 3.8-2.4 1.2-.2 2.4-.1 3.5.6.7.4 1.2 1 1.5 1.8.1.1 0 .2-.2.2Zm3.9 7.2c-1.2 0-2.3-.4-3.1-1.2-.8-.7-1.2-1.6-1.4-2.6-.2-1.5.2-2.8 1.1-4 1-1.3 2.1-2 3.7-2.2 1.3-.2 2.6.1 3.6 1 .9.7 1.4 1.7 1.6 2.8.2 1.5-.3 2.9-1.2 4-1 1.3-2.2 2-3.9 2.2h-.4Zm2.8-5.3c0-.2 0-.4-.1-.6-.2-1.1-1.2-1.8-2.4-1.5-1.2.3-2 1.1-2.3 2.3-.2.8.2 1.7 1 2 .7.3 1.4.3 2.1 0 1.1-.4 1.7-1.2 1.7-2.2Z',
  },
  {
    id: 'node',
    name: 'Node.js',
    viewBox: '0 0 24 24',
    shieldsSlug: 'nodedotjs',
    path: 'M12 1.5 2.5 7v11l9.5 5.5 9.5-5.5V7L12 1.5Zm0 2.4 7.4 4.3v8.6L12 21.1l-7.4-4.3V8.2L12 3.9Z',
  },
  {
    id: 'linux',
    name: 'Linux',
    viewBox: '0 0 24 24',
    shieldsSlug: 'linux',
    path: 'M12 2c-2.6 0-4.2 2.1-4.2 5 0 1.1.2 2.1-.6 3.3-1.1 1.7-2.7 3.7-2.7 6.3 0 1.5.7 2.8 1.9 3.6-.3.6-.1 1.4.6 1.7.8.3 2.2.1 3.1-.5.6.2 1.2.3 1.9.3s1.3-.1 1.9-.3c.9.6 2.3.8 3.1.5.7-.3.9-1.1.6-1.7 1.2-.8 1.9-2.1 1.9-3.6 0-2.6-1.6-4.6-2.7-6.3-.8-1.2-.6-2.2-.6-3.3 0-2.9-1.6-5-4.2-5Zm-1.5 4.7a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6Zm3 0a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6ZM12 9.2c1 0 1.8.4 1.8.9s-.8.9-1.8.9-1.8-.4-1.8-.9.8-.9 1.8-.9Z',
  },
  {
    id: 'apple',
    name: 'macOS',
    viewBox: '0 0 24 24',
    shieldsSlug: 'apple',
    path: 'M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.79-.96 2.84 1.04.08 2.08-.52 2.72-1.3Z',
  },
  {
    id: 'windows',
    name: 'Windows',
    viewBox: '0 0 24 24',
    shieldsSlug: 'windows11',
    path: 'M2 3.5 10.8 2.3v8.9H2V3.5Zm9.9-1.3L22 1v10.2H11.9V2.2ZM2 12.3h8.8v9L2 20.1v-7.8Zm9.9 0H22V23l-10.1-1.4v-9.3Z',
  },
  {
    id: 'check',
    name: 'Check',
    viewBox: '0 0 24 24',
    path: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.7 7.7-5.6 5.6a1 1 0 0 1-1.4 0l-2.4-2.4a1 1 0 1 1 1.4-1.4l1.7 1.7 4.9-4.9a1 1 0 1 1 1.4 1.4Z',
  },
  {
    id: 'shield',
    name: 'Shield',
    viewBox: '0 0 24 24',
    path: 'M12 2 4 5v6.1c0 5.1 3.4 9.8 8 10.9 4.6-1.1 8-5.8 8-10.9V5l-8-3Zm-1.1 13.7L7.4 12.2l1.4-1.4 2.1 2.1 4.6-4.6 1.4 1.4-6 6Z',
  },
  {
    id: 'star',
    name: 'Star',
    viewBox: '0 0 24 24',
    path: 'm12 2.4 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.2l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.4Z',
  },
  {
    id: 'download',
    name: 'Download',
    viewBox: '0 0 24 24',
    path: 'M12 3a1 1 0 0 1 1 1v9.6l2.8-2.8a1 1 0 1 1 1.4 1.4l-4.5 4.5a1 1 0 0 1-1.4 0l-4.5-4.5a1 1 0 0 1 1.4-1.4l2.8 2.8V4a1 1 0 0 1 1-1ZM4 19a1 1 0 0 1 1-1h14a1 1 0 1 1 0 2H5a1 1 0 0 1-1-1Z',
  },
  {
    id: 'terminal',
    name: 'Terminal',
    viewBox: '0 0 24 24',
    path: 'M4 5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H4Zm2.3 4.3a1 1 0 0 1 1.4 0l3 3a1 1 0 0 1 0 1.4l-3 3a1 1 0 1 1-1.4-1.4L8.6 13 6.3 10.7a1 1 0 0 1 0-1.4ZM12 15h5a1 1 0 1 1 0 2h-5a1 1 0 1 1 0-2Z',
  },
  {
    id: 'lock',
    name: 'Lock',
    viewBox: '0 0 24 24',
    path: 'M17 10h-1V7a4 4 0 0 0-8 0v3H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2Zm-7-3a2 2 0 1 1 4 0v3h-4V7Z',
  },
  {
    id: 'sparkles',
    name: 'Sparkles',
    viewBox: '0 0 24 24',
    path: 'M12 2 14.4 9.6 22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2Z',
  },
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeHex(hex: string, fallback = '#555555'): string {
  const s = hex.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) {
    return `#${s[0]}${s[0]}${s[1]}${s[1]}${s[2]}${s[2]}`.toUpperCase();
  }
  if (/^[0-9a-f]{6}$/i.test(s)) {
    return `#${s}`.toUpperCase();
  }
  return fallback;
}

export function getAutoTextColor(bgHex: string): '#FFFFFF' | '#18181B' {
  const hex = normalizeHex(bgHex);
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  const lum = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  return lum > 0.42 ? '#18181B' : '#FFFFFF';
}

/**
 * Proportional mixed-script (Latin + CJK) width estimator for Verdana/DejaVu Sans badges.
 */
export function measureBadgeTextWidth(text: string, fontSize: number, letterSpacing = 0): number {
  if (!text) return 0;
  let units = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (
      (code >= 0x2e80 && code <= 0x9fff) ||
      (code >= 0xf900 && code <= 0xfaff) ||
      (code >= 0xff00 && code <= 0xffef) ||
      code >= 0x1f300
    ) {
      units += 1.04;
    } else if ('iljtfrI1.,:;!|\' '.includes(ch)) {
      units += 0.44;
    } else if ('MW@#%&'.includes(ch)) {
      units += 0.94;
    } else if (ch >= 'A' && ch <= 'Z') {
      units += 0.74;
    } else if (ch >= '0' && ch <= '9') {
      units += 0.64;
    } else {
      units += 0.61;
    }
  }
  const spacingTotal = Math.max(0, Array.from(text).length - 1) * letterSpacing;
  return Math.ceil(units * fontSize + spacingTotal);
}

export interface RenderedBadgeSvg {
  svg: string;
  width: number;
  height: number;
  dataUri: string;
}

export function renderBadgeSvg(config: BadgeConfig, idSuffix = '0'): RenderedBadgeSvg {
  const style = config.style;
  const isForTheBadge = style === 'for-the-badge';
  const isPlastic = style === 'plastic';
  const isSocial = style === 'social';

  const labelText = isForTheBadge ? config.label.toUpperCase() : config.label;
  const messageText = isForTheBadge ? config.message.toUpperCase() : config.message;

  const baseHeight = isForTheBadge ? 28 : isPlastic ? 18 : 20;
  const fontSize = isForTheBadge ? 10 : 11;
  const letterSpacing = isForTheBadge ? 0.9 : 0;
  const padX = isForTheBadge ? 9 : 6;

  const logo = BADGE_LOGOS.find((l) => l.id === config.logoId && l.path);
  const logoSize = logo ? (isForTheBadge ? 14 : 13) : 0;
  const logoGap = logo ? (labelText || messageText ? 4 : 0) : 0;

  const hasLabel = labelText.length > 0;
  const hasMessage = messageText.length > 0;

  const labelTextW = hasLabel ? measureBadgeTextWidth(labelText, fontSize, letterSpacing) : 0;
  const messageTextW = hasMessage ? measureBadgeTextWidth(messageText, fontSize, letterSpacing) : 0;

  let leftWidth = 0;
  let rightWidth = 0;

  if (hasLabel) {
    leftWidth = padX * 2 + logoSize + logoGap + labelTextW;
    rightWidth = hasMessage ? padX * 2 + messageTextW : 0;
  } else {
    leftWidth = 0;
    rightWidth = padX * 2 + logoSize + logoGap + messageTextW;
  }

  const totalWidth = Math.max(24, leftWidth + rightWidth);
  const scale = config.scale > 0 ? config.scale : 1;
  const outWidth = Math.round(totalWidth * scale);
  const outHeight = Math.round(baseHeight * scale);

  const defaultRadius =
    style === 'flat-square' ? 0 : isPlastic ? 4 : isForTheBadge ? 0 : 3;
  const radius =
    config.customRadius !== null && Number.isFinite(config.customRadius)
      ? Math.max(0, Math.min(Math.floor(baseHeight / 2), config.customRadius))
      : defaultRadius;

  const labelBg = isSocial ? '#F4F4F5' : normalizeHex(config.labelColor, '#555555');
  const messageBg = isSocial ? '#FFFFFF' : normalizeHex(config.messageColor, '#007EC6');

  const labelFg = isSocial ? '#18181B' : getAutoTextColor(labelBg);
  const messageFg = isSocial ? '#18181B' : getAutoTextColor(messageBg);
  const logoFill = config.logoColor
    ? normalizeHex(config.logoColor, labelFg)
    : hasLabel
      ? labelFg
      : messageFg;

  const gradId = `s-${idSuffix}`;
  const clipId = `r-${idSuffix}`;

  const gradientDef = isPlastic
    ? `<linearGradient id="${gradId}" x2="0" y2="100%"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".1" stop-color="#aaa" stop-opacity=".1"/><stop offset=".9" stop-color="#000" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></linearGradient>`
    : style === 'flat'
      ? `<linearGradient id="${gradId}" x2="0" y2="100%"><stop offset="0" stop-color="#bbb" stop-opacity=".1"/><stop offset="1" stop-opacity=".1"/></linearGradient>`
      : isSocial
        ? `<linearGradient id="${gradId}" x2="0" y2="100%"><stop offset="0" stop-color="#fcfcfc" stop-opacity=".3"/><stop offset="1" stop-color="#d5d5d5" stop-opacity=".2"/></linearGradient>`
        : '';

  const clipDef =
    radius > 0
      ? `<clipPath id="${clipId}"><rect width="${totalWidth}" height="${baseHeight}" rx="${radius}" fill="#fff"/></clipPath>`
      : '';

  const rects: string[] = [];
  if (hasLabel) {
    rects.push(`<rect width="${leftWidth}" height="${baseHeight}" fill="${labelBg}"/>`);
  }
  if (rightWidth > 0) {
    rects.push(
      `<rect x="${leftWidth}" width="${rightWidth}" height="${baseHeight}" fill="${messageBg}"/>`,
    );
  }
  if (gradientDef) {
    rects.push(`<rect width="${totalWidth}" height="${baseHeight}" fill="url(#${gradId})"/>`);
  }

  const borderOverlay = isSocial
    ? `<rect x="0.5" y="0.5" width="${totalWidth - 1}" height="${baseHeight - 1}" rx="${radius}" fill="none" stroke="#D4D4D8" stroke-width="1"/>${
        hasLabel && rightWidth > 0
          ? `<line x1="${leftWidth}" y1="0" x2="${leftWidth}" y2="${baseHeight}" stroke="#D4D4D8" stroke-width="1"/>`
          : ''
      }`
    : '';

  const logoX = padX;
  const logoY = (baseHeight - logoSize) / 2;
  const logoMarkup = logo
    ? `<svg x="${logoX}" y="${logoY.toFixed(1)}" width="${logoSize}" height="${logoSize}" viewBox="${logo.viewBox}"><path fill="${logoFill}" d="${logo.path}"/></svg>`
    : '';

  const textY = isForTheBadge ? 17.5 : isPlastic ? 13 : 14;
  const shadowY = textY + 1;
  const textWeight = isForTheBadge ? '700' : '500';
  const letterAttr = letterSpacing > 0 ? ` letter-spacing="${letterSpacing}"` : '';

  const texts: string[] = [];
  if (hasLabel) {
    const labelCenterX = padX + logoSize + logoGap + labelTextW / 2;
    const escapedLabel = escapeXml(labelText);
    if (labelFg === '#FFFFFF' && !isForTheBadge && !isSocial) {
      texts.push(
        `<text aria-hidden="true" x="${labelCenterX.toFixed(1)}" y="${shadowY}" fill="#010101" fill-opacity=".3"${letterAttr}>${escapedLabel}</text>`,
      );
    }
    texts.push(
      `<text x="${labelCenterX.toFixed(1)}" y="${textY}" fill="${labelFg}"${letterAttr}>${escapedLabel}</text>`,
    );
  }

  if (hasMessage) {
    const msgStart = hasLabel ? leftWidth + padX : padX + logoSize + logoGap;
    const msgCenterX = msgStart + messageTextW / 2;
    const escapedMsg = escapeXml(messageText);
    const msgWeight = isForTheBadge ? '700' : '600';
    if (messageFg === '#FFFFFF' && !isForTheBadge && !isSocial) {
      texts.push(
        `<text aria-hidden="true" x="${msgCenterX.toFixed(1)}" y="${shadowY}" fill="#010101" fill-opacity=".3" font-weight="${msgWeight}"${letterAttr}>${escapedMsg}</text>`,
      );
    }
    texts.push(
      `<text x="${msgCenterX.toFixed(1)}" y="${textY}" fill="${messageFg}" font-weight="${msgWeight}"${letterAttr}>${escapedMsg}</text>`,
    );
  }

  const titleText = escapeXml(
    [config.label, config.message].filter(Boolean).join(': ') || 'Badge',
  );

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${outWidth}" height="${outHeight}" viewBox="0 0 ${totalWidth} ${baseHeight}" role="img" aria-label="${titleText}">`,
    `<title>${titleText}</title>`,
    gradientDef || clipDef ? `<defs>${gradientDef}${clipDef}</defs>` : '',
    `<g${clipDef ? ` clip-path="url(#${clipId})"` : ''}>${rects.join('')}</g>`,
    borderOverlay,
    logoMarkup,
    `<g text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="${fontSize}" font-weight="${textWeight}">${texts.join('')}</g>`,
    `</svg>`,
  ]
    .filter(Boolean)
    .join('');

  const dataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return { svg, width: outWidth, height: outHeight, dataUri };
}

export function renderBadgeRowSvg(badges: BadgeConfig[], gap = 8): RenderedBadgeSvg {
  if (badges.length === 0) {
    return { svg: '', width: 0, height: 0, dataUri: '' };
  }
  const rendered = badges.map((b, i) => renderBadgeSvg(b, `row${i}`));
  const maxHeight = Math.max(...rendered.map((r) => r.height));
  const totalWidth =
    rendered.reduce((sum, r) => sum + r.width, 0) + Math.max(0, rendered.length - 1) * gap;

  let cursorX = 0;
  const innerParts = rendered.map((r) => {
    const y = Math.round((maxHeight - r.height) / 2);
    const wrapped = `<g transform="translate(${cursorX}, ${y})">${r.svg}</g>`;
    cursorX += r.width + gap;
    return wrapped;
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="${maxHeight}" viewBox="0 0 ${totalWidth} ${maxHeight}">${innerParts.join('')}</svg>`;
  const dataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  return { svg, width: totalWidth, height: maxHeight, dataUri };
}

function encodeShieldsSegment(text: string): string {
  return encodeURIComponent(
    text.replace(/-/g, '--').replace(/_/g, '__').replace(/ /g, '_'),
  );
}

export function buildShieldsIoUrl(config: BadgeConfig): string {
  const color = normalizeHex(config.messageColor, '#007EC6').slice(1);
  const labelColor = normalizeHex(config.labelColor, '#555555').slice(1);
  const path = config.label
    ? `${encodeShieldsSegment(config.label)}-${encodeShieldsSegment(config.message || ' ')}-${color}`
    : `${encodeShieldsSegment(config.message || 'badge')}-${color}`;

  const params = new URLSearchParams();
  if (config.style !== 'flat') params.set('style', config.style);
  if (config.label && labelColor !== '555555') params.set('labelColor', labelColor);

  const logo = BADGE_LOGOS.find((l) => l.id === config.logoId);
  if (logo?.shieldsSlug) {
    params.set('logo', logo.shieldsSlug);
    if (config.logoColor) {
      params.set('logoColor', normalizeHex(config.logoColor).slice(1));
    } else {
      params.set('logoColor', 'white');
    }
  }
  const qs = params.toString();
  return `https://img.shields.io/badge/${path}${qs ? `?${qs}` : ''}`;
}

export function formatBadgeExport(
  badges: BadgeConfig[],
  mode: BadgeExportMode,
  centeredHtml = true,
): string {
  if (badges.length === 0) return '';

  if (mode === 'svg') {
    return badges.length === 1
      ? renderBadgeSvg(badges[0], 'single').svg
      : renderBadgeRowSvg(badges).svg;
  }

  if (mode === 'markdown-shields') {
    return badges
      .map((b) => {
        const alt = [b.label, b.message].filter(Boolean).join(': ') || 'Badge';
        const img = `![${alt}](${buildShieldsIoUrl(b)})`;
        return b.linkUrl.trim() ? `[${img}](${b.linkUrl.trim()})` : img;
      })
      .join(' ');
  }

  if (mode === 'markdown-data-uri') {
    return badges
      .map((b, i) => {
        const alt = [b.label, b.message].filter(Boolean).join(': ') || 'Badge';
        const { dataUri } = renderBadgeSvg(b, `md${i}`);
        const img = `![${alt}](${dataUri})`;
        return b.linkUrl.trim() ? `[${img}](${b.linkUrl.trim()})` : img;
      })
      .join(' ');
  }

  // HTML
  const imgs = badges
    .map((b, i) => {
      const alt = escapeXml([b.label, b.message].filter(Boolean).join(': ') || 'Badge');
      const { dataUri, width, height } = renderBadgeSvg(b, `html${i}`);
      const imgTag = `<img src="${dataUri}" alt="${alt}" width="${width}" height="${height}" />`;
      return b.linkUrl.trim()
        ? `  <a href="${escapeXml(b.linkUrl.trim())}">${imgTag}</a>`
        : `  ${imgTag}`;
    })
    .join('\n');

  return centeredHtml ? `<p align="center">\n${imgs}\n</p>` : `<p>\n${imgs}\n</p>`;
}

export const BADGE_PRESET_PACKS: {
  id: string;
  badges: Omit<BadgeConfig, 'id'>[];
}[] = [
  {
    id: 'oss',
    badges: [
      {
        label: 'Version',
        message: 'v0.7.0',
        labelColor: '#27272A',
        messageColor: '#3B82F6',
        style: 'flat',
        logoId: 'github',
        logoColor: '',
        customRadius: null,
        scale: 1,
        linkUrl: '',
      },
      {
        label: 'Build',
        message: 'Passing',
        labelColor: '#27272A',
        messageColor: '#10B981',
        style: 'flat',
        logoId: 'check',
        logoColor: '',
        customRadius: null,
        scale: 1,
        linkUrl: '',
      },
      {
        label: 'License',
        message: 'MIT',
        labelColor: '#27272A',
        messageColor: '#6366F1',
        style: 'flat',
        logoId: 'shield',
        logoColor: '',
        customRadius: null,
        scale: 1,
        linkUrl: '',
      },
      {
        label: 'PRs',
        message: 'Welcome',
        labelColor: '#27272A',
        messageColor: '#EC4899',
        style: 'flat',
        logoId: 'sparkles',
        logoColor: '',
        customRadius: null,
        scale: 1,
        linkUrl: '',
      },
    ],
  },
  {
    id: 'stack',
    badges: [
      {
        label: '',
        message: 'Tauri 2',
        labelColor: '#27272A',
        messageColor: '#0EA5E9',
        style: 'for-the-badge',
        logoId: 'tauri',
        logoColor: '#FFFFFF',
        customRadius: 4,
        scale: 1,
        linkUrl: '',
      },
      {
        label: '',
        message: 'Vue 3',
        labelColor: '#27272A',
        messageColor: '#10B981',
        style: 'for-the-badge',
        logoId: 'vue',
        logoColor: '#FFFFFF',
        customRadius: 4,
        scale: 1,
        linkUrl: '',
      },
      {
        label: '',
        message: 'TypeScript',
        labelColor: '#27272A',
        messageColor: '#2563EB',
        style: 'for-the-badge',
        logoId: 'typescript',
        logoColor: '#FFFFFF',
        customRadius: 4,
        scale: 1,
        linkUrl: '',
      },
      {
        label: '',
        message: 'Rust',
        labelColor: '#27272A',
        messageColor: '#EA580C',
        style: 'for-the-badge',
        logoId: 'rust',
        logoColor: '#FFFFFF',
        customRadius: 4,
        scale: 1,
        linkUrl: '',
      },
    ],
  },
  {
    id: 'status',
    badges: [
      {
        label: '状态',
        message: '运行中 99.98%',
        labelColor: '#27272A',
        messageColor: '#10B981',
        style: 'flat',
        logoId: 'check',
        logoColor: '',
        customRadius: 4,
        scale: 1,
        linkUrl: '',
      },
      {
        label: '测试覆盖率',
        message: '94.6%',
        labelColor: '#27272A',
        messageColor: '#007EC6',
        style: 'flat',
        logoId: 'shield',
        logoColor: '',
        customRadius: 4,
        scale: 1,
        linkUrl: '',
      },
      {
        label: '纯本地离线',
        message: '零上传',
        labelColor: '#27272A',
        messageColor: '#8B5CF6',
        style: 'flat',
        logoId: 'lock',
        logoColor: '',
        customRadius: 4,
        scale: 1,
        linkUrl: '',
      },
    ],
  },
];
