
/**
 * 项目信息配置模块 - 控制器
 * 使用 store 作为唯一数据源，确保与前端展示字段对齐
 * 前端字段：id, name, role, image, background, content, result
 * 统一返回格式：{ code: 200, msg: "", data: [] }
 */

const store = require('../../store');

/**
 * 获取项目列表
 * GET /api/projects/list
 */
function getList(req, res) {
  try {
    const projects = store.getProjects();
    res.json({ code: 200, msg: '获取成功', data: projects });
  } catch (e) {
    res.json({ code: 500, msg: '获取项目列表失败', data: null });
  }
}

/**
 * 添加项目
 * POST /api/projects/add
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
 * 删除项目
 * POST /api/projects/delete
 */
function deleteProject(req, res) {
  try {
    const { id } = req.body;

    if (!id) {
      return res.json({ code: 400, msg: '缺少项目ID', data: null });
    }

    const project = store.getProjectById(parseInt(id));
    if (!project) {
      return res.json({ code: 404, msg: '项目不存在', data: null });
    }

    store.deleteProject(parseInt(id));
    res.json({ code: 200, msg: '删除成功', data: null });
  } catch (e) {
    res.json({ code: 500, msg: '删除项目失败', data: null });
  }
}

module.exports = {
  getList,
  addProject,
  deleteProject
};
