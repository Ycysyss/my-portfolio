
/**
 * admin 模块 - 控制器
 * 处理管理员登录、配置管理、项目管理、匹配记录、投递记录
 * 统一返回格式：{ code: 200, msg: "", data: {} }
 */

const store = require('../store');
const { generateToken, destroyToken } = require('./middleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 简历上传配置（admin端）
const adminUploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(adminUploadDir)) fs.mkdirSync(adminUploadDir);
const adminResumeStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, adminUploadDir),
  filename: (req, file, cb) => cb(null, 'resume.pdf')
});
const adminResumeUpload = multer({ storage: adminResumeStorage });

// 头像上传配置（admin端）
const avatarUploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(avatarUploadDir)) fs.mkdirSync(avatarUploadDir);
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, avatarUploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const filename = 'avatar' + Date.now() + Math.floor(Math.random() * 10000) + ext;
    cb(null, filename);
  }
});
const avatarUpload = multer({
  storage: avatarStorage,
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/png', 'image/jpg', 'image/jpeg'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('仅支持 PNG/JPG/JPEG 格式的图片'), false);
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024
  }
});

// 项目图片上传配置（admin端）
const projectImageUploadDir = path.join(__dirname, '..', 'uploads', 'projects');
if (!fs.existsSync(projectImageUploadDir)) fs.mkdirSync(projectImageUploadDir, { recursive: true });
const projectImageStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, projectImageUploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const filename = 'project_' + Date.now() + Math.floor(Math.random() * 10000) + ext;
    cb(null, filename);
  }
});
const projectImageUpload = multer({
  storage: projectImageStorage,
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/png', 'image/jpg', 'image/jpeg', 'image/webp'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('仅支持 JPG/JPEG/PNG/WEBP 格式的图片'), false);
    }
  },
  limits: {
    fileSize: 2 * 1024 * 1024  // 2MB
  }
});

// 项目视频上传配置（admin端）
const projectVideoUploadDir = path.join(__dirname, '..', 'uploads', 'videos');
if (!fs.existsSync(projectVideoUploadDir)) fs.mkdirSync(projectVideoUploadDir, { recursive: true });
const projectVideoStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, projectVideoUploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.mp4';
    const filename = 'video_' + Date.now() + Math.floor(Math.random() * 10000) + ext;
    cb(null, filename);
  }
});
const projectVideoUpload = multer({
  storage: projectVideoStorage,
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('仅支持 MP4/WEBM/OGG/MOV 格式的视频'), false);
    }
  },
  limits: {
    fileSize: 100 * 1024 * 1024  // 100MB
  }
});

// ==================== 字段映射 ====================
// store 字段已统一为 name/title/intro/email/wechat/avatar，无需映射
function adminConfigToStore(adminData) {
  const result = {};
  if (adminData.name !== undefined) result.name = adminData.name;
  if (adminData.title !== undefined) result.title = adminData.title;
  if (adminData.intro !== undefined) result.intro = adminData.intro;
  if (adminData.email !== undefined) result.email = adminData.email;
  if (adminData.wechat !== undefined) result.wechat = adminData.wechat;
  if (adminData.avatar !== undefined) result.avatar = adminData.avatar;
  return result;
}

function storeConfigToAdmin(storeConfig) {
  return {
    name: storeConfig.name || '',
    title: storeConfig.title || '',
    intro: storeConfig.intro || '',
    email: storeConfig.email || '',
    wechat: storeConfig.wechat || '',
    avatar: storeConfig.avatar || ''
  };
}

// ==================== 登录 ====================

function login(req, res) {
  const { username, password } = req.body;
  const admin = store.getAdmin();

  if (username === 'admin' && password === admin.password) {
    const token = generateToken();
    res.json({ code: 200, msg: '登录成功', data: { token } });
  } else {
    res.json({ code: 401, msg: '用户名或密码错误', data: null });
  }
}

function logout(req, res) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace('Bearer ', '');
  destroyToken(token);
  res.json({ code: 200, msg: '退出成功', data: null });
}

// ==================== 个人信息配置 ====================

function getConfig(req, res) {
  const storeConfig = store.getSiteConfig();
  const data = storeConfigToAdmin(storeConfig);
  res.json({ code: 200, msg: '获取成功', data });
}

function saveConfig(req, res) {
  const { name, title, intro, email, wechat, avatar } = req.body;
  const storeUpdates = adminConfigToStore({ name, title, intro, email, wechat, avatar });
  store.updateSiteConfig(storeUpdates);
  const data = storeConfigToAdmin(store.getSiteConfig());
  res.json({ code: 200, msg: '保存成功', data });
}

// ==================== 简历上传 ====================

function uploadResume(req, res) {
  if (!req.file) {
    return res.json({ code: 400, msg: '请选择文件', data: null });
  }
  res.json({ code: 200, msg: '上传成功', data: { url: '/uploads/resume.pdf' } });
}

// ==================== 头像上传 ====================

function uploadAvatar(req, res) {
  if (!req.file) {
    return res.json({ code: 400, msg: '请选择文件', data: null });
  }
  const avatarUrl = '/uploads/' + req.file.filename;
  store.updateSiteConfig({ avatar: avatarUrl });
  res.json({
    code: 200,
    msg: '上传成功',
    data: { url: avatarUrl }
  });
}

// ==================== 项目图片上传 ====================

function uploadProjectImage(req, res) {
  if (!req.file) {
    return res.json({ code: 400, msg: '请选择图片文件', data: null });
  }
  const imageUrl = '/uploads/projects/' + req.file.filename;
  res.json({
    code: 200,
    msg: '上传成功',
    data: { url: imageUrl }
  });
}

// 批量上传项目图片（支持多图）
function uploadProjectImages(req, res) {
  if (!req.files || req.files.length === 0) {
    return res.json({ code: 400, msg: '请选择图片文件', data: null });
  }
  const urls = req.files.map(f => '/uploads/projects/' + f.filename);
  res.json({
    code: 200,
    msg: '上传成功',
    data: { urls: urls }
  });
}

// ==================== 项目管理 ====================

function getProjects(req, res) {
  const data = store.getProjects();
  res.json({ code: 200, msg: '获取成功', data });
}

function addProject(req, res) {
  const { title, role, imgUrl, videoUrl, background, content, result, images } = req.body;

  if (!title) {
    return res.json({ code: 400, msg: '项目名称不能为空', data: null });
  }

  store.addProject({
    title: title,
    role: role || '',
    imgUrl: imgUrl || '',
    images: images || [],
    videoUrl: videoUrl || '',
    background: background || '',
    content: content || '',
    result: result || ''
  });
  const data = store.getProjects();
  res.json({ code: 200, msg: '添加成功', data });
}

function updateProject(req, res) {
  const id = parseInt(req.params.id);
  const { title, role, imgUrl, videoUrl, background, content, result, images } = req.body;

  if (!id) {
    return res.json({ code: 400, msg: '缺少项目ID', data: null });
  }

  // 构建 images 数组，同时保留 imgUrl 兼容
  var imageList = images && Array.isArray(images) ? images : [];
  var firstImg = imageList.length > 0 ? imageList[0] : (imgUrl || '');

  const updated = store.updateProject(id, {
    title: title,
    role: role,
    imgUrl: firstImg,
    images: imageList,
    videoUrl: videoUrl,
    background: background,
    content: content,
    result: result
  });

  if (!updated) {
    return res.json({ code: 404, msg: '项目不存在', data: null });
  }

  const data = store.getProjects();
  res.json({ code: 200, msg: '更新成功', data });
}

function deleteProject(req, res) {
  const id = parseInt(req.params.id);

  if (!id) {
    return res.json({ code: 400, msg: '缺少项目ID', data: null });
  }

  store.deleteProject(id);
  res.json({ code: 200, msg: '删除成功', data: null });
}

// ==================== 投递跟踪 ====================

function getApplyRecords(req, res) {
  const data = store.getApplyList();
  res.json({ code: 200, msg: '获取成功', data });
}

function addApplyRecord(req, res) {
  const { company, job, status } = req.body;

  if (!company || !job) {
    return res.json({ code: 400, msg: '公司名和岗位名不能为空', data: null });
  }

  store.addApplyRecord({ company, job, status });
  const data = store.getApplyList();
  res.json({ code: 200, msg: '添加成功', data });
}

function updateApplyStatus(req, res) {
  const id = parseInt(req.params.id);
  const { status } = req.body;

  if (!id) {
    return res.json({ code: 400, msg: '缺少投递记录ID', data: null });
  }

  const VALID_STATUS = ['waiting', 'interview', 'offer', 'reject'];
  if (!status || !VALID_STATUS.includes(status)) {
    return res.json({ code: 400, msg: '状态值无效，可选：waiting / interview / offer / reject', data: null });
  }

  store.updateApplyStatus(id, status);
  const data = store.getApplyList();
  res.json({ code: 200, msg: '状态更新成功', data });
}

function addApplyQuestion(req, res) {
  const id = parseInt(req.params.id);
  const { question } = req.body;

  if (!id) {
    return res.json({ code: 400, msg: '缺少投递记录ID', data: null });
  }
  if (!question) {
    return res.json({ code: 400, msg: '问题内容不能为空', data: null });
  }

  store.addApplyQuestion(id, question);
  const data = store.getApplyList();
  res.json({ code: 200, msg: '问题添加成功', data });
}

// ==================== 数据桥接函数 ====================

// 项目数据已统一使用 store，不再需要独立的 _projectsData
// store.getProjects() / store.addProject() / store.deleteProject()

// 匹配记录直接使用 store
function getMatchData() {
  return store.getMatchList();
}

function getMatchRecords(req, res) {
  let list = getMatchData();

  const { startDate, endDate, company, job, minScore, maxScore } = req.query;

  if (startDate) {
    list = list.filter(r => r.createTime && r.createTime >= startDate);
  }
  if (endDate) {
    list = list.filter(r => r.createTime && r.createTime <= endDate + ' 23:59:59');
  }
  if (company) {
    const kw = company.toLowerCase();
    list = list.filter(r => r.company && r.company.toLowerCase().includes(kw));
  }
  if (job) {
    const kw = job.toLowerCase();
    list = list.filter(r => r.job && r.job.toLowerCase().includes(kw));
  }
  if (minScore !== undefined && minScore !== '') {
    const min = parseInt(minScore);
    if (!isNaN(min)) {
      list = list.filter(r => r.score >= min);
    }
  }
  if (maxScore !== undefined && maxScore !== '') {
    const max = parseInt(maxScore);
    if (!isNaN(max)) {
      list = list.filter(r => r.score <= max);
    }
  }

  const total = list.length;
  let highCount = 0, midCount = 0, sumScore = 0;
  list.forEach(r => {
    const score = r.score || 0;
    sumScore += score;
    if (score >= 80) highCount++;
    else if (score >= 60) midCount++;
  });
  const avgScore = total > 0 ? Math.round(sumScore / total) : 0;

  res.json({
    code: 200,
    msg: '获取成功',
    data: { list, total, highCount, midCount, avgScore }
  });
}

// 投递记录已统一使用 store，不再需要独立的 _applyData
// store.getApplyList() / store.addApplyRecord() / store.updateApplyStatus() / store.addApplyQuestion()

// ==================== BOSS投递同步管理（求职进度状态体系）====================

const bossSyncModel = require('../modules/bossSync/bossSyncModel');

/**
 * 获取BOSS同步记录列表（含求职进度状态筛选）
 * GET /api/admin/boss-sync/records
 */
function getBossSyncRecords(req, res) {
  try {
    const { keyword, status, applyStatus, startDate, endDate } = req.query;
    const filters = {
      keyword: keyword || '',
      status: status || '',
      applyStatus: applyStatus || '',
      startDate: startDate || '',
      endDate: endDate || ''
    };

    const list = bossSyncModel.getList(filters);
    const stats = bossSyncModel.getStats();

    res.json({
      code: 200,
      msg: '获取成功',
      data: { list, total: list.length, stats }
    });
  } catch (e) {
    console.error('[admin] 获取BOSS同步记录失败:', e.message);
    res.json({ code: 500, msg: '获取失败', data: null });
  }
}

/**
 * 手动修改BOSS同步记录的求职进度状态
 * PUT /api/admin/boss-sync/records/:id/apply-status
 * 手动修改优先级高于自动同步，修改后设置manualOverride=true
 */
function updateBossSyncApplyStatus(req, res) {
  try {
    const id = parseInt(req.params.id);
    const { applyStatus } = req.body;

    if (!id) {
      return res.json({ code: 400, msg: '缺少记录ID', data: null });
    }
    if (!applyStatus || !bossSyncModel.APPLY_STATUS_LIST.includes(applyStatus)) {
      return res.json({ code: 400, msg: '无效的求职进度状态，可选：' + bossSyncModel.APPLY_STATUS_LIST.join(' / '), data: null });
    }

    const record = bossSyncModel.updateApplyStatus(id, applyStatus);
    if (!record) {
      return res.json({ code: 404, msg: '记录不存在', data: null });
    }

    res.json({ code: 200, msg: '状态修改成功', data: record });
  } catch (e) {
    console.error('[admin] 修改BOSS同步状态失败:', e.message);
    res.json({ code: 500, msg: '修改失败', data: null });
  }
}

/**
 * 解除BOSS同步记录的手动锁定
 * POST /api/admin/boss-sync/records/:id/unlock
 * 解除后允许插件重新自动同步
 */
function unlockBossSyncManualOverride(req, res) {
  try {
    const id = parseInt(req.params.id);

    if (!id) {
      return res.json({ code: 400, msg: '缺少记录ID', data: null });
    }

    const record = bossSyncModel.unlockManualOverride(id);
    if (!record) {
      return res.json({ code: 404, msg: '记录不存在', data: null });
    }

    res.json({ code: 200, msg: '已解除手动锁定，插件可重新自动同步', data: record });
  } catch (e) {
    console.error('[admin] 解除BOSS同步锁定失败:', e.message);
    res.json({ code: 500, msg: '解除锁定失败', data: null });
  }
}

/**
 * 删除BOSS同步记录
 * DELETE /api/admin/boss-sync/records/:id
 */
function deleteBossSyncRecord(req, res) {
  try {
    const id = parseInt(req.params.id);

    if (!id) {
      return res.json({ code: 400, msg: '缺少记录ID', data: null });
    }

    const deleted = bossSyncModel.deleteById(id);
    if (!deleted) {
      return res.json({ code: 404, msg: '记录不存在', data: null });
    }

    res.json({ code: 200, msg: '删除成功', data: deleted });
  } catch (e) {
    console.error('[admin] 删除BOSS同步记录失败:', e.message);
    res.json({ code: 500, msg: '删除失败', data: null });
  }
}

module.exports = {
  login,
  logout,
  getConfig,
  saveConfig,
  uploadResume,
  uploadAvatar,
  adminResumeUpload,
  avatarUpload,
  uploadProjectImage,
  uploadProjectImages,
  projectImageUpload,
  getProjects,
  addProject,
  updateProject,
  deleteProject,
  getMatchRecords,
  getApplyRecords,
  addApplyRecord,
  updateApplyStatus,
  addApplyQuestion,
  getBossSyncRecords,
  updateBossSyncApplyStatus,
  unlockBossSyncManualOverride,
  deleteBossSyncRecord,
  projectVideoUpload,
  uploadProjectVideo
};

/**
 * 项目视频上传
 * POST /api/admin/upload/video
 */
function uploadProjectVideo(req, res) {
  try {
    if (!req.file) {
      return res.json({ code: 400, msg: '请选择视频文件', data: null });
    }
    const videoUrl = '/uploads/videos/' + req.file.filename;
    res.json({ code: 200, msg: '上传成功', data: { url: videoUrl } });
  } catch (e) {
    console.error('[admin] 视频上传失败:', e.message);
    res.json({ code: 500, msg: '视频上传失败', data: null });
  }
}
