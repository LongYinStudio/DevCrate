use std::collections::{BTreeMap, HashMap, HashSet};
use std::io::{Read, Write};
use std::net::{IpAddr, Ipv4Addr, SocketAddr, TcpStream, UdpSocket};
use std::process::Command;
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, Instant};

use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Emitter, State};

pub struct LanScanControlState {
    pub is_running: Arc<AtomicBool>,
    pub cancelled: Arc<AtomicBool>,
}

impl Default for LanScanControlState {
    fn default() -> Self {
        Self {
            is_running: Arc::new(AtomicBool::new(false)),
            cancelled: Arc::new(AtomicBool::new(false)),
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct LocalNetworkInfo {
    pub name: String,
    pub local_ip: String,
    pub cidr: String,
    pub prefix_len: u8,
    pub gateway: Option<String>,
    pub mac: Option<String>,
}

#[derive(Deserialize, Debug)]
pub struct LanScanConfig {
    pub ips: Vec<String>,
    pub ports: Vec<u16>,
    pub timeout_ms: u64,
    pub grab_banners: bool,
    pub local_ip: Option<String>,
    pub gateway_ip: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct OpenServicePort {
    pub port: u16,
    pub service: String,
    pub latency_ms: u64,
    pub banner: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct DiscoveredHost {
    pub ip: String,
    pub hostname: Option<String>,
    pub mac: Option<String>,
    pub vendor: Option<String>,
    pub latency_ms: u64,
    pub is_self: bool,
    pub is_gateway: bool,
    pub open_ports: Vec<OpenServicePort>,
}

#[derive(Serialize, Clone, Debug)]
pub struct LanScanProgressEvent {
    pub scanned: usize,
    pub total: usize,
    pub alive_count: usize,
    pub current_ip: String,
}

#[derive(Serialize, Clone, Debug)]
pub struct LanScanSummary {
    pub hosts: Vec<DiscoveredHost>,
    pub scanned_count: usize,
    pub elapsed_ms: u64,
    pub cancelled: bool,
}

// ==================== Known Ports & IEEE OUI Vendor Table ====================

fn service_name_for_port(port: u16) -> &'static str {
    match port {
        21 => "FTP",
        22 => "SSH",
        23 => "Telnet",
        25 => "SMTP",
        53 => "DNS",
        80 => "HTTP",
        111 => "RPC",
        139 => "NetBIOS",
        443 => "HTTPS",
        445 => "SMB",
        548 => "AFP",
        554 => "RTSP",
        631 => "IPP / Printer",
        873 => "rsync",
        1883 => "MQTT",
        2049 => "NFS",
        2375 => "Docker",
        3000 => "Web / Dev",
        3306 => "MySQL",
        3389 => "RDP",
        4173 | 5173 => "Vite Dev",
        5000 => "HTTP / Synology",
        5001 => "HTTPS / Synology",
        5432 => "PostgreSQL",
        5900 => "VNC",
        6379 => "Redis",
        8000 | 8008 | 8080 => "HTTP Alt",
        8006 => "Proxmox VE",
        8123 => "Home Assistant",
        8200 => "Vault / Media",
        8443 => "HTTPS Alt",
        8888 => "Jupyter / HTTP",
        9000 => "Portainer / PHP-FPM",
        9090 => "Prometheus / Cockpit",
        9100 => "JetDirect / Metrics",
        11434 => "Ollama",
        27017 => "MongoDB",
        _ => "TCP",
    }
}

fn lookup_mac_vendor(mac: &str) -> Option<&'static str> {
    let hex: String = mac
        .chars()
        .filter(|c| c.is_ascii_hexdigit())
        .take(6)
        .collect::<String>()
        .to_uppercase();
    if hex.len() < 6 {
        return None;
    }

    let vendor = match hex.as_str() {
        // Apple
        "000393" | "000A95" | "0016CB" | "0017F2" | "001B63" | "001EC2" | "002312"
        | "002500" | "0026BB" | "040CCE" | "086698" | "10DDB1" | "14109F" | "18AF61"
        | "20C9D0" | "24A074" | "28CFE9" | "2C1F23" | "34159E" | "38C986" | "3C0754"
        | "406C8F" | "44D884" | "4860BC" | "50EAD6" | "58B035" | "600308" | "64B9E8"
        | "68A86D" | "705681" | "7831C1" | "7CD1C3" | "80E650" | "843835" | "8866A5"
        | "8C8590" | "907240" | "9801A7" | "A483E7" | "A8667F" | "ACBC32" | "B03495"
        | "B8E856" | "BC52B7" | "C82A14" | "CC088D" | "D023DB" | "D49A20" | "DC2B2A"
        | "E0B9BA" | "E4CE8F" | "EC3586" | "F0DBE2" | "F45C89" | "F81EDF" => "Apple",

        // Raspberry Pi
        "B827EB" | "DCA632" | "E45F01" | "28CDC1" | "D83ADD" | "2CCF67" => "Raspberry Pi",

        // Espressif (ESP8266 / ESP32)
        "18FE34" | "240AC4" | "246F28" | "24B2DE" | "30AEA4" | "3C6105" | "3C71BF"
        | "40F520" | "483FDA" | "4C11AE" | "5443B2" | "5CCF7F" | "600194" | "68C63A"
        | "70039F" | "7C9EBD" | "807D3A" | "840D8E" | "84CCA8" | "8CAAB5" | "94B97E"
        | "98CDAC" | "A020A6" | "A4CF12" | "AC67B2" | "B4E62D" | "BCFF4D" | "C44F33"
        | "C82B96" | "CC50E3" | "D8A01D" | "DC4F22" | "ECFA9E" | "F008D1" | "F4CFA2" => {
            "Espressif (ESP)"
        }

        // Synology / QNAP / ASUSTOR
        "001132" | "9009D0" => "Synology NAS",
        "00089B" | "245EBE" => "QNAP NAS",

        // TP-Link
        "002719" | "14CC20" | "18A6F7" | "30B5C2" | "50C7BF" | "54A703" | "60E327"
        | "647002" | "74DA88" | "8416F9" | "98DED0" | "A42BB0" | "AC84C6" | "B04E26"
        | "C025E9" | "D80D17" | "E894F6" | "F4EC38" => "TP-Link",

        // Xiaomi / Redmi
        "04CF8C" | "14F65A" | "286C07" | "34CE00" | "4C49E3" | "50642B" | "584498"
        | "640980" | "64B473" | "742344" | "7811DC" | "7C1DD9" | "8CBEBE" | "98FAE3"
        | "9C99A0" | "B0E235" | "C40BCB" | "D4970B" | "F0B429" | "F8A45F" => "Xiaomi",

        // Huawei
        "001882" | "00259E" | "00464B" | "04C06F" | "0C37DC" | "101B54" | "1C1D67"
        | "240995" | "283152" | "34CD6D" | "4846FB" | "548998" | "68A0F6" | "70723C"
        | "8038BC" | "8828B3" | "9C28EF" | "AC4E91" | "C8D15E" | "E0247F" | "F4559C" => {
            "Huawei"
        }

        // ASUS
        "049226" | "04D4C4" | "08606E" | "10BF48" | "14DDA9" | "1C872C" | "2C4D54"
        | "3085A9" | "382C4A" | "40B076" | "50465D" | "6045CB" | "74D02B" | "90E6BA"
        | "AC9E17" | "B06EBF" | "BC5FF4" | "D850E6" | "F07959" => "ASUS",

        // Ubiquiti
        "00156D" | "002722" | "0418D6" | "18E829" | "245A4C" | "44D9E7" | "687251"
        | "7483C2" | "788A20" | "802AA8" | "B4FBE4" | "DC9FDB" | "E063DA" | "F09FC2"
        | "FC0000" => "Ubiquiti",

        // MikroTik
        "000C42" | "2CC81B" | "488F5A" | "4C5E0C" | "64D154" | "744D28" | "B869F4"
        | "CC2DE0" | "D401C3" | "D4CA6D" | "DC2C6E" | "E48D8C" => "MikroTik",

        // Intel
        "001B21" | "001E67" | "00216A" | "0024D7" | "0026C6" | "3413E8" | "3C970E"
        | "4851B7" | "5C514F" | "6805CA" | "7085C2" | "8086F2" | "8C8CAA" | "94659C"
        | "A0369F" | "B4B676" | "C8F733" | "D8FC93" | "E8B1FC" | "F8633F" => "Intel",

        // Realtek
        "00E04C" | "1C3947" | "4C5262" | "525400" => {
            if hex == "525400" {
                "QEMU / KVM"
            } else {
                "Realtek"
            }
        }

        // Virtual / Hypervisors
        "000569" | "000C29" | "001C14" | "005056" => "VMware",
        "080027" => "VirtualBox",
        "00155D" => "Hyper-V",
        "0242AC" => "Docker Bridge",
        "00163E" => "Xen / Cloud VM",

        // Samsung / Dell / HP / Lenovo / Sony / Nintendo
        "0007AB" | "0012FB" | "001632" | "001A8A" | "14F42A" | "28BAB5" | "5001BB"
        | "8425DB" | "BC1485" | "D022BE" => "Samsung",
        "001422" | "14FEB5" | "180373" | "24B6FD" | "3417EB" | "549F35" | "847BEB"
        | "B083FE" | "D4BE5F" | "F8B156" => "Dell",
        "0014C2" | "00215A" | "3C5282" | "6C3BE5" | "9457A5" | "DC4A3E" => "HP",
        "0021CC" | "28D244" | "54EE75" | "60D9C7" | "8C1645" | "C85B76" => "Lenovo",
        "00D9D1" | "280DFC" | "709E29" | "F8461C" => "Sony",
        "001AE9" | "40F407" | "7CBB8A" | "98B6E9" | "B8AE6E" | "E84ECE" => "Nintendo",

        _ => {
            // Locally administered MAC check (second least significant bit of first octet)
            if let Ok(first_byte) = u8::from_str_radix(&hex[0..2], 16)
                && (first_byte & 0x02) != 0
            {
                return Some("Randomized / Virtual MAC");
            }
            return None;
        }
    };

    Some(vendor)
}

pub fn normalize_mac(raw: &str) -> Option<String> {
    let parts: Vec<&str> = raw.split([':', '-']).collect();
    if parts.len() != 6 || parts.iter().any(|p| p.is_empty() || p.len() > 2) {
        return None;
    }
    let mut formatted = Vec::with_capacity(6);
    for p in parts {
        let byte = u8::from_str_radix(p, 16).ok()?;
        formatted.push(format!("{byte:02X}"));
    }
    Some(formatted.join(":"))
}

// ==================== Interface & Routing Helpers ====================

fn cidr_network_str(ip: Ipv4Addr, prefix: u8) -> String {
    let mask = if prefix == 0 {
        0u32
    } else {
        !0u32 << (32 - prefix.min(32))
    };
    let net = Ipv4Addr::from(u32::from(ip) & mask);
    format!("{net}/{prefix}")
}

#[cfg(target_os = "windows")]
fn netmask_to_prefix(mask: Ipv4Addr) -> u8 {
    u32::from(mask).count_ones() as u8
}

#[cfg(target_os = "linux")]
fn detect_default_gateways_linux() -> HashMap<String, String> {
    let mut map = HashMap::new();
    if let Ok(out) = Command::new("ip").args(["route", "show", "default"]).output()
        && out.status.success()
    {
        let stdout = String::from_utf8_lossy(&out.stdout);
        for line in stdout.lines() {
            let tokens: Vec<&str> = line.split_whitespace().collect();
            let mut via = None;
            let mut dev = None;
            for i in 0..tokens.len().saturating_sub(1) {
                if tokens[i] == "via" {
                    via = Some(tokens[i + 1].to_string());
                } else if tokens[i] == "dev" {
                    dev = Some(tokens[i + 1].to_string());
                }
            }
            if let (Some(d), Some(g)) = (dev, via) {
                map.entry(d).or_insert(g);
            }
        }
    }
    map
}

#[cfg(target_os = "linux")]
pub fn parse_ip_addr_output(stdout: &str, gateways: &HashMap<String, String>) -> Vec<LocalNetworkInfo> {
    let mut list = Vec::new();
    for line in stdout.lines() {
        let tokens: Vec<&str> = line.split_whitespace().collect();
        if tokens.len() < 4 {
            continue;
        }
        let iface = tokens[1].trim_end_matches(':').to_string();
        if let Some(pos) = tokens.iter().position(|&t| t == "inet")
            && let Some(cidr_tok) = tokens.get(pos + 1)
            && let Some((ip_str, prefix_str)) = cidr_tok.split_once('/')
            && let (Ok(ip), Ok(prefix)) = (ip_str.parse::<Ipv4Addr>(), prefix_str.parse::<u8>())
            && !ip.is_loopback()
        {
            let normalized_prefix = prefix.clamp(16, 30);
            list.push(LocalNetworkInfo {
                name: iface.clone(),
                local_ip: ip.to_string(),
                cidr: cidr_network_str(ip, normalized_prefix),
                prefix_len: prefix,
                gateway: gateways.get(&iface).cloned(),
                mac: None,
            });
        }
    }
    list
}

fn detect_primary_fallback_interface() -> Option<LocalNetworkInfo> {
    let sock = UdpSocket::bind("0.0.0.0:0").ok()?;
    sock.connect("192.0.2.1:80").ok()?;
    if let IpAddr::V4(ip) = sock.local_addr().ok()?.ip()
        && !ip.is_loopback()
        && !ip.is_unspecified()
    {
        return Some(LocalNetworkInfo {
            name: "default".to_string(),
            local_ip: ip.to_string(),
            cidr: cidr_network_str(ip, 24),
            prefix_len: 24,
            gateway: None,
            mac: None,
        });
    }
    None
}

#[tauri::command]
pub fn get_local_networks() -> Result<Vec<LocalNetworkInfo>, String> {
    #[cfg(target_os = "linux")]
    {
        let gateways = detect_default_gateways_linux();
        if let Ok(out) = Command::new("ip")
            .args(["-o", "-4", "addr", "show", "up", "scope", "global"])
            .output()
            && out.status.success()
        {
            let stdout = String::from_utf8_lossy(&out.stdout);
            let mut list = parse_ip_addr_output(&stdout, &gateways);
            if !list.is_empty() {
                list.sort_by_key(|item| item.gateway.is_none());
                return Ok(list);
            }
        }
    }

    #[cfg(target_os = "macos")]
    {
        let mut default_iface = None;
        let mut default_gw = None;
        if let Ok(out) = Command::new("route").args(["-n", "get", "default"]).output()
            && out.status.success()
        {
            for line in String::from_utf8_lossy(&out.stdout).lines() {
                let t = line.trim();
                if let Some(rest) = t.strip_prefix("interface:") {
                    default_iface = Some(rest.trim().to_string());
                } else if let Some(rest) = t.strip_prefix("gateway:") {
                    default_gw = Some(rest.trim().to_string());
                }
            }
        }

        if let Ok(out) = Command::new("ifconfig").output()
            && out.status.success()
        {
            let mut list = Vec::new();
            let mut cur_iface = String::new();
            for line in String::from_utf8_lossy(&out.stdout).lines() {
                if !line.starts_with('\t') && !line.starts_with(' ') {
                    if let Some((name, _)) = line.split_once(':') {
                        cur_iface = name.trim().to_string();
                    }
                    continue;
                }
                let trimmed = line.trim();
                if let Some(rest) = trimmed.strip_prefix("inet ") {
                    let parts: Vec<&str> = rest.split_whitespace().collect();
                    if let Ok(ip) = parts[0].parse::<Ipv4Addr>()
                        && !ip.is_loopback()
                    {
                        let mut prefix = 24u8;
                        if let Some(idx) = parts.iter().position(|&p| p == "netmask")
                            && let Some(hex_mask) = parts.get(idx + 1)
                            && let Ok(mask_num) = u32::from_str_radix(hex_mask.trim_start_matches("0x"), 16)
                        {
                            prefix = mask_num.count_ones() as u8;
                        }
                        let gw = if default_iface.as_deref() == Some(cur_iface.as_str()) {
                            default_gw.clone()
                        } else {
                            None
                        };
                        list.push(LocalNetworkInfo {
                            name: cur_iface.clone(),
                            local_ip: ip.to_string(),
                            cidr: cidr_network_str(ip, prefix.clamp(16, 30)),
                            prefix_len: prefix,
                            gateway: gw,
                            mac: None,
                        });
                    }
                }
            }
            if !list.is_empty() {
                list.sort_by_key(|item| item.gateway.is_none());
                return Ok(list);
            }
        }
    }

    #[cfg(target_os = "windows")]
    {
        if let Ok(out) = Command::new("ipconfig").output()
            && out.status.success()
        {
            let stdout = String::from_utf8_lossy(&out.stdout);
            let mut list = Vec::new();
            let mut cur_name = String::from("Adapter");
            let mut cur_ip: Option<Ipv4Addr> = None;
            let mut cur_prefix: u8 = 24;
            let mut cur_gw: Option<String> = None;

            let flush = |name: &str,
                         ip_opt: &mut Option<Ipv4Addr>,
                         prefix: &mut u8,
                         gw: &mut Option<String>,
                         out_list: &mut Vec<LocalNetworkInfo>| {
                if let Some(ip) = ip_opt.take()
                    && !ip.is_loopback()
                {
                    out_list.push(LocalNetworkInfo {
                        name: name.to_string(),
                        local_ip: ip.to_string(),
                        cidr: cidr_network_str(ip, (*prefix).clamp(16, 30)),
                        prefix_len: *prefix,
                        gateway: gw.take(),
                        mac: None,
                    });
                }
                *prefix = 24;
                *gw = None;
            };

            for raw in stdout.lines() {
                let line = raw.trim_end();
                if !line.starts_with(' ') && line.ends_with(':') {
                    flush(&cur_name, &mut cur_ip, &mut cur_prefix, &mut cur_gw, &mut list);
                    cur_name = line.trim_end_matches(':').to_string();
                    continue;
                }
                if let Some((_, val_raw)) = line.split_once(':') {
                    let val = val_raw.trim().trim_end_matches("(Preferred)").trim();
                    let lower = line.to_lowercase();
                    if lower.contains("ipv4")
                        && let Ok(ip) = val.parse::<Ipv4Addr>()
                    {
                        cur_ip = Some(ip);
                    } else if (lower.contains("subnet mask") || lower.contains("子网掩码"))
                        && let Ok(mask) = val.parse::<Ipv4Addr>()
                    {
                        cur_prefix = netmask_to_prefix(mask);
                    } else if (lower.contains("default gateway") || lower.contains("默认网关"))
                        && let Ok(gw) = val.parse::<Ipv4Addr>()
                    {
                        cur_gw = Some(gw.to_string());
                    }
                }
            }
            flush(&cur_name, &mut cur_ip, &mut cur_prefix, &mut cur_gw, &mut list);
            if !list.is_empty() {
                list.sort_by_key(|item| item.gateway.is_none());
                return Ok(list);
            }
        }
    }

    if let Some(fallback) = detect_primary_fallback_interface() {
        return Ok(vec![fallback]);
    }
    Ok(Vec::new())
}

// ==================== ARP Table & Name / Banner Enrichment ====================

pub fn parse_arp_table_output(stdout: &str) -> HashMap<String, String> {
    let mut map = HashMap::new();
    for line in stdout.lines() {
        let lower = line.to_lowercase();
        if lower.contains("incomplete") || lower.contains("failed") {
            continue;
        }
        let mut found_ip: Option<String> = None;
        let mut found_mac: Option<String> = None;

        for raw_tok in line.split_whitespace() {
            let tok = raw_tok.trim_matches(|c| c == '(' || c == ')' || c == ',');
            if found_ip.is_none()
                && let Ok(ip) = tok.parse::<Ipv4Addr>()
                && !ip.is_unspecified()
            {
                found_ip = Some(ip.to_string());
                continue;
            }
            if found_mac.is_none()
                && let Some(mac) = normalize_mac(tok)
                && mac != "FF:FF:FF:FF:FF:FF"
                && mac != "00:00:00:00:00:00"
            {
                found_mac = Some(mac);
            }
        }

        if let (Some(ip), Some(mac)) = (found_ip, found_mac) {
            map.entry(ip).or_insert(mac);
        }
    }
    map
}

fn read_system_arp_table() -> HashMap<String, String> {
    let mut map = HashMap::new();

    #[cfg(target_os = "linux")]
    if let Ok(out) = Command::new("ip").args(["neigh", "show"]).output()
        && out.status.success()
    {
        map.extend(parse_arp_table_output(&String::from_utf8_lossy(&out.stdout)));
    }

    #[cfg(any(target_os = "macos", target_os = "linux"))]
    if map.is_empty()
        && let Ok(out) = Command::new("arp").args(["-an"]).output()
        && out.status.success()
    {
        map.extend(parse_arp_table_output(&String::from_utf8_lossy(&out.stdout)));
    }

    #[cfg(windows)]
    if let Ok(out) = Command::new("arp").args(["-a"]).output()
        && out.status.success()
    {
        map.extend(parse_arp_table_output(&String::from_utf8_lossy(&out.stdout)));
    }

    map
}

/// Pure-Rust mDNS reverse PTR query (to 224.0.0.251:5353 or unicast <ip>:5353) for `.local` hostnames.
fn query_mdns_hostname(ip: Ipv4Addr) -> Option<String> {
    let octets = ip.octets();
    let labels = [
        octets[3].to_string(),
        octets[2].to_string(),
        octets[1].to_string(),
        octets[0].to_string(),
        "in-addr".to_string(),
        "arpa".to_string(),
    ];

    let mut packet = Vec::with_capacity(64);
    // Header: ID=0x1234, Flags=0, QDCOUNT=1, AN/NS/AR=0
    packet.extend_from_slice(&[0x12, 0x34, 0x00, 0x00, 0x00, 0x01, 0, 0, 0, 0, 0, 0]);
    for lbl in &labels {
        let b = lbl.as_bytes();
        packet.push(b.len() as u8);
        packet.extend_from_slice(b);
    }
    packet.push(0); // root
    packet.extend_from_slice(&[0x00, 0x0C, 0x00, 0x01]); // TYPE=PTR, CLASS=IN

    let sock = UdpSocket::bind("0.0.0.0:0").ok()?;
    let _ = sock.set_read_timeout(Some(Duration::from_millis(160)));
    let _ = sock.send_to(&packet, SocketAddr::new(IpAddr::V4(ip), 5353));

    let mut buf = [0u8; 512];
    let (len, _) = sock.recv_from(&mut buf).ok()?;
    if len < 12 {
        return None;
    }

    let ancount = u16::from_be_bytes([buf[6], buf[7]]);
    if ancount == 0 {
        return None;
    }

    let mut pos = 12;
    let skip_name = |data: &[u8], mut idx: usize| -> Option<usize> {
        let mut hops = 0;
        while idx < data.len() && hops < 64 {
            let l = data[idx];
            if l == 0 {
                return Some(idx + 1);
            }
            if (l & 0xC0) == 0xC0 {
                return if idx + 1 < data.len() { Some(idx + 2) } else { None };
            }
            idx += 1 + (l as usize);
            hops += 1;
        }
        None
    };

    let read_name = |data: &[u8], mut idx: usize| -> Option<String> {
        let mut out = Vec::new();
        let mut hops = 0;
        while idx < data.len() && hops < 64 {
            let l = data[idx];
            if l == 0 {
                break;
            }
            if (l & 0xC0) == 0xC0 {
                if idx + 1 >= data.len() {
                    return None;
                }
                idx = (((l & 0x3F) as usize) << 8) | (data[idx + 1] as usize);
                hops += 1;
                continue;
            }
            idx += 1;
            if idx + (l as usize) > data.len() {
                return None;
            }
            let part = String::from_utf8_lossy(&data[idx..idx + (l as usize)]).to_string();
            out.push(part);
            idx += l as usize;
            hops += 1;
        }
        if out.is_empty() {
            None
        } else {
            Some(out.join("."))
        }
    };

    // Skip Question
    pos = skip_name(&buf[..len], pos)?;
    pos += 4; // QTYPE + QCLASS

    for _ in 0..ancount {
        if pos >= len {
            break;
        }
        pos = skip_name(&buf[..len], pos)?;
        if pos + 10 > len {
            break;
        }
        let rtype = u16::from_be_bytes([buf[pos], buf[pos + 1]]);
        let rdlen = u16::from_be_bytes([buf[pos + 8], buf[pos + 9]]) as usize;
        pos += 10;
        if pos + rdlen > len {
            break;
        }
        if rtype == 12 {
            // PTR
            return read_name(&buf[..len], pos);
        }
        pos += rdlen;
    }

    None
}

fn resolve_hostname(ip: Ipv4Addr) -> Option<String> {
    if let Some(mdns) = query_mdns_hostname(ip) {
        return Some(mdns);
    }

    #[cfg(unix)]
    if let Ok(out) = Command::new("getent").args(["hosts", &ip.to_string()]).output()
        && out.status.success()
    {
        let stdout = String::from_utf8_lossy(&out.stdout);
        if let Some(line) = stdout.lines().next()
            && let Some(host) = line.split_whitespace().nth(1)
            && !host.is_empty()
            && host != ip.to_string()
        {
            return Some(host.to_string());
        }
    }

    None
}

fn grab_service_banner(ip: IpAddr, port: u16) -> Option<String> {
    let addr = SocketAddr::new(ip, port);
    let mut stream = TcpStream::connect_timeout(&addr, Duration::from_millis(350)).ok()?;
    let _ = stream.set_read_timeout(Some(Duration::from_millis(350)));
    let _ = stream.set_write_timeout(Some(Duration::from_millis(250)));

    if port == 22 || port == 21 || port == 25 {
        let mut buf = [0u8; 256];
        let n = stream.read(&mut buf).ok()?;
        let line = String::from_utf8_lossy(&buf[..n])
            .lines()
            .next()
            .unwrap_or("")
            .trim()
            .to_string();
        return if line.is_empty() { None } else { Some(line) };
    }

    if matches!(port, 80 | 3000 | 4173 | 5000 | 5173 | 8000 | 8008 | 8080 | 8123 | 8888 | 9000 | 9090) {
        let req = format!(
            "GET / HTTP/1.1\r\nHost: {ip}\r\nConnection: close\r\nUser-Agent: DevCrate-LAN-Scanner\r\n\r\n"
        );
        stream.write_all(req.as_bytes()).ok()?;
        let mut buf = [0u8; 4096];
        let mut total = 0;
        while total < buf.len() {
            match stream.read(&mut buf[total..]) {
                Ok(0) => break,
                Ok(n) => total += n,
                Err(_) => break,
            }
        }
        if total == 0 {
            return None;
        }
        let text = String::from_utf8_lossy(&buf[..total]);
        let mut server_hdr: Option<String> = None;
        for line in text.lines() {
            let trimmed = line.trim();
            if trimmed.is_empty() {
                break;
            }
            if let Some((k, v)) = trimmed.split_once(':')
                && k.eq_ignore_ascii_case("server")
            {
                server_hdr = Some(v.trim().to_string());
            }
        }
        let lower = text.to_lowercase();
        let title = if let (Some(start), Some(end)) = (lower.find("<title>"), lower.find("</title>"))
            && end > start + 7
        {
            Some(
                text[start + 7..end]
                    .split_whitespace()
                    .collect::<Vec<_>>()
                    .join(" "),
            )
        } else {
            None
        };

        return match (title, server_hdr) {
            (Some(t), Some(s)) if !t.is_empty() => Some(format!("{t} ({s})")),
            (Some(t), _) if !t.is_empty() => Some(t),
            (_, Some(s)) if !s.is_empty() => Some(s),
            _ => None,
        };
    }

    None
}

fn is_host_refused_error(err: &std::io::Error) -> bool {
    matches!(err.kind(), std::io::ErrorKind::ConnectionRefused)
}

// ==================== Main Concurrent LAN Scan Command ====================

#[tauri::command]
pub fn stop_lan_scan(state: State<'_, LanScanControlState>) {
    state.cancelled.store(true, Ordering::SeqCst);
}

#[tauri::command]
pub async fn scan_lan(
    app: AppHandle,
    state: State<'_, LanScanControlState>,
    config: LanScanConfig,
) -> Result<LanScanSummary, String> {
    if config.ips.is_empty() {
        return Err("Target IP list cannot be empty".to_string());
    }
    if config.ips.len() > 1024 {
        return Err("Maximum 1024 IP addresses allowed per scan".to_string());
    }
    if state
        .is_running
        .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
        .is_err()
    {
        return Err("A LAN scan is already running".to_string());
    }

    state.cancelled.store(false, Ordering::SeqCst);
    let is_running = Arc::clone(&state.is_running);
    let cancelled_flag = Arc::clone(&state.cancelled);

    let res = tauri::async_runtime::spawn_blocking(move || {
        let start_all = Instant::now();
        let timeout = Duration::from_millis(config.timeout_ms.clamp(80, 3000));

        let mut parsed_ips = Vec::with_capacity(config.ips.len());
        for s in &config.ips {
            if let Ok(ip) = s.trim().parse::<Ipv4Addr>() {
                parsed_ips.push(ip);
            }
        }
        if parsed_ips.is_empty() {
            return Err("No valid IPv4 addresses provided".to_string());
        }

        let probe_ports: Vec<u16> = if config.ports.is_empty() {
            vec![22, 80, 443, 445]
        } else {
            config.ports.clone()
        };

        // Snapshot pre-existing ARP entries (catches devices even if firewall drops TCP SYN cleanly)
        let pre_arp = read_system_arp_table();

        // Phase 1: Parallel host discovery + port sweep
        let total_hosts = parsed_ips.len();
        let scanned_count = Arc::new(AtomicUsize::new(0));
        let alive_count = Arc::new(AtomicUsize::new(0));
        let candidates = Arc::new(Mutex::new(Vec::<(Ipv4Addr, u64, Vec<OpenServicePort>)>::new()));

        let worker_count = total_hosts.min(48);
        let queue = Arc::new(Mutex::new(parsed_ips.into_iter()));

        thread::scope(|s| {
            for _ in 0..worker_count {
                let q = Arc::clone(&queue);
                let cand = Arc::clone(&candidates);
                let scanned = Arc::clone(&scanned_count);
                let alive = Arc::clone(&alive_count);
                let cancel = Arc::clone(&cancelled_flag);
                let app_ref = &app;
                let ports_ref = &probe_ports;
                let pre_arp_ref = &pre_arp;
                let local_ip = config.local_ip.as_deref();
                let gw_ip = config.gateway_ip.as_deref();

                s.spawn(move || loop {
                    if cancel.load(Ordering::Relaxed) {
                        break;
                    }
                    let next_ip = {
                        let mut guard = q.lock().unwrap();
                        guard.next()
                    };
                    let Some(ip) = next_ip else { break };
                    let ip_str = ip.to_string();

                    let mut open_ports = Vec::new();
                    let mut min_rtt: Option<u64> = None;
                    let mut refused_alive = false;

                    for &port in ports_ref {
                        if cancel.load(Ordering::Relaxed) {
                            break;
                        }
                        let sock = SocketAddr::new(IpAddr::V4(ip), port);
                        let t0 = Instant::now();
                        match TcpStream::connect_timeout(&sock, timeout) {
                            Ok(_) => {
                                let rtt = t0.elapsed().as_millis().max(1) as u64;
                                min_rtt = Some(min_rtt.map_or(rtt, |m| m.min(rtt)));
                                open_ports.push(OpenServicePort {
                                    port,
                                    service: service_name_for_port(port).to_string(),
                                    latency_ms: rtt,
                                    banner: None,
                                });
                            }
                            Err(e) => {
                                if is_host_refused_error(&e) {
                                    let rtt = t0.elapsed().as_millis().max(1) as u64;
                                    min_rtt = Some(min_rtt.map_or(rtt, |m| m.min(rtt)));
                                    refused_alive = true;
                                }
                            }
                        }
                    }

                    let known_in_arp = pre_arp_ref.contains_key(&ip_str);
                    let is_special = local_ip == Some(ip_str.as_str()) || gw_ip == Some(ip_str.as_str());

                    if !open_ports.is_empty() || refused_alive || known_in_arp || is_special {
                        alive.fetch_add(1, Ordering::Relaxed);
                        let mut lock = cand.lock().unwrap();
                        lock.push((ip, min_rtt.unwrap_or(1), open_ports));
                    }

                    let cur_scanned = scanned.fetch_add(1, Ordering::Relaxed) + 1;
                    if cur_scanned.is_multiple_of(6) || cur_scanned == total_hosts {
                        let _ = app_ref.emit(
                            "lan-scan://progress",
                            LanScanProgressEvent {
                                scanned: cur_scanned,
                                total: total_hosts,
                                alive_count: alive.load(Ordering::Relaxed),
                                current_ip: ip_str,
                            },
                        );
                    }
                });
            }
        });

        // Re-read ARP cache after TCP knocks (picks up silent ICMP/TCP hosts that answered ARP)
        let post_arp = read_system_arp_table();
        let mut raw_candidates = candidates.lock().unwrap().clone();
        let seen_ips: HashSet<Ipv4Addr> = raw_candidates.iter().map(|(ip, _, _)| *ip).collect();
        for ip_str in post_arp.keys() {
            if let Ok(ip) = ip_str.parse::<Ipv4Addr>()
                && !seen_ips.contains(&ip)
                && config.ips.iter().any(|cfg_ip| cfg_ip.trim() == ip_str)
            {
                raw_candidates.push((ip, 2, Vec::new()));
            }
        }

        // Phase 2: Enrich alive hosts concurrently (hostname + MAC vendor + service banners)
        let enriched = Arc::new(Mutex::new(Vec::<DiscoveredHost>::with_capacity(raw_candidates.len())));
        let enrich_queue = Arc::new(Mutex::new(raw_candidates.into_iter()));
        let enrich_workers = 16;

        thread::scope(|s| {
            for _ in 0..enrich_workers {
                let q = Arc::clone(&enrich_queue);
                let out = Arc::clone(&enriched);
                let cancel = Arc::clone(&cancelled_flag);
                let arp_ref = &post_arp;
                let app_ref = &app;
                let local_ip = config.local_ip.as_deref();
                let gw_ip = config.gateway_ip.as_deref();
                let grab_banners = config.grab_banners;

                s.spawn(move || loop {
                    if cancel.load(Ordering::Relaxed) {
                        break;
                    }
                    let next = {
                        let mut guard = q.lock().unwrap();
                        guard.next()
                    };
                    let Some((ip, latency_ms, mut open_ports)) = next else {
                        break;
                    };

                    let ip_str = ip.to_string();
                    let mac = arp_ref.get(&ip_str).cloned();
                    let vendor = mac.as_deref().and_then(lookup_mac_vendor).map(str::to_string);
                    let hostname = resolve_hostname(ip);

                    if grab_banners {
                        for port_entry in &mut open_ports {
                            if cancel.load(Ordering::Relaxed) {
                                break;
                            }
                            port_entry.banner = grab_service_banner(IpAddr::V4(ip), port_entry.port);
                        }
                    }

                    open_ports.sort_by_key(|p| p.port);

                    let host = DiscoveredHost {
                        ip: ip_str.clone(),
                        hostname,
                        mac,
                        vendor,
                        latency_ms,
                        is_self: local_ip == Some(ip_str.as_str()),
                        is_gateway: gw_ip == Some(ip_str.as_str()),
                        open_ports,
                    };

                    let _ = app_ref.emit("lan-scan://host", host.clone());
                    out.lock().unwrap().push(host);
                });
            }
        });

        let mut hosts = enriched.lock().unwrap().clone();
        hosts.sort_by_key(|h| {
            h.ip.parse::<Ipv4Addr>()
                .map(u32::from)
                .unwrap_or(u32::MAX)
        });

        // Deduplicate by IP if any overlap
        let mut by_ip = BTreeMap::new();
        for h in hosts {
            let key = h.ip.parse::<Ipv4Addr>().map(u32::from).unwrap_or(u32::MAX);
            by_ip.insert(key, h);
        }
        let sorted_hosts: Vec<DiscoveredHost> = by_ip.into_values().collect();

        Ok(LanScanSummary {
            hosts: sorted_hosts,
            scanned_count: scanned_count.load(Ordering::Relaxed),
            elapsed_ms: start_all.elapsed().as_millis() as u64,
            cancelled: cancelled_flag.load(Ordering::Relaxed),
        })
    })
    .await
    .map_err(|e| format!("LAN scan thread panicked: {e}"))?;

    is_running.store(false, Ordering::SeqCst);
    res
}

#[cfg(test)]
mod tests {
    use super::{
        cidr_network_str, lookup_mac_vendor, normalize_mac, parse_arp_table_output,
        service_name_for_port,
    };
    use std::net::Ipv4Addr;

    #[test]
    fn parses_linux_and_macos_arp_tables() {
        let linux = "\
192.168.1.1 dev wlan0 lladdr d8:0d:17:4a:91:c2 REACHABLE
192.168.1.25 dev wlan0 FAILED
192.168.1.42 dev wlan0 lladdr b8:27:eb:11:22:33 STALE
";
        let macos = "? (192.168.1.1) at d8:d:17:4a:91:c2 on en0 ifscope [ethernet]";
        let m1 = parse_arp_table_output(linux);
        assert_eq!(m1.get("192.168.1.1").map(String::as_str), Some("D8:0D:17:4A:91:C2"));
        assert_eq!(m1.get("192.168.1.42").map(String::as_str), Some("B8:27:EB:11:22:33"));
        assert!(!m1.contains_key("192.168.1.25"));

        let m2 = parse_arp_table_output(macos);
        assert_eq!(m2.get("192.168.1.1").map(String::as_str), Some("D8:0D:17:4A:91:C2"));
    }

    #[test]
    fn matches_oui_vendors_and_cidr_calc() {
        assert_eq!(lookup_mac_vendor("B8:27:EB:01:02:03"), Some("Raspberry Pi"));
        assert_eq!(lookup_mac_vendor("00:11:32:AA:BB:CC"), Some("Synology NAS"));
        assert_eq!(normalize_mac("aa-bb-cc-1-2-3").as_deref(), Some("AA:BB:CC:01:02:03"));
        assert_eq!(
            cidr_network_str(Ipv4Addr::new(192, 168, 50, 128), 24),
            "192.168.50.0/24"
        );
        assert_eq!(service_name_for_port(5432), "PostgreSQL");
    }
}
