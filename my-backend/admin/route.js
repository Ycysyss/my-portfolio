
/**
 * admin 模块 - 路由
 * 后台管理所有接口路由定义
 * 登录接口无需鉴权，其他接口均需鉴权
 */
const express = require('express');
const router = express.Router();
const controller = require('./controller');
const { authMiddleware } = require('./middleware');

// ==================== 公开接口（无需鉴权）====================

// 管理员登录
router.post('/login', controller.login);

// ==================== 鉴权接口（需要登录）====================

// 退出登录
router.post('/logout', authMiddleware, controller.logout);

// 个人信息配置
router.get('/config', authMiddleware, controller.getConfig);
router.post('/config', authMiddleware, controller.saveConfig);

// 简历上传
router.post('/resume/upload', authMiddleware, controller.adminResumeUpload.single('resume'), controller.uploadResume);

// 头像上传
router.post('/avatar/upload', authMiddleware, controller.avatarUpload.single('avatar'), controller.uploadAvatar);

// 项目图片上传（单图，兼容旧版）
router.post('/upload/image', authMiddleware, controller.projectImageUpload.single('image'), controller.uploadProjectImage);

// 项目图片批量上传（多图，最多5张）
router.post('/upload/images', authMiddleware, controller.projectImageUpload.array('images', 5), controller.uploadProjectImages);

// 项目视频上传
router.post('/upload/video', authMiddleware, controller.projectVideoUpload.single('video'), controller.uploadProjectVideo);

// 项目管理
router.get('/projects', authMiddleware, controller.getProjects);
router.post('/projects', authMiddleware, controller.addProject);
router.put('/projects/:id', authMiddleware, controller.updateProject);
router.delete('/projects/:id', authMiddleware, controller.deleteProject);

// 简历匹配记录
router.get('/match/records', authMiddleware, controller.getMatchRecords);

// 投递跟踪
router.get('/apply/records', authMiddleware, controller.getApplyRecords);
router.post('/apply/records', authMiddleware, controller.addApplyRecord);
router.put('/apply/records/:id/status', authMiddleware, controller.updateApplyStatus);
router.post('/apply/records/:id/questions', authMiddleware, controller.addApplyQuestion);

// BOSS投递同步管理（求职进度状态体系）
router.get('/boss-sync/records', authMiddleware, controller.getBossSyncRecords);
router.put('/boss-sync/records/:id/apply-status', authMiddleware, controller.updateBossSyncApplyStatus);
router.post('/boss-sync/records/:id/unlock', authMiddleware, controller.unlockBossSyncManualOverride);
router.delete('/boss-sync/records/:id', authMiddleware, controller.deleteBossSyncRecord);

module.exports = router;
