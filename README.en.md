# Cursor Usage StatusBar

English | [中文](./README.md)

Display your Cursor AI usage quota directly in the editor status bar.

## Features

- **Real-time Usage Display** — Shows included request usage (e.g. `⚡ 91/500`), auto-switches to on-demand balance when quota is exhausted (e.g. `💰 $0/$120`)
- **Model Monitoring** — Detects current AI model in real-time, warns about high-cost states like Max Mode and Thinking Mode
- **Progress Bar Tooltip** — Hover for detailed usage progress bar, reset date, model parameters, and more
- **Auto/Manual Refresh** — Configurable auto-refresh interval (default: 5 min), smart refresh on window focus, manual refresh with 30s cooldown
- **Chinese/English Toggle** — Switch between Chinese and English UI language in settings, takes effect immediately
- **Quick Action Menu** — Click status bar for quick access to refresh, dashboard, and settings
- **Simple Setup** — Just one Cookie to configure, no additional setup required

## Installation

Download the latest `.vsix` file from [Releases](https://github.com/Achilles822/cursor-usage/releases), then run:

```bash
code --install-extension cursor-usage-statusbar-x.x.x.vsix
```

Or in the editor: Extensions panel → `...` → Install from VSIX.

## Configuration

| Setting | Default | Description |
|---------|---------|-------------|
| `cursorUsage.cookie` | `""` | WorkosCursorSessionToken cookie value |
| `cursorUsage.refreshInterval` | `300` | Auto-refresh interval in seconds (min: 60) |
| `cursorUsage.language` | `"zh"` | UI language: `zh` Chinese / `en` English |
| `cursorUsage.statusBarAlignment` | `"right"` | Status bar position: `left` or `right` |
| `cursorUsage.statusBarPriority` | `100` | Status bar ordering priority. Higher values place the item closer to the edge (further left when left-aligned, further right when right-aligned). Adjust to control relative position among other status bar items. |

### How to Get the Cookie

1. Open [cursor.com](https://cursor.com) in your browser and sign in
2. Open DevTools → Application → Cookies → `cursor.com`
3. Find `WorkosCursorSessionToken`, copy its value (URL decode it)
4. Paste into `cursorUsage.cookie` setting

## Development

```bash
npm install     # Install dependencies
npm run build   # Build
npm run package # Package .vsix
```

## License

MIT
