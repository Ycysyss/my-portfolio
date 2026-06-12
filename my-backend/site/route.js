
/**
 * site 模块 - 路由
 * 网站配置相关接口路由定义
 */
const express = require('express');
const router = express.Router();
const controller = require('./controller');

// 获取网站配置
router.get('/config', controller.getConfig);

// 保存网站配置
router.post('/config', controller.saveConfig);

module.exports = router;
