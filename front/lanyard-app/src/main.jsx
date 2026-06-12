/**
 * Lanyard App 入口
 * 构建后生成 IIFE 格式 JS，在 index2.html 中通过 <script> 引入
 * 会自动查找 #lanyard-root 容器并挂载 3D 工牌绳组件
 *
 * 使用方式（在 index2.html 中）：
 *   <div id="lanyard-root"
 *        data-name="张三"
 *        data-title="全栈工程师"
 *        data-bio="热爱编程"
 *        data-avatar="/api/site/avatar">
 *   </div>
 *   <script src="js/lanyard-dist/lanyard-app.iife.js"></script>
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import Lanyard from './Lanyard'

/**
 * 从 DOM 容器读取 data-* 配置
 */
function readConfig(el) {
  return {
    cardName: el.getAttribute('data-name') || '',
    cardTitle: el.getAttribute('data-title') || '',
    cardBio: el.getAttribute('data-bio') || '',
    cardAvatar: el.getAttribute('data-avatar') || '',
  }
}

/**
 * 挂载 Lanyard 到指定容器
 * @param {string} containerId - 容器元素 ID
 * @param {object} props - 可选，覆盖 data-* 配置
 */
function mountLanyard(containerId, props) {
  var el = document.getElementById(containerId || 'lanyard-root')
  if (!el) {
    console.error('Lanyard: container not found:', containerId)
    return
  }
  var config = Object.assign(readConfig(el), props || {})
  var root = createRoot(el)
  root.render(React.createElement(Lanyard, config))
  return root
}

// 自动挂载
var el = document.getElementById('lanyard-root')
if (el) {
  mountLanyard('lanyard-root')
}
