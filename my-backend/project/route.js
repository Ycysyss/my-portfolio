
/**
 * project 模块 - 路由
 * 项目管理相关接口路由定义
 */
const express = require('express');
const router = express.Router();
const controller = require('./controller');

// 获取所有项目
router.get('/', controller.getProjects);

// 获取单个项目
router.get('/:id', controller.getProjectById);

// 新增项目
router.post('/', controller.addProject);

// 编辑项目
router.put('/:id', controller.updateProject);

// 删除项目
router.delete('/:id', controller.deleteProject);

// 项目图片上传（单图，兼容旧版）
router.post('/upload-image', controller.imageUpload.single('image'), controller.uploadImage);

// 项目图片批量上传（多图）
router.post('/upload-images', controller.imageUpload.array('images', 5), controller.uploadImages);

module.exports = router;
