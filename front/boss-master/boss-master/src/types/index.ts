// 投递记录类型
export interface DeliveryRecord {
  id: string;
  jobTitle: string;
  companyName: string;
  salary: string;
  location: string;
  detailUrl: string;
  deliveryTime: string;
  status: 'success' | 'failed' | 'pending' | 'salary_filtered';
  salaryFilterReason?: string; // 薪资筛选跳过原因
  parsedSalaryMin?: number;    // 解析后的最低薪资（K）
  parsedSalaryMax?: number;    // 解析后的最高薪资（K）
}

// 插件设置类型
export interface PluginSettings {
  dailyLimit: number; // 单日投递上限，最大150
  deliveryInterval: number; // 投递间隔时间（秒）
  autoScroll: boolean; // 是否自动滚动翻页
  blacklistCompanies: string[]; // 黑名单公司列表
  filterKeywords: string[]; // 过滤关键词列表
  deliveryMessage: string; // 投递消息模板
  minSalary: number; // 最低薪资要求（单位K），0表示不限
  maxSalary: number; // 最高薪资要求（单位K），0表示不限
  allowNegotiable: boolean; // 是否投递「薪资面议」岗位
}

// 薪资解析结果
export interface ParsedSalary {
  min: number; // 最低薪资（K）
  max: number; // 最高薪资（K）
  isNegotiable: boolean; // 是否为薪资面议
}

// 职位信息类型
export interface JobInfo {
  id: string;
  title: string;
  company: string;
  salary: string;
  location: string;
  url: string;
  requirements?: string;
  description?: string;
}

// 插件状态类型
export interface PluginState {
  isRunning: boolean;
  isPaused: boolean;
  todayDeliveryCount: number;
  totalDeliveryCount: number;
  currentPage: number;
}

// 统计数据类型
export interface DeliveryStats {
  todayCount: number;
  totalCount: number;
  successRate: number;
  recentRecords: DeliveryRecord[];
}