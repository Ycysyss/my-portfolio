# Lanyard 3D 工牌绳组件

基于 React Three.js + Rapier 物理引擎的 3D 可拖拽工牌绳效果。

## 快速开始

### 1. 安装依赖

```bash
cd front/lanyard-app
npm install
```

### 2. 开发预览

```bash
npm run dev
```

浏览器打开 `http://localhost:5173` 即可预览效果。

### 3. 构建生产版本

```bash
npm run build
```

构建产物输出到 `front/js/lanyard-dist/lanyard-app.iife.js`，自动被 `index2.html` 引入。

## 在 index2.html 中使用

构建完成后，`index2.html` 会自动加载组件：

```html
<!-- 挂载点 -->
<div id="lanyard-root" class="lanyard-mount"></div>

<!-- 引入构建后的 JS -->
<script src="js/lanyard-dist/lanyard-app.iife.js"></script>
```

### 传递个人信息

方式1：通过 data 属性

```html
<div id="lanyard-root"
     data-name="张三"
     data-title="全栈工程师"
     data-bio="热爱编程与设计"
     data-avatar="/images/avatar.jpg">
</div>
```

方式2：通过 JS API

```js
window.mountLanyard('lanyard-root', {
  cardName: '张三',
  cardTitle: '全栈工程师',
  cardBio: '热爱编程与设计',
  cardAvatar: '/images/avatar.jpg'
})
```

## 自定义修改

### 修改卡片内容/样式
编辑 `src/Lanyard.jsx` 中的 `CardMesh` 函数，修改 Canvas 绘制逻辑。

### 修改物理参数
编辑 `src/Lanyard.jsx` 中 `Lanyard` 组件的 props：
- `gravity`: 重力 [x, y, z]，默认 [0, -40, 0]
- `position`: 相机位置，默认 [0, 0, 30]
- `fov`: 视场角，默认 20

### 修改绳索外观
编辑 `Band` 函数中的 `texture`（useMemo），修改 Canvas 纹理绘制。

### 修改灯光/环境
编辑 `Lanyard` 组件中的 `Environment` 和 `Lightformer` 配置。

## 修改后重新构建

```bash
npm run build
```

刷新 `index2.html` 即可看到效果。
