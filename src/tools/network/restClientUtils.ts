export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

export type AuthType = 'none' | 'bearer' | 'basic' | 'apikey';

export type BodyMode = 'none' | 'json' | 'text' | 'form-urlencoded';

export type CodeTargetLang = 'curl' | 'fetch' | 'axios' | 'python' | 'go' | 'rust';

export interface KeyValueRow {
  id: string;
  enabled: boolean;
  key: string;
  value: string;
}

export interface AuthConfig {
  type: AuthType;
  bearerToken: string;
  basicUsername: string;
  basicPassword: string;
  apiKeyName: string;
  apiKeyValue: string;
  apiKeyIn: 'header' | 'query';
}

export interface RestRequestState {
  method: HttpMethod;
  url: string;
  queryParams: KeyValueRow[];
  headers: KeyValueRow[];
  auth: AuthConfig;
  bodyMode: BodyMode;
  bodyText: string;
  formParams: KeyValueRow[];
  timeoutMs: number;
  followRedirects: boolean;
  insecureTls: boolean;
}

export interface RestResponseHeader {
  key: string;
  value: string;
}

export interface RestResponseResult {
  status: number;
  statusText: string;
  version: string;
  finalUrl: string;
  elapsedMs: number;
  sizeBytes: number;
  headers: RestResponseHeader[];
  body: string;
  isBinary: boolean;
  transport: 'tauri' | 'fetch' | 'mock';
}

export interface RestHistoryItem {
  id: string;
  timestamp: number;
  method: HttpMethod;
  url: string;
  status?: number;
  elapsedMs?: number;
  request: RestRequestState;
}

let kvSeq = 1;
export function createKvRow(key = '', value = '', enabled = true): KeyValueRow {
  return {
    id: `kv-${Date.now()}-${kvSeq++}`,
    enabled,
    key,
    value,
  };
}

export function createEmptyRequestState(
  overrides: Partial<RestRequestState> = {}
): RestRequestState {
  return {
    method: 'GET',
    url: 'mock://echo/api/v1/users',
    queryParams: [createKvRow('page', '1', true), createKvRow('limit', '10', true)],
    headers: [createKvRow('Accept', 'application/json', true)],
    auth: {
      type: 'none',
      bearerToken: '',
      basicUsername: '',
      basicPassword: '',
      apiKeyName: 'X-API-Key',
      apiKeyValue: '',
      apiKeyIn: 'header',
    },
    bodyMode: 'none',
    bodyText: '{\n  "name": "DevCrate",\n  "active": true\n}',
    formParams: [createKvRow('username', 'alice', true)],
    timeoutMs: 15000,
    followRedirects: true,
    insecureTls: false,
    ...overrides,
  };
}

// ==================== URL & Query Params Helpers ====================
export function parseQueryFromUrl(rawUrl: string): {
  baseUrl: string;
  params: KeyValueRow[];
} {
  const hashIdx = rawUrl.indexOf('#');
  const withoutHash = hashIdx >= 0 ? rawUrl.slice(0, hashIdx) : rawUrl;
  const qIdx = withoutHash.indexOf('?');
  if (qIdx < 0) {
    return { baseUrl: withoutHash, params: [] };
  }
  const baseUrl = withoutHash.slice(0, qIdx);
  const queryStr = withoutHash.slice(qIdx + 1);
  if (!queryStr) {
    return { baseUrl, params: [] };
  }
  const sp = new URLSearchParams(queryStr);
  const params: KeyValueRow[] = [];
  sp.forEach((value, key) => {
    params.push(createKvRow(key, value, true));
  });
  return { baseUrl, params };
}

export function buildFinalUrl(
  rawUrl: string,
  queryParams: KeyValueRow[],
  auth?: AuthConfig
): string {
  const cleanRaw = rawUrl.trim();
  if (!cleanRaw) return '';
  const qIdx = cleanRaw.indexOf('?');
  const base = qIdx >= 0 ? cleanRaw.slice(0, qIdx) : cleanRaw;

  const pairs: Array<[string, string]> = [];
  for (const row of queryParams) {
    if (row.enabled && row.key.trim()) {
      pairs.push([row.key.trim(), row.value]);
    }
  }
  if (
    auth &&
    auth.type === 'apikey' &&
    auth.apiKeyIn === 'query' &&
    auth.apiKeyName.trim() &&
    auth.apiKeyValue
  ) {
    pairs.push([auth.apiKeyName.trim(), auth.apiKeyValue]);
  }

  if (pairs.length === 0) return base;
  const search = new URLSearchParams();
  for (const [k, v] of pairs) {
    search.append(k, v);
  }
  return `${base}?${search.toString()}`;
}

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

export function compileEffectiveRequest(state: RestRequestState): {
  method: HttpMethod;
  url: string;
  headers: Array<{ key: string; value: string }>;
  body: string | null;
} {
  let url = buildFinalUrl(state.url, state.queryParams, state.auth);
  if (url && !/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(url)) {
    url = `http://${url}`;
  }

  const headersMap = new Map<string, { key: string; value: string }>();
  for (const row of state.headers) {
    const k = row.key.trim();
    if (!row.enabled || !k) continue;
    headersMap.set(k.toLowerCase(), { key: k, value: row.value });
  }

  // Apply Auth headers if not overridden manually
  if (state.auth.type === 'bearer' && state.auth.bearerToken.trim()) {
    if (!headersMap.has('authorization')) {
      headersMap.set('authorization', {
        key: 'Authorization',
        value: `Bearer ${state.auth.bearerToken.trim()}`,
      });
    }
  } else if (state.auth.type === 'basic' && (state.auth.basicUsername || state.auth.basicPassword)) {
    if (!headersMap.has('authorization')) {
      const encoded = utf8ToBase64(`${state.auth.basicUsername}:${state.auth.basicPassword}`);
      headersMap.set('authorization', {
        key: 'Authorization',
        value: `Basic ${encoded}`,
      });
    }
  } else if (
    state.auth.type === 'apikey' &&
    state.auth.apiKeyIn === 'header' &&
    state.auth.apiKeyName.trim()
  ) {
    const k = state.auth.apiKeyName.trim();
    if (!headersMap.has(k.toLowerCase())) {
      headersMap.set(k.toLowerCase(), { key: k, value: state.auth.apiKeyValue });
    }
  }

  let body: string | null = null;
  if (state.method !== 'GET' && state.method !== 'HEAD') {
    if (state.bodyMode === 'json') {
      body = state.bodyText;
      if (!headersMap.has('content-type')) {
        headersMap.set('content-type', { key: 'Content-Type', value: 'application/json' });
      }
    } else if (state.bodyMode === 'text') {
      body = state.bodyText;
      if (!headersMap.has('content-type')) {
        headersMap.set('content-type', { key: 'Content-Type', value: 'text/plain; charset=utf-8' });
      }
    } else if (state.bodyMode === 'form-urlencoded') {
      const form = new URLSearchParams();
      for (const row of state.formParams) {
        if (row.enabled && row.key.trim()) {
          form.append(row.key.trim(), row.value);
        }
      }
      body = form.toString();
      if (!headersMap.has('content-type')) {
        headersMap.set('content-type', {
          key: 'Content-Type',
          value: 'application/x-www-form-urlencoded',
        });
      }
    }
  }

  return {
    method: state.method,
    url,
    headers: Array.from(headersMap.values()),
    body,
  };
}

// ==================== cURL Shell Tokenizer & Parser ====================
function tokenizeShellCommand(raw: string): string[] {
  // Collapse backslash-newline line continuations
  const normalized = raw.replace(/\\\r?\n/g, ' ');
  const tokens: string[] = [];
  let cur = '';
  let inToken = false;
  let i = 0;

  while (i < normalized.length) {
    const ch = normalized[i];

    if (/\s/.test(ch)) {
      if (inToken) {
        tokens.push(cur);
        cur = '';
        inToken = false;
      }
      i++;
      continue;
    }

    inToken = true;

    // ANSI-C quoting $'...'
    if (ch === '$' && normalized[i + 1] === "'") {
      i += 2;
      while (i < normalized.length && normalized[i] !== "'") {
        if (normalized[i] === '\\' && i + 1 < normalized.length) {
          const esc = normalized[i + 1];
          i += 2;
          if (esc === 'n') cur += '\n';
          else if (esc === 'r') cur += '\r';
          else if (esc === 't') cur += '\t';
          else cur += esc;
        } else {
          cur += normalized[i++];
        }
      }
      i++; // skip closing '
      continue;
    }

    if (ch === "'") {
      i++;
      while (i < normalized.length && normalized[i] !== "'") {
        cur += normalized[i++];
      }
      i++;
      continue;
    }

    if (ch === '"') {
      i++;
      while (i < normalized.length && normalized[i] !== '"') {
        if (normalized[i] === '\\' && i + 1 < normalized.length) {
          const next = normalized[i + 1];
          if (next === '"' || next === '\\' || next === '$') {
            cur += next;
            i += 2;
          } else {
            cur += normalized[i++];
          }
        } else {
          cur += normalized[i++];
        }
      }
      i++;
      continue;
    }

    if (ch === '\\' && i + 1 < normalized.length) {
      cur += normalized[i + 1];
      i += 2;
      continue;
    }

    cur += ch;
    i++;
  }

  if (inToken) tokens.push(cur);
  return tokens;
}

const VALID_METHODS = new Set<HttpMethod>([
  'GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS',
]);

export function parseCurlCommand(raw: string): RestRequestState {
  const tokens = tokenizeShellCommand(raw.trim());
  if (tokens.length === 0) {
    throw new Error('Empty cURL command');
  }

  let startIdx = 0;
  if (tokens[0].toLowerCase() === 'curl') startIdx = 1;

  const state = createEmptyRequestState({
    method: 'GET',
    url: '',
    queryParams: [],
    headers: [],
    bodyMode: 'none',
    bodyText: '',
    formParams: [],
  });

  let explicitMethod = false;
  const dataChunks: string[] = [];
  let urlToken = '';

  const readArg = (idx: number, flag: string): { val: string; nextIdx: number } => {
    const eq = flag.indexOf('=');
    if (eq >= 0) return { val: flag.slice(eq + 1), nextIdx: idx };
    if (idx + 1 >= tokens.length) throw new Error(`Missing value after ${flag}`);
    return { val: tokens[idx + 1], nextIdx: idx + 1 };
  };

  for (let i = startIdx; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok === '--') {
      if (i + 1 < tokens.length && !urlToken) urlToken = tokens[i + 1];
      break;
    }

    if (tok === '-X' || tok === '--request' || tok.startsWith('--request=')) {
      const { val, nextIdx } = readArg(i, tok);
      i = nextIdx;
      const upper = val.toUpperCase() as HttpMethod;
      if (VALID_METHODS.has(upper)) {
        state.method = upper;
        explicitMethod = true;
      }
      continue;
    }

    if (tok === '-H' || tok === '--header' || tok.startsWith('--header=')) {
      const { val, nextIdx } = readArg(i, tok);
      i = nextIdx;
      const colon = val.indexOf(':');
      if (colon > 0) {
        const key = val.slice(0, colon).trim();
        const value = val.slice(colon + 1).trim();
        if (key.toLowerCase() === 'authorization' && /^Bearer\s+/i.test(value)) {
          state.auth.type = 'bearer';
          state.auth.bearerToken = value.replace(/^Bearer\s+/i, '').trim();
        } else {
          state.headers.push(createKvRow(key, value, true));
        }
      }
      continue;
    }

    if (
      tok === '-d' ||
      tok === '--data' ||
      tok === '--data-raw' ||
      tok === '--data-binary' ||
      tok === '--data-ascii' ||
      tok === '--data-urlencode' ||
      tok.startsWith('--data=') ||
      tok.startsWith('--data-raw=')
    ) {
      const { val, nextIdx } = readArg(i, tok);
      i = nextIdx;
      dataChunks.push(val);
      continue;
    }

    if (tok === '-u' || tok === '--user' || tok.startsWith('--user=')) {
      const { val, nextIdx } = readArg(i, tok);
      i = nextIdx;
      const sep = val.indexOf(':');
      state.auth.type = 'basic';
      if (sep >= 0) {
        state.auth.basicUsername = val.slice(0, sep);
        state.auth.basicPassword = val.slice(sep + 1);
      } else {
        state.auth.basicUsername = val;
      }
      continue;
    }

    if (tok === '-A' || tok === '--user-agent') {
      const { val, nextIdx } = readArg(i, tok);
      i = nextIdx;
      state.headers.push(createKvRow('User-Agent', val, true));
      continue;
    }

    if (tok === '-b' || tok === '--cookie') {
      const { val, nextIdx } = readArg(i, tok);
      i = nextIdx;
      state.headers.push(createKvRow('Cookie', val, true));
      continue;
    }

    if (tok === '-e' || tok === '--referer') {
      const { val, nextIdx } = readArg(i, tok);
      i = nextIdx;
      state.headers.push(createKvRow('Referer', val, true));
      continue;
    }

    if (tok === '-k' || tok === '--insecure') {
      state.insecureTls = true;
      continue;
    }

    if (tok === '-L' || tok === '--location') {
      state.followRedirects = true;
      continue;
    }

    if (tok === '-G' || tok === '--get') {
      state.method = 'GET';
      explicitMethod = true;
      continue;
    }

    if (tok === '-I' || tok === '--head') {
      state.method = 'HEAD';
      explicitMethod = true;
      continue;
    }

    if (tok === '--url' || tok.startsWith('--url=')) {
      const { val, nextIdx } = readArg(i, tok);
      i = nextIdx;
      urlToken = val;
      continue;
    }

    if (tok.startsWith('-')) {
      // Skip other flags; consume next token only if known flag with value
      if (
        tok === '--connect-timeout' ||
        tok === '-m' ||
        tok === '--max-time' ||
        tok === '-o' ||
        tok === '--output'
      ) {
        i++;
      }
      continue;
    }

    if (!urlToken) {
      urlToken = tok;
    }
  }

  if (!urlToken) {
    throw new Error('No URL found in cURL command');
  }

  const { baseUrl, params } = parseQueryFromUrl(urlToken);
  state.url = baseUrl;
  state.queryParams = params;

  if (dataChunks.length > 0) {
    if (!explicitMethod) state.method = 'POST';
    const joined = dataChunks.join('&');
    const ctHeader = state.headers.find((h) => h.key.toLowerCase() === 'content-type')?.value.toLowerCase() || '';
    const looksJson =
      ctHeader.includes('json') ||
      ((joined.trim().startsWith('{') || joined.trim().startsWith('[')) &&
        (() => {
          try {
            JSON.parse(joined);
            return true;
          } catch {
            return false;
          }
        })());

    if (looksJson) {
      state.bodyMode = 'json';
      try {
        state.bodyText = JSON.stringify(JSON.parse(joined), null, 2);
      } catch {
        state.bodyText = joined;
      }
    } else if (ctHeader.includes('x-www-form-urlencoded') || dataChunks.length > 1 || /^[^=&\s]+=[^&]*(&[^=&\s]+=[^&]*)*$/.test(joined)) {
      state.bodyMode = 'form-urlencoded';
      const sp = new URLSearchParams(joined);
      sp.forEach((v, k) => state.formParams.push(createKvRow(k, v, true)));
    } else {
      state.bodyMode = 'text';
      state.bodyText = joined;
    }
  }

  return state;
}

// ==================== Multi-Language Code Generation ====================
function shellSingleQuote(str: string): string {
  return `'${str.replace(/'/g, `'\\''`)}'`;
}

export function generateRequestCode(
  state: RestRequestState,
  lang: CodeTargetLang
): string {
  const compiled = compileEffectiveRequest(state);
  if (!compiled.url) return '// Enter a request URL first';

  if (lang === 'curl') {
    const parts: string[] = [`curl -X ${compiled.method} ${shellSingleQuote(compiled.url)}`];
    for (const h of compiled.headers) {
      parts.push(`  -H ${shellSingleQuote(`${h.key}: ${h.value}`)}`);
    }
    if (compiled.body !== null && compiled.body.length > 0) {
      parts.push(`  -d ${shellSingleQuote(compiled.body)}`);
    }
    if (state.insecureTls) {
      parts.push('  -k');
    }
    return parts.join(' \\\n');
  }

  if (lang === 'fetch') {
    const headersObj: Record<string, string> = {};
    compiled.headers.forEach((h) => {
      headersObj[h.key] = h.value;
    });
    const opts: string[] = [`  method: ${JSON.stringify(compiled.method)},`];
    if (compiled.headers.length > 0) {
      opts.push(
        `  headers: ${JSON.stringify(headersObj, null, 2).replace(/\n/g, '\n  ')},`
      );
    }
    if (compiled.body !== null && compiled.body.length > 0) {
      opts.push(`  body: ${JSON.stringify(compiled.body)},`);
    }
    return [
      `const response = await fetch(${JSON.stringify(compiled.url)}, {`,
      ...opts,
      '});',
      'const data = await response.json();',
      'console.log(response.status, data);',
    ].join('\n');
  }

  if (lang === 'axios') {
    const headersObj: Record<string, string> = {};
    compiled.headers.forEach((h) => {
      headersObj[h.key] = h.value;
    });
    const cfg: Record<string, unknown> = {
      method: compiled.method,
      url: compiled.url,
    };
    if (compiled.headers.length > 0) cfg.headers = headersObj;
    if (compiled.body !== null && compiled.body.length > 0) {
      if (state.bodyMode === 'json') {
        try {
          cfg.data = JSON.parse(compiled.body);
        } catch {
          cfg.data = compiled.body;
        }
      } else {
        cfg.data = compiled.body;
      }
    }
    return [
      `import axios from 'axios';`,
      '',
      `const { status, data } = await axios(${JSON.stringify(cfg, null, 2)});`,
      'console.log(status, data);',
    ].join('\n');
  }

  if (lang === 'python') {
    const lines = ['import requests', ''];
    lines.push(`url = ${JSON.stringify(compiled.url)}`);
    if (compiled.headers.length > 0) {
      const headersObj: Record<string, string> = {};
      compiled.headers.forEach((h) => {
        headersObj[h.key] = h.value;
      });
      lines.push(`headers = ${JSON.stringify(headersObj, null, 2)}`);
    }
    const args: string[] = [JSON.stringify(compiled.method), 'url'];
    if (compiled.headers.length > 0) args.push('headers=headers');
    if (compiled.body !== null && compiled.body.length > 0) {
      lines.push(`payload = ${JSON.stringify(compiled.body)}`);
      args.push('data=payload');
    }
    args.push(`timeout=${Math.max(1, Math.round(state.timeoutMs / 1000))}`);
    if (!state.followRedirects) args.push('allow_redirects=False');
    if (state.insecureTls) args.push('verify=False');
    lines.push(`response = requests.request(${args.join(', ')})`);
    lines.push('print(response.status_code, response.text)');
    return lines.join('\n');
  }

  if (lang === 'go') {
    const hasBody = compiled.body !== null && compiled.body.length > 0;
    const imports = hasBody ? ['"fmt"', '"io"', '"net/http"', '"strings"'] : ['"fmt"', '"io"', '"net/http"'];
    const lines = [
      'package main',
      '',
      'import (',
      ...imports.map((im) => `\t${im}`),
      ')',
      '',
      'func main() {',
      ...(hasBody
        ? [
            `\tbody := strings.NewReader(${JSON.stringify(compiled.body)})`,
            `\treq, err := http.NewRequest(${JSON.stringify(compiled.method)}, ${JSON.stringify(compiled.url)}, body)`,
          ]
        : [
            `\treq, err := http.NewRequest(${JSON.stringify(compiled.method)}, ${JSON.stringify(compiled.url)}, nil)`,
          ]),
      '\tif err != nil {',
      '\t\tpanic(err)',
      '\t}',
      ...compiled.headers.map(
        (h) => `\treq.Header.Set(${JSON.stringify(h.key)}, ${JSON.stringify(h.value)})`
      ),
      '\tresp, err := http.DefaultClient.Do(req)',
      '\tif err != nil {',
      '\t\tpanic(err)',
      '\t}',
      '\tdefer resp.Body.Close()',
      '\traw, _ := io.ReadAll(resp.Body)',
      '\tfmt.Println(resp.StatusCode, string(raw))',
      '}',
    ];
    return lines.join('\n');
  }

  // rust
  const lines = [
    'let client = reqwest::Client::new();',
    `let res = client`,
    `    .request(reqwest::Method::from_bytes(b${JSON.stringify(compiled.method)})?, ${JSON.stringify(compiled.url)})`,
    ...compiled.headers.map(
      (h) => `    .header(${JSON.stringify(h.key)}, ${JSON.stringify(h.value)})`
    ),
    ...(compiled.body !== null && compiled.body.length > 0
      ? [`    .body(${JSON.stringify(compiled.body)})`]
      : []),
    '    .send()',
    '    .await?;',
    'println!("{} {}", res.status(), res.text().await?);',
  ];
  return lines.join('\n');
}

// ==================== Transport Execution ====================
export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export async function executeRestRequest(state: RestRequestState): Promise<RestResponseResult> {
  const compiled = compileEffectiveRequest(state);
  if (!compiled.url) {
    throw new Error('Request URL cannot be empty');
  }

  // Built-in offline Mock Echo URL for instant verification without external network
  if (compiled.url.startsWith('mock://')) {
    const start = performance.now();
    await new Promise((r) => setTimeout(r, 45));
    let parsedBody: unknown = compiled.body;
    if (compiled.body && state.bodyMode === 'json') {
      try {
        parsedBody = JSON.parse(compiled.body);
      } catch {
        // keep string
      }
    }
    const echoPayload = {
      ok: true,
      mock: true,
      note: 'Offline DevCrate Mock Echo Response',
      request: {
        method: compiled.method,
        url: compiled.url,
        headers: Object.fromEntries(compiled.headers.map((h) => [h.key, h.value])),
        body: parsedBody,
      },
      timestamp: new Date().toISOString(),
    };
    const bodyStr = JSON.stringify(echoPayload, null, 2);
    const sizeBytes = new TextEncoder().encode(bodyStr).length;
    return {
      status: 200,
      statusText: 'OK',
      version: 'HTTP/1.1 (Mock)',
      finalUrl: compiled.url,
      elapsedMs: Math.max(1, Math.round(performance.now() - start)),
      sizeBytes,
      headers: [
        { key: 'content-type', value: 'application/json; charset=utf-8' },
        { key: 'x-powered-by', value: 'DevCrate Offline Echo' },
      ],
      body: bodyStr,
      isBinary: false,
      transport: 'mock',
    };
  }

  if (isTauriRuntime()) {
    const { invoke } = await import('@tauri-apps/api/core');
    const resp = await invoke<{
      status: number;
      status_text: string;
      version: string;
      final_url: string;
      elapsed_ms: number;
      size_bytes: number;
      headers: Array<{ key: string; value: string }>;
      body: string;
      is_binary: boolean;
    }>('send_http_request', {
      payload: {
        method: compiled.method,
        url: compiled.url,
        headers: compiled.headers,
        body: compiled.body,
        timeout_ms: state.timeoutMs,
        follow_redirects: state.followRedirects,
        insecure_tls: state.insecureTls,
      },
    });
    return {
      status: resp.status,
      statusText: resp.status_text,
      version: resp.version,
      finalUrl: resp.final_url,
      elapsedMs: resp.elapsed_ms,
      sizeBytes: resp.size_bytes,
      headers: resp.headers,
      body: resp.body,
      isBinary: resp.is_binary,
      transport: 'tauri',
    };
  }

  // Fallback browser fetch (when running outside Tauri webview)
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), state.timeoutMs);
  const start = performance.now();
  try {
    const fetchHeaders: Record<string, string> = {};
    for (const h of compiled.headers) {
      fetchHeaders[h.key] = h.value;
    }
    const res = await fetch(compiled.url, {
      method: compiled.method,
      headers: fetchHeaders,
      body: compiled.body ?? undefined,
      redirect: state.followRedirects ? 'follow' : 'manual',
      signal: controller.signal,
    });
    const buf = await res.arrayBuffer();
    const elapsedMs = Math.max(1, Math.round(performance.now() - start));
    const text = new TextDecoder().decode(buf);
    const respHeaders: RestResponseHeader[] = [];
    res.headers.forEach((v, k) => respHeaders.push({ key: k, value: v }));
    return {
      status: res.status,
      statusText: res.statusText,
      version: 'HTTP/Fetch',
      finalUrl: res.url || compiled.url,
      elapsedMs,
      sizeBytes: buf.byteLength,
      headers: respHeaders,
      body: text,
      isBinary: false,
      transport: 'fetch',
    };
  } finally {
    clearTimeout(timer);
  }
}

export function formatResponseBody(raw: string): { formatted: string; isJson: boolean } {
  const trimmed = raw.trim();
  if (!trimmed) return { formatted: '', isJson: false };
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      return { formatted: JSON.stringify(parsed, null, 2), isJson: true };
    } catch {
      return { formatted: raw, isJson: false };
    }
  }
  return { formatted: raw, isJson: false };
}

export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
