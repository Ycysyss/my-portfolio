/**
 * Boss投递同步上报模块 - 插件端代码
 * 
 * 使用方式：
 * 将此文件内容复制到插件的 content.ts 中，
 * 在每次投递记录保存后调用 reportToBackend(record) 即可。
 * 
 * 不影响插件原有功能，上报失败仅打印日志，不阻断流程。
 * 
 * 字段映射：
 * 插件字段          ->  上报字段
 * job.company      ->  company
 * job.title        ->  job
 * job.salary       ->  salary
 * job.location     ->  city
 * record.status    ->  status (success/failed/skipped)
 * new Date()       ->  createTime
 */

// ==================== 配置区（按需修改）====================
var BOSS_SYNC_API = "http://localhost:3000/api/boss-sync/report";

// ==================== 上报函数 ====================

/**
 * 上报投递记录到后台管理系统
 * @param {Object} record - 投递记录对象
 *   record.company  - 公司名称
 *   record.job      - 职位名称
 *   record.salary   - 薪资范围
 *   record.city     - 所在城市
 *   record.status   - 投递状态 (success/failed/skipped)
 *   record.createTime - 投递时间 (可选，不传则自动生成)
 */
function reportToBackend(record) {
  var payload = {
    company: record.company || "",
    job: record.job || "",
    salary: record.salary || "",
    city: record.city || "",
    status: record.status || "success",
    createTime: record.createTime || new Date().toISOString().replace("T", " ").substring(0, 19)
  };

  fetch(BOSS_SYNC_API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  })
  .then(function(res) { return res.json(); })
  .then(function(data) {
    if (data.code === 200) {
      console.log("[BossSync] 上报成功:", data.msg, payload);
    } else {
      console.warn("[BossSync] 上报返回异常:", data.msg);
    }
  })
  .catch(function(err) {
    console.warn("[BossSync] 上报失败（不影响插件功能）:", err.message);
  });
}

// ==================== TypeScript 版本（供 content.ts 使用）====================
//
// 将以下代码粘贴到 content.ts 中投递记录保存之后：
//
// // ===== Boss投递同步上报（新增，不影响原有功能）=====
// try {
//   fetch('http://localhost:3000/api/boss-sync/report', {
//     method: 'POST',
//     headers: { 'Content-Type': 'application/json' },
//     body: JSON.stringify({
//       company: job.company || '',
//       job: job.title || '',
//       salary: job.salary || '',
//       city: job.location || '',
//       status: record.status === 'skipped' ? 'skipped' : (record.status === 'failed' ? 'failed' : 'success'),
//       createTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
//     })
//   }).then(res => res.json()).then(data => {
//     console.log('[BossSync] 上报结果:', data.msg);
//   }).catch(err => {
//     console.warn('[BossSync] 上报失败（不影响插件功能）:', err.message);
//   });
// } catch (e) {
//   // 上报异常不影响插件原有流程
// }
