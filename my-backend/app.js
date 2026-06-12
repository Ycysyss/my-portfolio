const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = 3000;

// ==================== 中间件配置 ====================
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 托管前端静态文件
app.use(express.static(path.join(__dirname, '..', 'front')));

// ==================== 模块化路由（新架构）====================

// 模块1：用户模块
const userInfoRoute = require('./modules/userInfo/userInfo.route');
app.use('/api/user', userInfoRoute);

// 模块2：项目模块
const projectsRoute = require('./modules/projects/projects.route');
app.use('/api/projects', projectsRoute);

// 模块3：简历匹配模块
const resumeMatchRoute = require('./modules/resumeMatch/resumeMatch.route');
app.use('/api/match', resumeMatchRoute);

// 模块4：投递跟踪模块
const jobApplyRoute = require('./modules/jobApply/jobApply.route');
app.use('/api/apply', jobApplyRoute);

// 模块5：Boss插件投递同步模块（新增，不侵入原有模块）
const bossSyncRoute = require('./modules/bossSync/bossSyncRoute');
app.use('/api/boss-sync', bossSyncRoute);

// ==================== 后台管理 API 路由 ====================
const adminRoute = require('./admin/route');
app.use('/api/admin', adminRoute);

// ==================== 旧版路由（兼容保留）====================
const siteRoute = require('./site/route');
const projectRoute = require('./project/route');
const resumeRoute = require('./resume/route');

app.use('/api/site', siteRoute);
app.use('/api/project', projectRoute);
app.use('/api/resume', resumeRoute);

// ==================== 简历文件静态托管 ====================
const uploadDir = path.join(__dirname, 'uploads');
app.use('/uploads', express.static(uploadDir));
// uploads/projects 子目录静态托管（项目图片上传后可直接访问）
const projectUploadDir = path.join(__dirname, 'uploads', 'projects');
if (!fs.existsSync(projectUploadDir)) fs.mkdirSync(projectUploadDir, { recursive: true });
app.use('/uploads/projects', express.static(projectUploadDir));

// uploads/videos 子目录静态托管（项目视频上传后可直接访问）
const videoUploadDir = path.join(__dirname, 'uploads', 'videos');
if (!fs.existsSync(videoUploadDir)) fs.mkdirSync(videoUploadDir, { recursive: true });
app.use('/uploads/videos', express.static(videoUploadDir));

// ==================== 后台管理页面（多页面模块化架构）====================
// 托管 admin 目录下的静态文件（HTML/CSS/JS）
app.use('/admin', express.static(path.join(__dirname, 'admin')));

// /admin 路径重定向到登录页
app.get('/admin', (req, res) => {
  res.redirect('/admin/login.html');
});

// 首页路由 - 访问根路径时返回前端页面
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'front', 'index2.html'));
});

// 获取本机局域网IP
const os = require('os');
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

// 启动服务器
app.listen(PORT, '0.0.0.0', () => {
  const localIP = getLocalIP();
  console.log('[OK] 服务器启动成功！');
  console.log('');
  console.log('--- 本机访问 ---');
  console.log('  前端页面：http://localhost:' + PORT);
  console.log('  后台管理：http://localhost:' + PORT + '/admin');
  console.log('');
  console.log('--- 局域网访问（同一WiFi下的其他设备）---');
  console.log('  前端页面：http://' + localIP + ':' + PORT);
  console.log('  后台管理：http://' + localIP + ':' + PORT + '/admin');
  console.log('');
  console.log('[KEY] 默认账号：admin / admin123');
  console.log('');
  console.log('--- 模块化路由已加载 ---');
  console.log('  模块1 /api/user      -> 用户模块');
  console.log('  模块2 /api/projects  -> 项目模块');
  console.log('  模块3 /api/match     -> 简历匹配模块');
  console.log('  模块4 /api/apply     -> 投递跟踪模块');
  console.log('  模块5 /api/boss-sync -> Boss插件投递同步模块');
  console.log('  模块6 /api/admin     -> 后台管理API');
});