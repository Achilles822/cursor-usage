import * as vscode from 'vscode';

export type Locale = 'zh' | 'en';

const messages = {
  zh: {
    loading: '加载中...',
    setupRequired: '需要配置',
    setupTooltip: '点击配置 Cursor Usage cookie',
    cookieExpired: 'Cookie 已过期，请更新 cursorUsage.cookie',
    noCookie: '未配置 Cookie',
    plan: '套餐',
    requests: '次请求',
    onDemand: '按量计费',
    resets: '重置日期',
    updated: '更新于',
    model: '模型',
    maxMode: 'Max 模式',
    thinking: '思考模式',
    effort: '推理强度',
    highCostWarn: '⚠️ 每次请求消耗 2+ 次配额',
    standardCost: '✓ 标准消耗',
    refreshNow: '立即刷新',
    refreshDesc: '获取最新用量数据',
    openDashboard: '打开面板',
    dashboardDesc: '打开 Cursor 用量面板',
    settings: '设置',
    settingsDesc: '配置插件',
    waitSec: '请等待 {0} 秒后再刷新',
    justNow: '刚刚',
    minAgo: '{0}分钟前',
    hourAgo: '{0}小时前',
    title: 'Cursor 用量',
    on: '开启',
    off: '关闭',
  },
  en: {
    loading: 'Loading...',
    setupRequired: 'Setup Required',
    setupTooltip: 'Click to configure Cursor Usage cookie',
    cookieExpired: 'Cookie expired. Update cursorUsage.cookie in settings.',
    noCookie: 'No Cookie',
    plan: 'Plan',
    requests: 'requests',
    onDemand: 'On-demand',
    resets: 'Resets',
    updated: 'Updated',
    model: 'Model',
    maxMode: 'Max Mode',
    thinking: 'Thinking',
    effort: 'Effort',
    highCostWarn: '⚠️ Each request costs 2+ included requests',
    standardCost: '✓ Standard cost',
    refreshNow: 'Refresh Now',
    refreshDesc: 'Fetch latest usage data',
    openDashboard: 'Open Dashboard',
    dashboardDesc: 'Open Cursor usage dashboard',
    settings: 'Settings',
    settingsDesc: 'Configure extension',
    waitSec: 'Please wait {0}s before refreshing',
    justNow: 'just now',
    minAgo: '{0}m ago',
    hourAgo: '{0}h ago',
    title: 'Cursor Usage',
    on: 'ON',
    off: 'off',
  },
} as const;

export type MessageKey = keyof typeof messages.zh;

let currentLocale: Locale = 'zh';

export function setLocale(locale: Locale): void {
  currentLocale = locale;
}

export function getLocale(): Locale {
  return currentLocale;
}

export function initLocale(): void {
  const config = vscode.workspace.getConfiguration('cursorUsage');
  currentLocale = config.get<string>('language') === 'en' ? 'en' : 'zh';
}

export function t(key: MessageKey, ...args: (string | number)[]): string {
  let msg = messages[currentLocale][key] || messages.zh[key] || key;
  args.forEach((arg, i) => {
    msg = msg.replace(`{${i}}`, String(arg));
  });
  return msg;
}
