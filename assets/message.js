/* LYH 留言板：表单直发 formsubmit.co 到站长邮箱；本机 localStorage 再留一份，仅访客自己可见 */
(function () {
  const $ = (s) => document.querySelector(s);
  const form = $('#gbForm');
  const status = $('#gbStatus');
  const btn = $('#gbSubmit');
  const text = $('#gbText');
  const count = $('#gbCount');
  const mineList = $('#gbMineList');
  const mineClear = $('#gbMineClear');
  const LS_KEY = 'lyh_guestbook_mine_v1';
  const MAX_KEEP = 50;
  let submitting = false;

  function setStatus(msg, type) {
    status.textContent = msg || '';
    status.className = 'gb-status' + (type ? ' is-' + type : '');
  }

  function loadMine() {
    try {
      const v = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }

  function saveMine(list) {
    try { localStorage.setItem(LS_KEY, JSON.stringify(list.slice(0, MAX_KEEP))); }
    catch (e) { /* 隐私模式等场景静默降级，不影响邮件送达 */ }
  }

  function fmtTime(ts) {
    const d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
      ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function renderMine() {
    const list = loadMine();
    mineList.textContent = '';
    mineClear.hidden = list.length === 0;
    if (!list.length) {
      const empty = document.createElement('p');
      empty.className = 'gb-mine-empty';
      empty.textContent = '这台设备上还没有留言记录。';
      mineList.appendChild(empty);
      return;
    }
    list.forEach((item, idx) => {
      const card = document.createElement('article');
      card.className = 'gb-mine-item';

      const top = document.createElement('div');
      top.className = 'gb-mine-item-top';
      const who = document.createElement('span');
      who.className = 'gb-mine-who';
      who.textContent = item.name || '匿名访客';
      const time = document.createElement('time');
      time.className = 'gb-mine-time';
      time.textContent = fmtTime(item.at);
      const del = document.createElement('button');
      del.className = 'gb-mine-del';
      del.type = 'button';
      del.textContent = '删除';
      del.setAttribute('aria-label', '删除这条本机记录');
      del.addEventListener('click', () => {
        const cur = loadMine();
        cur.splice(idx, 1);
        saveMine(cur);
        renderMine();
      });
      top.append(who, time, del);

      const body = document.createElement('p');
      body.className = 'gb-mine-body';
      body.textContent = item.message || '';

      card.append(top, body);
      mineList.appendChild(card);
    });
  }

  mineClear.addEventListener('click', () => {
    if (!window.confirm('清空本机留言记录？已发到邮箱的留言不受影响。')) return;
    saveMine([]);
    renderMine();
  });

  text.addEventListener('input', () => {
    count.textContent = text.value.length + ' / 500';
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (submitting) return;
    const msg = text.value.trim();
    if (!msg) { setStatus('写点什么再提交', 'err'); text.focus(); return; }
    // 蜜罐：机器人填了就静默假装成功，不入本地记录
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

      // 邮件送达后再写本机留存
      const list = loadMine();
      list.unshift({ name: name || '匿名访客', message: msg, at: Date.now() });
      saveMine(list);
      renderMine();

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

  renderMine();
})();
