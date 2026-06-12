
/**
 * Boss插件投递记录同步模块 - 路由
 * 独立路由，挂载到 /api/boss-sync
 * 不修改、不影响原有路由
 */

const express = require("express");
const router = express.Router();
const controller = require("./bossSyncController");

// 插件上报投递记录（带去重）
router.post("/report", controller.report);

// 批量上报投递记录
router.post("/batch-report", controller.batchReport);

// 获取投递列表（支持筛选，含求职进度状态筛选）
router.get("/list", controller.list);

// 获取统计信息（含求职进度状态统计）
router.get("/stats", controller.stats);

// 插件消息页状态同步接口（接收BOSS插件推送的求职进度数据）
router.post("/sync-status", controller.syncApplyStatus);

// 手动修改求职进度状态（后台管理用）
router.put("/records/:id/apply-status", controller.updateApplyStatus);

// 解除手动锁定（允许插件重新自动同步）
router.post("/records/:id/unlock", controller.unlockManualOverride);

// 删除投递记录
router.delete("/records/:id", controller.deleteRecord);

module.exports = router;
