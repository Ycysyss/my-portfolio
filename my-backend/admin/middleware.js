
/**
 * admin 模块 - 鉴权中间件
 * 校验登录态，未登录返回 401
 */

// 简易 token 存储（内存）
const activeTokens = new Set();

/**
 * 生成 token
 */
function generateToken() {
  const token = 'tk_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10);
  activeTokens.add(token);
  return token;
}

/**
 * 校验 token 是否有效
 */
function isValidToken(token) {
  return activeTokens.has(token);
}

/**
 * 销毁 token（退出登录）
 */
function destroyToken(token) {
  activeTokens.delete(token);
}

/**
 * 鉴权中间件
 * 从请求头 Authorization 中提取 token 进行校验
 */
function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.replace('Bearer ', '');

  if (!token || !isValidToken(token)) {
    return res.json({ code: 401, msg: '未登录或登录已过期，请重新登录', data: null });
  }

  next();
}

module.exports = {
  generateToken,
  isValidToken,
  destroyToken,
  authMiddleware
};
