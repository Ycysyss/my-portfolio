
/**
 * 个人信息配置模块 - 路由
 */

const express = require('express');
const router = express.Router();
const { getInfo, updateInfo } = require('./userInfo.controller');

// 获取个人信息
router.get('/info', getInfo);

// 修改个人信息
router.post('/update', updateInfo);

module.exports = router;
