use std::time::{Duration, Instant};
use reqwest::header::{HeaderMap, HeaderName, HeaderValue};
use reqwest::{Method, Version};
use serde::{Deserialize, Serialize};

#[derive(Deserialize, Debug)]
pub struct HttpHeaderEntry {
    pub key: String,
    pub value: String,
}

#[derive(Deserialize, Debug)]
pub struct HttpRequestPayload {
    pub method: String,
    pub url: String,
    pub headers: Vec<HttpHeaderEntry>,
    pub body: Option<String>,
    pub timeout_ms: Option<u64>,
    pub follow_redirects: Option<bool>,
    pub insecure_tls: Option<bool>,
}

#[derive(Serialize, Debug)]
pub struct HttpResponseHeader {
    pub key: String,
    pub value: String,
}

#[derive(Serialize, Debug)]
pub struct HttpResponsePayload {
    pub status: u16,
    pub status_text: String,
    pub version: String,
    pub final_url: String,
    pub elapsed_ms: u64,
    pub size_bytes: usize,
    pub headers: Vec<HttpResponseHeader>,
    pub body: String,
    pub is_binary: bool,
}

fn format_http_version(v: Version) -> String {
    match v {
        Version::HTTP_09 => "HTTP/0.9".to_string(),
        Version::HTTP_10 => "HTTP/1.0".to_string(),
        Version::HTTP_11 => "HTTP/1.1".to_string(),
        Version::HTTP_2 => "HTTP/2".to_string(),
        Version::HTTP_3 => "HTTP/3".to_string(),
        _ => format!("{:?}", v),
    }
}

#[tauri::command]
pub async fn send_http_request(payload: HttpRequestPayload) -> Result<HttpResponsePayload, String> {
    let url = payload.url.trim();
    if url.is_empty() {
        return Err("Request URL cannot be empty".to_string());
    }

    let method = Method::from_bytes(payload.method.trim().to_uppercase().as_bytes())
        .map_err(|e| format!("Invalid HTTP method: {}", e))?;

    let timeout = Duration::from_millis(payload.timeout_ms.unwrap_or(15_000).clamp(500, 120_000));
    let follow = payload.follow_redirects.unwrap_or(true);
    let insecure = payload.insecure_tls.unwrap_or(false);

    let redirect_policy = if follow {
        reqwest::redirect::Policy::limited(10)
    } else {
        reqwest::redirect::Policy::none()
    };

    let client = reqwest::Client::builder()
        .timeout(timeout)
        .redirect(redirect_policy)
        .danger_accept_invalid_certs(insecure)
        .build()
        .map_err(|e| format!("Failed to build HTTP client: {}", e))?;

    let mut header_map = HeaderMap::new();
    for entry in payload.headers {
        let key_trimmed = entry.key.trim();
        if key_trimmed.is_empty() {
            continue;
        }
        let name = HeaderName::from_bytes(key_trimmed.as_bytes())
            .map_err(|e| format!("Invalid header name '{}': {}", key_trimmed, e))?;
        let val = HeaderValue::from_str(&entry.value)
            .map_err(|e| format!("Invalid header value for '{}': {}", key_trimmed, e))?;
        header_map.append(name, val);
    }

    let mut req = client.request(method, url).headers(header_map);
    if let Some(body_text) = payload.body {
        if !body_text.is_empty() {
            req = req.body(body_text);
        }
    }

    let started = Instant::now();
    let resp = req.send().await.map_err(|e| format!("Request failed: {}", e))?;

    let status = resp.status();
    let status_code = status.as_u16();
    let status_text = status.canonical_reason().unwrap_or("").to_string();
    let version = format_http_version(resp.version());
    let final_url = resp.url().to_string();

    let mut resp_headers = Vec::new();
    for (k, v) in resp.headers().iter() {
        resp_headers.push(HttpResponseHeader {
            key: k.as_str().to_string(),
            value: v.to_str().unwrap_or("<binary>").to_string(),
        });
    }

    let bytes = resp
        .bytes()
        .await
        .map_err(|e| format!("Failed to read response body: {}", e))?;
    let elapsed_ms = started.elapsed().as_millis() as u64;
    let size_bytes = bytes.len();

    let (body, is_binary) = match String::from_utf8(bytes.to_vec()) {
        Ok(text) => (text, false),
        Err(_) => (String::from_utf8_lossy(&bytes).to_string(), true),
    };

    Ok(HttpResponsePayload {
        status: status_code,
        status_text,
        version,
        final_url,
        elapsed_ms,
        size_bytes,
        headers: resp_headers,
        body,
        is_binary,
    })
}
