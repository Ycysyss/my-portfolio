
/**
 * nav.js - 导航栏交互模块
 * 负责：滚动高亮、平滑滚动、汉堡菜单、导航头像
 */
(function() {
  'use strict';
  var navBar = document.getElementById('customNavBar');
  var navLinks = document.querySelectorAll('.custom-nav-link');
  var hamburger = document.getElementById('customNavHamburger');
  var navMenu = document.getElementById('customNavLinks');
  var overlay = document.getElementById('customNavOverlay');
  var NAV_HEIGHT = 64;

  // 根据 hash 设置导航高亮（优先级最高）
  var _hashActive = '';

  function setActiveByHash(hash) {
    var section = hash.replace('#', '');
    if (!section) section = 'hero';
    // 只处理导航栏中存在的 section
    var validSections = ['hero', 'project', 'match', 'contact'];
    if (validSections.indexOf(section) === -1) return;
    _hashActive = section;
    navLinks.forEach(function(link) {
      if (link.getAttribute('data-section') === section) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

  // 监听 hash 变化（点击导航、浏览器前进后退、手动修改URL）
  window.addEventListener('hashchange', function() {
    setActiveByHash(location.hash);
  });

  // 滚动时：导航栏背景加深 + 高亮当前模块
  function onScroll() {
    var scrollY = window.pageYOffset || document.documentElement.scrollTop;
    // 背景加深
    if (scrollY > 40) {
      navBar.classList.add('scrolled');
    } else {
      navBar.classList.remove('scrolled');
    }
    // 高亮当前模块：按 DOM 顺序遍历，取最后一个进入视口阈值区的 section
    var sections = ['hero', 'project', 'match', 'contact'];
    var current = 'hero';
    for (var i = 0; i < sections.length; i++) {
      var sec = document.getElementById(sections[i]);
      if (sec) {
        var rect = sec.getBoundingClientRect();
        if (rect.top <= NAV_HEIGHT + 80) {
          current = sections[i];
        }
      }
    }
    // 滚动时更新高亮，同时清除 hash 主动高亮
    _hashActive = '';
    navLinks.forEach(function(link) {
      if (link.getAttribute('data-section') === current) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  // 初始化：优先根据 hash 设置高亮，无 hash 则根据滚动位置
  if (location.hash) {
    setActiveByHash(location.hash);
    // 同时滚动到对应位置
    var targetId = location.hash.replace('#', '');
    var target = document.getElementById(targetId);
    if (target) {
      var top = target.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop) - NAV_HEIGHT;
      window.scrollTo({ top: top, behavior: 'auto' });
    }
  } else {
    onScroll();
  }

  // 点击导航项：立即高亮 + 更新hash + 平滑滚动
  navLinks.forEach(function(link) {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      var targetId = this.getAttribute('data-section');
      // 立即更新高亮状态
      setActiveByHash('#' + targetId);
      // 更新URL hash（不触发重复滚动）
      if (history.replaceState) {
        history.replaceState(null, '', '#' + targetId);
      } else {
        location.hash = '#' + targetId;
      }
      var target = document.getElementById(targetId);
      if (target) {
        var top = target.getBoundingClientRect().top + (window.pageYOffset || document.documentElement.scrollTop) - NAV_HEIGHT;
        window.scrollTo({ top: top, behavior: 'smooth' });
      }
      closeMenu();
    });
  });

  // 汉堡菜单开关
  function openMenu() {
    hamburger.classList.add('open');
    navMenu.classList.add('open');
    overlay.style.display = 'block';
    requestAnimationFrame(function() { overlay.classList.add('show'); });
  }
  function closeMenu() {
    hamburger.classList.remove('open');
    navMenu.classList.remove('open');
    overlay.classList.remove('show');
    setTimeout(function() { overlay.style.display = 'none'; }, 300);
  }
  hamburger.addEventListener('click', function() {
    if (navMenu.classList.contains('open')) {
      closeMenu();
    } else {
      openMenu();
    }
  });
  overlay.addEventListener('click', closeMenu);

  // ========== 头像渲染已移至 config.js 全息数字人模块处理 ==========  
})();
