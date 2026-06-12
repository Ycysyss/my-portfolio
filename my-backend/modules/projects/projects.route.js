
/**
 * 项目信息配置模块 - 路由
 */

const express = require('express');
const router = express.Router();
const { getList, addProject, deleteProject } = require('./projects.controller');

// 获取项目列表
router.get('/list', getList);

// 添加项目
router.post('/add', addProject);

// 删除项目
router.post('/delete', deleteProject);

module.exports = router;
