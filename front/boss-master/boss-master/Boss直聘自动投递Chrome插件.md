# Boss直聘自动投递Chrome插件

## Core Features

- 智能页面识别

- 滑动翻页自动投递

- 投递记录管理

- CSV导出功能

- 黑名单公司过滤

- 关键词过滤

- 投递上限设置

- 简历上传提醒

## Tech Stack

{
  "Web": {
    "arch": "react",
    "component": "shadcn"
  },
  "Extension": "Chrome Extension Manifest V3",
  "Scripts": "Content Scripts + Background Service Worker",
  "Storage": "Chrome Storage API",
  "Language": "JavaScript ES6+"
}

## Design

采用现代化友好设计风格，使用温和的蓝绿色渐变主题，圆角卡片布局，清晰的图标和提示文字，友好的用户引导界面。包含简洁的弹窗主界面、功能丰富的设置页面和详细的投递记录管理界面，整体风格温馨易懂

## Plan

Note: 

- [ ] is holding
- [/] is doing
- [X] is done

---

[X] 创建Chrome插件项目结构和manifest.json配置文件

[X] 搭建React开发环境和Webpack构建配置

[X] 实现插件弹窗主界面UI组件，包含友好的用户引导

[X] 开发Content Script注入脚本，实现Boss直聘页面识别

[X] 实现滑动翻页检测和自动滚动功能

[X] 开发职位信息提取功能，获取完整职位详情

[X] 实现自动投递核心逻辑和简历检查提醒

[X] 开发投递上限设置功能，支持单日最大150条限制

[X] 实现黑名单公司过滤和关键词过滤功能

[X] 开发Chrome Storage数据存储，管理投递记录

[X] 实现投递记录CSV导出功能

[X] 开发Background Service Worker处理插件生命周期

[X] 实现投递记录管理界面，支持详细信息展示

[X] 开发设置页面，包含过滤规则和参数配置

[X] 添加用户友好的提示和错误处理机制

[X] 完善插件图标和整体UI优化
