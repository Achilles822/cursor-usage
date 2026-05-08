import * as vscode from 'vscode';
import { ModelWatcher, ModelState } from './model-watcher';
import { t, initLocale, setLocale } from './i18n';

const API_BASE = 'https://cursor.com';
const COOLDOWN_MS = 30_000;

interface UsageCache {
  used: number;
  total: number;
  onDemandUsed: number;
  onDemandLimit: number;
  resetDate: string;
  lastUpdated: number;
}

export class UsageMonitor {
  private statusBar: vscode.StatusBarItem;
  private timer: ReturnType<typeof setInterval> | null = null;
  private lastManualRefresh = 0;
  private disposables: vscode.Disposable[] = [];
  private cache: UsageCache | null = null;
  private modelWatcher: ModelWatcher | null = null;
  private modelWatcherDisposable: vscode.Disposable | null = null;
  private focusListening = false;

  constructor(private context: vscode.ExtensionContext) {
    initLocale();

    const config = vscode.workspace.getConfiguration('cursorUsage');
    const alignment = config.get<string>('statusBarAlignment') === 'left'
      ? vscode.StatusBarAlignment.Left
      : vscode.StatusBarAlignment.Right;
    const priority = config.get<number>('statusBarPriority') ?? 100;

    this.statusBar = vscode.window.createStatusBarItem(alignment, priority);
    this.statusBar.command = 'cursorUsage.showMenu';
    this.statusBar.show();

    this.cache = this.context.globalState.get<UsageCache>('usageCache') ?? null;
    if (this.cache) {
      this.render();
    } else {
      this.statusBar.text = '$(zap) ...';
      this.statusBar.tooltip = t('loading');
    }

    this.registerCommands();
    this.listenConfig();

    if (this.getCookie()) {
      this.startPolling();
      this.listenFocus();
    } else {
      this.statusBar.text = `$(key) ${t('setupRequired')}`;
      this.statusBar.tooltip = t('setupTooltip');
    }
  }

  private ensureModelWatcher(): void {
    if (this.modelWatcher) return;
    this.modelWatcher = new ModelWatcher(this.context);
    this.modelWatcherDisposable = this.modelWatcher.onDidChange(() => this.render());
    this.modelWatcher.start();
  }

  private registerCommands(): void {
    this.disposables.push(
      vscode.commands.registerCommand('cursorUsage.refresh', () => this.manualRefresh()),
      vscode.commands.registerCommand('cursorUsage.openDashboard', () => {
        vscode.env.openExternal(vscode.Uri.parse('https://cursor.com/dashboard/usage'));
      }),
      vscode.commands.registerCommand('cursorUsage.showMenu', () => this.showMenu()),
      vscode.commands.registerCommand('cursorUsage.showModelInfo', () => this.showModelDetails()),
    );
  }

  private async showMenu(): Promise<void> {
    const items: vscode.QuickPickItem[] = [
      { label: `$(sync) ${t('refreshNow')}`, description: t('refreshDesc') },
      { label: `$(graph) ${t('openDashboard')}`, description: t('dashboardDesc') },
      { label: `$(gear) ${t('settings')}`, description: t('settingsDesc') },
    ];
    const sel = await vscode.window.showQuickPick(items, { placeHolder: t('title') });
    if (!sel) return;
    if (sel.label.includes('sync')) this.manualRefresh();
    else if (sel.label.includes('graph')) vscode.commands.executeCommand('cursorUsage.openDashboard');
    else if (sel.label.includes('gear')) vscode.commands.executeCommand('workbench.action.openSettings', 'cursorUsage');
  }

  private showModelDetails(): void {
    const ms = this.modelWatcher?.state;
    if (!ms) return;
    const parts = [
      `${t('model')}: ${ms.modelName}`,
      `${t('maxMode')}: ${ms.maxMode ? t('on') + ' ⚠️' : t('off')}`,
      `${t('thinking')}: ${ms.thinking ? t('on') + ' ⚠️' : t('off')}`,
      ms.effort ? `${t('effort')}: ${ms.effort}` : '',
      ms.isHighCost ? t('highCostWarn') : t('standardCost'),
    ].filter(Boolean);
    vscode.window.showInformationMessage(parts.join(' | '));
  }

  private async manualRefresh(): Promise<void> {
    const now = Date.now();
    if (now - this.lastManualRefresh < COOLDOWN_MS) {
      const sec = Math.ceil((COOLDOWN_MS - (now - this.lastManualRefresh)) / 1000);
      vscode.window.showInformationMessage(t('waitSec', sec));
      return;
    }
    this.lastManualRefresh = now;
    await this.refresh();
  }

  private startPolling(): void {
    if (this.timer) clearInterval(this.timer);
    this.refresh();
    const sec = Math.max(60, vscode.workspace.getConfiguration('cursorUsage').get<number>('refreshInterval') ?? 300);
    this.timer = setInterval(() => this.refresh(), sec * 1000);
  }

  private listenFocus(): void {
    if (this.focusListening) return;
    this.focusListening = true;
    this.disposables.push(
      vscode.window.onDidChangeWindowState((s) => {
        if (!s.focused) return;
        const sec = Math.max(60, vscode.workspace.getConfiguration('cursorUsage').get<number>('refreshInterval') ?? 300);
        if (!this.cache || Date.now() - this.cache.lastUpdated > sec * 1000) {
          this.refresh();
        }
      }),
    );
  }

  private listenConfig(): void {
    this.disposables.push(
      vscode.workspace.onDidChangeConfiguration((e) => {
        if (e.affectsConfiguration('cursorUsage')) {
          initLocale();
          if (this.getCookie()) {
            if (this.timer) clearInterval(this.timer);
            this.startPolling();
            this.listenFocus();
          }
          this.render();
        }
      }),
    );
  }

  private getCookie(): string | null {
    const raw = vscode.workspace.getConfiguration('cursorUsage').get<string>('cookie');
    if (!raw) return null;
    if (raw.includes('WorkosCursorSessionToken=')) return raw;
    return `WorkosCursorSessionToken=${encodeURIComponent(raw)}`;
  }

  private async refresh(): Promise<void> {
    const cookie = this.getCookie();
    if (!cookie) {
      this.statusBar.text = `$(key) ${t('setupRequired')}`;
      this.statusBar.tooltip = t('setupTooltip');
      this.statusBar.backgroundColor = undefined;
      return;
    }

    try {
      const headers = { Cookie: cookie, Accept: '*/*' };

      const [usageRes, summaryRes] = await Promise.all([
        fetch(`${API_BASE}/api/usage`, { headers }).catch(() => null),
        fetch(`${API_BASE}/api/usage-summary`, { headers }).catch(() => null),
      ]);

      if (usageRes?.status === 401 || summaryRes?.status === 401) {
        this.statusBar.text = '$(warning) 401';
        this.statusBar.tooltip = `Cursor Usage: ${t('cookieExpired')}`;
        this.statusBar.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
        return;
      }

      let used = 0, total = 0, onDemandUsed = 0, onDemandLimit = 0, resetDate = '';

      if (usageRes?.ok) {
        const data = await usageRes.json() as any;
        for (const [key, val] of Object.entries(data)) {
          if (key === 'startOfMonth') continue;
          const bucket = val as any;
          if (bucket && typeof bucket.numRequests === 'number') {
            used += bucket.numRequests;
            total = Math.max(total, bucket.maxRequestUsage ?? 0);
          }
        }
      }

      if (summaryRes?.ok) {
        const summary = await summaryRes.json() as any;
        resetDate = summary.billingCycleEnd ?? '';
        const od = summary.individualUsage?.onDemand;
        if (od?.enabled && od.limit > 0) {
          onDemandUsed = od.used / 100;
          onDemandLimit = od.limit / 100;
        }
      }

      this.cache = { used, total, onDemandUsed, onDemandLimit, resetDate, lastUpdated: Date.now() };
      this.context.globalState.update('usageCache', this.cache);
      this.ensureModelWatcher();
      this.render();
    } catch {
      if (this.cache) this.render();
    }
  }

  private renderProgressBar(used: number, total: number): string {
    if (total <= 0) return '';
    const pct = Math.min(used / total, 1);
    const width = 20;
    const filled = Math.round(pct * width);
    const empty = width - filled;
    const bar = '█'.repeat(filled) + '░'.repeat(empty);
    const pctStr = Math.round(pct * 100) + '%';
    return `${bar} ${pctStr}`;
  }

  private render(): void {
    const ms = this.modelWatcher?.state ?? null;
    const isHighCost = ms?.isHighCost ?? false;

    let usageText = '';
    if (this.cache) {
      const { used, total, onDemandUsed, onDemandLimit } = this.cache;
      const pct = total > 0 ? (used / total) * 100 : 0;
      if (pct >= 100 && onDemandLimit > 0) {
        usageText = `$${onDemandUsed}/$${onDemandLimit}`;
      } else {
        usageText = `${used}/${total}`;
      }
    }

    let modelText = ms?.displayName ?? '';
    if (ms?.costLabel) {
      modelText += ` [${ms.costLabel}]`;
    }

    const icon = isHighCost ? '$(alert)' : '$(zap)';
    const parts = [usageText, modelText].filter(Boolean);
    this.statusBar.text = `${icon} ${parts.join(' · ')}`;

    if (isHighCost) {
      this.statusBar.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
    } else {
      this.statusBar.backgroundColor = undefined;
    }

    // Tooltip with progress bar
    const tipLines: string[] = [t('title')];
    if (this.cache) {
      const { used, total, onDemandUsed, onDemandLimit, resetDate } = this.cache;
      tipLines.push(`${t('plan')}: ${used} / ${total} ${t('requests')}`);
      tipLines.push(this.renderProgressBar(used, total));
      if (onDemandLimit > 0) {
        tipLines.push(`${t('onDemand')}: $${onDemandUsed} / $${onDemandLimit}`);
        tipLines.push(this.renderProgressBar(onDemandUsed, onDemandLimit));
      }
      if (resetDate) tipLines.push(`${t('resets')}: ${new Date(resetDate).toLocaleDateString()}`);
      tipLines.push(`${t('updated')}: ${this.timeAgo(this.cache.lastUpdated)}`);
    }
    if (ms) {
      tipLines.push('');
      tipLines.push(`${t('model')}: ${ms.modelName}`);
      if (ms.maxMode) tipLines.push(`${t('maxMode')}: ${t('on')} ⚠️`);
      if (ms.thinking) tipLines.push(`${t('thinking')}: ${t('on')} ⚠️`);
      if (ms.effort) tipLines.push(`${t('effort')}: ${ms.effort}`);
      if (ms.isHighCost) tipLines.push(t('highCostWarn'));
    }
    this.statusBar.tooltip = tipLines.join('\n');
  }

  private timeAgo(ts: number): string {
    const s = Math.floor((Date.now() - ts) / 1000);
    if (s < 60) return t('justNow');
    if (s < 3600) return t('minAgo', Math.floor(s / 60));
    return t('hourAgo', Math.floor(s / 3600));
  }

  dispose(): void {
    if (this.timer) clearInterval(this.timer);
    this.modelWatcherDisposable?.dispose();
    this.modelWatcher?.dispose();
    this.statusBar.dispose();
    this.disposables.forEach((d) => d.dispose());
  }
}
