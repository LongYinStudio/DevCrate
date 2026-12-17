# DevCrate

<div align="center">
  <img src="./public/logo.png" alt="DevCrate Logo" width="80" height="80" />
  <p>Modern cross-platform offline developer toolbox built with Tauri 2 and Vue 3.</p>
  <p>All tools run 100% locally with zero network dependencies.</p>
  <p>
    <a href="./README.md">简体中文</a> | English
  </p>
</div>

## Screenshots

| ![](.github/assets/1.png) | ![](.github/assets/2.png) |
| ------------------------- | ------------------------- |
| ![](.github/assets/3.png) | ![](.github/assets/4.png) |

## Built-in Tools

### Formatters
- **JSON Formatter & Validator**: Indentation, minification, escaping, tree view, and smart syntax repair
- **SVG Editor & Formatter**: Real-time vector canvas preview, XML beautifier & minifier, metadata sanitizer, dimension/color/transform tweaks, retina raster export, and React / Vue / Data URI code generation

### Encoders & Decoders
- **Unicode / HTML Entity / Zero-Width Inspector**: Bidirectional conversion for JS/JSON (`\uXXXX` / `\u{XXXXX}`), Python/C (`\xHH` / `\U`), named & numeric HTML entities, CSS escapes, `U+XXXX` code points, and RFC 3492 Punycode domains, paired with inline zero-width/bidi/homoglyph detection and one-click sanitization
- **JWT Parser**: Token breakdown, claims inspection, and local HMAC signature verification
- **Base64 Encoder**: Full UTF-8 support and URL-Safe mode
- **URL Encoder**: Full URI and component mode with real-time query parameter parsing

### Converters
- **Chinese Dev Utilities (OpenCC / Pinyin / RMB)**: Offline Simplified/Traditional Chinese & regional phrase conversion (OpenCC with inline diff highlights), Hanzi-to-Pinyin (`pinyin-pro` with polyphone detection, surname mode, initials, Ruby annotations, and slugs), and high-precision bidirectional RMB financial uppercase conversion with accounting ledger breakdown
- **Color Converter & Palette Studio**: Interactive 2D picker and screen eyedropper converting across `HEX`, `RGB`, `HSL`, `OKLCH`, `HSV`, `CMYK`, Android, and SwiftUI, with nearest Tailwind token matching, OKLCH 50–950 scale generation (`@theme` / CSS Variables / JSON), and WCAG 2.1 / APCA contrast checker with one-click accessible shade suggestions
- **Professional EXIF Metadata Viewer**: Offline byte-level inspector for JPEG / PNG / WebP / HEIC / AVIF / TIFF extracting EXIF IFD offsets, GPS telemetry, IFD1 embedded thumbnails, XMP / IPTC / ICC profiles, and Stable Diffusion / ComfyUI AI prompts, with privacy auditing and lossless metadata stripping
- **IEEE-754 Float & Bitwise Lab**: Interactive `float32` / `float64` bit layout flipper with exact `BigInt` dyadic decimal expansion and ULP stepping (explaining `0.1 + 0.2 !== 0.3`), plus an 8~64-bit bitwise expression evaluator and aligned bit matrix
- **JSON → TypeScript / Zod / Go / Rust / Pydantic Type Generator**: Paste JSON / JSONC responses to merge heterogeneous array shapes, detect nullable fields & ISO datetime/UUID/URL formats, and emit TypeScript, Zod schemas, Go structs, Rust Serde structs, or Python Pydantic models
- **Dev Unit & Bandwidth ETA Calculator**: Convert IEC (`GiB`) vs SI (`GB`) storage sizes, estimate file transfer ETA with protocol overhead across link speeds, convert CSS `px`/`rem`/`em`/`vw`/`vh` & batch `px → rem`, and compute sub-millisecond time & `Hz`/`FPS` frame budgets
- **Font Subsetter & Trimmer**: Locally subset TTF / OTF / WOFF / WOFF2 / TTC fonts via HarfBuzz WASM with text & source file character extraction, Unicode range presets, missing glyph diagnostics, interactive glyph picker, variable font axis instancing, OpenType layout/hinting optimization, live before/after rendering comparison, and `@font-face` / `unicode-range` / Base64 export
- **Config Format Converter**: Bidirectional conversion across JSON / JSONC, YAML, TOML, XML, INI, .env, and .properties with auto-detection, key flattening/unflattening, type inference, key sorting, error line locator, file import/export, and interactive tree preview
- **Image ↔ Base64 Converter**: Bidirectional image and Base64 / Data URI conversion with drag-and-drop, clipboard paste, WebP/JPEG re-encoding, HTML/CSS/Markdown snippets, and magic-byte auto-detection
- **Text / Binary Converter**: Bidirectional real-time conversion between text and binary streams across UTF-8, ASCII, and UTF-16, with customizable delimiters, 0b prefixes, 8-bit padding, and per-character byte breakdown
- **Radix & Base Converter**: Arbitrary-precision BigInt conversion across base 2 ~ 64, interactive bit toggling matrix, signed/unsigned types, and endianness inspector
- **Chmod Calculator**: Bi-directional conversion between octal (0755), symbolic (-rwxr-xr-x), and interactive checkboxes
- **MIME Types Lookup**: Bi-directional lookup, file-based detection, and HTTP header generation
- **Unix Timestamp**: Real-time clock, seconds/milliseconds to Local/UTC/ISO 8601 conversion

### Generators
- **Linux `.desktop` & macOS LaunchAgent Generator**: Visual builder for Linux Freedesktop `.desktop` application launchers & XDG autostart entries and macOS `launchd` `.plist` agents/daemons, featuring `Desktop Actions` / `MimeType` associations, shell argument tokenization, `StartCalendarInterval` / `WatchPaths`, existing file import, static spec linting, and `desktop-file-validate` / `launchctl` install commands
- **Offline SVG Badge Generator (Shields.io Style)**: Offline composer for single badges and README badge rows across 5 styles (`flat`, `flat-square`, `plastic`, `for-the-badge`, `social`) with 20+ built-in vector logos, CJK-aware text width sizing, auto-contrast typography, and export to Inline SVG, Offline/Shields Markdown, HTML, and 3x Retina PNG
- **`.editorconfig` + Prettier Style Co-Generator**: Co-generate synced `.editorconfig`, `.prettierrc` (JSON/YAML/MJS), and `.prettierignore` with shared indent/EOL sync, per-file glob overrides, live formatted TypeScript preview, Markdown/Makefile conflict diagnostics, config import, and `.zip` bundle export
- **Linux Firewall Rule Generator (`ufw` / `firewalld` / `iptables`)**: Visual builder for port allow/deny rules, IPv4/IPv6 CIDR allowlists/blocklists, rate-limiting protection, and NAT port forwarding with unified multi-engine command generation, `.sh` export, ops/rollback snippets, and live SSH lockout prevention guard
- **Systemd `.timer` & `OnCalendar` Predictor**: Visual Linux `.timer` & companion `.service` builder featuring `OnCalendar` syntax parsing, Crontab conversion, next-10-runs trigger forecast timeline, `AccuracySec`/`RandomizedDelaySec` jitter options, `.timer` import, and `systemctl list-timers` / `systemd-analyze calendar` commands
- **Systemd `.service` Unit Generator**: Visual Linux systemd `.service` builder for `ExecStart`, working directory, run user, `Restart` policies, environment variables, `After/Requires` dependencies, cgroup resource limits & sandboxing, supporting System / `--user` scopes, `.service` import, and `systemctl` / `journalctl` command generation
- **SSH Config & Port Forwarding Generator**: Visual `~/.ssh/config` builder with multi-account Git key routing, `ProxyJump` bastion chains, `-L/-R/-D` port forwarding & SOCKS5 tunnels, connection multiplexing, `Host *` precedence linting, and matching `ssh` / `scp` / `rsync` / `ssh-copy-id` CLI generation
- **Docker Compose & `docker run` Converter**: Visual `compose.yml` multi-container builder with bidirectional `docker run` conversion, curated service catalog, `compose.yml` import, port/dependency linting, and `.env` template export
- **GitHub Actions Generator**: Visual CI/CD workflow builder with 8 presets (Node.js, Rust, Python, Go, Docker GHCR, GitHub Pages, Tauri Release, Scheduled/Dispatch), triggers, matrix strategy, permissions matrix, curated Actions catalog, `.yml` import, and static linter
- **Nginx Config Generator**: Includes all 1,009 official nginx.org directives across 101 modules with presets (Reverse Proxy, HTTPS, SPA, Load Balancer, API Gateway, Stream), visual block tree, custom directives, `nginx.conf` import/linting, and export
- **Gitignore Generator**: Rapidly generate, intelligently merge, deduplicate, and export .gitignore rules for major programming languages, frameworks, IDEs, and operating systems
- **Cron Expression Generator & Parser**: Human-readable schedule translation, next run forecast, and visual builder
- **Hash Generator**: Hardware-accelerated MD5, SHA-1, SHA-256, SHA-384, and SHA-512
- **UUID & Password Generator**: Batch UUID v4, customizable random passwords and tokens

### Text Utilities
- **SemVer Range & Version Tester**: Evaluate npm / Cargo semantic version ranges (`^`, `~`, `-`, `||`), batch match & sort candidate versions, verify prerelease tuple rules, diff versions, and calculate bumps
- **Code & Text Diff**: Myers-based diff viewer with Side-by-Side, Unified, and Git `.patch` modes, intra-line token highlighting, unchanged context folding, whitespace/case/blank-line filters, JSON key normalization, hunk navigation, and drag-and-drop file import
- **HTML Tag Stripper**: Strip tags and extract readable plain text from HTML, with block-element newlines, HTML entity decoding, link/image extraction, tag whitelisting, and whitespace formatting
- **Regex Tester & Evaluator**: Real-time syntax highlight matching, capture group inspection, substitution, preset library, and multi-language code generation
- **Text Inspector & Case Converter**: Character/word/line/byte statistics and programming casing conversions

### Network
- **LAN Device & Service Scanner**: Unprivileged async Rust LAN discovery tool featuring automatic local interface/CIDR detection, concurrent TCP knock sweeps (identifying alive hosts via both open sockets and `ConnectionRefused`), pre/post ARP neighbor table diffing with IEEE OUI vendor lookup, pure-Rust mDNS reverse PTR resolution, optional SSH/HTTP banner & page title grabbing, one-click web service links, and Markdown / CSV / JSON inventory exports
- **HTTP Load Benchmark**: Concurrent HTTP stress & latency benchmarking powered by a Rust async worker pool (`wrk` / `hey` style), supporting fixed-request or fixed-duration runs, Keep-Alive pooling, live progress, QPS/bandwidth, P50/P90/P95/P99 percentiles, 10-bucket latency histogram, Markdown summary export, and equivalent `hey` / `oha` CLI commands
- **REST API Client**: Lightweight HTTP/REST debugger with Query params, Bearer/Basic/API Key auth, JSON & form bodies, local history, and CORS-free Tauri native `reqwest` transport (plus offline mock echo), supporting direct cURL paste/import and `cURL` / `fetch` / `axios` / Python / Go / Rust snippet conversion
- **HTTP Status Codes Reference**: Complete RFC 9110 & Nginx / Cloudflare HTTP status code guide with instant search, REST API status advisor, root causes, troubleshooting checklists, cache/retry semantics, and header filtering
- **CIDR / Subnet Calculator**: IPv4 & IPv6 CIDR subnet breakdown, netmask/wildcard conversion, 32-bit binary bit map, subnet splitting, and IP membership & CIDR overlap checking
- **WebSocket & SSE Tester**: Full-duplex WebSocket debugging with heartbeat keepalive and binary Hex frames, plus GET/POST SSE streaming with custom headers and real-time AI/text stream aggregation
- **Port Scanner & Process Inspector**: High-concurrency TCP port scanning, well-known service mapping, active local listening port conflict inspection, and process termination
- **HAR File Viewer**: Deep visual analysis of HTTP archive logs (.har), featuring waterfall timeline, headers, cookies, payload, response preview, and cURL export

## Installation

### Arch Linux (AUR)

```bash
yay -S devcrate
# or
paru -S devcrate
```

### macOS (Homebrew)

```bash
brew install --cask LongYinStudio/tap/devcrate
```

Or download `.dmg` installer from [Releases](https://github.com/LongYinStudio/DevCrate/releases/latest).

### Other Platforms

Download pre-built binaries from [Releases](https://github.com/LongYinStudio/DevCrate/releases/latest):

- Windows: `.exe`
- Linux: `.deb` / `.rpm`

## License

MIT
