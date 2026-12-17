# Changelog

这个文件记录项目的主要发布变更。

## [0.8.0] - 2026-12-17

### Added

- **新增 5 款开发者工具**：
  - **局域网设备扫描（`lan-scanner`）**：
    - 基于 Tauri Rust 原生异步引擎的无特权局域网扫描与服务发现工具，自动识别本机网卡与 `/24` 网段、并发 TCP Knock 扫段（识别开放端口及 `ConnectionRefused` 存活主机）、扫描前后 ARP 邻接表比对获取 MAC 与 IEEE OUI 厂商、纯 Rust mDNS（UDP 5353）主机名解析。
    - 支持抓取 SSH Banner / HTTP Server 与网页标题、一键打开内网 Web 控制台及导出 Markdown / CSV / JSON 资产清单。
  - **Linux `.desktop` & macOS LaunchAgent 生成器 (`launch-desktop-generator`)**：
    - 可视化生成 Linux Freedesktop `.desktop` 桌面快捷方式/自启项与 macOS `launchd` `.plist` 守护进程配置。
    - 支持 `Exec` 传参占位符、`Desktop Actions` / `MimeType`、`ProgramArguments` 自动分词、`StartCalendarInterval` / `WatchPaths`、现有配置导入反解、规则体检及 `desktop-file-validate` / `launchctl` 部署命令生成。
  - **SVG 徽章离线生成器 (`svg-badge-generator`)**：
    - 纯本地生成 `flat` / `flat-square` / `plastic` / `for-the-badge` / `social` 5 种 Shields.io 风格矢量徽章与多徽章墙，内置 20+ 技术栈图标、中英文混排自适应宽度与自动对比度文字色，支持导出 Inline SVG、离线 Data URI / Shields.io Markdown、HTML 与 `@3x` 高清 PNG。
  - **中文开发常用转换 (`chinese-converter`)**：
    - 集成 OpenCC 简繁与港台地区惯用词互转（带差异高亮）、`pinyin-pro` 汉字转拼音（多音词识别、百家姓模式、首字母、Ruby 注音与开发 Slug）及高精度人民币财务金额大写双向互转与票据拆位核对。
  - **颜色转换与调色板工作台 (`color-studio`)**：
    - 支持 `HEX` / `RGB` / `HSL` / `OKLCH` / `HSV` / `CMYK` / Android / SwiftUI 互转、2D 拾色板与屏幕吸色、最接近 Tailwind 色值匹配、OKLCH 50–950 感知色阶与 Tailwind v4 `@theme` / CSS 变量导出，以及 WCAG 2.1 & APCA 无障碍对比度校验与达标色一键推荐。
- **全局搜索升级为快捷命令面板弹出层 (`SearchModal`)**：
  - 将顶部搜索框升级为命令面板式快捷搜索弹窗，支持 `Ctrl/Cmd+K` 唤醒、最近使用与我的收藏直达、多关键词空格组合检索、键盘上下切换及回车直达工具。

## [0.7.0] - 2026-12-08

### Added

- **新增 5 款开发者工具**：
  - **JSON 转类型生成器 (`json-to-types`)**：
    - 粘贴 JSON / JSONC 响应数据，自动合并数组异构字段、推断可空属性与日期 / UUID / URL 等语义格式，一键生成 TypeScript 接口、Zod Schema、Go Struct、Rust Serde 结构体与 Python Pydantic 模型。
  - **REST API 调试器与 cURL 互转客户端 (`rest-client`)**：
    - 支持 GET/POST/PUT/PATCH/DELETE、Query 参数表、Bearer / Basic / API Key 鉴权、JSON / 表单请求体与本地历史记录。
    - 借助 Tauri Rust 原生 `reqwest` 通道绕过浏览器 CORS 并支持自定义敏感标头（内置离线 Mock 回显），支持直接粘贴/导入 DevTools cURL 并互转为 `cURL` / `fetch` / `axios` / Python / Go / Rust 代码片段。
  - **HTTP 并发压测器 (`http-benchmark`)**：
    - 基于 Tauri Rust 原生异步引擎的多协程 HTTP 压测工具（类 `wrk` / `hey`），支持固定请求数或固定时长、Keep-Alive 连接池与实时进度反馈。
    - 精准统计 QPS、带宽、P50 / P90 / P95 / P99 延迟分位数与 10 分桶直方图、状态码与错误明细，并支持导出 Markdown 报告及等价 `hey` / `oha` CLI 命令。
  - **IEEE-754 浮点数与位运算实验台 (`float-bitwise-lab`)**：
    - 支持 `float32` / `float64` 符号位、指数位与尾数位交互式翻转、基于 `BigInt` 的二进有理精确十进制还原与 `-1 / +1 ULP` 步进（直观拆解 `0.1 + 0.2 !== 0.3`）。
    - 集成 8 / 16 / 32 / 64 位位运算表达式求值器（支持 `~`、`&`、`|`、`^`、移位及 `popcnt` / `clz` / `ctz` / `rotl` / `rotr` / `bswap`）与 A / B / Result 对齐交互位矩阵。
  - **专业 EXIF 元数据查看器 (`exif-viewer`)**：
    - 纯本地逐字节解析 JPEG / PNG / WebP / HEIC / AVIF / TIFF 中的 TIFF IFD 标签与文件偏移、GPS 遥测定位与 WGS84 坐标网格、`IFD1` 内嵌缩略图、XMP / IPTC / ICC 色彩配置及 Stable Diffusion / ComfyUI AI 生成参数。
    - 提供隐私风险自动审计、JSON / CSV 报告导出及支持保留 ICC 色彩配置的无损隐私元数据剥离导出。
- **新增桌面端系统托盘集成**：
  - 启用 Tauri 2 `tray-icon` 特性并基于 RGBA 抗锯齿距离场遮罩生成圆角系统托盘图标。
  - 托盘菜单内置「我的收藏」子菜单与界面语言实时同步，并在桌面端设置页新增「关闭窗口时最小化到系统托盘」开关。

## [0.6.0] - 2026-11-26

### Added

- **新增 9 款开发者与运维实用工具**：
  - **Docker Compose 生成器 & `docker run` 互转 (`docker-compose`)**：
    - 可视化编排 `compose.yml` 多容器栈，支持 `docker run` CLI 与 Compose 双向互转、常见数据库/中间件服务模板、现有 `compose.yml` 导入反解、端口冲突与循环依赖校验及 `.env` 模板导出。
  - **SSH Config & 端口转发生成器 (`ssh-config`)**：
    - 可视化配置 `~/.ssh/config` 主机块、多账号 Git 密钥分流、`ProxyJump` 跳板机链路、`-L/-R/-D` 端口转发与 SOCKS5 隧道、连接多路复用、`Host *` 优先级校验，并同步生成 `ssh` / `scp` / `rsync` / `ssh-copy-id` 配套命令。
  - **Systemd `.service` 守护进程单元生成器 (`systemd-service`)**：
    - 可视化生成 Linux Systemd `.service` 文件，支持 `ExecStart`、`Restart` 策略、环境变量、`After/Requires` 依赖、Cgroup 资源限制与沙箱加固、System / `--user` 作用域切换、`.service` 导入反解及 `systemctl` / `journalctl` 命令生成。
  - **Systemd `.timer` 定时任务与 `OnCalendar` 预测器 (`systemd-timer`)**：
    - 配套可视化编排 `.timer` 与 `Type=oneshot` `.service` 存根，支持 `OnCalendar` 语法解析、Crontab 一键转译、未来 10 次触发时间线预测、`AccuracySec` / `RandomizedDelaySec` 防雪崩抖动及 `Persistent=true` 停机补跑策略。
  - **Linux 防火墙规则生成器 (`firewall-rule-generator`)**：
    - 统一配置端口放行/拦截、IPv4/IPv6 CIDR 白黑名单、防爆破限速与 NAT 端口转发规则，支持 UFW / firewalld / iptables 三引擎命令实时切换、`.sh` 脚本导出及高危 SSH 断连风险实时校验与一键补全。
  - **`.editorconfig` + Prettier 代码风格协同生成器 (`editorconfig-prettier`)**：
    - 全局同步生成 `.editorconfig`、`.prettierrc` (JSON/YAML/MJS) 与 `.prettierignore`，支持分文件/多语言例外规则、TypeScript 格式化实时效果预览、冲突检测、现有配置导入及 `.zip` 打包导出。
  - **Unicode / HTML 实体 / 转义字符与零宽字符检测 (`unicode-escape`)**：
    - 支持 JS/JSON (`\uXXXX` / `\u{XXXXX}`)、Python/C (`\xHH` / `\U`)、HTML 命名与数字实体、CSS 转义、`U+XXXX` 码点及 RFC 3492 Punycode 域名双向转换，内置零宽/方向控制/同形混淆字符高亮检测与一键清洗。
  - **程序员单位与带宽耗时计算器 (`dev-unit-converter`)**：
    - 支持 IEC (`GiB`) 与 SI (`GB`) 存储换算及差额对比、多链路速率下含协议损耗的传输耗时 (ETA) 预估、CSS `px`/`rem`/`em`/`vw`/`vh` 互转与批量转换，以及纳秒至周的时间/帧率预算换算。
  - **SemVer 版本范围测试器 (`semver-tester`)**：
    - 支持测试 npm / Cargo 语义化版本范围表达式（`^` / `~` / `-` / `||`），提供批量匹配排序、预发布规则验证、双版本变更等级与升级风险分析及 Bump 递增计算。

### Fixed & Improved

- **最小窗口 (`800×560`) 响应式布局全面修复**：
  - 优化 `ToolContainer` 与 `TextEditorBox` 窄屏滚动与工具栏换行策略，修复 `JwtParser`、`CodeDiff`、`HtmlStripper` 等双栏工具在窄屏纵向堆叠时向下溢出遮挡或裁切的问题。
  - 优化 `MimeTypes`、`ChmodCalculator`、`HarViewer` 与 `RegexTester` 在小窗口下的分栏断点、卡片排列与防竖排折行表现。

## [0.5.0] - 2026-11-18

### Added

- **新增 6 款实用开发者工具**：
  - **字体子集化 / 字体裁剪 (`font-subsetter`)**：
    - 基于 HarfBuzz WASM (`harfbuzz-subset.wasm`) 与 `woff2-encoder` / `fflate` 纯本地裁剪 TTF / OTF / WOFF / WOFF2 / TTC 字体，支持 Web Worker 异步处理。
    - 支持文本与源码文件字符提取、Unicode 范围解析、预设字符集、缺失字形检测与交互式字形表点选。
    - 支持 OpenType 排版特性 (`GSUB`/`GPOS`) 裁剪、Hinting 剥离、可变字体轴固化/缩窄、裁剪前后实时渲染对比及 `@font-face` / `unicode-range` / Base64 导出。
  - **代码 / 文本对比工具 (`code-diff`)**：
    - 基于 Myers Diff 算法提供左右并排、行内统一与标准 Git `.patch` 视图，支持行内词元级差异高亮、未变更代码折叠、空白/大小写/空行忽略、JSON 键排序归一化、变更块跳转及双侧文件拖拽导入。
  - **HTTP 状态码参考 (`http-status-codes`)**：
    - 全面收录 RFC 标准及 Nginx / Cloudflare 扩展 HTTP 状态码，提供高频速查、REST API 选码向导、常见成因、排查方案、可缓存/可重试标识与关联 Header 筛选。
  - **GitHub Actions 生成器 (`github-actions`)**：
    - 可视化编排 CI/CD 工作流，内置 Node.js / Rust / Python / Go / Docker / GitHub Pages / Tauri 等 8 套场景预设，支持触发器、Matrix 矩阵、权限矩阵、Actions 动作库、现有 `.yml` 导入反解及静态环路/权限检查。
  - **配置文件格式转换器 (`config-format-converter`)**：
    - 支持 JSON / JSONC、YAML、TOML、XML、INI、.env 与 .properties 之间的双向互转，具备输入格式自动识别、嵌套键展开/扁平化、类型推断、键名排序、语法错误行定位、文件导入导出及交互式树形结构预览。
  - **Nginx 配置生成器 (`nginx-config`)**：
    - 收录 nginx.org 官方全部 1009 条指令与 101 个模块，支持反向代理 / HTTPS / 负载均衡 / SPA / API 网关 / Stream 预设、可视化配置树、任意指令搜索添加与上下文校验、现有 `nginx.conf` 导入解析及格式化导出。

### Fixed & Improved

- **构建与发布流水线优化**：
  - 整合 Linux / macOS / Windows 三平台构建任务至统一的 `.github/workflows/release.yml` 流水线并自动按序发布 GitHub Release。

## [0.4.0] - 2026-11-13

### Added

- **新增 6 款实用开发者工具**：
  - **SVG 编辑器与格式化工具 (`svg-editor`)**：
    - 支持实时双栏/单栏预览、代码美化格式化与 SVGO 级精简压缩、ViewBox/尺寸规范化编辑及 SVG 转 PNG / Data URI / JSX / Vue 组件导出。
  - **Gitignore 规则生成器 (`gitignore-generator`)**：
    - 内置多语言、主流框架、IDE 及操作系统规则模板，支持多模板检索组合、规则去重合并与一键复制/下载 `.gitignore` 文件。
  - **文本 / 二进制转换器 (`text-binary-converter`)**：
    - 支持文本与二进制编码双向实时互转，支持 UTF-8 / ASCII 等编码方式、字节分组分隔符自定义及多种常用展示格式。
  - **图片与 Base64 双向转换器 (`image-base64-converter`)**：
    - 支持拖拽/选择图片或粘贴 Data URL / 纯 Base64 字符串即时双向转换与高清预览，支持魔数识别与 HTML `<img>` / CSS `url()` 提取及代码片段复制。
  - **WebSocket & SSE 测试器 (`ws-sse-tester`)**：
    - 集成 WebSocket 双向连接调试与 SSE (Server-Sent Events) 实时事件流监听，支持实时消息收发日志、筛选检索、预设 JSON 载荷与连接状态监控。
  - **CIDR / 子网计算器 (`cidr-calculator`)**：
    - 支持 IPv4 / IPv6 CIDR 精确子网划分与地址段聚合、掩码/主机数计算、VLSM 拆分规划及两网段重叠/包含关系校验。
- **新增 GitHub Release 版本更新检查与统一版本管理**：
  - 支持应用启动静默检查（带冷却周期与开关控制）及设置页手动检查 GitHub Releases 最新版本，支持展示更新日志、自动匹配当前平台安装包直链与忽略指定版本。
  - 在左下角侧边栏与设置页新增版本更新提醒指示。
  - 统一以 `package.json` 作为前端、Tauri 配置及打包元信息的单一版本真相源，并新增 `scripts/sync-version.mjs` 与 Rust 构建监听同步能力。

### Fixed & Improved

- **构建与版本一致性优化**：
  - 在 `src-tauri/build.rs` 中显式声明 `cargo:rerun-if-changed=../package.json`，解决仅修改 `package.json` 版本号时 Tauri 原生构建缓存未刷新的问题。
  - 完善全部新增工具及更新器模块的中英文双语 (`zh-CN` / `en-US`) 词条与 `vue-i18n` 占位符校验。

## [0.3.0] - 2026-10-31

### Added

- **新增网络工具大类与 2 款网络分析排查工具**：
  - **HAR 文件查看器 (`har-viewer`)**：
    - HTTP 抓包归档文件 (.har) 深度可视化分析与瀑布流 (Waterfall) 时序耗时拆解。
    - 完整查看请求/响应标头、Cookie、请求载荷 (Payload) 与响应预览（支持 JSON/XML 语法高亮与格式化）。
    - 支持一键生成对应的 cURL 终端请求命令，内置示例数据一键加载及文件拖拽解析。
  - **本地端口扫描与占用排查 (`port-scanner`)**：
    - 基于 Rust 原生多线程的高并发 TCP 端口连通性扫描与知名服务识别。
    - 本机活跃监听端口排查与冲突分析，支持查看绑定的系统 PID 与进程名，提供一键释放释放端口能力。
- **新增 4 款高频核心实用工具**：
  - **进制转换器 (`base-converter`)**：
    - 2 ~ 64 任意进制双向联动即时换算，全流程采用原生 `BigInt` 大数运算，无浮点数精度限制。
    - 提供 8/16/32/64 位交互式二进制位翻转矩阵，支持单比特独立点击翻转与按位取反、移位、反转等位运算。
    - 提供有符号/无符号整型表示（int8/16/32/64 与 uint8/16/32/64）换算与大小端序（Endianness）十六进制字节分解。
  - **HTML 标签去除工具 (`html-stripper`)**：
    - 智能剥离 HTML 标签并提取纯文本，支持块级元素转行、HTML 实体解码、超链接与图片提取策略、标签白名单及空白规整。
  - **正则表达式测试与代码生成器 (`regex-tester`)**：
    - 实时正则表达式语法高亮匹配、捕获组提取分析、执行耗时统计与文本替换。
    - 内置 14+ 组常用开发高频规则库与语法速查表，支持一键生成 JavaScript、Python、Go、Rust、Java、PHP 代码片段。
  - **Chmod 权限计算器 (`chmod-calculator`)**：
    - Linux / Unix 文件权限八进制（0755）、符号表示法（-rwxr-xr-x）与复选框矩阵即时双向互转。
    - 支持 SetUID、SetGID 与 Sticky Bit 特殊权限位，自动生成常用 chmod 命令及 umask 参考对照。

### Fixed & Improved

- **应用健壮性与稳定性防护**：
  - 在 `App.vue` 引入 `onErrorCaptured` 根级错误保护屏障（Error Boundary），捕获并优雅降级组件渲染异常，杜绝白屏卡死。
  - 修复 vue-i18n 消息保留字符导致的部分模式下占位符异常问题。
- **国际化与多语言适配**：
  - 全面补全中英文双语模式下所有新工具词条与提示文案覆盖。

## [0.2.0] - 2026-10-27

### Added

- **新增 3 款全新核心开发者实用工具**：
  - **JWT 解析与调试器 (`jwt-parser`)**：
    - 快速将 JWT Token 拆解为 Header 与 Payload 并进行 JSON 语法高亮展示。
    - 智能分析与解读标准声明（`exp`、`nbf`、`iat`、`iss`、`sub`、`aud`），实时显示过期倒计时或过去相对时间。
    - 支持本地 HMAC（HS256、HS384、HS512）对称密钥签名验证，数据纯本地运算，守护鉴权机密。
  - **Cron 表达式生成与解析器 (`cron-parser`)**：
    - 5 段式标准 Cron 表达式的精准语法校验与流畅自然语言人话解读。
    - 未来运行时间计划模拟器：预测未来 5 次、10 次甚至 20 次执行时刻，毫秒级即时推演。
    - 可视化互动构造器：支持对分、时、日、月、周 5 个维度通过下拉配置实时组合表达式。
    - 内置常用调度模板库（每小时、工作日早九晚六、每日午夜、每季初等），一键快速填入。
  - **MIME 类型查询与文件探查器 (`mime-types`)**：
    - 收录 80+ 种高频核心 MIME 媒体类型（涵盖 Web、音视频、文档、字体、归档、3D模型）。
    - 扩展名 $\leftrightarrow$ MIME 媒体类型双向检索，支持中英文用途描述模糊过滤与分类标签筛选。
    - 文件智能探查器（File Detective）：支持直接输入文件名或拖拽本地文件瞬时推断 Content-Type 与字符集声明。
    - 提供一键复制 MIME、完整 Header 及展开 Nginx `mime.types`、Node.js 与 Python 服务端配置代码片段。
- **JSON 格式化工具深度重构与体验优化**：
  - 新增交互式树形结构预览器（`JsonTreeView`），支持任意层级展开/折叠、悬浮路径定位与单节点一键复制。
  - 新增智能语法容错修复能力，一键纠正单引号、尾部多余逗号、无引号键名等脏数据。
  - 新增左右分栏 (Split)、上下堆叠 (Stack) 与仅输出 (Output) 三种视图布局切换。
  - 新增动态行号显示与精准错误行高亮指示，全面优化编辑器高度自适应，消除大屏幕下的留白空间。
- **组件与交互体系现代化升级**：
  - **全新通用下拉选择组件 (`CustomSelect.vue`)**：全面替换全局原生 `<select>` 控件，解决 Linux WebKitGTK 下原生灰色控件不协调问题，适配深浅主题。
  - **主题与动效优化**：优化深浅主题切换时的平滑过渡动效，提升图标悬停与操作细节反馈。

## [0.1.0] - 2026-10-26

### Added

- **项目初始化与核心架构搭建**：
  - 基于 **Tauri 2 + Vue 3 + TypeScript + Tailwind CSS** 搭建跨平台本地离线开发者工具箱基础架构。
  - 设计模块化与插件化工具注册机制 (`src/tools/registry.ts`)，工具独立解耦，支持低成本横向扩展。
  - 提供标准化工具容器 (`ToolContainer`)、通用多功能文本编辑组件 (`TextEditorBox`) 与带动画反馈的复制组件 (`CopyButton`)。
- **系统级基础能力**：
  - **主题模式切换**：支持浅色明亮 (Light)、深色暗黑 (Dark) 及跟随操作系统 (System) 三种主题色彩模式，配置自动持久化存储。
  - **多语言国际化 (i18n)**：完整支持简体中文 (`zh-CN`) 与英文 (`en-US`)，实现界面文本与工具元信息 100% 覆盖。
  - **全局快捷搜索与收藏体系**：支持全局快捷键 `Ctrl+K` / `⌘K` 快速聚焦搜索，支持按工具名称、简介和拼音关键词即时过滤；支持一键加星收藏与卡片式仪表盘总览。
  - **自适应侧边栏导航**：支持侧边栏展开与折叠紧凑模式，收起时图标与高亮背景严格几何居中对齐，顶栏支持联动展开。
- **内置首批 7 款高频实用工具**：
  - **JSON 格式化 / 校验**：支持 2/4 格空格与 Tab 缩进美化、单行压缩、双引号转义/反转义及 JSON 语法实时高亮报错定位。
  - **Base64 文本编解码**：支持 UTF-8 安全转码（中文不乱码）、URL-Safe 模式切换与实时双向同步。
  - **URL 编解码**：支持 `encodeURI` 与 `encodeURIComponent` 两种模式自由切换及 Query 参数快速解析。
  - **Unix 时间戳转换**：支持当前时间动态流逝时钟（可暂停）、秒/毫秒戳互转、本地时间/UTC/ISO 8601 双向精准换算。
  - **UUID / 随机生成器**：批量生成 UUID v4、大小写/连字符选项，额外支持高强度安全随机密码与 Token 生成。
  - **Hash 哈希散列计算器**：利用 Web Crypto 原生硬件加速，秒算 MD5、SHA-1、SHA-256、SHA-384、SHA-512。
  - **文本分析与命名风格转换**：字符/词数/行数/字节统计，支持 camelCase、PascalCase、snake_case、kebab-case、CONSTANT_CASE 等主流命名法一键转换。
- **桌面原生配置与自动化构建**：
  - 设计并引入 DevCrate 官方专属品牌 Logo。
  - 生成包含 16px 至 512px 全尺寸带 Alpha 通道的桌面全平台图标（Windows `.ico`、macOS `.icns`、Linux/窗口 `.png`）。
  - 配置 Windows NSIS 安装包自定义 `installerIcon` 与中文字符支持。
  - 配置 GitHub Actions 跨平台自动化编译与打包流水线（Ubuntu、macOS、Windows）。
