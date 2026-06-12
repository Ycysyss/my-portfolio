/**
 * injectBossSync.js - 自动注入Boss投递同步上报代码到 content.ts
 * 使用方式：node injectBossSync.js
 * 原理：在3处 addDeliveryRecord 后追加上报代码，不修改原有逻辑
 */

var fs = require("fs");
var filePath = "c:/Users/yanxinyue/Desktop/my-portfolio/front/boss-master/boss-master/src/content/content.ts";

var content = fs.readFileSync(filePath, "utf8");

// 上报代码模板，{STATUS} 会被替换为实际状态
var reportCodeTemplate = [
  "",
  "        // ===== Boss投递同步上报（新增，不影响原有功能）=====",
  "        try {",
  "          fetch('http://localhost:3000/api/boss-sync/report', {",
  "            method: 'POST',",
  "            headers: { 'Content-Type': 'application/json' },",
  "            body: JSON.stringify({",
  "              company: record.companyName || '',",
  "              job: record.jobTitle || '',",
  "              salary: record.salary || '',",
  "              city: record.location || '',",
  "              status: '{STATUS}',",
  "              createTime: new Date().toISOString().replace('T', ' ').substring(0, 19)",
  "            })",
  "          }).then(res => res.json()).then(data => {",
  "            console.log('[BossSync] 上报结果:', data.msg);",
  "          }).catch(err => {",
  "            console.warn('[BossSync] 上报失败（不影响插件功能）:', err.message);",
  "          });",
  "        } catch (e) {",
  "          // 上报异常不影响插件原有流程",
  "        }"
].join("\n");

// 检查是否已经注入过
if (content.indexOf("[BossSync]") !== -1) {
  console.log("[injectBossSync] 检测到已注入过上报代码，跳过重复注入");
  process.exit(0);
}

// 第1处：skipped 状态 - 在 addDeliveryRecord(record); 后面，return false; 前面
// 匹配模式：addDeliveryRecord(record); 后跟空白行和 return false;
var skippedPattern = "await addDeliveryRecord(record);\n\n        return false;";
var skippedReport = reportCodeTemplate.replace("{STATUS}", "skipped");
content = content.replace(
  skippedPattern,
  "await addDeliveryRecord(record);" + skippedReport + "\n\n        return false;"
);

// 第2处：success 状态 - 在 addDeliveryRecord(record); 后面，showToast 前面
var successPattern = "await addDeliveryRecord(record);\n      this.showToast";
var successReport = reportCodeTemplate.replace("{STATUS}", "success");
content = content.replace(
  successPattern,
  "await addDeliveryRecord(record);" + successReport + "\n      this.showToast"
);

// 第3处：failed 状态 - 在 addDeliveryRecord(record); 后面，showToast 前面
// 注意：第3处和第2处的 showToast 内容不同，用更精确的匹配
var failedPattern = "await addDeliveryRecord(record);\n      this.showToast(`投递失败";
var failedReport = reportCodeTemplate.replace("{STATUS}", "failed");
content = content.replace(
  failedPattern,
  "await addDeliveryRecord(record);" + failedReport + "\n      this.showToast(`投递失败"
);

// 写回文件
fs.writeFileSync(filePath, content, "utf8");

console.log("[injectBossSync] 注入完成！3处上报代码已添加：");
console.log("  1. skipped 状态上报");
console.log("  2. success 状态上报");
console.log("  3. failed  状态上报");
console.log("");
console.log("下一步：重新构建插件（npm run build），然后重新加载到浏览器");
