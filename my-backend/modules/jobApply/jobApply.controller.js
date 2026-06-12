
/**
 * 个人投递岗位跟踪模块 - 控制器
 * 使用 store 作为唯一数据源
 * 字段：id, company, job, status, questions, createTime
 */

const store = require('../../store');

const VALID_STATUS = ['waiting', 'interview', 'offer', 'reject'];

/**
 * 添加投递记录
 * POST /api/apply/add
 */
function add(req, res) {
  try {
    const { company, job, status } = req.body;

    if (!company || !job) {
      return res.json({ code: 400, msg: '公司名和岗位名不能为空', data: null });
    }

    const applyStatus = status || 'waiting';
    if (!VALID_STATUS.includes(applyStatus)) {
      return res.json({ code: 400, msg: '状态值无效，可选：waiting / interview / offer / reject', data: null });
    }

    const record = store.addApplyRecord({ company, job, status: applyStatus });
    res.json({ code: 200, msg: '添加成功', data: record });
  } catch (e) {
    res.json({ code: 500, msg: '添加失败', data: null });
  }
}

/**
 * 获取投递记录列表
 * GET /api/apply/list
 */
function getList(req, res) {
  try {
    const data = store.getApplyList();
    res.json({ code: 200, msg: '获取成功', data });
  } catch (e) {
    res.json({ code: 500, msg: '获取失败', data: null });
  }
}

/**
 * 修改投递进度状态
 * POST /api/apply/updateStatus
 */
function updateStatus(req, res) {
  try {
    const { id, status } = req.body;

    if (!id) {
      return res.json({ code: 400, msg: '缺少投递记录ID', data: null });
    }
    if (!status || !VALID_STATUS.includes(status)) {
      return res.json({ code: 400, msg: '状态值无效，可选：waiting / interview / offer / reject', data: null });
    }

    const record = store.updateApplyStatus(id, status);
    if (!record) {
      return res.json({ code: 404, msg: '投递记录不存在', data: null });
    }

    res.json({ code: 200, msg: '状态更新成功', data: record });
  } catch (e) {
    res.json({ code: 500, msg: '更新失败', data: null });
  }
}

/**
 * 添加问题记录
 * POST /api/apply/addQuestion
 */
function addQuestion(req, res) {
  try {
    const { id, question } = req.body;

    if (!id) {
      return res.json({ code: 400, msg: '缺少投递记录ID', data: null });
    }
    if (!question) {
      return res.json({ code: 400, msg: '问题内容不能为空', data: null });
    }

    const record = store.addApplyQuestion(id, question);
    if (!record) {
      return res.json({ code: 404, msg: '投递记录不存在', data: null });
    }

    res.json({ code: 200, msg: '问题添加成功', data: record });
  } catch (e) {
    res.json({ code: 500, msg: '添加失败', data: null });
  }
}

module.exports = {
  add,
  getList,
  updateStatus,
  addQuestion
};
