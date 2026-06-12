
/**
 * resume 模块 - 路由
 * 简历上传/下载 + AI岗位匹配接口路由定义
 */
const express = require('express');
const router = express.Router();
const controller = require('./controller');

// 简历上传
router.post('/upload', controller.upload.single('resume'), controller.uploadResume);

// AI岗位匹配
router.post('/match', controller.match);

// 简历下载
router.get('/download', controller.download);

module.exports = router;
