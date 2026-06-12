
/**
 * Boss插件投递记录同步模块 - 业务逻辑层
 * 负责参数校验、业务编排，不直接操作数据文件
 */

const model = require("./bossSyncModel");

/**
 * 上报投递记录
 * POST /api/boss-sync/report
 */
function reportRecord(req, res) {
  try {
    var body = req.body;

    // 参数校验
    if (!body.company && !body.job) {
      return res.json({ code: 400, msg: "公司名和岗位名至少填写一项", data: null });
    }

    var result = model.report({
      company: body.company || "",
      job: body.job || "",
      salary: body.salary || "",
      city: body.city || "",
      status: body.status || "success",
      createTime: body.createTime || "",
      salaryFilterReason: body.salaryFilterReason || "",
      parsedSalaryMin: body.parsedSalaryMin,
      parsedSalaryMax: body.parsedSalaryMax
    });

    if (result.isNew) {
      res.json({ code: 200, msg: "上报成功", data: result.record });
    } else {
      res.json({ code: 200, msg: "记录已存在，跳过重复", data: result.record });
    }
  } catch (e) {
    console.error("[bossSync] 上报失败:", e.message);
    res.json({ code: 500, msg: "上报失败", data: null });
  }
}

/**
 * 获取投递记录列表（支持筛选，含求职进度状态筛选）
 * GET /api/boss-sync/list
 */
function getList(req, res) {
  try {
    var query = req.query || {};
    var filters = {
      keyword: query.keyword || '',
      status: query.status || '',
      applyStatus: query.applyStatus || '',
      startDate: query.startDate || '',
      endDate: query.endDate || ''
    };

    var list = model.getList(filters);
    var stats = model.getStats();

    res.json({
      code: 200,
      msg: '获取成功',
      data: {
        list: list,
        total: list.length,
        stats: stats
      }
    });
  } catch (e) {
    console.error('[bossSync] 获取列表失败:', e.message);
    res.json({ code: 500, msg: '获取失败', data: null });
  }
}

/**
 * 插件消息页状态同步接口
 * POST /api/boss-sync/sync-status
 * 接收BOSS插件在消息聊天页面识别推送的进度数据
 * 插件入库数据默认状态为已投递，插件仅在消息页面抓取聊天内容识别状态
 * 手动修改优先级高于自动同步
 */
function syncApplyStatus(req, res) {
  try {
    var body = req.body;
    var company = (body.company || '').trim();
    var job = (body.job || '').trim();
    var applyStatus = (body.applyStatus || '').trim();

    // 参数校验
    if (!company && !job) {
      return res.json({ code: 400, msg: '公司名和岗位名至少填写一项', data: null });
    }
    if (!applyStatus) {
      return res.json({ code: 400, msg: '求职进度状态不能为空', data: null });
    }
    if (!model.APPLY_STATUS_LIST.includes(applyStatus)) {
      return res.json({ code: 400, msg: '无效的求职进度状态，可选：' + model.APPLY_STATUS_LIST.join(' / '), data: null });
    }

    // 查找已有记录（按公司+岗位匹配）
    var existingRecord = model.findByCompanyJob(company, job);

    if (existingRecord) {
      // 记录已存在，尝试自动同步状态
      var result = model.syncApplyStatus(existingRecord.id, applyStatus);
      if (result.updated) {
        res.json({ code: 200, msg: '状态自动同步成功', data: result.record });
      } else {
        // 手动修改优先，跳过自动同步
        res.json({ code: 200, msg: result.reason, data: result.record });
      }
    } else {
      // 记录不存在，先创建新记录（默认applyStatus=applied），再同步推送的状态
      var reportResult = model.report({
        company: company,
        job: job,
        salary: body.salary || '',
        city: body.city || '',
        status: 'success',
        createTime: body.createTime || ''
      });

      if (reportResult.isNew && applyStatus !== 'applied') {
        // 新记录已创建，再同步推送的状态（新记录manualOverride=false，可以同步）
        var syncResult = model.syncApplyStatus(reportResult.record.id, applyStatus);
        res.json({ code: 200, msg: '新建记录并同步状态成功', data: syncResult.record });
      } else {
        res.json({ code: 200, msg: '新建记录成功', data: reportResult.record });
      }
    }
  } catch (e) {
    console.error('[bossSync] 状态同步失败:', e.message);
    res.json({ code: 500, msg: '状态同步失败', data: null });
  }
}

/**
 * 手动修改求职进度状态（后台管理用）
 * PUT /api/boss-sync/records/:id/apply-status
 * 手动修改优先级高于自动同步，修改后设置manualOverride=true
 */
function updateApplyStatus(req, res) {
  try {
    var id = parseInt(req.params.id);
    var applyStatus = (req.body.applyStatus || '').trim();

    if (!id) {
      return res.json({ code: 400, msg: '缺少记录ID', data: null });
    }
    if (!applyStatus) {
      return res.json({ code: 400, msg: '求职进度状态不能为空', data: null });
    }
    if (!model.APPLY_STATUS_LIST.includes(applyStatus)) {
      return res.json({ code: 400, msg: '无效的求职进度状态，可选：' + model.APPLY_STATUS_LIST.join(' / '), data: null });
    }

    var record = model.updateApplyStatus(id, applyStatus);
    if (!record) {
      return res.json({ code: 404, msg: '记录不存在', data: null });
    }

    res.json({ code: 200, msg: '状态修改成功', data: record });
  } catch (e) {
    console.error('[bossSync] 状态修改失败:', e.message);
    res.json({ code: 500, msg: '状态修改失败', data: null });
  }
}

/**
 * 解除手动锁定（后台管理用）
 * POST /api/boss-sync/records/:id/unlock
 * 解除后允许插件重新自动同步
 */
function unlockManualOverride(req, res) {
  try {
    var id = parseInt(req.params.id);

    if (!id) {
      return res.json({ code: 400, msg: '缺少记录ID', data: null });
    }

    var record = model.unlockManualOverride(id);
    if (!record) {
      return res.json({ code: 404, msg: '记录不存在', data: null });
    }

    res.json({ code: 200, msg: '已解除手动锁定，插件可重新自动同步', data: record });
  } catch (e) {
    console.error('[bossSync] 解除锁定失败:', e.message);
    res.json({ code: 500, msg: '解除锁定失败', data: null });
  }
}

/**
 * 获取统计信息
 * GET /api/boss-sync/stats
 */
function getStats(req, res) {
  try {
    var stats = model.getStats();
    res.json({ code: 200, msg: "获取成功", data: stats });
  } catch (e) {
    console.error("[bossSync] 获取统计失败:", e.message);
    res.json({ code: 500, msg: "获取失败", data: null });
  }
}

/**
 * 批量上报投递记录
 * POST /api/boss-sync/batch-report
 */
function batchReportRecords(req, res) {
  try {
    var records = req.body.records;

    if (!Array.isArray(records) || records.length === 0) {
      return res.json({ code: 400, msg: "records必须为非空数组", data: null });
    }

    // 限制单次批量上限
    if (records.length > 100) {
      return res.json({ code: 400, msg: "单次批量上报不能超过100条", data: null });
    }

    // 标准化每条记录的字段
    var normalizedRecords = records.map(function(body) {
      return {
        company: body.company || "",
        job: body.job || "",
        salary: body.salary || "",
        city: body.city || "",
        status: body.status || "success",
        createTime: body.createTime || "",
        salaryFilterReason: body.salaryFilterReason || "",
        parsedSalaryMin: body.parsedSalaryMin,
        parsedSalaryMax: body.parsedSalaryMax
      };
    });

    var result = model.batchReport(normalizedRecords);

    res.json({
      code: 200,
      msg: "批量上报完成，新增" + result.added + "条，跳过重复" + result.duplicates + "条",
      data: result
    });
  } catch (e) {
    console.error("[bossSync] 批量上报失败:", e.message);
    res.json({ code: 500, msg: "批量上报失败", data: null });
  }
}

/**
 * 删除投递记录
 * DELETE /api/boss-sync/records/:id
 */
function deleteRecord(req, res) {
  try {
    var id = parseInt(req.params.id);

    if (!id) {
      return res.json({ code: 400, msg: '缺少记录ID', data: null });
    }

    var deleted = model.deleteById(id);
    if (!deleted) {
      return res.json({ code: 404, msg: '记录不存在', data: null });
    }

    res.json({ code: 200, msg: '删除成功', data: deleted });
  } catch (e) {
    console.error('[bossSync] 删除失败:', e.message);
    res.json({ code: 500, msg: '删除失败', data: null });
  }
}

module.exports = {
  reportRecord: reportRecord,
  batchReportRecords: batchReportRecords,
  getList: getList,
  getStats: getStats,
  syncApplyStatus: syncApplyStatus,
  updateApplyStatus: updateApplyStatus,
  unlockManualOverride: unlockManualOverride,
  deleteRecord: deleteRecord
};
