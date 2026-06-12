
/**
 * project 模块 - 控制器
 * 处理项目管理相关逻辑（CRUD + 图片上传）
 * 使用 store 作为唯一数据源，字段与前端对齐
 * 前端字段：id, name, role, image, background, content, result
 * 统一返回格式：{ code: 200, msg: "", data: [] }
 */
const store = require('../store');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 项目图片上传配置
const imageDir = path.join(__dirname, '..', '..', 'front', 'images');
if (!fs.existsSync(imageDir)) fs.mkdirSync(imageDir, { recursive: true });

const imageStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, imageDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, 'project_' + Date.now() + ext);
  }
});
const imageUpload = multer({ storage: imageStorage });

/**
 * 获取所有项目
 * GET /api/project
 */
function getProjects(req, res) {
  try {
    const projects = store.getProjects();
    res.json({ code: 200, msg: '获取成功', data: projects });
  } catch (e) {
    res.json({ code: 500, msg: '获取项目列表失败', data: null });
  }
}

/**
 * 获取单个项目
 * GET /api/project/:id
 */
function getProjectById(req, res) {
  try {
    const id = parseInt(req.params.id);
    const project = store.getProjectById(id);
    if (!project) {
      return res.json({ code: 404, msg: '项目不存在', data: null });
    }
    res.json({ code: 200, msg: '获取成功', data: project });
  } catch (e) {
    res.json({ code: 500, msg: '获取项目失败', data: null });
  }
}

// 批量上传项目图片（支持多图）
function uploadImages(req, res) {
  try {
    if (!req.files || req.files.length === 0) {
      return res.json({ code: 400, msg: '请选择图片', data: null });
    }
    const urls = req.files.map(f => '/images/' + f.filename);
    res.json({ code: 200, msg: '上传成功', data: { urls: urls } });
  } catch (e) {
    res.json({ code: 500, msg: '图片上传失败', data: null });
  }
}

/**
 * 新增项目
 * POST /api/project
 */
function addProject(req, res) {
  try {
    const { title, role, imgUrl, videoUrl, background, content, result } = req.body;

    if (!title) {
      return res.json({ code: 400, msg: '项目名称不能为空', data: null });
    }

    const project = store.addProject({
      title: title,
      role: role || '',
      imgUrl: imgUrl || '',
      videoUrl: videoUrl || '',
      background: background || '',
      content: content || '',
      result: result || ''
    });

    res.json({ code: 200, msg: '添加成功', data: project });
  } catch (e) {
    res.json({ code: 500, msg: '添加项目失败', data: null });
  }
}

/**
 * 编辑项目
 * PUT /api/project/:id
 */
function updateProject(req, res) {
  try {
    const id = parseInt(req.params.id);
    const { title, role, imgUrl, videoUrl, background, content, result, images } = req.body;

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

    res.json({ code: 200, msg: '更新成功', data: updated });
  } catch (e) {
    res.json({ code: 500, msg: '更新项目失败', data: null });
  }
}

/**
 * 删除项目
 * DELETE /api/project/:id
 */
function deleteProject(req, res) {
  try {
    const id = parseInt(req.params.id);
    const project = store.getProjectById(id);
    if (!project) {
      return res.json({ code: 404, msg: '项目不存在', data: null });
    }

    store.deleteProject(id);
    res.json({ code: 200, msg: '删除成功', data: null });
  } catch (e) {
    res.json({ code: 500, msg: '删除项目失败', data: null });
  }
}

/**
 * 项目图片上传
 * POST /api/project/upload-image
 */
function uploadImage(req, res) {
  try {
    if (!req.file) {
      return res.json({ code: 400, msg: '请选择图片', data: null });
    }
    const imageUrl = '/images/' + req.file.filename;
    res.json({ code: 200, msg: '上传成功', data: { url: imageUrl } });
  } catch (e) {
    res.json({ code: 500, msg: '图片上传失败', data: null });
  }
}

module.exports = {
  imageUpload,
  getProjects,
  getProjectById,
  addProject,
  updateProject,
  deleteProject,
  uploadImage,
  uploadImages
};
