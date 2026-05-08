# Cursor Usage StatusBar

在编辑器状态栏直接显示 Cursor AI 用量配额。

Display your Cursor AI usage quota directly in the editor status bar.

## 功能特性 / Features

- **用量实时展示** — 状态栏显示已用/总量（如 `⚡ 91/500`），配额耗尽后自动切换为按量计费余额（如 `💰 $0/$120`）
- **当前模型监控** — 实时检测当前使用的 AI 模型，显示 Max 模式、Thinking 模式等高消耗状态警告
- **进度条 Tooltip** — 悬停显示详细用量进度条、重置日期、模型参数等完整信息
- **自动/手动刷新** — 可配置自动刷新间隔（默认 5 分钟），窗口聚焦时智能刷新，支持手动刷新（带冷却保护）
- **中英双语切换** — 支持中文/英文界面语言，在设置中一键切换，即时生效
- **快捷操作菜单** — 点击状态栏弹出菜单，快速刷新、打开 Dashboard、进入设置
- **零配置认证** — 仅需配置 Cookie，从 Cursor 本地存储读取认证信息

---

- **Real-time Usage Display** — Shows included request usage (e.g. `⚡ 91/500`), auto-switches to on-demand balance when quota is exhausted (e.g. `💰 $0/$120`)
- **Model Monitoring** — Detects current AI model in real-time, warns about high-cost states like Max Mode and Thinking Mode
- **Progress Bar Tooltip** — Hover for detailed usage progress bar, reset date, model parameters, and more
- **Auto/Manual Refresh** — Configurable auto-refresh interval (default: 5 min), smart refresh on window focus, manual refresh with cooldown
- **Chinese/English Toggle** — Switch between Chinese and English UI language in settings, takes effect immediately
- **Quick Action Menu** — Click status bar for quick access to refresh, dashboard, and settings
- **Zero-config Auth** — Just set your Cookie, reads authentication from local Cursor storage

## 安装 / Installation

从 [Releases](https://github.com/Achilles822/cursor-usage/releases) 页面下载最新的 `.vsix` 文件，然后执行：

```bash
code --install-extension cursor-usage-statusbar-x.x.x.vsix
```

## 配置项 / Configuration

| 配置项 Setting | 默认值 Default | 说明 Description |
|---------|---------|-------------|
| `cursorUsage.cookie` | `""` | WorkosCursorSessionToken cookie 值 |
| `cursorUsage.refreshInterval` | `300` | 自动刷新间隔（秒，最小 60） |
| `cursorUsage.language` | `"zh"` | 界面语言：`zh` 中文 / `en` English |
| `cursorUsage.statusBarAlignment` | `"right"` | 状态栏位置：`left` 左侧 / `right` 右侧 |
| `cursorUsage.statusBarPriority` | `100` | 状态栏优先级 |

### Cookie 获取方式

1. 浏览器打开 [cursor.com](https://cursor.com) 并登录
2. 打开 DevTools → Application → Cookies → `cursor.com`
3. 找到 `WorkosCursorSessionToken`，复制其值（需 URL decode）
4. 粘贴到设置项 `cursorUsage.cookie` 中

## 工作原理 / How It Works

1. 通过配置的 Cookie 调用 Cursor Dashboard API 获取当前周期用量
2. 读取本地 SQLite 数据库（`state.vscdb`）实时监控当前使用的 AI 模型及参数
3. 在状态栏以图标和颜色展示用量与模型信息，高消耗模式时显示警告
4. 点击状态栏可刷新、打开 Dashboard 或调整设置

## 开发 / Development

```bash
# 安装依赖
npm install

# 构建
npm run build

# 打包 .vsix
npm run package
```

## License

MIT
