
# 项目更新日志 — v1.x 迭代总览

---

## v1.0 — 前后端全模块字段统一与数据结构规范

**版本号：** v1.0
**更新时间：** 2026-05-13
**更新类型：** 字段统一 · 数据规范 · Bug修复 · 前后端对齐

---

### 【新增功能】

1. **JSON文件持久化存储**
   - 服务重启后数据不丢失，自动从 `/data/*.json` 加载
   - 每次写操作自动同步写入对应JSON文件
   - 自增ID恢复机制，启动时从已有记录取最大ID + 1
   - data目录不存在时自动递归创建
   - 数据文件映射：`config.json` / `projects.json` / `matchRecords.json` / `applyRecords.json`

2. **前端业务JS模块化拆分**
   - `js/config.js` — 个人信息配置模块（loadSiteConfig）
   - `js/project.js` — 项目列表模块（loadProjects、跟随鼠标圆形箭头交互）
   - `js/match.js` — 简历匹配模块（doMatch、模态框控制）
   - `js/apply.js` — 岗位投递展示模块（管理员登录）
   - `js/nav.js` — 导航栏交互模块（IIFE自执行，滚动高亮/平滑滚动/汉堡菜单/头像加载）

3. **首页自动刷新机制**
   - 全量数据5秒自动轮询（loadSiteConfig + loadProjects）
   - 导航栏头像60秒自动轮询

---

### 【架构优化】

1. **字段统一规范**
   - 个人信息：废弃 name→title/title→slogan/intro→bio 旧映射，统一为 name/title/intro/email/wechat/avatar
   - 项目管理：废弃 name/image，统一为 id/title/role/background/content/result/imgUrl/videoUrl/createTime
   - 匹配记录：废弃嵌套式 result:{score,advantage,advices}，统一为扁平式 id/company/job/desc/score/advantage/advice/createTime
   - 投递记录：统一为 id/company/job/status/questions/createTime，状态枚举 waiting/interview/offer/reject

2. **数据源统一**
   - 消除管理后台独立数据源、业务模块独立数据源，全部统一使用共享数据源（store.js）
   - 所有接口返回格式统一为 `{code, msg, data}`

3. **前后端对齐**
   - 前端首页字段取值全面适配统一字段名
   - 管理后台与业务接口、前端页面数据完全一致
   - 任一入口修改数据后其余入口立即可读到最新数据

---

### 【数据能力】

1. **持久化写操作覆盖**
   - updateSiteConfig → config.json
   - addProject / updateProject / deleteProject → projects.json
   - addMatchRecord → matchRecords.json
   - addApplyRecord / updateApplyStatus / addApplyQuestion → applyRecords.json

2. **容错处理**
   - JSON文件读取失败降级为默认值，服务不崩溃
   - JSON文件写入失败仅打印错误，不中断业务
   - 所有读写操作均有 try-catch 兜底

---

### 【Bug修复】

1. 修复后台保存个人信息后前端首页字段错位（姓名→标题、职位→Slogan、简介→Bio）
2. 修复管理后台修改个人信息后公开接口返回旧数据
3. 修复新增项目后项目列表不显示标题和图片
4. 修复项目详情页标题显示 undefined、图片无法加载
5. 修复匹配结果数据嵌套导致管理后台按分数筛选全部失效
6. 修复匹配建议字段名不一致（advices vs advice）导致建议内容为 undefined
7. 修复管理后台新增投递记录后业务接口查询不到
8. 修复导航栏头像无法加载（取值路径 data.avatar → data.data.avatar）

---

## v1.1 — Boss直聘投递记录同步模块

**版本号：** v1.1
**更新时间：** 2026-05-14
**更新类型：** 功能新增 · 模块化架构 · 数据打通

---

### 【新增功能】

1. **投递记录上报接口** — `POST /api/boss-sync/report`
   - 接收BOSS直聘插件实时上报投递数据
   - 支持字段：company、job、salary、city、status、createTime
   - 自动去重：同公司 + 同岗位 + 同时间不重复写入

2. **批量上报接口** — `POST /api/boss-sync/batch-report`
   - 支持批量上报投递记录，单次上限100条
   - 返回新增数量与跳过重复数量

3. **投递记录列表接口** — `GET /api/boss-sync/list`
   - 支持关键词搜索、投递状态筛选、求职进度状态筛选、日期范围筛选
   - 返回列表含统计信息

4. **投递统计接口** — `GET /api/boss-sync/stats`
   - 返回总投递数、成功数、失败数、跳过数、薪资过滤数、成功率
   - 含求职进度状态分布统计

5. **插件消息页状态同步接口** — `POST /api/boss-sync/sync-status`
   - 接收BOSS插件推送的求职进度数据（已投递/被查看/有意向/沟通中/面试中/已Offer/已拒绝）
   - 手动修改优先级高于自动同步，manualOverride=true 时跳过插件自动同步

6. **手动修改求职进度状态** — `PUT /api/boss-sync/records/:id/apply-status`
   - 后台管理手动修改状态，设置 manualOverride=true 阻止插件覆盖

7. **解除手动锁定** — `POST /api/boss-sync/records/:id/unlock`
   - 解除后允许插件重新自动同步

8. **删除投递记录** — `DELETE /api/boss-sync/records/:id`

9. **投递记录管理页面** — `/apply-records.html`
   - 统计卡片：总投递数 / 投递成功 / 投递失败 / 成功率
   - 数据表格：投递时间、职位名称、公司名称、薪资范围、所在城市、投递状态
   - 筛选功能：关键词搜索、状态筛选、日期范围筛选

10. **后台Boss投递同步页面** — `/admin/boss-sync.html`
    - 求职进度状态彩色标签（7种状态，颜色区分）
    - 状态下拉选择器，支持手动修改
    - 手动锁定图标提示
    - 薪资解析与过滤原因展示

11. **投递进度可视化页面** — `/admin/job-gantt.html`
    - 接入 ECharts 图表库
    - 饼图：求职进度状态分布
    - 时间线图：投递时间轴可视化
    - 筛选提示条与重置功能

12. **插件上报代码注入** — content.ts 3处自动上报
    - 投递成功/失败/跳过 → 自动上报，上报失败不阻断原有投递流程

---

### 【架构优化】

1. **后端四层模块化架构** — `/modules/bossSync/`
   - `bossSyncModel.js` — 数据读写层，独立操作 `bossSyncRecords.json`
   - `bossSyncService.js` — 业务逻辑层，参数校验与业务编排
   - `bossSyncController.js` — 控制器层，路由分发
   - `bossSyncRoute.js` — 路由层，挂载至 `/api/boss-sync`
   - 不依赖 `store.js`，数据源完全独立

2. **前端模块化拆分**
   - `js/api/applyApi.js` — 接口请求层（IIFE封装，全局变量 ApplyApi）
   - `js/logic/applyLogic.js` — 页面渲染与交互逻辑（IIFE封装，全局变量 ApplyLogic）

3. **零侵入原则**
   - 后端：仅追加路由注册 + 启动日志，未删除任何原有代码
   - 前端：全部为新增文件，未修改任何原有页面
   - 数据：使用独立 `bossSyncRecords.json`，与原有数据完全隔离
   - 插件：上报代码包裹在 try-catch 中，异常不影响投递流程

---

### 【数据能力】

1. **求职进度状态体系**
   - 7种状态：applied（已投递）/ viewing（被查看）/ interested（有意向）/ chatting（沟通中）/ interview（面试中）/ offer（已Offer）/ rejected（已拒绝）
   - 状态时间字段：每种状态对应独立时间字段（appliedTime/viewingTime/interviewTime等）
   - 数据来源标记：applyStatusSource（manual/plugin）
   - 手动锁定机制：manualOverride=true 阻止插件自动覆盖

2. **自动去重机制**
   - 规则：同公司 + 同岗位 + 同时间 → 判定为重复
   - 重复数据返回已有记录，标记 `isNew: false`

3. **旧数据兼容**
   - ensureApplyStatusFields 自动补全缺失字段
   - 旧记录无 applyStatus 时默认 applied，无 appliedTime 时用 createTime 补

4. **薪资解析能力**
   - 支持 parsedSalaryMin / parsedSalaryMax 薪资区间解析
   - 支持 salaryFilterReason 薪资过滤原因记录
   - 支持 salary_filtered 投递状态

---

## v1.2 — 项目作品集页面数据加载修复

**版本号：** v1.2
**更新时间：** 2026-05-16
**更新类型：** Bug修复 · 功能补全 · 数据打通

---

### 【Bug修复】

1. **新增 `showToast` 函数** — 页面JS中多处调用但从未声明，导致 ReferenceError
   - 补充与 projects.html 一致的 Toast 提示函数
   - 2.5秒自动消失，支持 success/error 两种样式

2. **修复 `onerror` 引号嵌套导致JS语法错误**（核心Bug，3处）
   - `onerror="this.outerHTML='...'"` 中单引号与外层JS字符串冲突
   - 修复方式：使用 HTML 实体 `&quot;` 替代内层引号
   - 修复前整个 `<script>` 块无法解析执行，页面永远"加载中..."

3. **`loadProjects` 添加完整错误处理**
   - 接口返回非200：显示"加载失败" + Toast提示
   - 网络异常 .catch()：显示"网络错误，请刷新页面重试" + Toast提示

4. **搜索无匹配结果时显示正确提示**
   - 搜索无结果 → "未找到相关项目"
   - 无数据状态 → "暂无项目，请前往项目配置页面添加"

---

### 【新增功能】

1. **搜索过滤逻辑打通**
   - 按项目名称（title）或担任角色（role）模糊匹配，不区分大小写
   - 300ms 防抖，避免频繁渲染
   - 清空搜索框恢复全部数据

2. **数据同步能力验证**
   - 作品集页与项目配置页共享同一数据源
   - 新增/删除项目后作品集页自动刷新

---

## v1.x 迭代优化亮点总结

1. **数据一致性保障**：从多套独立数据源统一为共享数据源，消除数据孤岛，任一入口修改全局即时生效
2. **字段规范统一**：全模块字段命名标准化，废弃旧映射，前后端直传直取，杜绝字段错位
3. **持久化零依赖**：基于 Node.js 内置 fs 模块实现 JSON 文件持久化，无外部数据库依赖，重启不丢数据
4. **模块化零侵入**：Boss同步模块采用独立四层架构 + 独立数据文件，新增功能不修改任何原有代码
5. **求职进度闭环**：从投递到Offer全链路状态追踪，手动/自动双通道状态更新，手动锁定防覆盖
6. **可视化分析**：接入 ECharts 实现投递进度饼图与时间线图，数据直观可读
7. **前端模块化**：首页JS按业务拆分为5个独立模块，职责清晰互不干扰
8. **交互体验升级**：WebGL银河星空背景、玻璃态卡片、跟随鼠标箭头交互、3D全息数字人页面

---

## 后续可拓展方向

1. **数据分析与可视化增强** — 投递趋势折线图、城市分布热力图、薪资区间分布图
2. **高级筛选与排序** — 薪资区间筛选、多字段组合排序、分页加载
3. **投递状态回写** — 后台管理状态变更后同步更新插件本地记录
4. **多平台扩展** — 支持拉勾、猎聘等招聘平台数据接入，统一存储格式
5. **数据导出** — 支持 CSV/Excel 导出投递记录
6. **定时同步与去重优化** — 基于内容哈希的智能去重、增量同步
7. **项目详情页增强** — 支持多图轮播、视频内嵌播放、Markdown内容渲染
8. **权限体系细化** — 多角色管理、操作审计日志
9. **消息通知** — 面试/offer状态变更实时推送（邮件/微信/浏览器通知）
10. **移动端适配** — 后台管理页面响应式优化，支持移动端操作

---

## 变更文件总览

| 版本 | 类型 | 文件路径 | 操作 |
|------|------|----------|------|
| v1.0 | 后端核心 | `my-backend/store.js` | 重写（字段统一+持久化） |
| v1.0 | 后端核心 | `my-backend/admin/controller.js` | 修改（字段适配） |
| v1.0 | 后端核心 | `my-backend/admin/route.js` | 修改 |
| v1.0 | 前端模块 | `front/js/config.js` | 新建 |
| v1.0 | 前端模块 | `front/js/project.js` | 新建 |
| v1.0 | 前端模块 | `front/js/match.js` | 新建 |
| v1.0 | 前端模块 | `front/js/apply.js` | 新建 |
| v1.0 | 前端模块 | `front/js/nav.js` | 新建 |
| v1.0 | 前端页面 | `front/index2.html` | 修改（JS引用替换） |
| v1.0 | 数据文件 | `data/config.json` | 新建 |
| v1.0 | 数据文件 | `data/projects.json` | 新建 |
| v1.0 | 数据文件 | `data/matchRecords.json` | 新建 |
| v1.0 | 数据文件 | `data/applyRecords.json` | 新建 |
| v1.1 | 后端模块 | `my-backend/modules/bossSync/bossSyncModel.js` | 新建 |
| v1.1 | 后端模块 | `my-backend/modules/bossSync/bossSyncService.js` | 新建 |
| v1.1 | 后端模块 | `my-backend/modules/bossSync/bossSyncController.js` | 新建 |
| v1.1 | 后端模块 | `my-backend/modules/bossSync/bossSyncRoute.js` | 新建 |
| v1.1 | 后端入口 | `my-backend/app.js` | 修改（追加路由注册） |
| v1.1 | 前端页面 | `front/apply-records.html` | 新建 |
| v1.1 | 前端模块 | `front/js/api/applyApi.js` | 新建 |
| v1.1 | 前端模块 | `front/js/logic/applyLogic.js` | 新建 |
| v1.1 | 后台页面 | `my-backend/admin/boss-sync.html` | 新建 |
| v1.1 | 后台页面 | `my-backend/admin/job-gantt.html` | 新建 |
| v1.1 | 数据文件 | `data/bossSyncRecords.json` | 新建 |
| v1.2 | 前端修改 | `my-backend/admin/showcase.html` | 修改（修复JS语法错误+功能补全） |
