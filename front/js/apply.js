
/**
 * apply.js - 岗位投递展示模块
 * 负责：管理员登录弹窗、登录逻辑
 * （岗位投递数据展示在管理后台，前端首页暂无投递展示区，
 *   此模块保留管理员登录入口功能）
 */

// ==================== 管理员登录弹窗 ====================

function openAdminLogin() {
  document.getElementById('loginModal').style.display = 'flex';
  document.getElementById('loginMsg').style.display = 'none';
  document.getElementById('loginPassword').value = '';
}

function closeAdminLogin() {
  document.getElementById('loginModal').style.display = 'none';
}

async function doAdminLogin() {
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value.trim();
  const msgEl = document.getElementById('loginMsg');

  if (!username || !password) {
    msgEl.textContent = '请输入用户名和密码';
    msgEl.style.display = 'block';
    return;
  }

  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();

    if (data.code === 200 && data.data && data.data.token) {
      localStorage.setItem('admin_token', data.data.token);
      window.location.href = '/admin';
    } else {
      msgEl.textContent = data.msg || '登录失败';
      msgEl.style.display = 'block';
    }
  } catch (e) {
    msgEl.textContent = '网络错误，请重试';
    msgEl.style.display = 'block';
  }
}

// 点击弹窗背景关闭
document.getElementById('loginModal').addEventListener('click', function(e) {
  if (e.target === this) closeAdminLogin();
});

// 回车键登录
document.getElementById('loginPassword').addEventListener('keydown', function(e) {
  if (e.key === 'Enter') doAdminLogin();
});
