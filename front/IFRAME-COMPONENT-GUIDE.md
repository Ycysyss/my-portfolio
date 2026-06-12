# iframe 子组件构建规范

> 核心原则：iframe 嵌入的子应用，所有资源路径必须用相对路径 `./`，绝不能用绝对路径 `/`

## 一、Vite 配置模板（必填项）

```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: './',                              // ✅ 必须
  assetsInclude: ['**/*.glb'],             // 按需添加非标准资源类型
  build: {
    outDir: '../js/<组件名>-dist',          // 输出到主项目子目录
    emptyOutDir: true,
    assetsInlineLimit: 0,                   // ✅ 必须，禁止内联避免 Three.js 加载失败
  },
  experimental: {
    renderBuiltUrl(filename) {              // ✅ 必须，强制相对路径
      return './assets/' + filename.split('/').pop()
    }
  }
})
```

## 二、组件源码资源导入规范（关键！）

Vite 默认 `import` 静态资源会生成绝对路径 `/assets/xxx`，在 iframe 子目录中会 404。
**必须使用 `?url` 导入 + `toRelativeUrl` 转换：**

```jsx
// ❌ 错误写法 — 会生成绝对路径 /assets/xxx.png
import cardGLB from './assets/card.glb';
import texture from './assets/texture.png';

// ✅ 正确写法 — ?url 导入 + 转相对路径
import cardGLBUrl from './assets/card.glb?url';
import textureUrl from './assets/texture.png?url';

function toRelativeUrl(path) {
  if (!path.startsWith('/')) return path;
  return '.' + path;  // /assets/xxx → ./assets/xxx
}

const cardGLB = toRelativeUrl(cardGLBUrl);
const texture = toRelativeUrl(textureUrl);
```

> **原理**：`?url` 让 Vite 返回资源路径字符串而非内联内容，`toRelativeUrl` 将 Vite 生成的绝对路径 `/assets/xxx` 转为相对路径 `./assets/xxx`，使 iframe 子目录中的页面能正确加载资源。

## 三、主页面嵌入方式

```html
<iframe src="js/<组件名>-dist/index.html" style="background:transparent;"></iframe>
```

## 四、构建后必检 3 项

| # | 检查项 | 方法 | 预期 |
|---|--------|------|------|
| 1 | JS 中无绝对路径 | 构建产物 JS 中搜索 `"/assets/` | 应无结果（只有 `./assets/`） |
| 2 | 资源文件齐全 | 检查 `dist/assets/` 目录 | .png .glb 等文件均存在 |
| 3 | iframe 路径正确 | 主页面中 iframe src | 相对路径如 `js/xxx-dist/index.html` |

## 五、常见踩坑

| 问题 | 原因 | 解决 |
|------|------|------|
| 图片/GLB 404 | JS 内资源用了绝对路径 `/assets/` | `?url` 导入 + `toRelativeUrl` 转换 |
| Three.js 纹理加载失败 | 小资源被内联为 base64 | `assetsInlineLimit: 0` |
| WASM 加载失败 | 路径解析到服务器根目录 | 同上，确保相对路径 |
| `renderBuiltUrl` 不生效 | Three.js 运行时动态加载绕过了 Vite | 必须在源码中用 `?url` + `toRelativeUrl` |
