use std::collections::{BTreeMap, HashMap};
use std::sync::atomic::{AtomicBool, AtomicU64, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use reqwest::header::{HeaderMap, HeaderName, HeaderValue};
use reqwest::Method;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, State};

use crate::http_client::HttpHeaderEntry;

pub struct BenchmarkControlState {
    pub is_running: Arc<AtomicBool>,
    pub cancelled: Arc<AtomicBool>,
}

impl Default for BenchmarkControlState {
    fn default() -> Self {
        Self {
            is_running: Arc::new(AtomicBool::new(false)),
            cancelled: Arc::new(AtomicBool::new(false)),
        }
    }
}

#[derive(Deserialize, Debug)]
pub struct HttpBenchmarkConfig {
    pub method: String,
    pub url: String,
    pub headers: Vec<HttpHeaderEntry>,
    pub body: Option<String>,
    /// "requests" | "duration"
    pub mode: String,
    pub concurrency: usize,
    pub total_requests: Option<usize>,
    pub duration_secs: Option<u64>,
    pub timeout_ms: Option<u64>,
    pub keep_alive: Option<bool>,
    pub follow_redirects: Option<bool>,
    pub insecure_tls: Option<bool>,
}

#[derive(Serialize, Clone, Debug)]
pub struct BenchmarkProgressEvent {
    pub completed: usize,
    pub total_target: Option<usize>,
    pub elapsed_ms: u64,
    pub current_qps: f64,
    pub error_count: usize,
}

#[derive(Serialize, Clone, Debug)]
pub struct StatusCountItem {
    pub status: u16,
    pub count: usize,
}

#[derive(Serialize, Clone, Debug)]
pub struct ErrorSampleItem {
    pub message: String,
    pub count: usize,
}

#[derive(Serialize, Clone, Debug)]
pub struct LatencyBucket {
    pub from_ms: f64,
    pub to_ms: f64,
    pub count: usize,
}

#[derive(Serialize, Clone, Debug)]
pub struct HttpBenchmarkResult {
    pub cancelled: bool,
    pub total_completed: usize,
    pub success_2xx: usize,
    pub redirect_3xx: usize,
    pub client_err_4xx: usize,
    pub server_err_5xx: usize,
    pub network_errors: usize,
    pub total_elapsed_ms: f64,
    pub qps: f64,
    pub total_bytes: u64,
    pub bytes_per_sec: f64,
    pub min_ms: f64,
    pub avg_ms: f64,
    pub p50_ms: f64,
    pub p90_ms: f64,
    pub p95_ms: f64,
    pub p99_ms: f64,
    pub max_ms: f64,
    pub status_counts: Vec<StatusCountItem>,
    pub error_samples: Vec<ErrorSampleItem>,
    pub histogram: Vec<LatencyBucket>,
}

fn percentile_sorted(sorted: &[f64], p: f64) -> f64 {
    if sorted.is_empty() {
        return 0.0;
    }
    if sorted.len() == 1 {
        return sorted[0];
    }
    let idx = ((sorted.len() - 1) as f64) * p;
    let lo = idx.floor() as usize;
    let hi = idx.ceil() as usize;
    if lo == hi {
        sorted[lo]
    } else {
        let frac = idx - (lo as f64);
        sorted[lo] * (1.0 - frac) + sorted[hi] * frac
    }
}

fn build_histogram(sorted: &[f64], buckets: usize) -> Vec<LatencyBucket> {
    if sorted.is_empty() || buckets == 0 {
        return Vec::new();
    }
    let min_v = sorted[0];
    let max_v = sorted[sorted.len() - 1];
    let span = (max_v - min_v).max(0.01);
    let step = span / (buckets as f64);
    let mut counts = vec![0usize; buckets];

    for &v in sorted {
        let mut idx = ((v - min_v) / step).floor() as usize;
        if idx >= buckets {
            idx = buckets - 1;
        }
        counts[idx] += 1;
    }

    (0..buckets)
        .map(|i| LatencyBucket {
            from_ms: min_v + (i as f64) * step,
            to_ms: min_v + ((i + 1) as f64) * step,
            count: counts[i],
        })
        .collect()
}

#[tauri::command]
pub fn stop_http_benchmark(control: State<'_, BenchmarkControlState>) -> Result<(), String> {
    control.cancelled.store(true, Ordering::SeqCst);
    Ok(())
}

#[tauri::command]
pub async fn run_http_benchmark(
    app: AppHandle,
    control: State<'_, BenchmarkControlState>,
    config: HttpBenchmarkConfig,
) -> Result<HttpBenchmarkResult, String> {
    let url = config.url.trim().to_string();
    if url.is_empty() {
        return Err("Target URL cannot be empty".to_string());
    }
    if !url.starts_with("http://") && !url.starts_with("https://") {
        return Err("URL must start with http:// or https://".to_string());
    }

    if control
        .is_running
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        return Err("Another benchmark is already running".to_string());
    }
    control.cancelled.store(false, Ordering::SeqCst);

    struct RunningGuard(Arc<AtomicBool>);
    impl Drop for RunningGuard {
        fn drop(&mut self) {
            self.0.store(false, Ordering::SeqCst);
        }
    }
    let _guard = RunningGuard(control.is_running.clone());

    let method = Method::from_bytes(config.method.trim().to_uppercase().as_bytes())
        .map_err(|e| format!("Invalid HTTP method: {}", e))?;

    let concurrency = config.concurrency.clamp(1, 256);
    let is_duration_mode = config.mode == "duration";
    let total_requests = config.total_requests.unwrap_or(200).clamp(1, 50_000);
    let duration_secs = config.duration_secs.unwrap_or(10).clamp(1, 120);
    let timeout = Duration::from_millis(config.timeout_ms.unwrap_or(10_000).clamp(200, 60_000));
    let keep_alive = config.keep_alive.unwrap_or(true);
    let follow_redirects = config.follow_redirects.unwrap_or(true);
    let insecure_tls = config.insecure_tls.unwrap_or(false);

    let mut header_map = HeaderMap::new();
    for entry in &config.headers {
        let k = entry.key.trim();
        if k.is_empty() {
            continue;
        }
        let name = HeaderName::from_bytes(k.as_bytes())
            .map_err(|e| format!("Invalid header '{}': {}", k, e))?;
        let val = HeaderValue::from_str(&entry.value)
            .map_err(|e| format!("Invalid value for '{}': {}", k, e))?;
        header_map.append(name, val);
    }

    let redirect_policy = if follow_redirects {
        reqwest::redirect::Policy::limited(10)
    } else {
        reqwest::redirect::Policy::none()
    };

    let mut client_builder = reqwest::Client::builder()
        .timeout(timeout)
        .redirect(redirect_policy)
        .danger_accept_invalid_certs(insecure_tls)
        .pool_max_idle_per_host(if keep_alive { concurrency } else { 0 });

    if !keep_alive {
        client_builder = client_builder.pool_idle_timeout(Duration::from_millis(0));
    }

    let client = client_builder
        .build()
        .map_err(|e| format!("Failed to build HTTP client: {}", e))?;

    let body_bytes: Option<Vec<u8>> = config
        .body
        .filter(|b| !b.is_empty())
        .map(|b| b.into_bytes());

    let next_index = Arc::new(AtomicUsize::new(0));
    let completed_count = Arc::new(AtomicUsize::new(0));
    let error_count = Arc::new(AtomicUsize::new(0));
    let total_bytes = Arc::new(AtomicU64::new(0));
    let last_emit_ms = Arc::new(AtomicU64::new(0));

    let latencies = Arc::new(Mutex::new(Vec::<f64>::with_capacity(if is_duration_mode {
        concurrency * 32
    } else {
        total_requests
    })));
    let status_map = Arc::new(Mutex::new(BTreeMap::<u16, usize>::new()));
    let error_map = Arc::new(Mutex::new(HashMap::<String, usize>::new()));

    let started = Instant::now();
    let deadline = started + Duration::from_secs(duration_secs);
    let worker_count = if is_duration_mode {
        concurrency
    } else {
        concurrency.min(total_requests)
    };

    let mut handles = Vec::with_capacity(worker_count);

    for _ in 0..worker_count {
        let client = client.clone();
        let method = method.clone();
        let url = url.clone();
        let headers = header_map.clone();
        let body = body_bytes.clone();
        let cancelled = control.cancelled.clone();
        let next_index = next_index.clone();
        let completed_count = completed_count.clone();
        let error_count = error_count.clone();
        let total_bytes = total_bytes.clone();
        let last_emit_ms = last_emit_ms.clone();
        let latencies = latencies.clone();
        let status_map = status_map.clone();
        let error_map = error_map.clone();
        let app = app.clone();

        let handle = tauri::async_runtime::spawn(async move {
            loop {
                if cancelled.load(Ordering::Relaxed) {
                    break;
                }
                if is_duration_mode {
                    if Instant::now() >= deadline {
                        break;
                    }
                } else {
                    let idx = next_index.fetch_add(1, Ordering::Relaxed);
                    if idx >= total_requests {
                        break;
                    }
                }

                let mut req = client.request(method.clone(), &url).headers(headers.clone());
                if !keep_alive {
                    req = req.header(reqwest::header::CONNECTION, "close");
                }
                if let Some(ref b) = body {
                    req = req.body(b.clone());
                }

                let req_start = Instant::now();
                match req.send().await {
                    Ok(resp) => {
                        let code = resp.status().as_u16();
                        match resp.bytes().await {
                            Ok(bytes) => {
                                let ms = req_start.elapsed().as_secs_f64() * 1000.0;
                                total_bytes.fetch_add(bytes.len() as u64, Ordering::Relaxed);
                                if let Ok(mut guard) = latencies.lock() {
                                    guard.push(ms);
                                }
                                if let Ok(mut guard) = status_map.lock() {
                                    *guard.entry(code).or_insert(0) += 1;
                                }
                            }
                            Err(err) => {
                                error_count.fetch_add(1, Ordering::Relaxed);
                                let msg = format!("Body read error: {}", err);
                                if let Ok(mut guard) = error_map.lock() {
                                    *guard.entry(msg).or_insert(0) += 1;
                                }
                            }
                        }
                    }
                    Err(err) => {
                        error_count.fetch_add(1, Ordering::Relaxed);
                        let msg = err.to_string();
                        if let Ok(mut guard) = error_map.lock() {
                            *guard.entry(msg).or_insert(0) += 1;
                        }
                    }
                }

                let done = completed_count.fetch_add(1, Ordering::Relaxed) + 1;
                let elapsed_ms = started.elapsed().as_millis() as u64;
                let prev = last_emit_ms.load(Ordering::Relaxed);
                if elapsed_ms.saturating_sub(prev) >= 200
                    && last_emit_ms
                        .compare_exchange(prev, elapsed_ms, Ordering::Relaxed, Ordering::Relaxed)
                        .is_ok()
                {
                    let secs = (elapsed_ms as f64) / 1000.0;
                    let _ = app.emit(
                        "http-benchmark-progress",
                        BenchmarkProgressEvent {
                            completed: done,
                            total_target: if is_duration_mode {
                                None
                            } else {
                                Some(total_requests)
                            },
                            elapsed_ms,
                            current_qps: if secs > 0.0 { (done as f64) / secs } else { 0.0 },
                            error_count: error_count.load(Ordering::Relaxed),
                        },
                    );
                }
            }
        });

        handles.push(handle);
    }

    for h in handles {
        let _ = h.await;
    }

    let total_elapsed_ms = (started.elapsed().as_secs_f64() * 1000.0).max(0.01);
    let total_completed = completed_count.load(Ordering::Relaxed);
    let network_errors = error_count.load(Ordering::Relaxed);
    let bytes_sum = total_bytes.load(Ordering::Relaxed);

    let _ = app.emit(
        "http-benchmark-progress",
        BenchmarkProgressEvent {
            completed: total_completed,
            total_target: if is_duration_mode {
                None
            } else {
                Some(total_requests)
            },
            elapsed_ms: total_elapsed_ms as u64,
            current_qps: (total_completed as f64) / (total_elapsed_ms / 1000.0),
            error_count: network_errors,
        },
    );

    let mut sorted_lat = latencies.lock().map(|v| v.clone()).unwrap_or_default();
    sorted_lat.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));

    let (min_ms, avg_ms, p50_ms, p90_ms, p95_ms, p99_ms, max_ms) = if sorted_lat.is_empty() {
        (0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0)
    } else {
        let sum: f64 = sorted_lat.iter().sum();
        (
            sorted_lat[0],
            sum / (sorted_lat.len() as f64),
            percentile_sorted(&sorted_lat, 0.50),
            percentile_sorted(&sorted_lat, 0.90),
            percentile_sorted(&sorted_lat, 0.95),
            percentile_sorted(&sorted_lat, 0.99),
            sorted_lat[sorted_lat.len() - 1],
        )
    };

    let histogram = build_histogram(&sorted_lat, 10);

    let status_guard = status_map.lock().map(|m| m.clone()).unwrap_or_default();
    let mut success_2xx = 0usize;
    let mut redirect_3xx = 0usize;
    let mut client_err_4xx = 0usize;
    let mut server_err_5xx = 0usize;
    let mut status_counts = Vec::with_capacity(status_guard.len());

    for (code, cnt) in status_guard {
        if (200..300).contains(&code) {
            success_2xx += cnt;
        } else if (300..400).contains(&code) {
            redirect_3xx += cnt;
        } else if (400..500).contains(&code) {
            client_err_4xx += cnt;
        } else if code >= 500 {
            server_err_5xx += cnt;
        }
        status_counts.push(StatusCountItem {
            status: code,
            count: cnt,
        });
    }

    let err_guard = error_map.lock().map(|m| m.clone()).unwrap_or_default();
    let mut error_samples: Vec<ErrorSampleItem> = err_guard
        .into_iter()
        .map(|(message, count)| ErrorSampleItem { message, count })
        .collect();
    error_samples.sort_by(|a, b| b.count.cmp(&a.count));
    error_samples.truncate(8);

    let secs = total_elapsed_ms / 1000.0;
    let qps = (total_completed as f64) / secs;
    let bytes_per_sec = (bytes_sum as f64) / secs;

    Ok(HttpBenchmarkResult {
        cancelled: control.cancelled.load(Ordering::Relaxed),
        total_completed,
        success_2xx,
        redirect_3xx,
        client_err_4xx,
        server_err_5xx,
        network_errors,
        total_elapsed_ms,
        qps,
        total_bytes: bytes_sum,
        bytes_per_sec,
        min_ms,
        avg_ms,
        p50_ms,
        p90_ms,
        p95_ms,
        p99_ms,
        max_ms,
        status_counts,
        error_samples,
        histogram,
    })
}
