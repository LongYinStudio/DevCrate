export interface LocalNetworkInterface {
  name: string;
  local_ip: string;
  cidr: string;
  prefix_len: number;
  gateway: string | null;
  mac: string | null;
}

export interface OpenServicePort {
  port: number;
  service: string;
  latency_ms: number;
  banner: string | null;
}

export interface DiscoveredHost {
  ip: string;
  hostname: string | null;
  mac: string | null;
  vendor: string | null;
  latency_ms: number;
  is_self: boolean;
  is_gateway: boolean;
  open_ports: OpenServicePort[];
}

export interface LanScanProgress {
  scanned: number;
  total: number;
  alive_count: number;
  current_ip: string;
}

export interface LanScanSummary {
  hosts: DiscoveredHost[];
  scanned_count: number;
  elapsed_ms: number;
  cancelled: boolean;
}

export type DeviceKind = 'gateway' | 'self' | 'nas' | 'server' | 'web' | 'desktop' | 'iot' | 'other';

export interface LanPortProfile {
  id: string;
  ports: number[];
}

export const LAN_PORT_PROFILES: LanPortProfile[] = [
  {
    id: 'smart',
    ports: [22, 80, 443, 445, 548, 3000, 3389, 5000, 5173, 5432, 6379, 8000, 8080, 9000],
  },
  {
    id: 'infra',
    ports: [22, 53, 80, 443, 445, 548, 631, 1883, 2049, 3389, 5000, 5900, 8006, 8123],
  },
  {
    id: 'dev',
    ports: [22, 3000, 3306, 4173, 5173, 5432, 6379, 8000, 8080, 8443, 9000, 9090, 11434, 27017],
  },
  {
    id: 'fast',
    ports: [22, 80, 443, 445],
  },
];

export function ipv4ToInt(ip: string): number | null {
  const parts = ip.trim().split('.');
  if (parts.length !== 4) return null;
  let num = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const val = Number(part);
    if (val < 0 || val > 255) return null;
    num = (num << 8) | val;
  }
  return num >>> 0;
}

export function intToIpv4(num: number): string {
  return [
    (num >>> 24) & 0xff,
    (num >>> 16) & 0xff,
    (num >>> 8) & 0xff,
    num & 0xff,
  ].join('.');
}

export interface ParsedTargetRange {
  ok: boolean;
  ips: string[];
  errorCode?: 'empty' | 'invalid' | 'tooLarge';
  count: number;
}

export function parseTargetRange(input: string, maxHosts = 1024): ParsedTargetRange {
  const raw = input.trim();
  if (!raw) {
    return { ok: false, ips: [], errorCode: 'empty', count: 0 };
  }

  // 1. CIDR: a.b.c.d/prefix
  if (raw.includes('/')) {
    const [ipStr, prefixStr] = raw.split('/');
    const ipInt = ipv4ToInt(ipStr ?? '');
    if (ipInt === null || !/^\d{1,2}$/.test((prefixStr ?? '').trim())) {
      return { ok: false, ips: [], errorCode: 'invalid', count: 0 };
    }
    const prefix = Number(prefixStr.trim());
    if (prefix < 0 || prefix > 32) {
      return { ok: false, ips: [], errorCode: 'invalid', count: 0 };
    }

    const hostBits = 32 - prefix;
    if (hostBits > 12) {
      return { ok: false, ips: [], errorCode: 'tooLarge', count: Math.pow(2, hostBits) };
    }

    const total = Math.pow(2, hostBits);
    const mask = prefix === 0 ? 0 : (~0 << hostBits) >>> 0;
    const network = (ipInt & mask) >>> 0;

    let start = network;
    let end = (network + total - 1) >>> 0;
    if (prefix <= 30) {
      start = (network + 1) >>> 0;
      end = (network + total - 2) >>> 0;
    }

    const count = end >= start ? end - start + 1 : 0;
    if (count > maxHosts) {
      return { ok: false, ips: [], errorCode: 'tooLarge', count };
    }

    const ips: string[] = [];
    for (let cur = start; cur <= end; cur++) {
      ips.push(intToIpv4(cur >>> 0));
    }
    return { ok: true, ips, count: ips.length };
  }

  // 2. Range: a.b.c.1-a.b.c.50 OR a.b.c.1-50
  if (raw.includes('-') && !raw.includes(',')) {
    const [leftRaw, rightRaw] = raw.split('-');
    const startInt = ipv4ToInt(leftRaw ?? '');
    if (startInt === null || !rightRaw) {
      return { ok: false, ips: [], errorCode: 'invalid', count: 0 };
    }

    let endInt: number | null = null;
    const trimmedRight = rightRaw.trim();
    if (/^\d{1,3}$/.test(trimmedRight)) {
      const lastOctet = Number(trimmedRight);
      if (lastOctet >= 0 && lastOctet <= 255) {
        endInt = ((startInt & 0xffffff00) | lastOctet) >>> 0;
      }
    } else {
      endInt = ipv4ToInt(trimmedRight);
    }

    if (endInt === null || endInt < startInt) {
      return { ok: false, ips: [], errorCode: 'invalid', count: 0 };
    }
    const count = endInt - startInt + 1;
    if (count > maxHosts) {
      return { ok: false, ips: [], errorCode: 'tooLarge', count };
    }
    const ips: string[] = [];
    for (let cur = startInt; cur <= endInt; cur++) {
      ips.push(intToIpv4(cur >>> 0));
    }
    return { ok: true, ips, count: ips.length };
  }

  // 3. Comma/space-separated IPv4 list or single IP
  const tokens = raw.split(/[\s,;]+/).filter(Boolean);
  const uniqueIps: string[] = [];
  const seen = new Set<string>();
  for (const tok of tokens) {
    const parsed = ipv4ToInt(tok);
    if (parsed === null) {
      return { ok: false, ips: [], errorCode: 'invalid', count: 0 };
    }
    const canonical = intToIpv4(parsed);
    if (!seen.has(canonical)) {
      seen.add(canonical);
      uniqueIps.push(canonical);
    }
  }
  if (uniqueIps.length > maxHosts) {
    return { ok: false, ips: [], errorCode: 'tooLarge', count: uniqueIps.length };
  }
  return { ok: uniqueIps.length > 0, ips: uniqueIps, count: uniqueIps.length };
}

export function parseCustomPorts(input: string): number[] {
  const tokens = input.split(/[\s,;]+/).filter(Boolean);
  const set = new Set<number>();
  for (const tok of tokens) {
    if (/^\d+$/.test(tok)) {
      const p = Number(tok);
      if (p >= 1 && p <= 65535) set.add(p);
    } else if (/^\d+-\d+$/.test(tok)) {
      const [aStr, bStr] = tok.split('-');
      const a = Number(aStr);
      const b = Number(bStr);
      if (a >= 1 && b <= 65535 && a <= b && b - a <= 256) {
        for (let p = a; p <= b; p++) set.add(p);
      }
    }
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function classifyDevice(host: DiscoveredHost): DeviceKind {
  if (host.is_gateway) return 'gateway';
  if (host.is_self) return 'self';

  const portSet = new Set(host.open_ports.map((p) => p.port));
  const vendorLower = (host.vendor ?? '').toLowerCase();
  const hostLower = (host.hostname ?? '').toLowerCase();
  const banners = host.open_ports
    .map((p) => (p.banner ?? '').toLowerCase())
    .join(' ');

  if (
    vendorLower.includes('synology') ||
    vendorLower.includes('qnap') ||
    portSet.has(5000) ||
    portSet.has(5001) ||
    portSet.has(2049) ||
    (portSet.has(445) && portSet.has(548))
  ) {
    return 'nas';
  }
  if (
    vendorLower.includes('espressif') ||
    portSet.has(1883) ||
    portSet.has(8123) ||
    banners.includes('home assistant')
  ) {
    return 'iot';
  }
  if (
    portSet.has(22) ||
    portSet.has(3306) ||
    portSet.has(5432) ||
    portSet.has(6379) ||
    portSet.has(8006) ||
    portSet.has(2375) ||
    portSet.has(27017) ||
    vendorLower.includes('raspberry') ||
    hostLower.includes('srv') ||
    hostLower.includes('node')
  ) {
    return 'server';
  }
  if (portSet.has(3389) || portSet.has(5900) || vendorLower.includes('apple')) {
    return 'desktop';
  }
  if (portSet.has(80) || portSet.has(443) || portSet.has(8080) || portSet.has(3000) || portSet.has(5173)) {
    return 'web';
  }
  return 'other';
}

export function isWebPort(port: number): boolean {
  return [80, 443, 3000, 4173, 5000, 5001, 5173, 8000, 8006, 8008, 8080, 8123, 8443, 8888, 9000, 9090].includes(port);
}

export function buildServiceUrl(ip: string, port: number): string {
  const https = [443, 5001, 8006, 8443].includes(port);
  const proto = https ? 'https' : 'http';
  const omitPort = (proto === 'http' && port === 80) || (proto === 'https' && port === 443);
  return omitPort ? `${proto}://${ip}` : `${proto}://${ip}:${port}`;
}

export function exportLanReport(
  hosts: DiscoveredHost[],
  format: 'markdown' | 'csv' | 'json',
): string {
  if (format === 'json') {
    return JSON.stringify(hosts, null, 2);
  }
  if (format === 'csv') {
    const esc = (v: string | number) => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const rows = [['IP', 'Hostname', 'MAC', 'Vendor', 'Latency(ms)', 'Open Ports', 'Banners']];
    for (const h of hosts) {
      rows.push([
        h.ip,
        h.hostname ?? '',
        h.mac ?? '',
        h.vendor ?? '',
        String(h.latency_ms),
        h.open_ports.map((p) => `${p.port}/${p.service}`).join(' '),
        h.open_ports
          .map((p) => (p.banner ? `${p.port}:${p.banner}` : ''))
          .filter(Boolean)
          .join(' | '),
      ]);
    }
    return rows.map((r) => r.map(esc).join(',')).join('\n');
  }

  const lines = [
    '| IP | Hostname | MAC | Vendor | Latency | Open Services |',
    '| --- | --- | --- | --- | --- | --- |',
  ];
  for (const h of hosts) {
    const services = h.open_ports.map((p) => `\`${p.port}/${p.service}\``).join(', ') || '—';
    lines.push(
      `| ${h.ip} | ${h.hostname ?? '—'} | ${h.mac ?? '—'} | ${h.vendor ?? '—'} | ${h.latency_ms} ms | ${services} |`,
    );
  }
  return lines.join('\n');
}

export function createMockInterfaces(): LocalNetworkInterface[] {
  return [
    {
      name: 'wlan0 (Demo)',
      local_ip: '192.168.1.42',
      cidr: '192.168.1.0/24',
      prefix_len: 24,
      gateway: '192.168.1.1',
      mac: null,
    },
  ];
}

export function createMockLanHosts(): DiscoveredHost[] {
  return [
    {
      ip: '192.168.1.1',
      hostname: 'gateway.local',
      mac: 'D8:0D:17:4A:91:C2',
      vendor: 'TP-Link',
      latency_ms: 2,
      is_self: false,
      is_gateway: true,
      open_ports: [
        { port: 53, service: 'DNS', latency_ms: 2, banner: null },
        { port: 80, service: 'HTTP', latency_ms: 3, banner: 'OpenWrt LuCI (uhttpd)' },
        { port: 443, service: 'HTTPS', latency_ms: 3, banner: null },
      ],
    },
    {
      ip: '192.168.1.18',
      hostname: 'nas-home.local',
      mac: '00:11:32:8F:21:09',
      vendor: 'Synology NAS',
      latency_ms: 4,
      is_self: false,
      is_gateway: false,
      open_ports: [
        { port: 22, service: 'SSH', latency_ms: 4, banner: 'SSH-2.0-OpenSSH_8.9' },
        { port: 445, service: 'SMB', latency_ms: 4, banner: null },
        { port: 5000, service: 'HTTP / Synology', latency_ms: 5, banner: 'Synology DSM (nginx)' },
      ],
    },
    {
      ip: '192.168.1.42',
      hostname: 'workstation.local',
      mac: '80:86:F2:19:4C:01',
      vendor: 'Intel',
      latency_ms: 1,
      is_self: true,
      is_gateway: false,
      open_ports: [
        { port: 22, service: 'SSH', latency_ms: 1, banner: 'SSH-2.0-OpenSSH_9.6' },
        { port: 5173, service: 'Vite Dev', latency_ms: 1, banner: 'DevCrate - Vite' },
        { port: 5432, service: 'PostgreSQL', latency_ms: 1, banner: null },
      ],
    },
    {
      ip: '192.168.1.88',
      hostname: 'raspi-lab.local',
      mac: 'B8:27:EB:31:7A:44',
      vendor: 'Raspberry Pi',
      latency_ms: 7,
      is_self: false,
      is_gateway: false,
      open_ports: [
        { port: 22, service: 'SSH', latency_ms: 7, banner: 'SSH-2.0-OpenSSH_9.2p1 Debian' },
        { port: 6379, service: 'Redis', latency_ms: 8, banner: null },
        { port: 8123, service: 'Home Assistant', latency_ms: 9, banner: 'Home Assistant' },
      ],
    },
    {
      ip: '192.168.1.105',
      hostname: 'esp32-sensor.local',
      mac: '24:0A:C4:9A:12:E0',
      vendor: 'Espressif (ESP)',
      latency_ms: 14,
      is_self: false,
      is_gateway: false,
      open_ports: [],
    },
  ];
}
