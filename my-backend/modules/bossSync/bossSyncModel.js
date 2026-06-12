
/**
 * Boss插件投递记录同步模块 - 数据模型层
 * 独立数据源，不依赖 store.js，不侵入原有系统
 * 数据文件：data/bossSyncRecords.json
 * 原有字段：id, company, job, salary, city, status, createTime, salaryFilterReason, parsedSalaryMin, parsedSalaryMax
 * 新增字段：applyStatus, applyStatusSource, manualOverride, applyStatusUpdatedAt
 *
 * 求职进度状态体系（applyStatus）：
 *   applied    -> 已投递（默认，插件入库时自动设置）
 *   viewing    -> 被查看
 *   interested -> 有意向
 *   chatting   -> 沟通中
 *   interview  -> 面试中
 *   offer      -> 已Offer
 *   rejected   -> 已拒绝
 *
 * applyStatusSource: 'manual' | 'plugin'
 * manualOverride: boolean - 手动修改后为true，阻止插件自动同步覆盖
 */

const fs = require("fs");
const path = require("path");

// ==================== 持久化配置 ====================

const DATA_DIR = path.join(__dirname, "..", "..", "data");
const DATA_FILE = path.join(DATA_DIR, "bossSyncRecords.json");

// ==================== 文件读写工具 ====================

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readRecords() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, "utf-8");
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error("[bossSync] 读取数据文件失败:", e.message);
  }
  return [];
}

function writeRecords(records) {
  try {
    ensureDataDir();
    fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2), "utf-8");
  } catch (e) {
    console.error("[bossSync] 写入数据文件失败:", e.message);
  }
}

// ==================== 自增ID ====================

let _nextId = 1;
function initNextId(records) {
  if (records.length > 0) {
    _nextId = Math.max(...records.map(function(r) { return r.id; })) + 1;
  }
}

// 启动时初始化
var _records = readRecords();
initNextId(_records);

// ==================== 求职进度状态常量 ====================

var APPLY_STATUS_LIST = ['applied', 'viewing', 'interested', 'chatting', 'interview', 'offer', 'rejected'];

var APPLY_STATUS_MAP = {
  applied:    { label: '已投递', color: '#1976D2', bg: '#E3F2FD' },
  viewing:    { label: '被查看', color: '#303F9F', bg: '#E8EAF6' },
  interested: { label: '有意向', color: '#7B1FA2', bg: '#F3E5F5' },
  chatting:   { label: '沟通中', color: '#0097A7', bg: '#E0F7FA' },
  interview:  { label: '面试中', color: '#E65100', bg: '#FFF3E0' },
  offer:      { label: '已Offer', color: '#2E7D32', bg: '#E8F5E9' },
  rejected:   { label: '已拒绝', color: '#C62828', bg: '#FFEBEE' }
};

// 状态key → 对应的时间字段名映射
var STATUS_TIME_FIELD_MAP = {
  applied:    'appliedTime',    // 投递时间
  viewing:    'viewingTime',    // 已读时间
  interested: 'interestedTime', // 有意向时间
  chatting:   'chattingTime',   // 沟通时间
  interview:  'interviewTime',  // 面试时间
  offer:      'offerTime',      // Offer时间
  rejected:   'rejectedTime'    // 拒绝时间
};

// 所有状态时间字段列表（用于兼容旧数据补全）
var STATUS_TIME_FIELDS = ['appliedTime', 'viewingTime', 'interestedTime', 'chattingTime', 'interviewTime', 'offerTime', 'rejectedTime'];

// ==================== 业务方法 ====================

/**
 * 兼容旧数据：补全 applyStatus 相关字段
 */
function ensureApplyStatusFields(r) {
  if (!r.applyStatus) r.applyStatus = 'applied';
  if (r.manualOverride === undefined) r.manualOverride = false;
  if (!r.applyStatusSource) r.applyStatusSource = 'plugin';
  if (!r.applyStatusUpdatedAt) r.applyStatusUpdatedAt = r.createTime || '';
  // 补全状态时间字段（旧数据兼容）
  STATUS_TIME_FIELDS.forEach(function(field) {
    if (r[field] === undefined) r[field] = '';
  });
  // 特殊兼容：如果已有记录但没有appliedTime，用createTime补
  if (!r.appliedTime && r.createTime) r.appliedTime = r.createTime;
  return r;
}

/**
 * 获取全部记录（兼容旧数据自动补全）
 */
function getAll() {
  return _records.map(ensureApplyStatusFields);
}

/**
 * 上报投递记录（带去重）
 * 去重规则：同公司 + 同岗位 + 同时间 不重复添加
 * @param {Object} record - { company, job, salary, city, status, createTime }
 * @returns {Object} { isNew: boolean, record: Object }
 */
function report(record) {
  var company = (record.company || "").trim();
  var job = (record.job || "").trim();
  var createTime = (record.createTime || "").trim();

  // 去重检查：同公司 + 同岗位 + 同时间
  var exists = _records.some(function(r) {
    return r.company === company && r.job === job && r.createTime === createTime;
  });

  if (exists) {
    // 返回已有记录，标记非新增
    var existing = _records.find(function(r) {
      return r.company === company && r.job === job && r.createTime === createTime;
    });
    return { isNew: false, record: existing };
  }

  // 新增记录（插件入库默认 applyStatus=applied，自动记录投递时间）
  var now = new Date().toISOString().replace('T', ' ').substring(0, 19);
  var newRecord = {
    id: _nextId++,
    company: company,
    job: job,
    salary: (record.salary || '').trim(),
    city: (record.city || '').trim(),
    status: (record.status || 'success').trim(),
    createTime: createTime || now,
    salaryFilterReason: (record.salaryFilterReason || '').trim(),
    parsedSalaryMin: record.parsedSalaryMin !== undefined ? record.parsedSalaryMin : null,
    parsedSalaryMax: record.parsedSalaryMax !== undefined ? record.parsedSalaryMax : null,
    applyStatus: 'applied',
    applyStatusSource: 'plugin',
    manualOverride: false,
    applyStatusUpdatedAt: now,
    // 状态时间字段：新增时投递时间=创建时间，其余为空
    appliedTime: createTime || now,
    viewingTime: '',
    interestedTime: '',
    chattingTime: '',
    interviewTime: '',
    offerTime: '',
    rejectedTime: ''
  };

  _records.unshift(newRecord);
  writeRecords(_records);
  return { isNew: true, record: newRecord };
}

/**
 * 根据ID获取记录
 */
function getById(id) {
  var record = _records.find(function(r) { return r.id === id; }) || null;
  if (record) ensureApplyStatusFields(record);
  return record;
}

/**
 * 手动修改求职进度状态
 * 设置 manualOverride=true，后续插件自动同步将被阻止
 * @param {number} id - 记录ID
 * @param {string} applyStatus - 新的求职进度状态
 * @returns {Object|null} 更新后的记录，不存在返回null
 */
function updateApplyStatus(id, applyStatus) {
  if (!APPLY_STATUS_LIST.includes(applyStatus)) return null;
  var record = _records.find(function(r) { return r.id === id; });
  if (!record) return null;

  ensureApplyStatusFields(record);
  record.applyStatus = applyStatus;
  record.applyStatusSource = 'manual';
  record.manualOverride = true;
  var now = new Date().toISOString().replace('T', ' ').substring(0, 19);
  record.applyStatusUpdatedAt = now;
  // 自动写入对应状态时间字段（不覆盖已有时间）
  var timeField = STATUS_TIME_FIELD_MAP[applyStatus];
  if (timeField && !record[timeField]) {
    record[timeField] = now;
  }
  writeRecords(_records);
  return record;
}

/**
 * 插件自动同步求职进度状态
 * 仅当 manualOverride=false 时才允许更新（手动修改优先级高于自动同步）
 * @param {number} id - 记录ID
 * @param {string} applyStatus - 插件推送的求职进度状态
 * @returns {Object} { updated: boolean, reason: string, record: Object|null }
 */
function syncApplyStatus(id, applyStatus) {
  if (!APPLY_STATUS_LIST.includes(applyStatus)) {
    return { updated: false, reason: '无效的求职进度状态', record: null };
  }
  var record = _records.find(function(r) { return r.id === id; });
  if (!record) {
    return { updated: false, reason: '记录不存在', record: null };
  }

  ensureApplyStatusFields(record);

  // 手动修改优先：如果已手动修改过，跳过自动同步
  if (record.manualOverride) {
    return { updated: false, reason: '已手动修改，跳过自动同步', record: record };
  }

  record.applyStatus = applyStatus;
  record.applyStatusSource = 'plugin';
  var now = new Date().toISOString().replace('T', ' ').substring(0, 19);
  record.applyStatusUpdatedAt = now;
  // 自动写入对应状态时间字段（不覆盖已有时间）
  var timeField = STATUS_TIME_FIELD_MAP[applyStatus];
  if (timeField && !record[timeField]) {
    record[timeField] = now;
  }
  writeRecords(_records);
  return { updated: true, reason: '自动同步成功', record: record };
}

/**
 * 解除手动锁定，允许插件重新自动同步
 * @param {number} id - 记录ID
 * @returns {Object|null} 更新后的记录，不存在返回null
 */
function unlockManualOverride(id) {
  var record = _records.find(function(r) { return r.id === id; });
  if (!record) return null;

  ensureApplyStatusFields(record);
  record.manualOverride = false;
  writeRecords(_records);
  return record;
}

/**
 * 根据公司+岗位查找记录（用于插件同步时匹配）
 * @param {string} company
 * @param {string} job
 * @returns {Object|null}
 */
function findByCompanyJob(company, job) {
  var c = (company || '').trim();
  var j = (job || '').trim();
  var record = _records.find(function(r) {
    return r.company === c && r.job === j;
  }) || null;
  if (record) ensureApplyStatusFields(record);
  return record;
}

/**
 * 获取记录列表（支持筛选，含求职进度状态筛选）
 * @param {Object} filters - { keyword, status, applyStatus, startDate, endDate }
 */
function getList(filters) {
  var result = _records.map(ensureApplyStatusFields);

  if (filters.keyword) {
    var kw = filters.keyword.toLowerCase();
    result = result.filter(function(r) {
      return r.company.toLowerCase().includes(kw) || r.job.toLowerCase().includes(kw);
    });
  }

  if (filters.status) {
    result = result.filter(function(r) { return r.status === filters.status; });
  }

  // 新增：按求职进度状态筛选
  if (filters.applyStatus) {
    result = result.filter(function(r) { return r.applyStatus === filters.applyStatus; });
  }

  if (filters.startDate) {
    result = result.filter(function(r) { return r.createTime >= filters.startDate; });
  }

  if (filters.endDate) {
    result = result.filter(function(r) { return r.createTime <= filters.endDate + ' 23:59:59'; });
  }

  return result;
}

/**
 * 获取统计信息（含求职进度状态统计）
 */
function getStats() {
  var total = _records.length;
  var success = _records.filter(function(r) { return r.status === 'success'; }).length;
  var failed = _records.filter(function(r) { return r.status === 'failed'; }).length;
  var skipped = _records.filter(function(r) { return r.status === 'skipped'; }).length;
  var salaryFiltered = _records.filter(function(r) { return r.status === 'salary_filtered'; }).length;
  var successRate = total > 0 ? Math.round((success / total) * 100) : 0;

  // 求职进度状态统计
  var applyStatusStats = {};
  APPLY_STATUS_LIST.forEach(function(s) { applyStatusStats[s] = 0; });
  _records.forEach(function(r) {
    var key = (r.applyStatus || 'applied');
    if (applyStatusStats[key] !== undefined) applyStatusStats[key]++;
  });
  var manualOverrideCount = _records.filter(function(r) { return r.manualOverride === true; }).length;

  return {
    total: total, success: success, failed: failed, skipped: skipped, salaryFiltered: salaryFiltered, successRate: successRate,
    applyStatusStats: applyStatusStats,
    manualOverrideCount: manualOverrideCount
  };
}

/**
 * 批量上报投递记录
 * @param {Array} records - 记录数组，每项格式同 report 的 record 参数
 * @returns {Object} { total: number, added: number, duplicates: number, results: Array }
 */
function batchReport(records) {
  if (!Array.isArray(records) || records.length === 0) {
    return { total: 0, added: 0, duplicates: 0, results: [] };
  }

  var added = 0;
  var duplicates = 0;
  var results = [];

  records.forEach(function(record) {
    var company = (record.company || "").trim();
    var job = (record.job || "").trim();
    var createTime = (record.createTime || "").trim();

    // 去重检查
    var exists = _records.some(function(r) {
      return r.company === company && r.job === job && r.createTime === createTime;
    });

    if (exists) {
      duplicates++;
      var existing = _records.find(function(r) {
        return r.company === company && r.job === job && r.createTime === createTime;
      });
      results.push({ isNew: false, record: existing });
    } else {
      var now = new Date().toISOString().replace('T', ' ').substring(0, 19);
      var newRecord = {
        id: _nextId++,
        company: company,
        job: job,
        salary: (record.salary || '').trim(),
        city: (record.city || '').trim(),
        status: (record.status || 'success').trim(),
        createTime: createTime || now,
        salaryFilterReason: (record.salaryFilterReason || '').trim(),
        parsedSalaryMin: record.parsedSalaryMin !== undefined ? record.parsedSalaryMin : null,
        parsedSalaryMax: record.parsedSalaryMax !== undefined ? record.parsedSalaryMax : null,
        applyStatus: 'applied',
        applyStatusSource: 'plugin',
        manualOverride: false,
        applyStatusUpdatedAt: now,
        // 状态时间字段
        appliedTime: createTime || now,
        viewingTime: '',
        interestedTime: '',
        chattingTime: '',
        interviewTime: '',
        offerTime: '',
        rejectedTime: ''
      };
      _records.unshift(newRecord);
      added++;
      results.push({ isNew: true, record: newRecord });
    }
  });

  // 批量写入只需一次文件写操作
  if (added > 0) {
    writeRecords(_records);
  }

  return { total: records.length, added: added, duplicates: duplicates, results: results };
}

/**
 * 删除指定ID的记录
 * @param {number} id - 记录ID
 * @returns {Object|null} 被删除的记录，不存在返回null
 */
function deleteById(id) {
  var idx = _records.findIndex(function(r) { return r.id === id; });
  if (idx === -1) return null;
  var deleted = _records.splice(idx, 1)[0];
  writeRecords(_records);
  return deleted;
}

module.exports = {
  getAll: getAll,
  report: report,
  batchReport: batchReport,
  getList: getList,
  getStats: getStats,
  getById: getById,
  updateApplyStatus: updateApplyStatus,
  syncApplyStatus: syncApplyStatus,
  unlockManualOverride: unlockManualOverride,
  findByCompanyJob: findByCompanyJob,
  deleteById: deleteById,
  APPLY_STATUS_LIST: APPLY_STATUS_LIST,
  APPLY_STATUS_MAP: APPLY_STATUS_MAP,
  STATUS_TIME_FIELD_MAP: STATUS_TIME_FIELD_MAP,
  STATUS_TIME_FIELDS: STATUS_TIME_FIELDS
};
