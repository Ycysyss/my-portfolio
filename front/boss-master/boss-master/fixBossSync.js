/**
 * fixBossSync.js - 修复 content.ts 中3处Boss投递同步上报代码
 * 1. 清除已有的错误注入
 * 2. 重新正确注入3处上报代码
 */

var fs = require("fs");
var filePath = "c:/Users/yanxinyue/Desktop/my-portfolio/front/boss-master/boss-master/src/content/content.ts";

var content = fs.readFileSync(filePath, "utf8");

// ===== 第一步：清除已有的错误注入 =====

// 清除已有的上报代码块（匹配 // ===== Boss投递同步 到 } catch (e) { ... } 之间的内容）
var removePattern = /\n *\/\/ ===== Boss投递同步上报[^]*?\/\/ 上报异常不影响插件原有流程[^]*?\}/g;
content = content.replace(removePattern, "");

// ===== 第二步：重新正确注入 =====

// 上报代码模板
var reportCode = [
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
  "        }",
  ""
].join("\n");

// 第1处：skipped - status: 'skipped' as any 后面的 addDeliveryRecord
// 查找特征：status: 'skipped' as any ... addDeliveryRecord(record);
var lines = content.split("\n");
var newLines = [];
for (var i = 0; i < lines.length; i++) {
  newLines.push(lines[i]);

  // 检测 addDeliveryRecord 行
  if (lines[i].indexOf("await addDeliveryRecord(record);") !== -1) {
    // 判断是哪种状态：向上查找最近的 status 行
    var statusLine = "";
    for (var j = i - 1; j >= Math.max(0, i - 10); j--) {
      if (lines[j].indexOf("status:") !== -1) {
        statusLine = lines[j];
        break;
      }
    }

    var status = "success"; // 默认
    if (statusLine.indexOf("skipped") !== -1) {
      status = "skipped";
    } else if (statusLine.indexOf("failed") !== -1) {
      status = "failed";
    }

    // 注入上报代码
    var code = reportCode.replace("{STATUS}", status);
    // 使用与 addDeliveryRecord 相同的缩进
    var indent = lines[i].match(/^(\s*)/)[1];
    // 调整上报代码的缩进：模板中是8空格，需要适配实际缩进
    var templateIndent = "        "; // 8 spaces
    var adjustedCode = code.split("\n").map(function(line) {
      if (line.indexOf(templateIndent) === 0) {
        return indent + line.substring(templateIndent.length);
      }
      return line;
    }).join("\n");

    newLines.push(adjustedCode);
  }
}

content = newLines.join("\n");

// 写回文件
fs.writeFileSync(filePath, content, "utf8");

console.log("[fixBossSync] 修复完成！3处上报代码已正确注入：");
console.log("  1. skipped 状态上报");
console.log("  2. success 状态上报");
console.log("  3. failed  状态上报");
console.log("");
console.log("下一步：重新构建插件（npm run build），然后重新加载到浏览器");
