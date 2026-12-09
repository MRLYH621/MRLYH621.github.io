/* LYH 留言板前端 — 表单直发 formsubmit.co，邮件送达站长，页面不展示任何留言 */
(function () {
  const $ = (s) => document.querySelector(s);
  const form = $('#gbForm');
  const status = $('#gbStatus');
  const btn = $('#gbSubmit');
  const text = $('#gbText');
  const count = $('#gbCount');
  let submitting = false;

  function setStatus(msg, type) {
    status.textContent = msg || '';
    status.className = 'gb-status' + (type ? ' is-' + type : '');
  }

  text.addEventListener('input', () => {
    count.textContent = text.value.length + ' / 500';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;
    const msg = text.value.trim();
    if (!msg) { setStatus('写点什么再提交', 'err'); text.focus(); return; }
    // 蜜罐：机器人填了就静默假装成功
    if ($('#gbWebsite').value) {
      setStatus('已送达，只有我能看到', 'ok');
      text.value = ''; count.textContent = '0 / 500';
      return;
    }
    submitting = true;
    btn.disabled = true;
    setStatus('正在送达…');
    try {
      const fd = new FormData(form);
      fd.set('message', msg);
      const name = $('#gbName').value.trim();
      fd.set('name', name || '匿名访客');
      const res = await fetch(form.action, {
        method: 'POST', body: fd, headers: { 'Accept': 'application/json' }
      });
      if (!res.ok) throw new Error('http_' + res.status);
      const data = await res.json().catch(() => ({}));
      if (data.success === 'false') throw new Error(data.message || 'submit_failed');
      text.value = '';
      $('#gbName').value = '';
      count.textContent = '0 / 500';
      setStatus('已送达，只有我能看到', 'ok');
    } catch (err) {
      setStatus('送达失败：' + err.message + '（也可mailto到 307169825@qq.com）', 'err');
    } finally {
      submitting = false;
      btn.disabled = false;
    }
  });
})();
