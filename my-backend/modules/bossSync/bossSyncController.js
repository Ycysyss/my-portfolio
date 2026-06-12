
/**
 * Boss插件投递记录同步模块 - 控制器层
 * 负责路由分发，调用 Service 层处理业务
 */

const service = require("./bossSyncService");

/**
 * POST /api/boss-sync/report
 * 接收插件上报投递记录（带去重）
 */
function report(req, res) {
  service.reportRecord(req, res);
}

/**
 * GET /api/boss-sync/list
 * 获取投递列表（支持筛选，含求职进度状态筛选）
 */
function list(req, res) {
  service.getList(req, res);
}

/**
 * GET /api/boss-sync/stats
 * 获取统计信息（含求职进度状态统计）
 */
function stats(req, res) {
  service.getStats(req, res);
}

/**
 * POST /api/boss-sync/batch-report
 * 批量接收插件上报投递记录
 */
function batchReport(req, res) {
  service.batchReportRecords(req, res);
}

/**
 * POST /api/boss-sync/sync-status
 * 插件消息页状态同步接口（接收BOSS插件推送的求职进度数据）
 */
function syncApplyStatus(req, res) {
  service.syncApplyStatus(req, res);
}

/**
 * PUT /api/boss-sync/records/:id/apply-status
 * 手动修改求职进度状态（后台管理用）
 */
function updateApplyStatus(req, res) {
  service.updateApplyStatus(req, res);
}

/**
 * POST /api/boss-sync/records/:id/unlock
 * 解除手动锁定（允许插件重新自动同步）
 */
function unlockManualOverride(req, res) {
  service.unlockManualOverride(req, res);
}

/**
 * DELETE /api/boss-sync/records/:id
 * 删除投递记录
 */
function deleteRecord(req, res) {
  service.deleteRecord(req, res);
}

module.exports = {
  report: report,
  batchReport: batchReport,
  list: list,
  stats: stats,
  syncApplyStatus: syncApplyStatus,
  updateApplyStatus: updateApplyStatus,
  unlockManualOverride: unlockManualOverride,
  deleteRecord: deleteRecord
};
