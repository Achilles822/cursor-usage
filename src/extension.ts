import * as vscode from 'vscode';
import { UsageMonitor } from './usage-monitor';

let usageMonitor: UsageMonitor | undefined;

export function activate(context: vscode.ExtensionContext): void {
  try {
    usageMonitor = new UsageMonitor(context);
    context.subscriptions.push({ dispose: () => usageMonitor?.dispose() });
  } catch {
    // Activation must never fail — otherwise Settings UI cannot render configuration
  }
}

export function deactivate(): void {
  usageMonitor?.dispose();
}
