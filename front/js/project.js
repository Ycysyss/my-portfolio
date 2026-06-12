
/**
 * project.js - 项目列表模块
 * 负责：加载项目列表、渲染项目卡片、跟随鼠标圆形箭头、动态光柱跟随鼠标
 */

// 加载项目列表
async function loadProjects() {
  const container = document.getElementById('projectCardList');
  if (!container) return;
  try {
    const res = await fetch('/api/project');
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const result = await res.json();
    const projects = result.code === 200 ? result.data : [];
    if (!projects.length) {
      container.innerHTML = '<p style="color:#64748b;text-align:center;grid-column:1/-1;">暂无项目，请前往后台添加</p>';
      return;
    }
    container.innerHTML = projects.map(p => {
      const coverImg = (p.images && p.images.length > 0) ? p.images[0] : (p.imgUrl || '');
      const imageHtml = coverImg
        ? '<img class="project-card-image" src="' + coverImg + '" alt="' + (p.title || '') + '" data-fallback="1">' 
        : '<div class="project-card-image-placeholder"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="rgba(0,200,255,0.2)" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></div>';
      const rawDesc = (p.background || p.content || '');
      const desc = rawDesc.replace(/\n/g, ' ').slice(0, 60) + (rawDesc.length > 60 ? '...' : '');
      // 技术标签：从 role 字段解析，支持中英文逗号/斜杠分隔
      const tags = parseTags(p.role);
      const tagsHtml = tags.map(t => '<span class="project-card-tag">' + t + '</span>').join('');
      return `
        <div class="project-card" data-href="/project-detail.html?id=${p.id}">
          <div class="project-card-glow"></div>
          <div class="project-card-content">
            <div class="project-card-image-wrap">
              ${imageHtml}
              <div class="project-card-overlay"></div>
            </div>
            <div class="project-card-body">
              <div class="project-card-title">${p.title}</div>
              <div class="project-card-desc">${desc}</div>
              <div class="project-card-tags">${tagsHtml}</div>
            </div>
          </div>
          <div class="project-card-arrow-btn">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </div>
        </div>
      `;
    }).join('');
    // 处理图片加载失败
    container.querySelectorAll('img[data-fallback]').forEach(function(img) {
      img.addEventListener('error', function() {
        this.outerHTML = '<div class="project-card-image-placeholder"><svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="rgba(0,200,255,0.2)" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg></div>';
      });
      img.removeAttribute('data-fallback');
    });
    // 初始化交互：3D倾斜 + 跟随箭头 + 动态光柱
    initCardTiltEffect();
    initCardArrowFollow();
    initCardGlowFollow();
  } catch (e) {
    console.error('加载项目列表失败:', e);
    container.innerHTML = '<p style="color:#64748b;text-align:center;grid-column:1/-1;">加载失败，<a href="javascript:loadProjects()" style="color:#00c8ff;">点击重试</a></p>';
  }
}

/**
 * 跟随鼠标的圆形箭头交互（GPU加速版）
 * 优化点：
 *   1. transform: translate() 替代 left/top，GPU合成层零重排
 *   2. 缓存 rect，避免 mousemove 中反复触发重排
 *   3. rAF 节流，每帧最多更新一次
 *   4. 鼠标移动时去掉 transform 过渡，避免拖拽卡顿感
 */
function initCardArrowFollow() {
  var cards = document.querySelectorAll('.project-card');
  cards.forEach(function(card) {
    var arrowBtn = card.querySelector('.project-card-arrow-btn');
    if (!arrowBtn) return;

    // 缓存卡片尺寸
    var cachedRect = null;
    // rAF 节流标记
    var rafId = null;
    // 缓存最新鼠标坐标
    var latestX = 0;
    var latestY = 0;
    // 箭头是否正在跟随（用于控制过渡）
    var isFollowing = false;

    var size = 36;
    var pad = 6;

    /**
     * rAF 回调：计算箭头位置并写入 transform
     */
    function applyArrowUpdate() {
      rafId = null;
      if (!cachedRect) return;
      var mx = latestX;
      var my = latestY;
      // 箭头偏移：鼠标右下方
      var tx = mx + 14;
      var ty = my - 14;
      // 边界限制
      var maxX = cachedRect.width - size - pad;
      var maxY = cachedRect.height - size - pad;
      tx = Math.max(pad, Math.min(tx, maxX));
      ty = Math.max(pad, Math.min(ty, maxY));
      // 用 transform 定位，GPU 零重排
      arrowBtn.style.transform = 'translate(' + tx + 'px, ' + ty + 'px) scale(1)';
    }

    // 鼠标进入 - 显示箭头 + 缓存 rect + 定位
    card.addEventListener('mouseenter', function(e) {
      cachedRect = card.getBoundingClientRect();
      latestX = e.clientX - cachedRect.left;
      latestY = e.clientY - cachedRect.top;
      // 先无过渡定位到进入点，避免从 (0,0) 飞过来
      var tx = Math.max(pad, Math.min(latestX + 14, cachedRect.width - size - pad));
      var ty = Math.max(pad, Math.min(latestY - 14, cachedRect.height - size - pad));
      arrowBtn.style.transform = 'translate(' + tx + 'px, ' + ty + 'px) scale(1)';
      // 下一帧再加 visible，让出现过渡生效
      requestAnimationFrame(function() {
        arrowBtn.classList.add('visible');
      });
      // 标记开始跟随，后续移动去掉过渡
      isFollowing = false;
      // 延迟一帧后开启跟随模式（去掉过渡）
      requestAnimationFrame(function() {
        isFollowing = true;
      });
    });

    // 鼠标移动 - 仅更新坐标，rAF 节流
    card.addEventListener('mousemove', function(e) {
      if (!cachedRect) cachedRect = card.getBoundingClientRect();
      latestX = e.clientX - cachedRect.left;
      latestY = e.clientY - cachedRect.top;
      // 跟随模式下去掉过渡，避免拖拽感
      if (isFollowing) {
        arrowBtn.style.transition = 'opacity 0.2s ease';
      }
      if (!rafId) {
        rafId = requestAnimationFrame(applyArrowUpdate);
      }
    });

    // 鼠标离开 - 隐藏箭头，恢复过渡
    card.addEventListener('mouseleave', function() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      cachedRect = null;
      isFollowing = false;
      // 恢复过渡，让消失动画自然
      arrowBtn.style.transition = '';
      arrowBtn.classList.remove('visible');
      arrowBtn.style.transform = 'translate(0px, 0px) scale(0.4)';
    });

    // 点击箭头 - 跳转详情页
    arrowBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      var href = card.getAttribute('data-href');
      if (href) window.location.href = href;
    });

    // 点击卡片其他区域也可跳转
    card.addEventListener('click', function() {
      var href = card.getAttribute('data-href');
      if (href) window.location.href = href;
    });
  });
}

/**
 * 解析技术标签
 * 从 role 字段中提取标签，支持中英文逗号/斜杠分隔
 */
function parseTags(role) {
  if (!role) return ['Project'];
  var tags = role.split(/[,，/\/|、]+/).map(function(t) { return t.trim(); }).filter(function(t) { return t.length > 0; });
  return tags.length > 0 ? tags.slice(0, 3) : ['Project'];
}

/**
 * 3D倾斜效果（TiltedCard）
 * 鼠标移动时卡片根据鼠标位置进行3D旋转，配合弹簧动画平滑过渡
 * 保留所有现有交互（光柱跟随、箭头跟随、点击跳转）
 */
function initCardTiltEffect() {
  var cards = document.querySelectorAll('.project-card');
  var ROTATE_AMPLITUDE = 14;   // 最大旋转角度
  var SCALE_ON_HOVER = 1.05;   // 悬浮时缩放
  var SPRING_STIFFNESS = 0.08; // 弹簧刚度（值越小越柔和）
  var SPRING_DAMPING = 0.85;   // 弹簧阻尼（值越大回弹越慢）

  cards.forEach(function(card) {
    // 当前旋转值
    var currentRotateX = 0;
    var currentRotateY = 0;
    // 目标旋转值
    var targetRotateX = 0;
    var targetRotateY = 0;
    // 当前缩放值
    var currentScale = 1;
    var targetScale = 1;
    // 动画帧ID
    var tiltRafId = null;
    // 是否悬浮
    var isHovering = false;

    // 设置3D透视（在卡片父容器上）
    var parent = card.parentElement;
    if (parent && !parent.style.perspective) {
      parent.style.perspective = '800px';
    }

    /**
     * 弹簧动画循环
     * 每帧将当前值向目标值靠近，产生弹性过渡效果
     */
    function tiltAnimationLoop() {
      // 弹簧插值
      currentRotateX += (targetRotateX - currentRotateX) * SPRING_STIFFNESS;
      currentRotateY += (targetRotateY - currentRotateY) * SPRING_STIFFNESS;
      currentScale += (targetScale - currentScale) * SPRING_STIFFNESS * 2;

      // 阻尼判断：足够接近时停止动画
      var drx = Math.abs(targetRotateX - currentRotateX);
      var dry = Math.abs(targetRotateY - currentRotateY);
      var ds = Math.abs(targetScale - currentScale);

      // 应用变换
      card.style.transform = 'rotateX(' + currentRotateX.toFixed(2) + 'deg) rotateY(' + currentRotateY.toFixed(2) + 'deg) scale(' + currentScale.toFixed(4) + ')';

      if (drx > 0.01 || dry > 0.01 || ds > 0.001) {
        tiltRafId = requestAnimationFrame(tiltAnimationLoop);
      } else {
        // 精确到达目标值
        card.style.transform = 'rotateX(' + targetRotateX.toFixed(2) + 'deg) rotateY(' + targetRotateY.toFixed(2) + 'deg) scale(' + targetScale.toFixed(4) + ')';
        tiltRafId = null;
      }
    }

    function startTiltAnimation() {
      if (!tiltRafId) {
        tiltRafId = requestAnimationFrame(tiltAnimationLoop);
      }
    }

    // 鼠标进入 - 启动3D倾斜
    card.addEventListener('mouseenter', function(e) {
      isHovering = true;
      targetScale = SCALE_ON_HOVER;
      var rect = card.getBoundingClientRect();
      var offsetX = e.clientX - rect.left - rect.width / 2;
      var offsetY = e.clientY - rect.top - rect.height / 2;
      targetRotateX = (offsetY / (rect.height / 2)) * -ROTATE_AMPLITUDE;
      targetRotateY = (offsetX / (rect.width / 2)) * ROTATE_AMPLITUDE;
      startTiltAnimation();
    });

    // 鼠标移动 - 更新目标旋转角度
    card.addEventListener('mousemove', function(e) {
      if (!isHovering) return;
      var rect = card.getBoundingClientRect();
      var offsetX = e.clientX - rect.left - rect.width / 2;
      var offsetY = e.clientY - rect.top - rect.height / 2;
      targetRotateX = (offsetY / (rect.height / 2)) * -ROTATE_AMPLITUDE;
      targetRotateY = (offsetX / (rect.width / 2)) * ROTATE_AMPLITUDE;
      startTiltAnimation();
    });

    // 鼠标离开 - 恢复初始状态
    card.addEventListener('mouseleave', function() {
      isHovering = false;
      targetRotateX = 0;
      targetRotateY = 0;
      targetScale = 1;
      startTiltAnimation();
    });
  });
}

/**
 * 动态光柱跟随鼠标交互（GPU加速版）
 * 核心优化：用 transform: translate() 移动预渲染光斑
 *   - transform 由 GPU 合成层处理，零重绘，比 CSS变量+渐变 快数十倍
 *   - rAF 节流 + 缓存 rect，杜绝无效计算
 *   - 直接写 style.transform，跳过 setProperty 开销
 */
function initCardGlowFollow() {
  var cards = document.querySelectorAll('.project-card');
  cards.forEach(function(card) {
    var glow = card.querySelector('.project-card-glow');
    if (!glow) return;

    // 缓存卡片尺寸，mouseenter 时更新
    var cachedRect = null;
    // rAF 节流标记
    var rafId = null;
    // 缓存最新鼠标坐标（相对于卡片左上角）
    var latestX = 0;
    var latestY = 0;

    /**
     * rAF 回调：计算光斑位移并写入 transform
     * 光斑默认居中(left:50%,top:50%)，translate(-50%,-50%) 居中对齐
     * 鼠标位置偏移 = 鼠标坐标 - 卡片中心坐标
     */
    function applyGlowUpdate() {
      rafId = null;
      if (!cachedRect) return;
      // 卡片中心点
      var cx = cachedRect.width / 2;
      var cy = cachedRect.height / 2;
      // 光斑偏移：从中心移到鼠标位置
      var dx = latestX - cx;
      var dy = latestY - cy;
      // 直接写 transform，GPU 合成层处理，零重绘
      glow.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
    }

    // 鼠标进入 - 缓存 rect + 立即定位
    card.addEventListener('mouseenter', function(e) {
      cachedRect = card.getBoundingClientRect();
      latestX = e.clientX - cachedRect.left;
      latestY = e.clientY - cachedRect.top;
      applyGlowUpdate();
    });

    // 鼠标移动 - 仅更新坐标，rAF 节流
    card.addEventListener('mousemove', function(e) {
      if (!cachedRect) cachedRect = card.getBoundingClientRect();
      latestX = e.clientX - cachedRect.left;
      latestY = e.clientY - cachedRect.top;
      if (!rafId) {
        rafId = requestAnimationFrame(applyGlowUpdate);
      }
    });

    // 鼠标离开 - 重置到中心，清除 rAF
    card.addEventListener('mouseleave', function() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      cachedRect = null;
      glow.style.transform = 'translate(-50%, -50%)';
    });

    // 初始化光斑居中
    glow.style.transform = 'translate(-50%, -50%)';
  });
}

