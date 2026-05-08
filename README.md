# Cursor Usage StatusBar

[English](./README.en.md) | 中文

在编辑器状态栏直接显示 Cursor AI 用量配额。

## 功能特性

- **用量实时展示** — 状态栏显示已用/总量（如 `⚡ 91/500`），配额耗尽后自动切换为按量计费余额（如 `💰 $0/$120`）
- **当前模型监控** — 实时检测当前使用的 AI 模型，显示 Max 模式、Thinking 模式等高消耗状态警告
- **进度条 Tooltip** — 悬停显示详细用量进度条、重置日期、模型参数等完整信息
- **自动/手动刷新** — 可配置自动刷新间隔（默认 5 分钟），窗口聚焦时智能刷新，支持手动刷新（带 30 秒冷却保护）
- **中英双语切换** — 支持中文/英文界面语言，在设置中一键切换，即时生效
- **快捷操作菜单** — 点击状态栏弹出菜单，快速刷新、打开 Dashboard、进入设置
- **简单配置** — 仅需配置一个 Cookie 即可使用，无需其他额外设置

## 安装

从 [Releases](https://github.com/Achilles822/cursor-usage/releases) 页面下载最新的 `.vsix` 文件，然后执行：

```bash
code --install-extension cursor-usage-statusbar-x.x.x.vsix
```

或在编辑器中：扩展面板 → `...` → 从 VSIX 安装。

## 配置项

| 配置项 | 默认值 | 说明 |
|--------|--------|------|
| `cursorUsage.cookie` | `""` | WorkosCursorSessionToken cookie 值 |
| `cursorUsage.refreshInterval` | `300` | 自动刷新间隔（秒），最小 60 |
| `cursorUsage.language` | `"zh"` | 界面语言：`zh` 中文 / `en` English |
| `cursorUsage.statusBarAlignment` | `"right"` | 状态栏位置：`left` 左侧 / `right` 右侧 |
| `cursorUsage.statusBarPriority` | `100` | 状态栏排列优先级，数值越大在状态栏中越靠边（左对齐时越靠左，右对齐时越靠右），可通过调整此值控制与其他状态栏项目的相对位置 |

### Cookie 获取方式

1. 浏览器打开 [cursor.com](https://cursor.com) 并登录
2. 打开 DevTools → Application → Cookies → `cursor.com`
3. 找到 `WorkosCursorSessionToken`，复制其值（需 URL decode）
4. 粘贴到设置项 `cursorUsage.cookie` 中

## 开发

```bash
npm install     # 安装依赖
npm run build   # 构建
npm run package # 打包 .vsix
```

## License

MIT
