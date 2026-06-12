
/**
 * BossSyncManager - 投递记录上报管理器
 * 
 * 功能：
 * 1. 批量攒报：投递记录先入队列，达到阈值或超时后批量提交
 * 2. 失败重试：上报失败的请求自动加入重试队列，定时重发
 * 3. 本地状态：上报状态同步到 chrome.storage，可查看上报进度
 */

import { DeliveryRecord } from '@/types';

// ==================== 配置 ====================
const SYNC_API_BASE = 'http://localhost:3000/api/boss-sync';
const BATCH_REPORT_URL = `${SYNC_API_BASE}/batch-report`;
const SINGLE_REPORT_URL = `${SYNC_API_BASE}/report`;

const CONFIG = {
  BATCH_SIZE: 5,            // 队列攒满5条触发批量上报
  FLUSH_INTERVAL: 10000,    // 10秒超时自动刷出队列
  MAX_RETRY_COUNT: 3,       // 最大重试次数
  RETRY_DELAY: 30000,       // 重试间隔30秒
  RETRY_CHECK_INTERVAL: 60000, // 每60秒检查一次重试队列
  MAX_RETRY_QUEUE_SIZE: 200,   // 重试队列最大容量
};

// ==================== 上报状态类型 ====================
export interface SyncReportItem {
  record: DeliveryRecord;
  syncStatus: 'pending' | 'synced' | 'failed';
  retryCount: number;
  lastError?: string;
  lastAttempt?: string;
}

export interface SyncState {
  pendingQueue: SyncReportItem[];     // 待上报队列
  retryQueue: SyncReportItem[];       // 重试队列
  stats: {
    totalSynced: number;              // 累计成功上报
    totalFailed: number;              // 累计失败（重试耗尽）
    totalPending: number;             // 当前待上报
    totalRetrying: number;            // 当前重试中
    lastSyncTime?: string;            // 最近一次成功上报时间
    lastError?: string;               // 最近一次错误信息
  };
}

const STORAGE_KEY = 'boss_auto_delivery_sync_state';

// ==================== 管理器类 ====================
class BossSyncManager {
  private pendingQueue: SyncReportItem[] = [];
  private retryQueue: SyncReportItem[] = [];
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  private retryTimer: ReturnType<typeof setInterval> | null = null;
  private stats = {
    totalSynced: 0,
    totalFailed: 0,
    totalPending: 0,
    totalRetrying: 0,
    lastSyncTime: undefined as string | undefined,
    lastError: undefined as string | undefined,
  };
  private initialized = false;

  constructor() {
    this.init();
  }

  // ==================== 初始化 ====================
  private async init() {
    if (this.initialized) return;
    this.initialized = true;

    // 从本地存储恢复状态
    await this.loadState();

    // 启动定时刷出
    this.startFlushTimer();

    // 启动重试定时器
    this.startRetryTimer();

    console.log('[BossSyncManager] 初始化完成，待上报:', this.pendingQueue.length, '重试队列:', this.retryQueue.length);
  }

  // ==================== 公开方法：添加记录到队列 ====================
  async enqueue(record: DeliveryRecord): Promise<void> {
    const item: SyncReportItem = {
      record,
      syncStatus: 'pending',
      retryCount: 0,
    };

    this.pendingQueue.push(item);
    this.stats.totalPending = this.pendingQueue.length;

    console.log(`[BossSyncManager] 入队: ${record.jobTitle} - ${record.companyName}，队列长度: ${this.pendingQueue.length}`);

    // 保存状态
    await this.saveState();

    // 达到批量阈值，立即刷出
    if (this.pendingQueue.length >= CONFIG.BATCH_SIZE) {
      await this.flush();
    } else {
      // 重置超时计时器
      this.resetFlushTimer();
    }
  }

  // ==================== 批量刷出队列 ====================
  async flush(): Promise<void> {
    if (this.pendingQueue.length === 0) return;

    // 取出当前队列所有项
    const items = this.pendingQueue.splice(0);
    this.stats.totalPending = this.pendingQueue.length;

    // 构建上报payload
    const records = items.map(item => this.recordToPayload(item.record));

    console.log(`[BossSyncManager] 批量上报 ${records.length} 条记录`);

    try {
      const response = await fetch(BATCH_REPORT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records }),
      });

      const data = await response.json();

      if (data.code === 200) {
        // 全部成功
        items.forEach(item => {
          item.syncStatus = 'synced';
          item.lastAttempt = new Date().toISOString();
        });
        this.stats.totalSynced += items.length;
        this.stats.lastSyncTime = new Date().toISOString();
        this.stats.lastError = undefined;
        console.log(`[BossSyncManager] 批量上报成功: ${data.msg}`);
      } else {
        // 服务端返回错误，整体加入重试队列
        this.handleFlushError(items, data.msg || '服务端返回错误');
      }
    } catch (error) {
      // 网络错误，整体加入重试队列
      const errMsg = error instanceof Error ? error.message : '网络请求失败';
      this.handleFlushError(items, errMsg);
    }

    await this.saveState();
  }

  // ==================== 处理批量上报失败 ====================
  private handleFlushError(items: SyncReportItem[], errorMsg: string) {
    console.warn(`[BossSyncManager] 批量上报失败: ${errorMsg}，${items.length}条进入重试队列`);

    this.stats.lastError = errorMsg;

    items.forEach(item => {
      item.syncStatus = 'failed';
      item.retryCount++;
      item.lastError = errorMsg;
      item.lastAttempt = new Date().toISOString();

      if (item.retryCount <= CONFIG.MAX_RETRY_COUNT) {
        this.retryQueue.push(item);
      } else {
        // 重试次数耗尽，记录最终失败
        console.warn(`[BossSyncManager] 记录重试耗尽: ${item.record.jobTitle} - ${item.record.companyName}`);
        this.stats.totalFailed++;
      }
    });

    // 限制重试队列大小
    if (this.retryQueue.length > CONFIG.MAX_RETRY_QUEUE_SIZE) {
      const dropped = this.retryQueue.splice(0, this.retryQueue.length - CONFIG.MAX_RETRY_QUEUE_SIZE);
      this.stats.totalFailed += dropped.length;
      console.warn(`[BossSyncManager] 重试队列溢出，丢弃 ${dropped.length} 条旧记录`);
    }

    this.stats.totalRetrying = this.retryQueue.length;
  }

  // ==================== 重试队列处理 ====================
  private async processRetryQueue(): Promise<void> {
    if (this.retryQueue.length === 0) return;

    console.log(`[BossSyncManager] 处理重试队列，共 ${this.retryQueue.length} 条`);

    // 取出所有重试项
    const items = this.retryQueue.splice(0);
    this.stats.totalRetrying = 0;

    const records = items.map(item => this.recordToPayload(item.record));

    try {
      const response = await fetch(BATCH_REPORT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records }),
      });

      const data = await response.json();

      if (data.code === 200) {
        items.forEach(item => {
          item.syncStatus = 'synced';
          item.lastAttempt = new Date().toISOString();
        });
        this.stats.totalSynced += items.length;
        this.stats.lastSyncTime = new Date().toISOString();
        this.stats.lastError = undefined;
        console.log(`[BossSyncManager] 重试上报成功: ${data.msg}`);
      } else {
        this.handleFlushError(items, data.msg || '重试-服务端返回错误');
      }
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : '重试-网络请求失败';
      this.handleFlushError(items, errMsg);
    }

    await this.saveState();
  }

  // ==================== 单条紧急上报（降级方案） ====================
  async reportSingle(record: DeliveryRecord): Promise<boolean> {
    const payload = this.recordToPayload(record);
    try {
      const response = await fetch(SINGLE_REPORT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (data.code === 200) {
        this.stats.totalSynced++;
        this.stats.lastSyncTime = new Date().toISOString();
        await this.saveState();
        return true;
      }
      return false;
    } catch (error) {
      return false;
    }
  }

  // ==================== 获取同步状态 ====================
  getSyncState(): SyncState {
    return {
      pendingQueue: this.pendingQueue,
      retryQueue: this.retryQueue,
      stats: {
        ...this.stats,
        totalPending: this.pendingQueue.length,
        totalRetrying: this.retryQueue.length,
      },
    };
  }

  // ==================== 手动触发重试 ====================
  async manualRetry(): Promise<{ flushed: number; retried: number }> {
    const pendingCount = this.pendingQueue.length;
    await this.flush();
    const retryCount = this.retryQueue.length;
    await this.processRetryQueue();
    return { flushed: pendingCount, retried: retryCount };
  }

  // ==================== 清理已同步记录 ====================
  async cleanupSynced(): Promise<number> {
    // 清理重试队列中已成功的（理论上不会有，但防御性处理）
    const before = this.retryQueue.length;
    this.retryQueue = this.retryQueue.filter(item => item.syncStatus !== 'synced');
    const cleaned = before - this.retryQueue.length;
    this.stats.totalRetrying = this.retryQueue.length;
    await this.saveState();
    return cleaned;
  }

  // ==================== 内部工具方法 ====================

  private recordToPayload(record: DeliveryRecord): any {
    return {
      company: record.companyName || '',
      job: record.jobTitle || '',
      salary: record.salary || '',
      city: record.location || '',
      status: record.status === 'salary_filtered' ? 'salary_filtered' : (record.status === 'skipped' ? 'skipped' : (record.status === 'failed' ? 'failed' : 'success')),
      createTime: record.deliveryTime ? new Date(record.deliveryTime).toISOString().replace('T', ' ').substring(0, 19) : new Date().toISOString().replace('T', ' ').substring(0, 19),
      salaryFilterReason: (record as any).salaryFilterReason || '',
      parsedSalaryMin: (record as any).parsedSalaryMin,
      parsedSalaryMax: (record as any).parsedSalaryMax,
    };
  }

  private startFlushTimer() {
    this.resetFlushTimer();
  }

  private resetFlushTimer() {
    if (this.flushTimer) {
      clearTimeout(this.flushTimer);
    }
    this.flushTimer = setTimeout(() => {
      this.flush();
    }, CONFIG.FLUSH_INTERVAL);
  }

  private startRetryTimer() {
    if (this.retryTimer) {
      clearInterval(this.retryTimer);
    }
    this.retryTimer = setInterval(() => {
      this.processRetryQueue();
    }, CONFIG.RETRY_CHECK_INTERVAL);
  }

  // ==================== 本地存储持久化 ====================

  private async saveState(): Promise<void> {
    try {
      const state: SyncState = {
        pendingQueue: this.pendingQueue,
        retryQueue: this.retryQueue,
        stats: {
          ...this.stats,
          totalPending: this.pendingQueue.length,
          totalRetrying: this.retryQueue.length,
        },
      };
      await chrome.storage.local.set({ [STORAGE_KEY]: state });
    } catch (e) {
      console.error('[BossSyncManager] 保存状态失败:', e);
    }
  }

  private async loadState(): Promise<void> {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEY);
      const state = result[STORAGE_KEY] as SyncState | undefined;

      if (state) {
        // 恢复待上报队列
        this.pendingQueue = state.pendingQueue || [];
        this.retryQueue = state.retryQueue || [];
        this.stats = {
          totalSynced: state.stats?.totalSynced || 0,
          totalFailed: state.stats?.totalFailed || 0,
          totalPending: this.pendingQueue.length,
          totalRetrying: this.retryQueue.length,
          lastSyncTime: state.stats?.lastSyncTime,
          lastError: state.stats?.lastError,
        };
        console.log(`[BossSyncManager] 恢复状态: 待上报${this.pendingQueue.length}条, 重试${this.retryQueue.length}条`);
      }
    } catch (e) {
      console.error('[BossSyncManager] 加载状态失败:', e);
    }
  }
}

// 导出单例
export const bossSyncManager = new BossSyncManager();
