
/**
 * match.js - 简历匹配模块
 * 负责：AI匹配提交、匹配结果展示、模态框控制
 */

// AI匹配功能
async function doMatch() {
  const company = document.getElementById('matchCompany').value.trim();
  const position = document.getElementById('matchPosition').value.trim();
  const jd = document.getElementById('matchJd').value.trim();

  if (!company || !position) {
    alert('请填写公司名称和意向岗位');
    return;
  }

  const btn = document.getElementById('matchBtn');
  btn.textContent = '匹配中...';
  btn.disabled = true;

  // 显示加载动画
  const loading = document.getElementById('matchLoading');
  loading.style.display = 'flex';

  try {
    const res = await fetch('/api/match/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ company, job: position, desc: jd })
    });
    const data = await res.json();

    if (data.code !== 200 || !data.data) {
      throw new Error(data.msg || '匹配失败');
    }

    const result = data.data;
    const score = result.score || 0;
    const advantages = result.advantage || [];
    const advices = result.advice || [];

    // 构建匹配信息
    let infoHtml = '';
    infoHtml += '<div style="font-size:56px;font-weight:bold;color:#8b5cf6;">' + score + '%</div>';
    infoHtml += '<p style="color:#94a3b8;margin:5px 0 16px;">匹配度</p>';

    if (advantages && advantages.length) {
      infoHtml += '<div style="text-align:left;margin-top:12px;">';
      infoHtml += '<p style="color:#8b5cf6;font-weight:bold;margin-bottom:6px;">✅ 优势匹配</p>';
      advantages.forEach(s => {
        infoHtml += '<p style="color:#cbd5e1;font-size:14px;margin:4px 0;">• ' + s + '</p>';
      });
      infoHtml += '</div>';
    }
    if (advices && advices.length) {
      infoHtml += '<div style="text-align:left;margin-top:10px;">';
      infoHtml += '<p style="color:#f59e0b;font-weight:bold;margin:10px 0 6px;">💡 提升建议</p>';
      advices.forEach(s => {
        infoHtml += '<p style="color:#cbd5e1;font-size:14px;margin:4px 0;">• ' + s + '</p>';
      });
      infoHtml += '</div>';
    }

    const summary = score >= 80 ? '高度匹配，强烈推荐面试' : score >= 60 ? '整体匹配度良好，推荐面试' : '匹配度一般，建议优化简历后再次尝试';
    infoHtml += '<p style="color:#94a3b8;margin-top:12px;font-style:italic;">' + summary + '</p>';

    document.getElementById('modalMatchInfo').innerHTML = infoHtml;

    // 下载按钮和简历预览
    const downloadDiv = document.getElementById('modalDownload');
    const previewDiv = document.getElementById('modalPreview');
    const downloadBtn = document.getElementById('modalDownloadBtn');

    // 检查是否有简历可下载
    try {
      const checkRes = await fetch('/uploads/resume.pdf', { method: 'HEAD' });
      if (checkRes.ok) {
        downloadDiv.style.display = 'block';
        downloadBtn.href = '/api/resume/download';
        previewDiv.style.display = 'block';
        document.getElementById('resumeFrame').src = '/uploads/resume.pdf';
      } else {
        downloadDiv.style.display = 'none';
        previewDiv.style.display = 'none';
      }
    } catch (e) {
      downloadDiv.style.display = 'none';
      previewDiv.style.display = 'none';
    }

    // 显示模态框
    openMatchModal();

  } catch (e) {
    console.error('匹配请求失败:', e);
    alert(e.message || '匹配请求失败，请重试');
  } finally {
    loading.style.display = 'none';
    btn.textContent = '一键匹配';
    btn.disabled = false;
  }
}

// 匹配结果模态框控制
function openMatchModal() {
  const modal = document.getElementById('matchModal');
  modal.style.display = 'flex';
  // 触发淡入动画
  requestAnimationFrame(() => {
    modal.style.opacity = '1';
    modal.querySelector('div').style.transform = 'scale(1)';
  });
}

function closeMatchModal() {
  const modal = document.getElementById('matchModal');
  modal.style.opacity = '0';
  modal.querySelector('div').style.transform = 'scale(0.9)';
  setTimeout(() => {
    modal.style.display = 'none';
  }, 300);
}

// 点击遮罩关闭模态框
document.getElementById('matchModal').addEventListener('click', function(e) {
  if (e.target === this) closeMatchModal();
});
