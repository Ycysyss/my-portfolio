# 项目规范更新日志

**项目名称：** 个人简历门户 & BOSS直聘投递同步系统  
**文档版本：** v1.3  
**归档日期：** 2026-05-17  
**覆盖迭代：** v1.0 → v1.2 + 未归档增量变更

---

## 一、新增功能

### 1.1 前端视觉与交互

| # | 功能 | 实现文件 | 说明 |
|---|------|----------|------|
| 1 | WebGL 银河星空背景 | `front/js/galaxy.js` | 纯原生 WebGL 实现，移植自 ogl Galaxy，支持色相偏移/闪烁/光晕/密度/旋转等参数配置，IIFE 封装全局 `Galaxy` 类 |
| 2 | 3D 工牌绳组件（CSS版） | `front/js/lanyard.js` | 纯 CSS+JS 物理摆动模拟，IIFE 封装，导航栏右侧悬挂可拖拽工牌卡片，滚动到项目区自动隐藏 |
| 3 | 3D 工牌绳组件（React版） | `front/lanyard-app/` | 基于 React Three Fiber + Rapier 物理引擎，Vite 构建，IIFE 产物输出至 `front/js/lanyard-dist/`，支持 data 属性与 JS API 两种传参方式 |
| 4 | 3D 全息数字人页面 | `front/holo-about.html` | 星空粒子 Canvas + 全息投影卡片 + 打字机效果，独立页面 |
| 5 | 玻璃态卡片体系 | `front/index2.html` | `.glass-card` 通用样式：毛玻璃背景 + 悬浮上移 + 边框高亮 |
| 6 | 板块滚动渐入动画 | `front/index2.html` | IntersectionObserver 风格的 scroll 监听，0.75 视口阈值触发 `.active` |
| 7 | 跟随鼠标圆形箭头交互 | `front/js/project.js` | 项目卡片鼠标跟随旋转箭头指示器 |

### 1.2 业务功能

| # | 功能 | 接口/页面 | 说明 |
|---|------|-----------|------|
| 1 | 投递记录上报 | `POST /api/boss-sync/report` | 单条上报，自动去重（同公司+同岗位+同时间） |
| 2 | 批量上报 | `POST /api/boss-sync/batch-report` | 上限100条，返回新增数与跳过数 |
| 3 | 投递记录列表 | `GET /api/boss-sync/list` | 关键词搜索 + 状态筛选 + 日期范围筛选 |
| 4 | 投递统计 | `GET /api/boss-sync/stats` | 总数/成功/失败/跳过/薪资过滤/成功率/进度分布 |
| 5 | 求职进度同步 | `POST /api/boss-sync/sync-status` | 插件推送7种进度状态，手动锁定优先级高于自动同步 |
| 6 | 手动修改进度 | `PUT /api/boss-sync/records/:id/apply-status` | 设置 manualOverride=true 阻止插件覆盖 |
| 7 | 解除手动锁定 | `POST /api/boss-sync/records/:id/unlock` | 解锁后允许插件重新自动同步 |
| 8 | 删除投递记录 | `DELETE /api/boss-sync/records/:id` | — |
| 9 | 投递记录展示页 | `front/apply-records.html` | 统计卡片 + 数据表格 + 筛选功能 |
| 10 | Boss投递同步管理 | `my-backend/admin/boss-sync.html` | 7种彩色状态标签 + 手动修改 + 锁定图标 + 薪资解析 |
| 11 | 投递进度可视化 | `my-backend/admin/job-gantt.html` | ECharts 饼图（状态分布）+ 时间线图（投递轴） |
| 12 | 项目搜索过滤 | `my-backend/admin/showcase.html` | 按标题/角色模糊匹配，300ms防抖 |
| 13 | Chrome插件自动上报 | `front/boss-master/` | content.ts 3处注入：投递成功/失败/跳过自动上报，try-catch不阻断原流程 |

### 1.3 前端模块化拆分

| # | 模块 | 文件 | 职责 |
|---|------|------|------|
| 1 | 个人信息配置 | `front/js/config.js` | loadSiteConfig |
| 2 | 项目列表 | `front/js/project.js` | loadProjects、鼠标箭头交互 |
| 3 | 简历匹配 | `front/js/match.js` | doMatch、模态框控制 |
| 4 | 岗位投递展示 | `front/js/apply.js` | 管理员登录 |
| 5 | 导航栏交互 | `front/js/nav.js` | IIFE自执行：滚动高亮/平滑滚动/汉堡菜单/头像加载 |
| 6 | 接口请求层 | `front/js/api/applyApi.js` | IIFE封装，全局 ApplyApi |
| 7 | 页面渲染逻辑 | `front/js/logic/applyLogic.js` | IIFE封装，全局 ApplyLogic |

---

## 二、架构优化

### 2.1 后端架构

| # | 优化项 | 说明 |
|---|--------|------|
| 1 | 模块化路由架构 | app.js 统一注册6个模块：userInfo / projects / resumeMatch / jobApply / bossSync / admin |
| 2 | Boss同步四层架构 | `modules/bossSync/` 独立 Model → Service → Controller → Route，不依赖 store.js |
| 3 | 数据源统一 | 消除管理后台独立数据源，全部统一使用共享 store.js，任一入口修改全局即时生效 |
| 4 | 旧版路由兼容保留 | `/api/site` `/api/project` `/api/resume` 旧路由不删除，向后兼容 |
| 5 | 静态资源分区托管 | `/uploads/projects` `/uploads/videos` 子目录独立托管，自动创建目录 |

### 2.2 前端架构

| # | 优化项 | 说明 |
|---|--------|------|
| 1 | 零侵入原则 | Boss同步模块全部为新增文件，未修改任何原有页面；数据使用独立 bossSyncRecords.json |
| 2 | iframe子组件构建规范 | `IFRAME-COMPONENT-GUIDE.md`：base='./' + assetsInlineLimit:0 + ?url导入 + toRelativeUrl转换 + renderBuiltUrl强制相对路径 |
| 3 | IIFE封装策略 | 业务JS模块统一IIFE封装，避免全局污染，仅暴露必要全局变量（Galaxy / ApplyApi / ApplyLogic） |
| 4 | JS按依赖顺序引入 | index2.html 中 galaxy.js → config.js → project.js → match.js → apply.js |

### 2.3 字段统一规范

| 模块 | 废弃字段 | 统一字段 |
|------|----------|----------|
| 个人信息 | name→title, title→slogan, intro→bio | name / title / intro / email / wechat / avatar |
| 项目管理 | name, image | id / title / role / background / content / result / imgUrl / videoUrl / createTime |
| 匹配记录 | 嵌套式 result:{score,advantage,advices} | 扁平式 id / company / job / desc / score / advantage / advice / createTime |
| 投递记录 | — | id / company / job / status / questions / createTime，状态枚举 waiting/interview/offer/reject |

---

## 三、数据能力

### 3.1 持久化存储

| 数据文件 | 写操作触发 | 说明 |
|----------|------------|------|
| `data/config.json` | updateSiteConfig | 个人信息配置 |
| `data/projects.json` | addProject / updateProject / deleteProject | 项目数据 |
| `data/matchRecords.json` | addMatchRecord | 匹配记录 |
| `data/applyRecords.json` | addApplyRecord / updateApplyStatus / addApplyQuestion | 投递记录 |
| `my-backend/data/bossSyncRecords.json` | bossSyncModel 全部写操作 | Boss同步记录，独立于 store.js |

### 3.2 容错机制

| # | 机制 | 说明 |
|---|------|------|
| 1 | JSON读取降级 | 文件不存在或解析失败降级为默认值，服务不崩溃 |
| 2 | JSON写入容错 | 写入失败仅打印错误，不中断业务 |
| 3 | 全链路try-catch | 所有读写操作均有异常兜底 |
| 4 | 自增ID恢复 | 启动时从已有记录取最大ID + 1 |
| 5 | 旧数据兼容 | ensureApplyStatusFields 自动补全缺失字段，旧记录默认 applied 状态 |
| 6 | 插件上报容错 | Chrome插件上报代码包裹在 try-catch 中，异常不影响投递流程 |

### 3.3 求职进度状态体系

| 状态 | 标识 | 说明 |
|------|------|------|
| 已投递 | applied | 默认状态 |
| 被查看 | viewing | — |
| 有意向 | interested | — |
| 沟通中 | chatting | — |
| 面试中 | interview | — |
| 已Offer | offer | — |
| 已拒绝 | rejected | — |

- 每种状态对应独立时间字段（appliedTime / viewingTime / interviewTime 等）
- 数据来源标记：applyStatusSource（manual / plugin）
- 手动锁定机制：manualOverride=true 阻止插件自动覆盖

### 3.4 自动去重

- 规则：同公司 + 同岗位 + 同时间 → 判定重复
- 重复数据返回已有记录，标记 isNew: false

### 3.5 薪资解析

- parsedSalaryMin / parsedSalaryMax 薪资区间解析
- salaryFilterReason 薪资过滤原因记录
- salary_filtered 投递状态

---

## 四、Bug修复记录

| # | Bug | 根因 | 修复方式 |
|---|-----|------|----------|
| 1 | 后台保存个人信息后前端字段错位 | 旧字段映射 name→title/title→slogan | 统一字段名，前后端直传直取 |
| 2 | 管理后台修改信息后公开接口返回旧数据 | 多套独立数据源 | 统一共享数据源 store.js |
| 3 | 新增项目后列表不显示标题和图片 | 字段名 name/image 未适配 | 统一为 title/imgUrl |
| 4 | 项目详情页标题 undefined、图片无法加载 | 字段名不一致 | 同上 |
| 5 | 匹配结果按分数筛选全部失效 | 嵌套式 result:{score} | 扁平化为顶层 score 字段 |
| 6 | 匹配建议内容 undefined | advices vs advice 字段名不一致 | 统一为 advice |
| 7 | 管理后台新增投递记录后业务接口查询不到 | 数据源隔离 | 统一数据源 |
| 8 | 导航栏头像无法加载 | 取值路径 data.avatar | 修正为 data.data.avatar |
| 9 | showToast 未定义导致 ReferenceError | 从未声明该函数 | 补充与 projects.html 一致的 Toast 函数 |
| 10 | onerror 引号嵌套导致整个 script 块无法执行 | 单引号与外层JS字符串冲突 | HTML实体 &quot; 替代内层引号（3处） |
| 11 | loadProjects 无错误处理 | 缺少 .catch() | 添加完整错误处理 + Toast 提示 |
| 12 | 搜索无结果提示误导 | 统一显示"暂无项目" | 区分 isSearchResult 参数，分别显示"未找到相关项目"和"暂无项目" |

---

## 五、变更文件总览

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
| v1.0 | 前端页面 | `front/index2.html` | 修改（JS引用替换+Galaxy背景+玻璃态卡片+滚动动画） |
| v1.0 | 数据文件 | `data/config.json` | 新建 |
| v1.0 | 数据文件 | `data/projects.json` | 新建 |
| v1.0 | 数据文件 | `data/matchRecords.json` | 新建 |
| v1.0 | 数据文件 | `data/applyRecords.json` | 新建 |
| v1.0 | 视觉模块 | `front/js/galaxy.js` | 新建（WebGL银河星空） |
| v1.0 | 视觉模块 | `front/js/lanyard.js` | 新建（CSS工牌绳） |
| v1.0 | 视觉页面 | `front/holo-about.html` | 新建（3D全息数字人） |
| v1.0 | 视觉页面 | `front/project-detail.html` | 新建（项目详情页） |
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
| v1.1 | 数据文件 | `my-backend/data/bossSyncRecords.json` | 新建 |
| v1.1 | Chrome插件 | `front/boss-master/` | 新建（含injectBossSync.js/fixBossSync.js） |
| v1.2 | 前端修改 | `my-backend/admin/showcase.html` | 修改（showToast+onerror修复+错误处理+搜索提示） |
| 增量 | 3D组件 | `front/lanyard-app/` | 新建（React Three Fiber工牌绳，Vite构建） |
| 增量 | 构建产物 | `front/js/lanyard-dist/` | 新建（IIFE产物+assets） |
| 增量 | 规范文档 | `front/IFRAME-COMPONENT-GUIDE.md` | 新建（iframe子组件构建规范） |

---

## 六、后续可拓展方向

| # | 方向 | 说明 |
|---|------|------|
| 1 | 数据分析与可视化增强 | 投递趋势折线图、城市分布热力图、薪资区间分布图 |
| 2 | 高级筛选与排序 | 薪资区间筛选、多字段组合排序、分页加载 |
| 3 | 投递状态回写 | 后台管理状态变更后同步更新插件本地记录 |
| 4 | 多平台扩展 | 支持拉勾、猎聘等招聘平台数据接入，统一存储格式 |
| 5 | 数据导出 | 支持 CSV/Excel 导出投递记录 |
| 6 | 定时同步与去重优化 | 基于内容哈希的智能去重、增量同步 |
| 7 | 项目详情页增强 | 支持多图轮播、视频内嵌播放、Markdown内容渲染 |
| 8 | 权限体系细化 | 多角色管理、操作审计日志 |
| 9 | 消息通知 | 面试/offer状态变更实时推送（邮件/微信/浏览器通知） |
| 10 | 移动端适配 | 后台管理页面响应式优化，支持移动端操作 |
| 11 | 3D组件扩展 | 基于iframe子组件规范，可快速接入更多React Three Fiber交互组件 |
| 12 | 数据库迁移 | JSON文件持久化可平滑迁移至 SQLite/MySQL，store.js 接口不变 |
| 13 | 项目详情页SEO | 静态化生成或SSR，提升搜索引擎收录 |

---

*本文档为项目全量变更归档记录，截止 v1.2 迭代及未归档增量变更。*