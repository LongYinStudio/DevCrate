// ==================== macOS LaunchAgent (.plist) & Linux .desktop Utilities ====================

export type LauncherPlatform = 'macos' | 'linux';
export type LintLevel = 'error' | 'warning' | 'info';

export interface LauncherLintIssue {
  level: LintLevel;
  code: string;
  messageZh: string;
  messageEn: string;
}

// ==================== macOS launchd Types & Presets ====================

export type LaunchdScope = 'user-agent' | 'global-agent' | 'global-daemon';
export type LaunchdKeepAlive = 'none' | 'always' | 'crash-only' | 'network-state';
export type LaunchdScheduleMode = 'none' | 'interval' | 'calendar';
export type LaunchdProcessType = 'Standard' | 'Background' | 'Adaptive' | 'Interactive';

export interface LaunchdCalendarEntry {
  month: string; // '' = any (*), or '1'..'12'
  day: string; // '' = any, or '1'..'31'
  weekday: string; // '' = any, or '0'..'7' (0/7=Sun)
  hour: string; // '' = any, or '0'..'23'
  minute: string; // '' = any, or '0'..'59'
}

export interface LaunchdEnvVar {
  key: string;
  value: string;
}

export interface LaunchdConfig {
  label: string;
  scope: LaunchdScope;
  command: string;
  workingDirectory: string;
  runAtLoad: boolean;
  keepAlive: LaunchdKeepAlive;
  scheduleMode: LaunchdScheduleMode;
  startIntervalSec: number;
  calendarEntries: LaunchdCalendarEntry[];
  watchPaths: string[];
  queueDirectories: string[];
  envVars: LaunchdEnvVar[];
  standardOutPath: string;
  standardErrorPath: string;
  userName: string;
  groupName: string;
  processType: LaunchdProcessType;
  throttleIntervalSec: number;
  nice: number | null;
}

export interface LaunchdPreset {
  id: string;
  nameZh: string;
  nameEn: string;
  build: () => LaunchdConfig;
}

export const LAUNCHD_PRESETS: LaunchdPreset[] = [
  {
    id: 'daemon',
    nameZh: '后台常驻服务（崩溃自动重启）',
    nameEn: 'Resident Service (Crash Restart)',
    build: () => ({
      label: 'com.example.api-worker',
      scope: 'user-agent',
      command: '/opt/homebrew/bin/node /Users/dev/apps/api-worker/dist/server.js --port 8080',
      workingDirectory: '/Users/dev/apps/api-worker',
      runAtLoad: true,
      keepAlive: 'crash-only',
      scheduleMode: 'none',
      startIntervalSec: 300,
      calendarEntries: [{ month: '', day: '', weekday: '', hour: '2', minute: '30' }],
      watchPaths: [],
      queueDirectories: [],
      envVars: [
        { key: 'NODE_ENV', value: 'production' },
        { key: 'PATH', value: '/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin' },
      ],
      standardOutPath: '/Users/dev/Library/Logs/api-worker.out.log',
      standardErrorPath: '/Users/dev/Library/Logs/api-worker.err.log',
      userName: '',
      groupName: '',
      processType: 'Background',
      throttleIntervalSec: 10,
      nice: null,
    }),
  },
  {
    id: 'calendar',
    nameZh: '每日定时任务（02:30 备份）',
    nameEn: 'Daily Calendar Job (02:30)',
    build: () => ({
      label: 'com.example.daily-backup',
      scope: 'user-agent',
      command: '/bin/bash /Users/dev/scripts/backup.sh',
      workingDirectory: '/Users/dev/scripts',
      runAtLoad: false,
      keepAlive: 'none',
      scheduleMode: 'calendar',
      startIntervalSec: 300,
      calendarEntries: [{ month: '', day: '', weekday: '', hour: '2', minute: '30' }],
      watchPaths: [],
      queueDirectories: [],
      envVars: [{ key: 'PATH', value: '/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin' }],
      standardOutPath: '/tmp/daily-backup.out.log',
      standardErrorPath: '/tmp/daily-backup.err.log',
      userName: '',
      groupName: '',
      processType: 'Background',
      throttleIntervalSec: 10,
      nice: 10,
    }),
  },
  {
    id: 'watch-path',
    nameZh: '目录变动监听（WatchPaths）',
    nameEn: 'Directory Watcher (WatchPaths)',
    build: () => ({
      label: 'com.example.downloads-organizer',
      scope: 'user-agent',
      command: '/usr/bin/python3 /Users/dev/scripts/organize.py',
      workingDirectory: '/Users/dev/Downloads',
      runAtLoad: false,
      keepAlive: 'none',
      scheduleMode: 'none',
      startIntervalSec: 300,
      calendarEntries: [{ month: '', day: '', weekday: '', hour: '9', minute: '0' }],
      watchPaths: ['/Users/dev/Downloads/Inbox'],
      queueDirectories: [],
      envVars: [],
      standardOutPath: '/tmp/organizer.out.log',
      standardErrorPath: '/tmp/organizer.err.log',
      userName: '',
      groupName: '',
      processType: 'Background',
      throttleIntervalSec: 5,
      nice: null,
    }),
  },
  {
    id: 'system-daemon',
    nameZh: '系统级 Root 守护进程',
    nameEn: 'System LaunchDaemon (Root)',
    build: () => ({
      label: 'com.example.edge-proxy',
      scope: 'global-daemon',
      command: '/usr/local/bin/edge-proxy --config /etc/edge-proxy/config.toml',
      workingDirectory: '/var/lib/edge-proxy',
      runAtLoad: true,
      keepAlive: 'network-state',
      scheduleMode: 'none',
      startIntervalSec: 300,
      calendarEntries: [{ month: '', day: '', weekday: '', hour: '0', minute: '0' }],
      watchPaths: [],
      queueDirectories: [],
      envVars: [],
      standardOutPath: '/var/log/edge-proxy.out.log',
      standardErrorPath: '/var/log/edge-proxy.err.log',
      userName: '_www',
      groupName: '_www',
      processType: 'Standard',
      throttleIntervalSec: 10,
      nice: null,
    }),
  },
];

// ==================== Linux .desktop Types & Presets ====================

export type DesktopScope = 'user-app' | 'system-app' | 'autostart';
export type DesktopEntryType = 'Application' | 'Link' | 'Directory';

export interface DesktopActionItem {
  id: string;
  name: string;
  exec: string;
  icon: string;
}

export interface DesktopEntryConfig {
  fileId: string;
  scope: DesktopScope;
  entryType: DesktopEntryType;
  name: string;
  nameZhCn: string;
  genericName: string;
  comment: string;
  commentZhCn: string;
  exec: string;
  tryExec: string;
  url: string;
  icon: string;
  path: string;
  terminal: boolean;
  startupNotify: boolean;
  startupWmClass: string;
  noDisplay: boolean;
  hidden: boolean;
  prefersNonDefaultGpu: boolean;
  autostartDelaySec: number | null;
  categories: string[];
  mimeTypes: string;
  keywords: string;
  onlyShowIn: string[];
  notShowIn: string[];
  actions: DesktopActionItem[];
}

export interface DesktopPreset {
  id: string;
  nameZh: string;
  nameEn: string;
  build: () => DesktopEntryConfig;
}

export const XDG_CATEGORIES: string[] = [
  'Development',
  'Utility',
  'Network',
  'System',
  'Settings',
  'Office',
  'Graphics',
  'AudioVideo',
  'IDE',
  'WebDevelopment',
  'TextEditor',
  'FileManager',
  'Monitor',
  'ConsoleOnly',
];

export const LINUX_DESKTOP_ENVS: string[] = [
  'GNOME',
  'KDE',
  'XFCE',
  'Cinnamon',
  'MATE',
  'LXQt',
  'Hyprland',
  'Sway',
];

export const DESKTOP_PRESETS: DesktopPreset[] = [
  {
    id: 'gui-app',
    nameZh: 'GUI 桌面应用启动器',
    nameEn: 'GUI Desktop Application',
    build: () => ({
      fileId: 'devcrate',
      scope: 'user-app',
      entryType: 'Application',
      name: 'DevCrate',
      nameZhCn: 'DevCrate 开发者工具箱',
      genericName: 'Developer Toolbox',
      comment: 'Offline developer utilities built with Tauri 2',
      commentZhCn: '本地离线开发者工具箱',
      exec: '/usr/local/bin/devcrate %U',
      tryExec: '/usr/local/bin/devcrate',
      url: '',
      icon: 'devcrate',
      path: '',
      terminal: false,
      startupNotify: true,
      startupWmClass: 'devcrate',
      noDisplay: false,
      hidden: false,
      prefersNonDefaultGpu: false,
      autostartDelaySec: null,
      categories: ['Development', 'Utility'],
      mimeTypes: '',
      keywords: 'dev;toolbox;json;base64;tools;',
      onlyShowIn: [],
      notShowIn: [],
      actions: [
        {
          id: 'NewWindow',
          name: 'Open New Window',
          exec: '/usr/local/bin/devcrate --new-window',
          icon: '',
        },
      ],
    }),
  },
  {
    id: 'autostart',
    nameZh: '登录后开机自启（Autostart）',
    nameEn: 'XDG Login Autostart',
    build: () => ({
      fileId: 'devcrate-tray',
      scope: 'autostart',
      entryType: 'Application',
      name: 'DevCrate Background Tray',
      nameZhCn: 'DevCrate 后台托盘',
      genericName: 'Developer Tray Service',
      comment: 'Start DevCrate minimized in system tray on login',
      commentZhCn: '登录后自动启动并驻留托盘',
      exec: '/usr/bin/devcrate --minimized',
      tryExec: '/usr/bin/devcrate',
      url: '',
      icon: 'devcrate',
      path: '',
      terminal: false,
      startupNotify: false,
      startupWmClass: 'devcrate',
      noDisplay: false,
      hidden: false,
      prefersNonDefaultGpu: false,
      autostartDelaySec: 3,
      categories: ['Utility'],
      mimeTypes: '',
      keywords: 'autostart;tray;',
      onlyShowIn: [],
      notShowIn: [],
      actions: [],
    }),
  },
  {
    id: 'terminal-cli',
    nameZh: '终端 TUI 应用入口',
    nameEn: 'Terminal TUI Entry',
    build: () => ({
      fileId: 'btop-monitor',
      scope: 'user-app',
      entryType: 'Application',
      name: 'System Monitor (btop)',
      nameZhCn: '系统资源监视器 (btop)',
      genericName: 'Resource Monitor',
      comment: 'Interactive terminal system & process monitor',
      commentZhCn: '终端交互式 CPU / 内存 / 磁盘监控',
      exec: 'btop',
      tryExec: 'btop',
      url: '',
      icon: 'utilities-system-monitor',
      path: '',
      terminal: true,
      startupNotify: false,
      startupWmClass: '',
      noDisplay: false,
      hidden: false,
      prefersNonDefaultGpu: false,
      autostartDelaySec: null,
      categories: ['System', 'Monitor', 'ConsoleOnly'],
      mimeTypes: '',
      keywords: 'htop;btop;monitor;cpu;memory;',
      onlyShowIn: [],
      notShowIn: [],
      actions: [],
    }),
  },
  {
    id: 'file-handler',
    nameZh: '文件类型关联（右键打开）',
    nameEn: 'MIME File Association',
    build: () => ({
      fileId: 'json-inspector',
      scope: 'user-app',
      entryType: 'Application',
      name: 'JSON Quick Viewer',
      nameZhCn: 'JSON 快速查看器',
      genericName: 'JSON Viewer',
      comment: 'Inspect and format local JSON & YAML files',
      commentZhCn: '查看与格式化本地 JSON / YAML 文件',
      exec: '/opt/tools/json-viewer %F',
      tryExec: '/opt/tools/json-viewer',
      url: '',
      icon: 'text-x-script',
      path: '',
      terminal: false,
      startupNotify: true,
      startupWmClass: 'json-viewer',
      noDisplay: false,
      hidden: false,
      prefersNonDefaultGpu: false,
      autostartDelaySec: null,
      categories: ['Development', 'Utility'],
      mimeTypes: 'application/json;application/x-yaml;text/plain;',
      keywords: 'json;yaml;viewer;',
      onlyShowIn: [],
      notShowIn: [],
      actions: [],
    }),
  },
];

// ==================== Helpers ====================

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function splitShellArguments(command: string): string[] {
  const args: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let escapeNext = false;

  for (const ch of command.trim()) {
    if (escapeNext) {
      current += ch;
      escapeNext = false;
      continue;
    }
    if (ch === '\\' && quote !== "'") {
      escapeNext = true;
      continue;
    }
    if ((ch === '"' || ch === "'") && quote === null) {
      quote = ch;
      continue;
    }
    if (ch === quote) {
      quote = null;
      continue;
    }
    if (/\s/.test(ch) && quote === null) {
      if (current.length > 0) {
        args.push(current);
        current = '';
      }
      continue;
    }
    current += ch;
  }
  if (current.length > 0) args.push(current);
  return args;
}

export function joinShellArguments(args: string[]): string {
  return args
    .map((arg) => (/[\s"'\\]/.test(arg) ? `"${arg.replace(/"/g, '\\"')}"` : arg))
    .join(' ');
}

export function normalizeLaunchdFilename(label: string): string {
  const clean = label.trim().replace(/\.plist$/i, '') || 'com.example.service';
  return `${clean}.plist`;
}

export function getLaunchdInstallPath(config: LaunchdConfig): string {
  const file = normalizeLaunchdFilename(config.label);
  if (config.scope === 'global-daemon') return `/Library/LaunchDaemons/${file}`;
  if (config.scope === 'global-agent') return `/Library/LaunchAgents/${file}`;
  return `~/Library/LaunchAgents/${file}`;
}

export function generateLaunchdPlist(config: LaunchdConfig): string {
  const lines: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">',
    '<plist version="1.0">',
    '<dict>',
  ];

  const keyVal = (key: string, valueXml: string) => {
    lines.push(`  <key>${escapeXml(key)}</key>`);
    lines.push(`  ${valueXml}`);
  };

  keyVal('Label', `<string>${escapeXml(config.label.trim() || 'com.example.service')}</string>`);

  const args = splitShellArguments(config.command);
  if (args.length > 0) {
    lines.push('  <key>ProgramArguments</key>');
    lines.push('  <array>');
    for (const arg of args) {
      lines.push(`    <string>${escapeXml(arg)}</string>`);
    }
    lines.push('  </array>');
  }

  if (config.workingDirectory.trim()) {
    keyVal('WorkingDirectory', `<string>${escapeXml(config.workingDirectory.trim())}</string>`);
  }

  if (config.scope === 'global-daemon') {
    if (config.userName.trim()) {
      keyVal('UserName', `<string>${escapeXml(config.userName.trim())}</string>`);
    }
    if (config.groupName.trim()) {
      keyVal('GroupName', `<string>${escapeXml(config.groupName.trim())}</string>`);
    }
  }

  keyVal('RunAtLoad', config.runAtLoad ? '<true/>' : '<false/>');

  if (config.keepAlive === 'always') {
    keyVal('KeepAlive', '<true/>');
  } else if (config.keepAlive === 'crash-only') {
    lines.push('  <key>KeepAlive</key>');
    lines.push('  <dict>');
    lines.push('    <key>SuccessfulExit</key>');
    lines.push('    <false/>');
    lines.push('  </dict>');
  } else if (config.keepAlive === 'network-state') {
    lines.push('  <key>KeepAlive</key>');
    lines.push('  <dict>');
    lines.push('    <key>NetworkState</key>');
    lines.push('    <true/>');
    lines.push('  </dict>');
  }

  if (config.scheduleMode === 'interval' && config.startIntervalSec > 0) {
    keyVal('StartInterval', `<integer>${Math.round(config.startIntervalSec)}</integer>`);
  } else if (config.scheduleMode === 'calendar' && config.calendarEntries.length > 0) {
    const formatEntry = (entry: LaunchdCalendarEntry, indent: string) => {
      lines.push(`${indent}<dict>`);
      const pairs: [string, string][] = [
        ['Month', entry.month],
        ['Day', entry.day],
        ['Weekday', entry.weekday],
        ['Hour', entry.hour],
        ['Minute', entry.minute],
      ];
      for (const [k, raw] of pairs) {
        const trimmed = raw.trim();
        if (trimmed !== '' && /^\d+$/.test(trimmed)) {
          lines.push(`${indent}  <key>${k}</key>`);
          lines.push(`${indent}  <integer>${Number(trimmed)}</integer>`);
        }
      }
      lines.push(`${indent}</dict>`);
    };

    lines.push('  <key>StartCalendarInterval</key>');
    if (config.calendarEntries.length === 1) {
      formatEntry(config.calendarEntries[0], '  ');
    } else {
      lines.push('  <array>');
      for (const entry of config.calendarEntries) {
        formatEntry(entry, '    ');
      }
      lines.push('  </array>');
    }
  }

  const watchPaths = config.watchPaths.map((p) => p.trim()).filter(Boolean);
  if (watchPaths.length > 0) {
    lines.push('  <key>WatchPaths</key>');
    lines.push('  <array>');
    for (const p of watchPaths) {
      lines.push(`    <string>${escapeXml(p)}</string>`);
    }
    lines.push('  </array>');
  }

  const queueDirs = config.queueDirectories.map((p) => p.trim()).filter(Boolean);
  if (queueDirs.length > 0) {
    lines.push('  <key>QueueDirectories</key>');
    lines.push('  <array>');
    for (const p of queueDirs) {
      lines.push(`    <string>${escapeXml(p)}</string>`);
    }
    lines.push('  </array>');
  }

  const validEnv = config.envVars.filter((e) => e.key.trim());
  if (validEnv.length > 0) {
    lines.push('  <key>EnvironmentVariables</key>');
    lines.push('  <dict>');
    for (const env of validEnv) {
      lines.push(`    <key>${escapeXml(env.key.trim())}</key>`);
      lines.push(`    <string>${escapeXml(env.value)}</string>`);
    }
    lines.push('  </dict>');
  }

  if (config.processType !== 'Standard') {
    keyVal('ProcessType', `<string>${config.processType}</string>`);
  }
  if (config.throttleIntervalSec !== 10 && config.throttleIntervalSec >= 0) {
    keyVal('ThrottleInterval', `<integer>${Math.round(config.throttleIntervalSec)}</integer>`);
  }
  if (config.nice !== null && Number.isFinite(config.nice)) {
    keyVal('Nice', `<integer>${Math.max(-20, Math.min(20, Math.round(config.nice)))}</integer>`);
  }

  if (config.standardOutPath.trim()) {
    keyVal('StandardOutPath', `<string>${escapeXml(config.standardOutPath.trim())}</string>`);
  }
  if (config.standardErrorPath.trim()) {
    keyVal('StandardErrorPath', `<string>${escapeXml(config.standardErrorPath.trim())}</string>`);
  }

  lines.push('</dict>', '</plist>');
  return lines.join('\n') + '\n';
}

export function lintLaunchdConfig(config: LaunchdConfig): LauncherLintIssue[] {
  const issues: LauncherLintIssue[] = [];
  const label = config.label.trim();
  const args = splitShellArguments(config.command);

  if (!label) {
    issues.push({
      level: 'error',
      code: 'LAUNCHD_EMPTY_LABEL',
      messageZh: 'Label 不能为空，推荐使用反向域名格式（如 com.company.app）。',
      messageEn: 'Label is required; reverse-DNS format (e.g. com.company.app) is recommended.',
    });
  } else if (!/^[a-zA-Z0-9._-]+$/.test(label)) {
    issues.push({
      level: 'warning',
      code: 'LAUNCHD_INVALID_LABEL_CHARS',
      messageZh: 'Label 建议仅包含字母、数字、点号或连字符。',
      messageEn: 'Label should only contain letters, digits, dots, hyphens, or underscores.',
    });
  }

  if (args.length === 0) {
    issues.push({
      level: 'error',
      code: 'LAUNCHD_EMPTY_COMMAND',
      messageZh: 'ProgramArguments 启动命令不能为空。',
      messageEn: 'ProgramArguments command cannot be empty.',
    });
  } else if (!args[0].startsWith('/')) {
    issues.push({
      level: 'warning',
      code: 'LAUNCHD_RELATIVE_BIN',
      messageZh: `可执行程序 "${args[0]}" 非绝对路径；launchd 默认 PATH 极窄，强烈建议使用绝对路径（如 /opt/homebrew/bin/...）。`,
      messageEn: `Executable "${args[0]}" is not an absolute path; launchd uses a minimal PATH, so absolute paths are strongly recommended.`,
    });
  }

  const pathsToCheck = [
    config.command,
    config.workingDirectory,
    config.standardOutPath,
    config.standardErrorPath,
    ...config.watchPaths,
    ...config.queueDirectories,
  ];
  if (pathsToCheck.some((p) => /(^|\s)~\//.test(p))) {
    issues.push({
      level: 'warning',
      code: 'LAUNCHD_TILDE_NOT_EXPANDED',
      messageZh: 'launchd XML 不会展开 "~/" 主目录缩写，请改为完整绝对路径（如 /Users/<你的用户名>/...）。',
      messageEn: 'launchd XML does not expand "~/"; replace with an absolute path like /Users/<username>/... .',
    });
  }

  if (config.keepAlive !== 'none' && config.scheduleMode !== 'none') {
    issues.push({
      level: 'warning',
      code: 'LAUNCHD_KEEPALIVE_SCHEDULE_CONFLICT',
      messageZh: '同时开启 KeepAlive 与定时调度（StartInterval / StartCalendarInterval）通常会产生冲突，请按场景二选一。',
      messageEn: 'Combining KeepAlive with StartInterval / StartCalendarInterval usually conflicts; pick one scheduling model.',
    });
  }

  if (config.scope !== 'global-daemon' && (config.userName.trim() || config.groupName.trim())) {
    issues.push({
      level: 'info',
      code: 'LAUNCHD_USERNAME_IGNORED',
      messageZh: 'UserName / GroupName 仅在 /Library/LaunchDaemons 系统级守护进程下生效，已自动省略。',
      messageEn: 'UserName / GroupName only apply to system-wide LaunchDaemons and are omitted for LaunchAgents.',
    });
  }

  if (config.scheduleMode === 'calendar') {
    for (const entry of config.calendarEntries) {
      const checks: [string, string, number, number][] = [
        ['Month', entry.month, 1, 12],
        ['Day', entry.day, 1, 31],
        ['Weekday', entry.weekday, 0, 7],
        ['Hour', entry.hour, 0, 23],
        ['Minute', entry.minute, 0, 59],
      ];
      for (const [field, raw, min, max] of checks) {
        const t = raw.trim();
        if (!t) continue;
        const n = Number(t);
        if (!/^\d+$/.test(t) || n < min || n > max) {
          issues.push({
            level: 'error',
            code: 'LAUNCHD_CALENDAR_RANGE',
            messageZh: `StartCalendarInterval 的 ${field}="${t}" 超出范围 (${min}..${max})。`,
            messageEn: `StartCalendarInterval ${field}="${t}" is out of range (${min}..${max}).`,
          });
        }
      }
    }
  }

  return issues;
}

export function generateLaunchdCommands(config: LaunchdConfig, plistText: string): string {
  const installPath = getLaunchdInstallPath(config);
  const label = config.label.trim() || 'com.example.service';
  const isDaemon = config.scope === 'global-daemon';
  const isGlobal = config.scope !== 'user-agent';
  const sudo = isGlobal ? 'sudo ' : '';
  const domain = isDaemon ? 'system' : 'gui/$(id -u)';

  const dir = installPath.slice(0, installPath.lastIndexOf('/'));
  const lines: string[] = [
    `# 1. 写入并校验 ${installPath}`,
    `${sudo}mkdir -p ${dir}`,
    `${sudo}tee ${installPath} >/dev/null <<'EOF'\n${plistText.trimEnd()}\nEOF`,
    `plutil -lint ${installPath}`,
    '',
    `# 2. 注册并立即加载启动 (macOS 11+ 推荐 bootstrap/bootout)`,
    `${sudo}launchctl bootout ${domain} ${installPath} 2>/dev/null || true`,
    `${sudo}launchctl bootstrap ${domain} ${installPath}`,
    '',
    `# 3. 常用运行状态排查与手动触发`,
    `${sudo}launchctl print ${domain}/${label}`,
    `${sudo}launchctl kickstart -k ${domain}/${label}`,
  ];

  if (config.standardErrorPath.trim() || config.standardOutPath.trim()) {
    const logs = [config.standardOutPath.trim(), config.standardErrorPath.trim()].filter(Boolean).join(' ');
    lines.push('', `# 4. 实时查看日志`, `tail -f ${logs}`);
  }

  return lines.join('\n');
}

function readPlistDictToMap(dictEl: Element): Map<string, Element> {
  const map = new Map<string, Element>();
  const children = Array.from(dictEl.children);
  for (let i = 0; i + 1 < children.length; i++) {
    if (children[i].tagName === 'key') {
      const k = children[i].textContent?.trim() ?? '';
      map.set(k, children[i + 1]);
      i++;
    }
  }
  return map;
}

export function parseLaunchdPlist(xmlText: string): LaunchdConfig | null {
  const trimmed = xmlText.trim();
  if (!trimmed.includes('<plist') && !trimmed.includes('<dict')) return null;

  const base = LAUNCHD_PRESETS[0].build();
  base.watchPaths = [];
  base.queueDirectories = [];
  base.envVars = [];
  base.calendarEntries = [{ month: '', day: '', weekday: '', hour: '2', minute: '30' }];
  base.keepAlive = 'none';
  base.scheduleMode = 'none';
  base.standardOutPath = '';
  base.standardErrorPath = '';
  base.workingDirectory = '';
  base.runAtLoad = false;

  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(trimmed, 'application/xml');
    if (doc.querySelector('parsererror')) return null;
    const rootDict = doc.querySelector('plist > dict') ?? doc.querySelector('dict');
    if (!rootDict) return null;

    const map = readPlistDictToMap(rootDict);
    const getStr = (k: string) => map.get(k)?.textContent?.trim() ?? '';
    const getBool = (k: string) => map.get(k)?.tagName === 'true';

    if (getStr('Label')) base.label = getStr('Label');
    base.workingDirectory = getStr('WorkingDirectory');
    base.standardOutPath = getStr('StandardOutPath');
    base.standardErrorPath = getStr('StandardErrorPath');
    base.userName = getStr('UserName');
    base.groupName = getStr('GroupName');
    if (base.userName || base.groupName) base.scope = 'global-daemon';

    if (map.has('RunAtLoad')) base.runAtLoad = getBool('RunAtLoad');
    if (map.has('ProcessType')) {
      const pt = getStr('ProcessType') as LaunchdProcessType;
      if (['Standard', 'Background', 'Adaptive', 'Interactive'].includes(pt)) {
        base.processType = pt;
      }
    }
    if (map.has('ThrottleInterval')) {
      const n = Number(getStr('ThrottleInterval'));
      if (Number.isFinite(n)) base.throttleIntervalSec = n;
    }
    if (map.has('Nice')) {
      const n = Number(getStr('Nice'));
      if (Number.isFinite(n)) base.nice = n;
    }

    const progArgsEl = map.get('ProgramArguments');
    if (progArgsEl?.tagName === 'array') {
      const parts = Array.from(progArgsEl.children)
        .filter((c) => c.tagName === 'string')
        .map((c) => c.textContent ?? '');
      base.command = joinShellArguments(parts);
    } else if (map.has('Program')) {
      base.command = getStr('Program');
    }

    const keepEl = map.get('KeepAlive');
    if (keepEl?.tagName === 'true') base.keepAlive = 'always';
    else if (keepEl?.tagName === 'dict') {
      const kMap = readPlistDictToMap(keepEl);
      if (kMap.get('SuccessfulExit')?.tagName === 'false') base.keepAlive = 'crash-only';
      else if (kMap.get('NetworkState')?.tagName === 'true') base.keepAlive = 'network-state';
    }

    if (map.has('StartInterval')) {
      const n = Number(getStr('StartInterval'));
      if (Number.isFinite(n) && n > 0) {
        base.scheduleMode = 'interval';
        base.startIntervalSec = n;
      }
    } else if (map.has('StartCalendarInterval')) {
      const calEl = map.get('StartCalendarInterval')!;
      const dicts =
        calEl.tagName === 'array'
          ? Array.from(calEl.children).filter((c) => c.tagName === 'dict')
          : calEl.tagName === 'dict'
            ? [calEl]
            : [];
      if (dicts.length > 0) {
        base.scheduleMode = 'calendar';
        base.calendarEntries = dicts.map((d) => {
          const dm = readPlistDictToMap(d);
          return {
            month: dm.get('Month')?.textContent?.trim() ?? '',
            day: dm.get('Day')?.textContent?.trim() ?? '',
            weekday: dm.get('Weekday')?.textContent?.trim() ?? '',
            hour: dm.get('Hour')?.textContent?.trim() ?? '',
            minute: dm.get('Minute')?.textContent?.trim() ?? '',
          };
        });
      }
    }

    const readStrArr = (k: string) => {
      const el = map.get(k);
      if (el?.tagName !== 'array') return [];
      return Array.from(el.children)
        .filter((c) => c.tagName === 'string')
        .map((c) => c.textContent?.trim() ?? '')
        .filter(Boolean);
    };
    base.watchPaths = readStrArr('WatchPaths');
    base.queueDirectories = readStrArr('QueueDirectories');

    const envEl = map.get('EnvironmentVariables');
    if (envEl?.tagName === 'dict') {
      const envMap = readPlistDictToMap(envEl);
      base.envVars = Array.from(envMap.entries()).map(([k, v]) => ({
        key: k,
        value: v.textContent ?? '',
      }));
    }

    return base;
  }

  // Regex fallback for non-DOM environments
  const labelMatch = /<key>\s*Label\s*<\/key>\s*<string>([^<]+)<\/string>/.exec(trimmed);
  if (!labelMatch) return null;
  base.label = labelMatch[1].trim();
  const paMatch = /<key>\s*ProgramArguments\s*<\/key>\s*<array>([\s\S]*?)<\/array>/.exec(trimmed);
  if (paMatch) {
    const parts = Array.from(paMatch[1].matchAll(/<string>([^<]*)<\/string>/g), (m) => m[1]);
    base.command = joinShellArguments(parts);
  }
  return base;
}

// ==================== Linux .desktop Generator, Linter & Parser ====================

export function normalizeDesktopFilename(fileId: string): string {
  const clean = fileId
    .trim()
    .replace(/\.desktop$/i, '')
    .replace(/\s+/g, '-') || 'app';
  return `${clean}.desktop`;
}

export function getDesktopInstallPath(config: DesktopEntryConfig): string {
  const file = normalizeDesktopFilename(config.fileId);
  if (config.scope === 'autostart') return `~/.config/autostart/${file}`;
  if (config.scope === 'system-app') return `/usr/share/applications/${file}`;
  return `~/.local/share/applications/${file}`;
}

function formatSemicolonList(items: string[]): string {
  const cleaned = items.map((s) => s.trim()).filter(Boolean);
  return cleaned.length > 0 ? `${cleaned.join(';')};` : '';
}

function normalizeSemicolonRaw(raw: string): string {
  const parts = raw
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? `${parts.join(';')};` : '';
}

export function generateDesktopEntry(config: DesktopEntryConfig): string {
  const lines: string[] = ['[Desktop Entry]', 'Version=1.0'];

  lines.push(`Type=${config.entryType}`);
  lines.push(`Name=${config.name.trim() || 'Application'}`);
  if (config.nameZhCn.trim()) lines.push(`Name[zh_CN]=${config.nameZhCn.trim()}`);
  if (config.genericName.trim()) lines.push(`GenericName=${config.genericName.trim()}`);
  if (config.comment.trim()) lines.push(`Comment=${config.comment.trim()}`);
  if (config.commentZhCn.trim()) lines.push(`Comment[zh_CN]=${config.commentZhCn.trim()}`);

  if (config.entryType === 'Link') {
    if (config.url.trim()) lines.push(`URL=${config.url.trim()}`);
  } else if (config.entryType === 'Application') {
    if (config.tryExec.trim()) lines.push(`TryExec=${config.tryExec.trim()}`);
    if (config.exec.trim()) lines.push(`Exec=${config.exec.trim()}`);
    if (config.path.trim()) lines.push(`Path=${config.path.trim()}`);
  }

  if (config.icon.trim()) lines.push(`Icon=${config.icon.trim()}`);
  if (config.entryType === 'Application') {
    lines.push(`Terminal=${config.terminal ? 'true' : 'false'}`);
    lines.push(`StartupNotify=${config.startupNotify ? 'true' : 'false'}`);
    if (config.startupWmClass.trim()) lines.push(`StartupWMClass=${config.startupWmClass.trim()}`);
  }

  if (config.noDisplay) lines.push('NoDisplay=true');
  if (config.hidden) lines.push('Hidden=true');
  if (config.prefersNonDefaultGpu) lines.push('PrefersNonDefaultGPU=true');

  if (config.entryType === 'Application') {
    const cats = formatSemicolonList(config.categories);
    if (cats) lines.push(`Categories=${cats}`);
  }

  const mimes = normalizeSemicolonRaw(config.mimeTypes);
  if (mimes) lines.push(`MimeType=${mimes}`);

  const kw = normalizeSemicolonRaw(config.keywords);
  if (kw) lines.push(`Keywords=${kw}`);

  const onlyIn = formatSemicolonList(config.onlyShowIn);
  if (onlyIn) lines.push(`OnlyShowIn=${onlyIn}`);
  const notIn = formatSemicolonList(config.notShowIn);
  if (!onlyIn && notIn) lines.push(`NotShowIn=${notIn}`);

  if (config.scope === 'autostart') {
    lines.push('X-GNOME-Autostart-enabled=true');
    if (config.autostartDelaySec !== null && config.autostartDelaySec > 0) {
      lines.push(`X-GNOME-Autostart-Delay=${Math.round(config.autostartDelaySec)}`);
    }
  }

  const validActions = config.actions.filter((a) => a.id.trim() && a.name.trim() && a.exec.trim());
  if (config.entryType === 'Application' && validActions.length > 0) {
    lines.push(`Actions=${formatSemicolonList(validActions.map((a) => a.id))}`);
    for (const act of validActions) {
      lines.push('');
      lines.push(`[Desktop Action ${act.id.trim()}]`);
      lines.push(`Name=${act.name.trim()}`);
      lines.push(`Exec=${act.exec.trim()}`);
      if (act.icon.trim()) lines.push(`Icon=${act.icon.trim()}`);
    }
  }

  return lines.join('\n') + '\n';
}

export function lintDesktopEntryConfig(config: DesktopEntryConfig): LauncherLintIssue[] {
  const issues: LauncherLintIssue[] = [];

  if (!config.name.trim()) {
    issues.push({
      level: 'error',
      code: 'DESKTOP_EMPTY_NAME',
      messageZh: 'Name 应用显示名称不能为空。',
      messageEn: 'Name cannot be empty.',
    });
  }

  if (config.entryType === 'Application' && !config.exec.trim()) {
    issues.push({
      level: 'error',
      code: 'DESKTOP_EMPTY_EXEC',
      messageZh: 'Type=Application 时 Exec 启动命令为必填项。',
      messageEn: 'Exec is required when Type=Application.',
    });
  }

  if (config.entryType === 'Link' && !config.url.trim()) {
    issues.push({
      level: 'error',
      code: 'DESKTOP_EMPTY_URL',
      messageZh: 'Type=Link 时 URL 链接为必填项。',
      messageEn: 'URL is required when Type=Link.',
    });
  }

  if (config.exec.trim()) {
    if (/(^|\s)~\//.test(config.exec)) {
      issues.push({
        level: 'warning',
        code: 'DESKTOP_EXEC_TILDE',
        messageZh: 'Exec 中直接写 "~/" 可能不会被桌面启动器展开，建议使用绝对路径或 env sh -c。',
        messageEn: 'Desktop launchers do not invoke a shell for "~/"; prefer an absolute path or sh -c.',
      });
    }
    if (/[|&;]/.test(config.exec) && !/\b(sh|bash|zsh)\s+-c\b/.test(config.exec)) {
      issues.push({
        level: 'warning',
        code: 'DESKTOP_EXEC_SHELL_SYNTAX',
        messageZh: 'Exec 默认不经过 Shell 解析，如需使用 &&、管道或环境变量请用 sh -c "..." 包裹。',
        messageEn: 'Exec is not run inside a shell; wrap commands using &&, pipes, or $VARS in sh -c "...".',
      });
    }
  }

  if (config.mimeTypes.trim() && !/%[fFuU]/.test(config.exec)) {
    issues.push({
      level: 'warning',
      code: 'DESKTOP_MIME_NO_PLACEHOLDER',
      messageZh: '配置了 MimeType 文件关联，但 Exec 中未包含 %f / %F / %u / %U 传参占位符，右键打开文件时可能收不到路径。',
      messageEn: 'MimeType is configured without %f / %F / %u / %U in Exec, so opened file paths may not be passed.',
    });
  }

  if (config.onlyShowIn.length > 0 && config.notShowIn.length > 0) {
    issues.push({
      level: 'error',
      code: 'DESKTOP_SHOWIN_CONFLICT',
      messageZh: 'Freedesktop 规范禁止同时设置 OnlyShowIn 与 NotShowIn。',
      messageEn: 'Freedesktop specification forbids setting both OnlyShowIn and NotShowIn.',
    });
  }

  if (config.entryType === 'Application' && config.categories.length === 0 && config.scope !== 'autostart') {
    issues.push({
      level: 'info',
      code: 'DESKTOP_NO_CATEGORIES',
      messageZh: '建议至少选择一个 Categories 分类（如 Utility / Development），以便应用菜单正确归类。',
      messageEn: 'Adding at least one Categories entry helps desktop application menus classify the launcher.',
    });
  }

  return issues;
}

export function generateDesktopCommands(config: DesktopEntryConfig, desktopText: string): string {
  const path = getDesktopInstallPath(config);
  const file = normalizeDesktopFilename(config.fileId);
  const sudo = config.scope === 'system-app' ? 'sudo ' : '';
  const dir = path.slice(0, path.lastIndexOf('/'));

  const lines: string[] = [
    `# 1. 写入 .desktop 启动器文件到 ${path}`,
    `${sudo}mkdir -p ${dir}`,
    `${sudo}tee ${path} >/dev/null <<'EOF'\n${desktopText.trimEnd()}\nEOF`,
    '',
    `# 2. 校验语法并刷新桌面菜单缓存`,
    `desktop-file-validate ${path}`,
    config.scope === 'autostart'
      ? `# 登录后自动生效（也可运行 gio launch ${path} 手动测试）`
      : `update-desktop-database ${dir}`,
  ];

  const firstMime = config.mimeTypes.split(';').map((s) => s.trim()).find(Boolean);
  if (firstMime && config.scope !== 'autostart') {
    lines.push('', `# 3. 设为 ${firstMime} 默认打开方式（可选）`, `xdg-mime default ${file} ${firstMime}`);
  }

  return lines.join('\n');
}

export function parseDesktopEntry(text: string): DesktopEntryConfig | null {
  const lines = text.split(/\r?\n/);
  const mainStart = lines.findIndex((l) => l.trim() === '[Desktop Entry]');
  if (mainStart === -1) return null;

  const base = DESKTOP_PRESETS[0].build();
  base.actions = [];
  base.categories = [];
  base.onlyShowIn = [];
  base.notShowIn = [];
  base.mimeTypes = '';
  base.keywords = '';
  base.nameZhCn = '';
  base.commentZhCn = '';
  base.genericName = '';
  base.comment = '';
  base.tryExec = '';
  base.path = '';
  base.startupWmClass = '';

  let section = '';
  const actionMap = new Map<string, DesktopActionItem>();

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('[') && line.endsWith(']')) {
      section = line.slice(1, -1).trim();
      continue;
    }
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim();

    if (section === 'Desktop Entry') {
      if (key === 'Type' && (val === 'Application' || val === 'Link' || val === 'Directory')) {
        base.entryType = val;
      } else if (key === 'Name') base.name = val;
      else if (key === 'Name[zh_CN]') base.nameZhCn = val;
      else if (key === 'GenericName') base.genericName = val;
      else if (key === 'Comment') base.comment = val;
      else if (key === 'Comment[zh_CN]') base.commentZhCn = val;
      else if (key === 'Exec') base.exec = val;
      else if (key === 'TryExec') base.tryExec = val;
      else if (key === 'URL') base.url = val;
      else if (key === 'Icon') base.icon = val;
      else if (key === 'Path') base.path = val;
      else if (key === 'Terminal') base.terminal = val.toLowerCase() === 'true';
      else if (key === 'StartupNotify') base.startupNotify = val.toLowerCase() === 'true';
      else if (key === 'StartupWMClass') base.startupWmClass = val;
      else if (key === 'NoDisplay') base.noDisplay = val.toLowerCase() === 'true';
      else if (key === 'Hidden') base.hidden = val.toLowerCase() === 'true';
      else if (key === 'PrefersNonDefaultGPU') base.prefersNonDefaultGpu = val.toLowerCase() === 'true';
      else if (key === 'Categories') {
        base.categories = val.split(';').map((s) => s.trim()).filter(Boolean);
      } else if (key === 'MimeType') base.mimeTypes = val;
      else if (key === 'Keywords') base.keywords = val;
      else if (key === 'OnlyShowIn') {
        base.onlyShowIn = val.split(';').map((s) => s.trim()).filter(Boolean);
      } else if (key === 'NotShowIn') {
        base.notShowIn = val.split(';').map((s) => s.trim()).filter(Boolean);
      } else if (key === 'X-GNOME-Autostart-enabled') {
        base.scope = 'autostart';
      } else if (key === 'X-GNOME-Autostart-Delay') {
        const n = Number(val);
        if (Number.isFinite(n)) base.autostartDelaySec = n;
        base.scope = 'autostart';
      }
    } else if (section.startsWith('Desktop Action ')) {
      const actId = section.slice('Desktop Action '.length).trim();
      const act = actionMap.get(actId) ?? { id: actId, name: '', exec: '', icon: '' };
      if (key === 'Name') act.name = val;
      else if (key === 'Exec') act.exec = val;
      else if (key === 'Icon') act.icon = val;
      actionMap.set(actId, act);
    }
  }

  base.actions = Array.from(actionMap.values());
  if (!base.fileId) base.fileId = base.name.toLowerCase().replace(/[^a-z0-9-]+/g, '-') || 'app';
  return base;
}
