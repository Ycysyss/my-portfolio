
/**
 * config.js - 个人信息配置模块
 * 负责：加载网站配置、个人信息渲染、联系方式、页面标题、全息数字人模块
 */

// 加载网站配置
async function loadSiteConfig() {
  try {
    const res = await fetch('/api/site/config');
    const result = await res.json();
    const config = result.code === 200 ? result.data : {};
    // 首屏标题与Slogan已移至全息数字人模块中渲染（holoName / holoTitleRow）
    // 联系方式
    document.getElementById('contactEmail').textContent = '邮箱：' + (config.email || '暂无');
    document.getElementById('contactWechat').textContent = '微信：' + (config.wechat || '暂无');
    // 更新页面标题
    document.title = (config.name || '个人简历门户') + ' | 产品经理作品集';

    // ===== 全息数字人模块渲染 =====
    renderHoloModule(config);
  } catch (e) {
    console.error('加载网站配置失败:', e);
  }
}

/**
 * 全息数字人模块 - 数据渲染 + 动画
 * @param {Object} config - 个人信息配置对象
 */
function renderHoloModule(config) {
  // 1. 渲染头像（全息人物图片）
  var avatarImg = document.getElementById('holoAvatarImg');
  if (avatarImg && config.avatar) {
    avatarImg.src = config.avatar + '?t=' + Date.now();
    avatarImg.onerror = function() {
      // 头像加载失败时显示占位图形
      this.style.display = 'none';
      var placeholder = document.createElement('div');
      placeholder.style.cssText = 'width:100%;height:100%;border-radius:12px;background:linear-gradient(145deg,#1a2744,#0d1a2f);display:flex;align-items:center;justify-content:center;';
      placeholder.innerHTML = '<svg width="80" height="80" viewBox="0 0 24 24" fill="none" stroke="rgba(0,200,255,0.3)" stroke-width="1"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
      this.parentNode.appendChild(placeholder);
    };
  }

  // 2. 渲染名称
  var nameEl = document.getElementById('holoName');
  if (nameEl) {
    nameEl.textContent = config.name || '未知';
  }

  // 3. 渲染身份标签（支持逗号/斜杠分隔的多个标签）
  var titleRow = document.getElementById('holoTitleRow');
  if (titleRow) {
    var titleText = config.title || '';
    var titles = titleText.split(/[,，/\/|]/).filter(function(t) { return t.trim(); });
    if (titles.length === 0) titles = ['暂无标签'];
    titleRow.innerHTML = titles.map(function(t) {
      return '<span class="holo-title-tag">' + t.trim() + '</span>';
    }).join('');
  }

  // 4. 渲染所在地
  var locationText = document.getElementById('holoLocationText');
  if (locationText) {
    locationText.textContent = config.location || '中国';
  }

  // 5. 渲染技能标签
  var skillsEl = document.getElementById('holoSkills');
  if (skillsEl) {
    var skills = config.skills || [];
    // 支持字符串（逗号分隔）或数组格式
    if (typeof skills === 'string') {
      skills = skills.split(/[,，、]/).filter(function(s) { return s.trim(); });
    }
    if (skills.length === 0) {
      skills = ['产品规划', '用户研究', '数据分析', '项目管理', 'Axure', 'Figma'];
    }
    skillsEl.innerHTML = skills.map(function(s) {
      return '<span class="holo-skill-tag">' + s.trim() + '</span>';
    }).join('');
  }

  // 6. 渲染简介（打字机效果）
  var bioEl = document.getElementById('holoBio');
  if (bioEl) {
    var bioText = config.intro || '暂无简介';
    holoTypewriter(bioEl, bioText);
  }

  // 7. 卡片淡入动画（IntersectionObserver）
  holoCardFadeIn();
}

/**
 * 打字机效果 - 逐字显示文本
 * @param {HTMLElement} el - 目标元素
 * @param {string} text - 要显示的文本
 */
function holoTypewriter(el, text) {
  el.innerHTML = '<span class="holo-cursor"></span>';
  var index = 0;
  var speed = 50; // 每个字符的间隔（毫秒）

  function type() {
    if (index < text.length) {
      // 在光标前插入字符
      var cursor = el.querySelector('.holo-cursor');
      if (cursor) {
        var charNode = document.createTextNode(text.charAt(index));
        el.insertBefore(charNode, cursor);
      }
      index++;
      setTimeout(type, speed);
    } else {
      // 打字完成，3秒后移除光标
      setTimeout(function() {
        var cursor = el.querySelector('.holo-cursor');
        if (cursor) cursor.remove();
      }, 3000);
    }
  }

  // 延迟500ms开始打字，等待卡片淡入
  setTimeout(type, 800);
}

/**
 * 全息信息卡片淡入动画
 * 使用 IntersectionObserver 监听滚动，进入视口时依次淡入
 */
function holoCardFadeIn() {
  var cards = document.querySelectorAll('.holo-info-card');
  if (!cards.length) return;

  // 如果浏览器支持 IntersectionObserver
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          var card = entry.target;
          var delay = parseInt(card.getAttribute('data-holo-delay')) || 0;
          setTimeout(function() {
            card.classList.add('holo-visible');
          }, delay);
          observer.unobserve(card);
        }
      });
    }, { threshold: 0.15 });

    cards.forEach(function(card) {
      observer.observe(card);
    });
  } else {
    // 降级处理：直接显示
    cards.forEach(function(card) {
      card.classList.add('holo-visible');
    });
  }
}
