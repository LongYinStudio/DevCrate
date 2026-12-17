# DevCrate

<div align="center">
  <img src="./public/logo.png" alt="DevCrate Logo" width="80" height="80" />
  <p>现代跨平台本地离线开发者工具箱，基于 Tauri 2 与 Vue 3 构建。</p>
  <p>所有工具纯本地运行，零网络依赖，保障数据隐私安全。</p>
  <p>
    简体中文 | <a href="./README.en-US.md">English</a>
  </p>
</div>

## 截图

| ![](.github/assets/1.png) | ![](.github/assets/2.png) |
| ------------------------- | ------------------------- |
| ![](.github/assets/3.png) | ![](.github/assets/4.png) |

## 内置工具

### 格式化工具
- **JSON 格式化 / 校验**：缩进美化、单行压缩、转义处理、树形视图与语法智能修复
- **SVG 编辑器与格式化**：实时矢量画布预览、XML 代码美化与极速压缩、设计软件垃圾元数据清理、尺寸/色彩/几何微调、位图高倍导出及 React / Vue / Data URI 多端代码生成

### 编码与解码
- **Unicode / HTML 实体 / 转义字符与零宽字符检测**：支持 JS/JSON (`\uXXXX` / `\u{XXXXX}`)、Python/C (`\xHH` / `\U`)、HTML 命名与数字实体、CSS 转义、`U+XXXX` 码点及 RFC 3492 Punycode 域名双向互转，并内置零宽字符/双向覆写/同形字符高亮检测与一键清洗
- **JWT 解析器**：Token 结构反解、标准声明过期分析与本地 HMAC 签名校验
- **Base64 编解码**：支持 UTF-8 字符集与 URL-Safe 模式
- **URL 编解码**：支持完整 URI 与组件参数模式，Query 参数实时解析

### 转换器
- **中文开发常用转换（简繁 / 拼音 / 金额大写）**：集成 OpenCC 简繁与港台地区惯用词互转（带差异高亮）、`pinyin-pro` 汉字转拼音（多音词识别、百家姓模式、首字母、Ruby 注音与开发 Slug）及高精度人民币财务金额大写双向互转与票据拆位核对
- **颜色转换与调色板工作台**：支持 `HEX` / `RGB` / `HSL` / `OKLCH` / `HSV` / `CMYK` / Android / SwiftUI 互转、2D 拾色板与屏幕吸色、最接近 Tailwind 色值匹配、OKLCH 50–950 感知色阶与 Tailwind v4 `@theme` / CSS 变量导出，以及 WCAG 2.1 & APCA 无障碍对比度校验与达标色一键推荐
- **专业 EXIF 元数据查看器**：纯本地逐字节解析 JPEG / PNG / WebP / HEIC / AVIF / TIFF 的 EXIF IFD 标签偏移、GPS 遥测定位、IFD1 内嵌缩略图、XMP / IPTC / ICC 色彩配置及 Stable Diffusion / ComfyUI 提示词，提供隐私风险审计并支持无损抹除敏感元数据导出
- **IEEE-754 浮点数与位运算实验台**：支持 `float32` / `float64` 符号位/指数位/尾数位交互翻转、`BigInt` 二进有理精确十进制还原与 ULP 步进（直观拆解 `0.1 + 0.2 !== 0.3`），并集成 8~64 位位运算表达式求值与位矩阵
- **JSON → TypeScript / Zod / Go / Rust / Pydantic 类型生成器**：粘贴 JSON / JSONC 响应数据，自动合并数组异构字段、识别可空属性及日期/UUID/URL 格式，一键生成 TypeScript 接口、Zod Schema、Go Struct、Rust Serde 结构体与 Python Pydantic 模型
- **程序员单位与带宽耗时计算器**：支持 IEC (`GiB`)/SI (`GB`) 存储换算与差额对照、网络带宽矩阵与含协议损耗的文件传输耗时预估、CSS `px`/`rem`/`em`/`vw`/`vh` 互转及批量 `px → rem`、纳秒至周时间精度与 `Hz`/`FPS` 帧预算换算
- **字体子集化 / 字体裁剪**：基于 HarfBuzz WASM 本地裁剪 TTF / OTF / WOFF / WOFF2 / TTC 字体，支持文本与源码字符提取、Unicode 范围与高频预设、缺失字形检测、字形表点选、可变字体轴固化/缩窄、OpenType 特性与 Hinting 优化、裁剪前后实时渲染对比及 `@font-face` / `unicode-range` / Base64 导出
- **配置文件格式转换器**：支持 JSON / JSONC、YAML、TOML、XML、INI、.env 与 .properties 之间的双向互转，具备输入格式自动识别、嵌套键展开/扁平化、类型推断、键名排序、语法错误行定位、文件导入导出及交互式树形结构预览
- **图片 ↔ Base64 转换器**：图片与 Base64 / Data URI 双向无损互转，支持拖拽上传、剪贴板直接贴图、WebP/JPEG 重编码压缩、HTML/CSS/Markdown 片段生成及魔数自动识别还原下载
- **文本 / 二进制转换器**：支持 UTF-8、ASCII、UTF-16 编码的文本与二进制比特流双向实时互转，支持自定义分隔符、0b 前缀、8 位补零及逐字符字节对照透视
- **进制转换器**：支持 2 ~ 64 任意进制互转与 BigInt 大数精度，提供二进制交互位图矩阵、有符号/无符号整型与大小端序拆解
- **Chmod 权限计算器**：八进制 (0755)、符号表示法 (-rwxr-xr-x) 与复选框矩阵即时互转，支持特殊权限位与命令生成
- **MIME 类型查询**：文件扩展名与 MIME 媒体类型双向检索，支持文件推断与 HTTP 标头复制
- **Unix 时间戳转换**：实时时钟、秒与毫秒时间戳、本地时间与 UTC/ISO 8601 双向换算

### 生成器
- **Linux `.desktop` & macOS LaunchAgent 生成器**：可视化生成 Linux Freedesktop 桌面快捷方式 / 开机自启（`.desktop`）与 macOS `launchd` 后台任务 / 定时守护进程（`.plist`），支持 `Exec` 传参占位符、`Desktop Actions` / `MimeType` 关联、`ProgramArguments` 自动分词、`StartCalendarInterval` / `WatchPaths`、现有配置文件导入反解、规则体检及 `desktop-file-validate` / `launchctl` 部署命令生成
- **SVG 徽章离线生成器（Shields.io 风格）**：纯本地生成 `flat` / `flat-square` / `plastic` / `for-the-badge` / `social` 5 种风格矢量徽章与多徽章墙，内置 20+ 常用技术栈图标、中英文混排自适应宽度与自动对比度文字色，支持一键导出 Inline SVG、离线 Data URI / Shields.io Markdown、HTML 与 `@3x` 高清 PNG
- **`.editorconfig` + Prettier 代码风格协同生成器**：同步生成规范的 `.editorconfig`、`.prettierrc`（JSON/YAML/MJS）与 `.prettierignore`，支持缩进与换行符全局协同、分语言/文件例外规则、Live 格式化效果预览、Markdown/Makefile 冲突检测及一键打包 `.zip` 导出
- **Linux 防火墙规则生成器（`ufw` / `firewalld` / `iptables`）**：可视化配置端口放行/拦截、来源 IP/CIDR 白名单与黑名单、防爆破限速及 NAT 端口转发规则，支持三引擎命令一键切换生成、`.sh` 脚本导出、常见运维/应急回滚命令及实时 SSH 端口防断连校验与一键补全
- **Systemd `.timer` 定时任务与 `OnCalendar` 预测器**：可视化生成 Linux `.timer` 与配套 `.service` 存根，支持 `OnCalendar` 语法校验、Crontab 一键转译、未来 10 次触发时间线预测、`AccuracySec` / `RandomizedDelaySec` 防雪崩抖动及 `systemd-analyze calendar` 命令生成
- **Systemd `.service` 守护进程单元生成器**：可视化生成 Linux `.service` 文件，配置 `ExecStart`、工作目录、运行用户、`Restart` 策略、环境变量、`After/Requires` 依赖、资源限制与沙箱加固，支持 System / `--user` 作用域、现有 `.service` 导入反解及配套 `systemctl` / `journalctl` 命令生成
- **SSH Config & 端口转发生成器**：可视化编排 `~/.ssh/config` 主机配置、多账号 Git 密钥分流、`ProxyJump` 跳板机链路、`-L/-R/-D` 端口转发与 SOCKS5 隧道、连接多路复用、`Host *` 优先级校验，并同步生成配套 `ssh` / `scp` / `rsync` / `ssh-copy-id` 命令
- **Docker Compose 生成器 & `docker run` 互转**：可视化编排 `compose.yml` 多容器栈，支持 `docker run` CLI 与 Compose 双向互转、常见数据库/中间件服务库、现有 `compose.yml` 导入解析、端口冲突/循环依赖检查及 `.env` 模板导出
- **GitHub Actions 生成器**：可视化编排 CI/CD 工作流，内置 Node.js/Rust/Python/Go/Docker/GitHub Pages/Tauri 等 8 套场景预设，支持触发器、Matrix 矩阵、权限矩阵、Actions 动作库、现有 `.yml` 导入反解及静态环路/权限检查
- **Nginx 配置生成器**：收录 nginx.org 官方全部 1009 条指令与 101 个模块，支持反向代理/HTTPS/负载均衡/SPA/API 网关/Stream 预设、可视化配置树、任意指令搜索添加与上下文校验、现有 `nginx.conf` 导入解析及格式化导出
- **Gitignore 生成器**：涵盖主流编程语言、前端/后端框架、开发工具与操作系统的多技术栈 .gitignore 忽略规则快速生成、智能合并、规则去重与定制导出
- **Cron 表达式生成 / 解析**：自然语言解读、未来执行时间预测与可视化参数构建
- **Hash 计算器**：原生硬件加速计算 MD5、SHA-1、SHA-256、SHA-384、SHA-512
- **UUID / 密码生成器**：批量生成 UUID v4、自定义规则高强度随机密码与 Token

### 文本处理
- **SemVer 版本范围测试器**：测试 npm / Cargo 语义化版本范围表达式（`^` / `~` / `-` / `||`），支持批量版本匹配排序、预发布规则验证、双版本对比与升级风险分析及 Bump 递增计算
- **代码 / 文本对比工具**：基于 Myers Diff 算法提供左右并排、行内统一与标准 Git `.patch` 视图，支持行内词元级差异高亮、未变更代码折叠、空白/大小写/空行忽略、JSON 键排序归一化、变更块跳转及双侧文件拖拽导入
- **HTML 标签去除**：智能剥离标签并提取清晰易读的纯文本，支持块级换行、HTML 实体解码、超链接与图片提取、标签白名单及空白规整
- **正则表达式测试器**：实时语法高亮匹配、捕获组拆解分析、正则文本替换、常用高频规则库及多语言代码生成
- **文本分析与命名风格转换**：字符/词数/行数/字节统计，支持主流编程命名法互转

### 网络工具
- **局域网设备扫描（LAN Scanner）**：基于 Tauri Rust 原生异步并发引擎的无特权局域网发现工具，自动识别本机网卡与 `/24` 网段、并发 TCP Knock 扫段（区分拒绝连接与超时以发现防火墙主机）、扫描前后 ARP 邻接表比对获取 MAC 与 IEEE OUI 厂商、纯 Rust mDNS（UDP 5353）主机名解析，并支持抓取 SSH Banner、HTTP Server 头与网页 Title 及一键打开内网 Web 控制台或导出 Markdown / CSV / JSON 资产清单
- **HTTP 并发压测器**：基于 Tauri Rust 原生异步引擎的多协程 HTTP 压测工具（类 `wrk` / `hey`），支持固定请求数或固定时长、Keep-Alive 连接池、实时进度反馈，精准统计 QPS、P50/P90/P95/P99 延迟分布直方图与状态码/错误明细，并支持导出 Markdown 报告及等价 `hey` / `oha` 命令
- **REST API 调试器**：支持 GET/POST/PUT/PATCH/DELETE、Query 参数表、Bearer/Basic/API Key 鉴权、JSON/表单请求体与本地历史记录；Tauri 原生通道支持绕过浏览器 CORS 与自定义敏感标头（含离线 Mock 回显），支持直接粘贴或导入 DevTools cURL 并互转为 `cURL` / `fetch` / `axios` / Python / Go / Rust 代码
- **HTTP 状态码参考**：全面收录 RFC 标准及 Nginx / Cloudflare 扩展 HTTP 状态码，提供高频速查、REST API 选码向导、常见成因、排查方案、可缓存/可重试标识与关联 Header 筛选
- **CIDR / 子网计算器**：IPv4 / IPv6 CIDR 网段拆解、掩码与反掩码换算、32 位网络/主机二进制位图、子网切分及 IP 归属与网段重叠检测
- **WebSocket & SSE 测试器**：支持 WebSocket 全双工消息收发、定时心跳保活、Hex 二进制帧调试，以及支持自定义 Headers 与 GET/POST 的 SSE 事件流与 AI 文本流聚合预览
- **端口扫描与占用排查**：高并发 TCP 端口连通性探测、知名服务识别，本机活跃监听端口排查及占用进程一键释放
- **HAR 文件查看器**：HTTP 抓包归档文件 (.har) 深度可视化分析，支持瀑布流、请求/响应标头、载荷、Cookie、时序耗时与 cURL 生成

## 安装

### Arch Linux (AUR)

```bash
yay -S devcrate
# 或
paru -S devcrate
```

### macOS (Homebrew)

```bash
brew install --cask LongYinStudio/tap/devcrate
```

也可以从 [Releases](https://github.com/LongYinStudio/DevCrate/releases/latest) 下载 `.dmg` 安装包。

### 其他平台

前往 [Releases](https://github.com/LongYinStudio/DevCrate/releases/latest) 下载对应平台的安装包：

- Windows: `.exe`
- Linux: `.deb` / `.rpm`

## License

MIT
