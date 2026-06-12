
/**
 * 个人投递岗位跟踪模块 - 路由
 */

const express = require('express');
const router = express.Router();
const { add, getList, updateStatus, addQuestion } = require('./jobApply.controller');

// 添加投递记录
router.post('/add', add);

// 获取投递记录列表
router.get('/list', getList);

// 修改投递进度状态
router.post('/updateStatus', updateStatus);

// 添加问题记录
router.post('/addQuestion', addQuestion);

module.exports = router;
