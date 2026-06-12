
/**
 * resume 模块 - 控制器
 * 处理简历上传/下载 + AI岗位匹配逻辑
 */
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 简历上传配置
const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => cb(null, 'resume.pdf')
});
const upload = multer({ storage: storage });

/**
 * 简历上传
 * POST /api/resume/upload
 */
function uploadResume(req, res) {
  if (!req.file) {
    return res.status(400).json({ success: false, message: '请选择文件' });
  }
  res.json({
    success: true,
    message: '上传成功',
    url: '/uploads/resume.pdf'
  });
}

// 引入 resumeMatch 模块以存储匹配记录
let _resumeMatchCtrl = null;
function getResumeMatchCtrl() {
  if (!_resumeMatchCtrl) {
    try {
      _resumeMatchCtrl = require('../modules/resumeMatch/resumeMatch.controller');
    } catch (e) {
      return null;
    }
  }
  return _resumeMatchCtrl;
}

// 模拟建议池
const advicePool = [
  '建议在简历中突出项目管理经验，强调交付成果',
  '建议补充数据分析相关案例，量化业务价值',
  '建议增加跨部门协作经验的描述',
  '建议强调用户增长或产品迭代的实际数据',
  '建议补充技术理解能力，展示与研发团队的协作案例',
  '建议在简历中体现对行业趋势的洞察力',
  '建议增加从0到1产品搭建的经历描述',
  '建议突出需求分析和用户调研的方法论'
];

// 模拟优势池
const advantagePool = [
  '具备完整的产品生命周期管理经验',
  '擅长数据驱动的产品决策',
  '有丰富的B端产品设计和落地经验',
  '具备良好的跨团队沟通与协调能力',
  '有从0到1的产品搭建成功案例',
  '熟悉敏捷开发流程，交付能力强',
  '具备行业洞察和竞品分析能力',
  '有用户增长和留存优化的实战经验'
];

const shuffle = (arr) => arr.sort(() => Math.random() - 0.5);

/**
 * AI岗位匹配
 * POST /api/resume/match
 * 匹配后自动存储记录到 resumeMatch 模块
 */
function match(req, res) {
  const { company, position, jd } = req.body;

  if (!company || !position) {
    return res.status(400).json({ success: false, message: '请填写公司名称和意向岗位' });
  }

  // 直接调用 resumeMatch 模块的 submit，一次完成匹配+存储
  const ctrl = getResumeMatchCtrl();
  let storedRecord = null;

  if (ctrl) {
    try {
      const fakeReq = {
        body: {
          company: company,
          job: position,
          desc: jd || ''
        }
      };
      const fakeRes = {
        json: function(data) {
          if (data.code === 200 && data.data) {
            storedRecord = data.data;
          }
        }
      };
      ctrl.submit(fakeReq, fakeRes);
    } catch (e) {
      console.error('存储匹配记录失败:', e);
    }
  }

  // 检查是否有已上传的简历文件
  const resumePath = path.join(uploadDir, 'resume.pdf');
  const hasResume = fs.existsSync(resumePath);
  const resumeUrl = hasResume ? '/api/resume/download' : '';

  // 从存储结果中提取数据，保证前端和后台数据一致
  if (storedRecord && storedRecord.result) {
    const r = storedRecord.result;
    const summary = r.score >= 80
      ? '高度匹配，强烈推荐面试'
      : r.score >= 60
        ? '整体匹配度良好，推荐面试'
        : '匹配度一般，建议优化简历后再次尝试';

    res.json({
      matchScore: r.score,
      strengths: r.advantage || [],
      suggestions: r.advices || [],
      summary: summary,
      resumeUrl: resumeUrl
    });
  } else {
    // 降级：如果存储模块不可用，仍返回模拟数据
    const matchScore = Math.floor(Math.random() * 30) + 65;
    const strengths = shuffle([...advantagePool]).slice(0, 3);
    const suggestions = shuffle([...advicePool]).slice(0, 3);
    const summary = matchScore >= 80
      ? '高度匹配，强烈推荐面试'
      : matchScore >= 60
        ? '整体匹配度良好，推荐面试'
        : '匹配度一般，建议优化简历后再次尝试';

    res.json({
      matchScore: matchScore,
      strengths: strengths,
      suggestions: suggestions,
      summary: summary,
      resumeUrl: resumeUrl
    });
  }
}

/**
 * 简历下载
 * GET /api/resume/download
 * 返回上传的PDF文件流，支持浏览器直接下载
 */
function download(req, res) {
  const resumePath = path.join(uploadDir, 'resume.pdf');
  if (!fs.existsSync(resumePath)) {
    return res.status(404).json({ success: false, message: '简历文件不存在' });
  }
  res.download(resumePath, 'resume.pdf');
}

module.exports = {
  upload,
  uploadDir,
  uploadResume,
  match,
  download
};
