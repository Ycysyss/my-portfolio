
/**
 * 个人信息配置模块 - 控制器
 * 使用 store 作为唯一数据源，与 admin/site 模块数据同步
 * 字段：name, title, intro, email, wechat, avatar
 */

const store = require('../../store');

/**
 * 获取个人信息
 * GET /api/user/info
 */
function getInfo(req, res) {
  try {
    const config = store.getSiteConfig();
    const data = {
      name: config.name || '',
      title: config.title || '',
      intro: config.intro || '',
      email: config.email || '',
      wechat: config.wechat || '',
      avatar: config.avatar || ''
    };
    res.json({ code: 200, msg: '获取成功', data });
  } catch (e) {
    res.json({ code: 500, msg: '获取失败', data: null });
  }
}

/**
 * 修改个人信息
 * POST /api/user/update
 */
function updateInfo(req, res) {
  try {
    const { name, title, intro, email, wechat, avatar } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (title !== undefined) updates.title = title;
    if (intro !== undefined) updates.intro = intro;
    if (email !== undefined) updates.email = email;
    if (wechat !== undefined) updates.wechat = wechat;
    if (avatar !== undefined) updates.avatar = avatar;
    store.updateSiteConfig(updates);
    const config = store.getSiteConfig();
    const data = {
      name: config.name || '',
      title: config.title || '',
      intro: config.intro || '',
      email: config.email || '',
      wechat: config.wechat || '',
      avatar: config.avatar || ''
    };
    res.json({ code: 200, msg: '修改成功', data });
  } catch (e) {
    res.json({ code: 500, msg: '修改失败', data: null });
  }
}

module.exports = {
  getInfo,
  updateInfo
};
