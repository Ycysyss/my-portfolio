
/**
 * 共享数据存储模块（带 JSON 文件持久化）
 * 所有模块的统一数据源，字段规范如下：
 * - 个人信息：name, title, intro, email, wechat, avatar, resumeUrl
 * - 项目管理：id, title, role, background, content, result, imgUrl, videoUrl, createTime
 * - 匹配记录：id, company, job, desc, score, advantage, advice, createTime
 * - 投递记录：id, company, job, status, questions, createTime
 * - 简历配置：resumeUrl
 *
 * 持久化机制：
 * - 启动时自动从 /data/*.json 加载数据到内存
 * - 每次写操作自动同步写入对应 JSON 文件
 * - JSON 文件不存在时使用默认数据并自动创建
 */

const fs = require('fs');
const path = require('path');

// ==================== 持久化配置 ====================

const DATA_DIR = path.join(__dirname, '..', 'data');

const FILES = {
  config: path.join(DATA_DIR, 'config.json'),
  projects: path.join(DATA_DIR, 'projects.json'),
  matchRecords: path.join(DATA_DIR, 'matchRecords.json'),
  applyRecords: path.join(DATA_DIR, 'applyRecords.json')
};

// ==================== 默认数据 ====================

const defaultSiteConfig = {
  name: '张三',
  title: '产品经理',
  intro: '5年产品经验，擅长B端产品设计与数据驱动增长',
  email: 'xxx@xxx.com',
  wechat: 'xxxxxx',
  avatar: '/images/avatar.png',
  resumeUrl: '/uploads/resume.pdf'
};

const defaultProjects = [
  {
    id: 1,
    title: 'EMS能源管理系统',
    role: '产品经理/负责整体产品设计与落地',
    background: '随着企业对能源管理需求的日益增长，传统能源管理方式已无法满足精细化管理要求。本项目旨在构建一套智能化的能源管理平台，帮助企业实现能源消耗的实时监控、数据分析和节能优化。',
    content: '1. 负责整体产品规划与设计，完成需求调研与竞品分析\n2. 设计能源看板、设备监控、告警管理等核心模块\n3. 协调研发团队推进敏捷迭代，保障版本按时交付\n4. 对接IoT设备数据，实现实时数据采集与可视化展示',
    result: '1. 系统上线后帮助客户平均节能15%以上\n2. 覆盖50+企业客户，管理设备超2000台\n3. 获得客户高度认可，续约率达92%\n4. 产品成功通过ISO50001能源管理体系认证对接',
    imgUrl: '/images/EMS.png',
    videoUrl: '',
    createTime: '2025-01-15'
  },
  {
    id: 2,
    title: 'MES制造执行系统',
    role: '产品经理/需求分析与版本迭代',
    background: '制造业数字化转型加速，车间生产过程透明化、精细化管理成为刚需。本项目打造轻量化MES系统，帮助中小制造企业快速实现生产数字化管理。',
    content: '1. 主导需求分析，梳理生产管理全流程业务\n2. 设计工单管理、排产调度、质量追溯等核心功能\n3. 推动产品从0到1落地，完成3个大版本迭代\n4. 建立用户反馈机制，持续优化产品体验',
    result: '1. 帮助客户生产效率提升20%\n2. 产品累计服务30+制造企业\n3. 生产异常响应时间缩短60%\n4. 质量追溯准确率提升至99.5%',
    imgUrl: '/images/MES.png',
    videoUrl: '',
    createTime: '2025-02-20'
  },
  {
    id: 3,
    title: 'SAAS企业管理平台',
    role: '产品经理/数据产品与用户增长',
    background: '中小企业对低成本、高效率的企业管理工具有强烈需求。本项目打造一站式SAAS企业管理平台，涵盖CRM、OA、HR等模块，帮助企业实现数字化办公。',
    content: '1. 负责数据产品模块规划，设计数据看板与报表体系\n2. 制定用户增长策略，优化注册转化漏斗\n3. 设计A/B测试方案，驱动产品数据驱动迭代\n4. 搭建用户行为分析体系，为产品决策提供数据支撑',
    result: '1. 平台注册用户突破10万，月活增长35%\n2. 注册转化率从12%提升至28%\n3. 用户留存率提升20%\n4. 成功完成Pre-A轮融资，产品获得市场验证',
    imgUrl: '/images/SAAS.png',
    videoUrl: '',
    createTime: '2025-03-10'
  }
];

const defaultAdmin = { password: 'admin123' };

// ==================== 文件读写工具 ====================

/** 确保 data 目录存在 */
function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

/** 从 JSON 文件读取数据，文件不存在或解析失败则返回 defaultValue */
function readJsonFile(filePath, defaultValue) {
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error('[store] 读取文件失败:', filePath, e.message);
  }
  return defaultValue;
}

/** 将数据写入 JSON 文件 */
function writeJsonFile(filePath, data) {
  try {
    ensureDataDir();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch (e) {
    console.error('[store] 写入文件失败:', filePath, e.message);
  }
}

// ==================== 启动时加载数据 ====================

ensureDataDir();

const admin = defaultAdmin;
const siteConfig = readJsonFile(FILES.config, defaultSiteConfig);
const projects = readJsonFile(FILES.projects, defaultProjects);
const matchList = readJsonFile(FILES.matchRecords, []);
const applyList = readJsonFile(FILES.applyRecords, []);

// 恢复自增ID：取已有记录中最大ID + 1
let _matchNextId = matchList.length > 0 ? Math.max(...matchList.map(r => r.id)) + 1 : 1;
let _applyNextId = applyList.length > 0 ? Math.max(...applyList.map(r => r.id)) + 1 : 1;

// 内存数据对象（保持原有 data 结构兼容）
let data = { admin, siteConfig, projects, matchList, applyList };

// ==================== 通用 ====================

function getData() {
  return data;
}

function setData(newData) {
  data = newData;
  // 全量覆盖时同步写入所有文件
  writeJsonFile(FILES.config, data.siteConfig);
  writeJsonFile(FILES.projects, data.projects);
  writeJsonFile(FILES.matchRecords, data.matchList);
  writeJsonFile(FILES.applyRecords, data.applyList);
}

// ==================== 管理员 ====================

function getAdmin() {
  return data.admin;
}

// ==================== 个人信息配置 ====================

function getSiteConfig() {
  return data.siteConfig;
}

function updateSiteConfig(config) {
  data.siteConfig = { ...data.siteConfig, ...config };
  writeJsonFile(FILES.config, data.siteConfig);
}

// ==================== 项目管理 ====================

function getProjects() {
  // 兼容旧数据：将 imgUrl 转为 images 数组
  return data.projects.map(p => {
    if (!p.images || !Array.isArray(p.images) || p.images.length === 0) {
      if (p.imgUrl) {
        p.images = [p.imgUrl];
      } else {
        p.images = [];
      }
    }
    return p;
  });
}

function getProjectById(id) {
  // 兼容数字型和字符串型 ID（parseInt 后与原数据比较）
  const p = data.projects.find(p => p.id == id) || null;
  if (p) {
    // 兼容旧数据：将 imgUrl 转为 images 数组
    if (!p.images || !Array.isArray(p.images) || p.images.length === 0) {
      if (p.imgUrl) {
        p.images = [p.imgUrl];
      } else {
        p.images = [];
      }
    }
  }
  return p;
}

function addProject(project) {
  // 支持 images 数组，同时保留 imgUrl 兼容
  var images = project.images && Array.isArray(project.images) ? project.images : [];
  var imgUrl = images.length > 0 ? images[0] : (project.imgUrl || '');

  const newProject = {
    id: Date.now(),
    title: project.title || '',
    role: project.role || '',
    background: project.background || '',
    content: project.content || '',
    result: project.result || '',
    imgUrl: imgUrl,
    images: images,
    videoUrl: project.videoUrl || '',
    createTime: new Date().toISOString().split('T')[0]
  };
  data.projects.push(newProject);
  writeJsonFile(FILES.projects, data.projects);
  return newProject;
}

function updateProject(id, updates) {
  const idx = data.projects.findIndex(p => p.id === id);
  if (idx === -1) return null;
  data.projects[idx] = { ...data.projects[idx], ...updates, id };
  writeJsonFile(FILES.projects, data.projects);
  return data.projects[idx];
}

function deleteProject(id) {
  data.projects = data.projects.filter(p => p.id !== id);
  writeJsonFile(FILES.projects, data.projects);
}

// ==================== 匹配记录 ====================

function getMatchList() {
  return data.matchList;
}

function addMatchRecord(record) {
  const newRecord = {
    id: _matchNextId++,
    company: record.company || '',
    job: record.job || '',
    desc: record.desc || '',
    score: record.score || 0,
    advantage: record.advantage || [],
    advice: record.advice || [],
    createTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
  };
  data.matchList.unshift(newRecord);
  writeJsonFile(FILES.matchRecords, data.matchList);
  return newRecord;
}

// ==================== 投递记录 ====================

function getApplyList() {
  return data.applyList;
}

function addApplyRecord(record) {
  const VALID_STATUS = ['waiting', 'interview', 'offer', 'reject'];
  const newRecord = {
    id: _applyNextId++,
    company: record.company || '',
    job: record.job || '',
    status: VALID_STATUS.includes(record.status) ? record.status : 'waiting',
    questions: [],
    createTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
  };
  data.applyList.unshift(newRecord);
  writeJsonFile(FILES.applyRecords, data.applyList);
  return newRecord;
}

function updateApplyStatus(id, status) {
  const record = data.applyList.find(item => item.id === id);
  if (record) {
    record.status = status;
    writeJsonFile(FILES.applyRecords, data.applyList);
  }
  return record;
}

function addApplyQuestion(id, question) {
  const record = data.applyList.find(item => item.id === id);
  if (record) {
    record.questions.push({
      question,
      createTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
    });
    writeJsonFile(FILES.applyRecords, data.applyList);
  }
  return record;
}

module.exports = {
  getData,
  setData,
  getAdmin,
  getSiteConfig,
  updateSiteConfig,
  getProjects,
  getProjectById,
  addProject,
  updateProject,
  deleteProject,
  getMatchList,
  addMatchRecord,
  getApplyList,
  addApplyRecord,
  updateApplyStatus,
  addApplyQuestion
};
