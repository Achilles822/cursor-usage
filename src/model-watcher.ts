import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { execFile } from 'child_process';

export interface ModelState {
  modelName: string;
  displayName: string;
  maxMode: boolean;
  thinking: boolean;
  effort: string;
  isHighCost: boolean;
  costLabel: string;
}

interface ModelConfig {
  modelName: string;
  maxMode: boolean;
  selectedModels?: Array<{
    modelId: string;
    parameters?: Array<{ id: string; value: string }>;
  }>;
}

export class ModelWatcher {
  private timer: ReturnType<typeof setInterval> | null = null;
  private globalDbPath: string;
  private betterSqlitePath: string;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private checking = false;
  private started = false;
  private watchTarget: string | null = null;

  private _state: ModelState | null = null;
  private _onDidChange = new vscode.EventEmitter<ModelState | null>();
  readonly onDidChange = this._onDidChange.event;

  get state(): ModelState | null { return this._state; }

  constructor(private context: vscode.ExtensionContext) {
    this.globalDbPath = this.getGlobalDbPath();
    this.betterSqlitePath = path.join(context.extensionPath, 'vendor', 'better-sqlite3');
  }

  start(): void {
    if (this.started) return;
    if (!fs.existsSync(this.globalDbPath)) return;
    this.started = true;

    this.checkModel();
    this.watchDbFile();
    this.timer = setInterval(() => this.checkModel(), 60_000);
  }

  private watchDbFile(): void {
    const walPath = this.globalDbPath + '-wal';
    this.watchTarget = fs.existsSync(walPath) ? walPath : this.globalDbPath;

    fs.watchFile(this.watchTarget, { interval: 1000 }, (curr, prev) => {
      if (curr.mtimeMs !== prev.mtimeMs || curr.size !== prev.size) {
        if (this.debounceTimer) clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => this.checkModel(), 500);
      }
    });
  }

  private getGlobalDbPath(): string {
    const platform = process.platform;
    let base: string;
    if (platform === 'win32') {
      base = process.env.APPDATA || path.join(process.env.USERPROFILE || '', 'AppData', 'Roaming');
    } else if (platform === 'darwin') {
      base = path.join(process.env.HOME || '', 'Library', 'Application Support');
    } else {
      base = process.env.XDG_CONFIG_HOME || path.join(process.env.HOME || '', '.config');
    }
    return path.join(base, 'Cursor', 'User', 'globalStorage', 'state.vscdb');
  }

  private getNodePath(): string {
    const cursorDir = path.dirname(process.execPath);
    if (process.platform === 'win32') {
      const helperNode = path.join(cursorDir, 'resources', 'app', 'resources', 'helpers', 'node.exe');
      if (fs.existsSync(helperNode)) return helperNode;
    } else if (process.platform === 'darwin') {
      const helperNode = path.join(cursorDir, '..', 'Resources', 'app', 'resources', 'helpers', 'node');
      if (fs.existsSync(helperNode)) return helperNode;
    } else {
      const helperNode = path.join(cursorDir, 'resources', 'app', 'resources', 'helpers', 'node');
      if (fs.existsSync(helperNode)) return helperNode;
    }
    return 'node';
  }

  private checkModel(): void {
    if (this.checking) return;
    this.checking = true;

    const scriptPath = path.join(this.context.extensionPath, 'scripts', 'query-model.js');
    const nodePath = this.getNodePath();

    execFile(nodePath, [scriptPath, this.betterSqlitePath, this.globalDbPath], {
      timeout: 5000,
      windowsHide: true,
    }, (err, stdout) => {
      this.checking = false;
      if (err || !stdout?.trim()) {
        if (this._state !== null) {
          this._state = null;
          this._onDidChange.fire(null);
        }
        return;
      }

      try {
        const mc: ModelConfig = JSON.parse(stdout.trim());
        this.applyModelConfig(mc);
      } catch {}
    });
  }

  private applyModelConfig(mc: ModelConfig): void {
    if (!mc?.modelName) {
      this._state = null;
      this._onDidChange.fire(null);
      return;
    }

    let thinking = false;
    let effort = '';
    if (mc.selectedModels?.length) {
      const params = mc.selectedModels[0].parameters || [];
      for (const p of params) {
        if (p.id === 'thinking') thinking = p.value === 'true';
        if (p.id === 'effort') effort = p.value;
      }
    }

    const maxMode = !!mc.maxMode;
    const isHighCost = maxMode || thinking;
    let costLabel = '';
    if (maxMode && thinking) costLabel = 'MAX+Think';
    else if (maxMode) costLabel = 'MAX';
    else if (thinking) costLabel = 'Thinking';

    const newState: ModelState = {
      modelName: mc.modelName,
      displayName: this.shortenModelName(mc.modelName),
      maxMode,
      thinking,
      effort,
      isHighCost,
      costLabel,
    };

    const changed = JSON.stringify(this._state) !== JSON.stringify(newState);
    this._state = newState;
    if (changed) this._onDidChange.fire(newState);
  }

  private shortenModelName(name: string): string {
    const map: Record<string, string> = {
      'claude-opus-4-6': 'Opus 4.6',
      'claude-opus-4-7': 'Opus 4.7',
      'claude-sonnet-4-6': 'Sonnet 4.6',
      'claude-4.6-sonnet-medium-thinking': 'Sonnet-T',
      'composer-2': 'Auto',
      'composer-2-fast': 'Auto-F',
      'composer-1.5': 'Auto-1.5',
      'gpt-5.5': 'GPT-5.5',
      'gpt-4.1': 'GPT-4.1',
      'gpt-4.1-mini': 'GPT-4.1m',
      'gemini-3-pro': 'Gemini 3P',
      'gemini-2.5-pro': 'Gem 2.5P',
      'o3': 'o3',
      'o3-pro': 'o3-pro',
      'o4-mini': 'o4-mini',
    };
    return map[name] || name.replace(/^claude-/, '').replace(/^gpt-/, 'GPT-').slice(0, 14);
  }

  dispose(): void {
    if (this.timer) clearInterval(this.timer);
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    if (this.watchTarget) fs.unwatchFile(this.watchTarget);
    this._onDidChange.dispose();
  }
}
