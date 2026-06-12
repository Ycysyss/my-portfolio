
/**
 * site 模块 - 控制器
 * 公开接口，无需鉴权
 * 统一返回格式：{ code: 200, msg: "", data: {} }
 */
const store = require('../store');

/**
 * 获取网站配置
 * GET /api/site/config
 */
function getConfig(req, res) {
  try {
    const config = store.getSiteConfig();
    res.json({ code: 200, msg: '获取成功', data: config });
  } catch (e) {
    res.json({ code: 500, msg: '获取配置失败', data: null });
  }
}

/**
 * 保存网站配置
 * POST /api/site/config
 */
function saveConfig(req, res) {
  try {
    store.updateSiteConfig(req.body);
    const data = store.getSiteConfig();
    res.json({ code: 200, msg: '保存成功', data });
  } catch (e) {
    res.json({ code: 500, msg: '保存配置失败', data: null });
  }
}

module.exports = {
  getConfig,
  saveConfig
};
