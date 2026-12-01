import { createKvRow, isTauriRuntime, type HttpMethod, type KeyValueRow } from './restClientUtils';

export type BenchmarkMode = 'requests' | 'duration';

export interface BenchmarkUiConfig {
  method: HttpMethod;
  url: string;
  mode: BenchmarkMode;
  concurrency: number;
  totalRequests: number;
  durationSecs: number;
  timeoutMs: number;
  keepAlive: boolean;
  followRedirects: boolean;
  insecureTls: boolean;
  headers: KeyValueRow[];
  body: string;
}

export interface BenchmarkProgress {
  completed: number;
  totalTarget: number | null;
  elapsedMs: number;
  currentQps: number;
  errorCount: number;
}

export interface BenchmarkStatusCount {
  status: number;
  count: number;
}

export interface BenchmarkErrorSample {
  message: string;
  count: number;
}

export interface LatencyBucket {
  fromMs: number;
  toMs: number;
  count: number;
}

export interface BenchmarkReport {
  cancelled: boolean;
  engine: 'tauri-rust' | 'browser-fetch' | 'mock';
  totalCompleted: number;
  success2xx: number;
  redirect3xx: number;
  clientErr4xx: number;
  serverErr5xx: number;
  networkErrors: number;
  totalElapsedMs: number;
  qps: number;
  totalBytes: number;
  bytesPerSec: number;
  minMs: number;
  avgMs: number;
  p50Ms: number;
  p90Ms: number;
  p95Ms: number;
  p99Ms: number;
  maxMs: number;
  statusCounts: BenchmarkStatusCount[];
  errorSamples: BenchmarkErrorSample[];
  histogram: LatencyBucket[];
}

export function createDefaultBenchmarkConfig(): BenchmarkUiConfig {
  return {
    method: 'GET',
    url: 'http://127.0.0.1:3000/api/health',
    mode: 'requests',
    concurrency: 16,
    totalRequests: 500,
    durationSecs: 10,
    timeoutMs: 10000,
    keepAlive: true,
    followRedirects: true,
    insecureTls: false,
    headers: [createKvRow('Accept', 'application/json', true)],
    body: '',
  };
}

export function percentileSorted(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  const frac = idx - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

export function buildLatencyHistogram(sorted: number[], buckets = 10): LatencyBucket[] {
  if (sorted.length === 0 || buckets <= 0) return [];
  const minV = sorted[0];
  const maxV = sorted[sorted.length - 1];
  const span = Math.max(maxV - minV, 0.01);
  const step = span / buckets;
  const counts = new Array<number>(buckets).fill(0);

  for (const v of sorted) {
    let idx = Math.floor((v - minV) / step);
    if (idx >= buckets) idx = buckets - 1;
    counts[idx]++;
  }

  return counts.map((count, i) => ({
    fromMs: minV + i * step,
    toMs: minV + (i + 1) * step,
    count,
  }));
}

export function formatMs(val: number): string {
  if (val < 1) return `${val.toFixed(2)} ms`;
  if (val < 100) return `${val.toFixed(1)} ms`;
  return `${Math.round(val)} ms`;
}

export function formatThroughputBytes(bytesPerSec: number): string {
  if (bytesPerSec < 1024) return `${bytesPerSec.toFixed(0)} B/s`;
  if (bytesPerSec < 1024 * 1024) return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
  return `${(bytesPerSec / (1024 * 1024)).toFixed(2)} MB/s`;
}

export function buildCliCommands(cfg: BenchmarkUiConfig): { hey: string; oha: string } {
  const url = cfg.url.trim() || 'http://127.0.0.1:3000/';
  const targetArg =
    cfg.mode === 'duration' ? `-z ${cfg.durationSecs}s` : `-n ${cfg.totalRequests}`;
  const headerFlags = cfg.headers
    .filter((h) => h.enabled && h.key.trim())
    .map((h) => `-H '${h.key.trim()}: ${h.value.replace(/'/g, "'\\''")}'`)
    .join(' ');
  const bodyFlag =
    cfg.method !== 'GET' && cfg.method !== 'HEAD' && cfg.body.trim()
      ? `-d '${cfg.body.trim().replace(/'/g, "'\\''")}'`
      : '';
  const insecureFlag = cfg.insecureTls ? '--insecure' : '';

  const heyParts = [
    'hey',
    targetArg,
    `-c ${cfg.concurrency}`,
    `-m ${cfg.method}`,
    `-t ${Math.max(1, Math.round(cfg.timeoutMs / 1000))}`,
    headerFlags,
    bodyFlag,
    `'${url.replace(/'/g, "'\\''")}'`,
  ].filter(Boolean);

  const ohaParts = [
    'oha',
    targetArg,
    `-c ${cfg.concurrency}`,
    `-m ${cfg.method}`,
    `-t ${Math.max(1, Math.round(cfg.timeoutMs / 1000))}s`,
    insecureFlag,
    headerFlags,
    bodyFlag,
    `'${url.replace(/'/g, "'\\''")}'`,
  ].filter(Boolean);

  return {
    hey: heyParts.join(' '),
    oha: ohaParts.join(' '),
  };
}

export function buildMarkdownSummary(cfg: BenchmarkUiConfig, r: BenchmarkReport): string {
  return [
    `### HTTP Benchmark Report (${cfg.method} ${cfg.url})`,
    `- **Engine**: ${r.engine}`,
    `- **Concurrency**: ${cfg.concurrency} | **Completed**: ${r.totalCompleted} | **Duration**: ${(r.totalElapsedMs / 1000).toFixed(2)}s`,
    `- **Throughput**: **${r.qps.toFixed(1)} req/s** (${formatThroughputBytes(r.bytesPerSec)})`,
    `- **Status**: 2xx=${r.success2xx}, 3xx=${r.redirect3xx}, 4xx=${r.clientErr4xx}, 5xx=${r.serverErr5xx}, NetErr=${r.networkErrors}`,
    `- **Latency**: Min=${formatMs(r.minMs)}, Avg=${formatMs(r.avgMs)}, P50=${formatMs(r.p50Ms)}, P90=${formatMs(r.p90Ms)}, P95=${formatMs(r.p95Ms)}, P99=${formatMs(r.p99Ms)}, Max=${formatMs(r.maxMs)}`,
  ].join('\n');
}

// ==================== Browser Fallback & Offline Mock Runner ====================
let browserCancelFlag = false;

export function cancelBrowserBenchmark() {
  browserCancelFlag = true;
}

export async function runBrowserOrMockBenchmark(
  cfg: BenchmarkUiConfig,
  onProgress: (p: BenchmarkProgress) => void
): Promise<BenchmarkReport> {
  browserCancelFlag = false;
  const isMock = cfg.url.trim().startsWith('mock://');
  const concurrency = Math.max(1, Math.min(cfg.concurrency, isMock ? 256 : 64));
  const isDuration = cfg.mode === 'duration';
  const targetTotal = isDuration ? Infinity : Math.max(1, Math.min(cfg.totalRequests, 10000));
  const deadline = performance.now() + cfg.durationSecs * 1000;

  let nextIdx = 0;
  let completed = 0;
  let bytesSum = 0;
  let errCount = 0;
  const latencies: number[] = [];
  const statusMap = new Map<number, number>();
  const errorMap = new Map<string, number>();

  const headerMap: Record<string, string> = {};
  for (const h of cfg.headers) {
    if (h.enabled && h.key.trim()) headerMap[h.key.trim()] = h.value;
  }

  const start = performance.now();
  let lastEmit = 0;

  const worker = async () => {
    while (!browserCancelFlag) {
      if (isDuration) {
        if (performance.now() >= deadline) break;
      } else {
        const myIdx = nextIdx++;
        if (myIdx >= targetTotal) break;
      }

      const t0 = performance.now();
      if (isMock) {
        // Simulate realistic server latency distribution (mostly 4-25ms + occasional P95 tail)
        const tailRoll = Math.random();
        const simMs = tailRoll > 0.94 ? 35 + Math.random() * 45 : 4 + Math.random() * 18;
        await new Promise((r) => setTimeout(r, simMs));
        const dt = performance.now() - t0;
        latencies.push(dt);
        bytesSum += 384;
        const simStatus = Math.random() > 0.98 ? 429 : 200;
        statusMap.set(simStatus, (statusMap.get(simStatus) || 0) + 1);
      } else {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
        try {
          const res = await fetch(cfg.url.trim(), {
            method: cfg.method,
            headers: headerMap,
            body: cfg.method !== 'GET' && cfg.method !== 'HEAD' && cfg.body ? cfg.body : undefined,
            redirect: cfg.followRedirects ? 'follow' : 'manual',
            signal: controller.signal,
          });
          const buf = await res.arrayBuffer();
          const dt = performance.now() - t0;
          latencies.push(dt);
          bytesSum += buf.byteLength;
          statusMap.set(res.status, (statusMap.get(res.status) || 0) + 1);
        } catch (err: unknown) {
          errCount++;
          const msg = err instanceof Error ? err.message : String(err);
          errorMap.set(msg, (errorMap.get(msg) || 0) + 1);
        } finally {
          clearTimeout(timer);
        }
      }

      completed++;
      const now = performance.now();
      if (now - lastEmit >= 180) {
        lastEmit = now;
        const elapsedMs = Math.max(1, Math.round(now - start));
        onProgress({
          completed,
          totalTarget: isDuration ? null : targetTotal,
          elapsedMs,
          currentQps: completed / (elapsedMs / 1000),
          errorCount: errCount,
        });
      }
    }
  };

  const workerNum = isDuration ? concurrency : Math.min(concurrency, targetTotal);
  await Promise.all(Array.from({ length: workerNum }, () => worker()));

  const totalElapsedMs = Math.max(1, performance.now() - start);
  latencies.sort((a, b) => a - b);

  const avgMs =
    latencies.length > 0 ? latencies.reduce((acc, x) => acc + x, 0) / latencies.length : 0;

  let success2xx = 0;
  let redirect3xx = 0;
  let clientErr4xx = 0;
  let serverErr5xx = 0;
  const statusCounts: BenchmarkStatusCount[] = [];
  Array.from(statusMap.entries())
    .sort((a, b) => a[0] - b[0])
    .forEach(([status, count]) => {
      if (status >= 200 && status < 300) success2xx += count;
      else if (status >= 300 && status < 400) redirect3xx += count;
      else if (status >= 400 && status < 500) clientErr4xx += count;
      else if (status >= 500) serverErr5xx += count;
      statusCounts.push({ status, count });
    });

  const errorSamples: BenchmarkErrorSample[] = Array.from(errorMap.entries())
    .map(([message, count]) => ({ message, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const secs = totalElapsedMs / 1000;
  return {
    cancelled: browserCancelFlag,
    engine: isMock ? 'mock' : 'browser-fetch',
    totalCompleted: completed,
    success2xx,
    redirect3xx,
    clientErr4xx,
    serverErr5xx,
    networkErrors: errCount,
    totalElapsedMs,
    qps: completed / secs,
    totalBytes: bytesSum,
    bytesPerSec: bytesSum / secs,
    minMs: latencies[0] ?? 0,
    avgMs,
    p50Ms: percentileSorted(latencies, 0.5),
    p90Ms: percentileSorted(latencies, 0.9),
    p95Ms: percentileSorted(latencies, 0.95),
    p99Ms: percentileSorted(latencies, 0.99),
    maxMs: latencies[latencies.length - 1] ?? 0,
    statusCounts,
    errorSamples,
    histogram: buildLatencyHistogram(latencies, 10),
  };
}

export async function executeBenchmark(
  cfg: BenchmarkUiConfig,
  onProgress: (p: BenchmarkProgress) => void
): Promise<BenchmarkReport> {
  const url = cfg.url.trim();
  if (!url) throw new Error('Target URL cannot be empty');

  if (url.startsWith('mock://') || !isTauriRuntime()) {
    return runBrowserOrMockBenchmark(cfg, onProgress);
  }

  const { invoke } = await import('@tauri-apps/api/core');
  const { listen } = await import('@tauri-apps/api/event');

  const unlisten = await listen<{
    completed: number;
    total_target: number | null;
    elapsed_ms: number;
    current_qps: number;
    error_count: number;
  }>('http-benchmark-progress', (ev) => {
    onProgress({
      completed: ev.payload.completed,
      totalTarget: ev.payload.total_target,
      elapsedMs: ev.payload.elapsed_ms,
      currentQps: ev.payload.current_qps,
      errorCount: ev.payload.error_count,
    });
  });

  try {
    const res = await invoke<{
      cancelled: boolean;
      total_completed: number;
      success_2xx: number;
      redirect_3xx: number;
      client_err_4xx: number;
      server_err_5xx: number;
      network_errors: number;
      total_elapsed_ms: number;
      qps: number;
      total_bytes: number;
      bytes_per_sec: number;
      min_ms: number;
      avg_ms: number;
      p50_ms: number;
      p90_ms: number;
      p95_ms: number;
      p99_ms: number;
      max_ms: number;
      status_counts: Array<{ status: number; count: number }>;
      error_samples: Array<{ message: string; count: number }>;
      histogram: Array<{ from_ms: number; to_ms: number; count: number }>;
    }>('run_http_benchmark', {
      config: {
        method: cfg.method,
        url,
        headers: cfg.headers
          .filter((h) => h.enabled && h.key.trim())
          .map((h) => ({ key: h.key.trim(), value: h.value })),
        body: cfg.method !== 'GET' && cfg.method !== 'HEAD' && cfg.body ? cfg.body : null,
        mode: cfg.mode,
        concurrency: cfg.concurrency,
        total_requests: cfg.totalRequests,
        duration_secs: cfg.durationSecs,
        timeout_ms: cfg.timeoutMs,
        keep_alive: cfg.keepAlive,
        follow_redirects: cfg.followRedirects,
        insecure_tls: cfg.insecureTls,
      },
    });

    return {
      cancelled: res.cancelled,
      engine: 'tauri-rust',
      totalCompleted: res.total_completed,
      success2xx: res.success_2xx,
      redirect3xx: res.redirect_3xx,
      clientErr4xx: res.client_err_4xx,
      serverErr5xx: res.server_err_5xx,
      networkErrors: res.network_errors,
      totalElapsedMs: res.total_elapsed_ms,
      qps: res.qps,
      totalBytes: res.total_bytes,
      bytesPerSec: res.bytes_per_sec,
      minMs: res.min_ms,
      avgMs: res.avg_ms,
      p50Ms: res.p50_ms,
      p90Ms: res.p90_ms,
      p95Ms: res.p95_ms,
      p99Ms: res.p99_ms,
      maxMs: res.max_ms,
      statusCounts: res.status_counts,
      errorSamples: res.error_samples,
      histogram: res.histogram.map((b) => ({
        fromMs: b.from_ms,
        toMs: b.to_ms,
        count: b.count,
      })),
    };
  } finally {
    unlisten();
  }
}

export async function stopBenchmarkExecution(cfg: BenchmarkUiConfig): Promise<void> {
  if (cfg.url.trim().startsWith('mock://') || !isTauriRuntime()) {
    cancelBrowserBenchmark();
    return;
  }
  const { invoke } = await import('@tauri-apps/api/core');
  await invoke('stop_http_benchmark');
}
