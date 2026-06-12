import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  assetsInclude: ['**/*.glb'],
  base: './',
  // 构建为独立应用，通过 iframe 嵌入
  build: {
    outDir: '../js/lanyard-dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: './index.html'
      }
    },
    // 确保所有静态资源使用相对路径，避免 iframe 子目录加载时 404
    assetsInlineLimit: 0,
  },
  // 强制所有资源 URL 使用相对路径（关键修复）
  // 当 iframe 从子目录加载时，绝对路径 /assets/ 会指向服务器根目录导致 404
  experimental: {
    renderBuiltUrl(filename, { hostType }) {
      // 对 JS/CSS 中的资源引用，使用相对路径
      if (hostType === 'js' || hostType === 'css') {
        return './assets/' + filename.split('/').pop()
      }
      // HTML 中的引用也用相对路径
      return './assets/' + filename.split('/').pop()
    }
  }
})
