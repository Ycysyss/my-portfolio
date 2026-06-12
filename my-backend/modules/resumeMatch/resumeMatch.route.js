
/**
 * 简历匹配趣味模块 - 路由
 */

const express = require('express');
const router = express.Router();
const { submit, getList } = require('./resumeMatch.controller');

// 提交匹配信息
router.post('/submit', submit);

// 获取匹配历史记录
router.get('/list', getList);

module.exports = router;
