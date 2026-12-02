const els = document.querySelectorAll('[data-k]');
const s = document.getElementById('s');
browser.storage.local.get(null).then(v => {
  const c = Object.assign({}, WO_DEFAULTS, v);
  els.forEach(e => { const x = c[e.dataset.k]; if (e.type === 'checkbox') e.checked = !!x; else e.value = x; });
});
let tm = 0;
els.forEach(e => { if (e.tagName === 'TEXTAREA' || e.type === 'number' || e.type === 'text') e.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(() => e.dispatchEvent(new Event('change')), 500); }); });
els.forEach(e => e.addEventListener('change', () => {
  const k = e.dataset.k;
  const v = e.type === 'checkbox' ? e.checked : (e.type === 'number' || e.tagName === 'SELECT') ? (isNaN(e.value) ? e.value : Number(e.value)) : e.value;
  browser.storage.local.set({ [k]: v }).then(() => { s.textContent = WO_T('saved') || 'Đã lưu'; setTimeout(() => s.textContent = '', 1200); });
}));

// ---- tab + tìm kiếm ----
const tabs = Array.from(document.querySelectorAll('nav button')), secs = Array.from(document.querySelectorAll('section.tab'));
function show(id) {
  tabs.forEach(b => b.classList.toggle('on', b.dataset.tab === id));
  secs.forEach(x => x.classList.toggle('on', x.dataset.tab === id));
  history.replaceState(null, '', '#' + id);
}
const q = document.getElementById('q');
const norm = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
function filter(v) {
  v = norm(v.trim());
  document.body.classList.toggle('searching', !!v);
  document.querySelectorAll('.item').forEach(i => i.classList.toggle('hide', !!v && !norm(i.textContent).includes(v)));
  document.querySelectorAll('.sub').forEach(sub => sub.classList.toggle('hide', !!v && !sub.querySelector('.item:not(.hide)')));
  secs.forEach(sc => sc.classList.toggle('empty', !!v && !sc.querySelector('.item:not(.hide)')));
}
q.addEventListener('input', () => filter(q.value));
tabs.forEach(b => b.addEventListener('click', () => { if (q.value) { q.value = ''; filter(''); } show(b.dataset.tab); }));
show(tabs.some(b => b.dataset.tab === location.hash.slice(1)) ? location.hash.slice(1) : tabs[0].dataset.tab);

// ---- i18n: thay chữ theo ngôn ngữ trình duyệt (bản tiếng Việt trong HTML là dự phòng) ----
function render(el, text) {                       // chỉ hỗ trợ <b> và <code>, dựng bằng DOM (không innerHTML)
  el.textContent = '';
  text.split(/(<b>.*?<\/b>|<code>.*?<\/code>)/).forEach(p => {
    const m = /^<(b|code)>(.*)<\/\1>$/.exec(p);
    if (m) { const x = document.createElement(m[1]); x.textContent = m[2]; el.appendChild(x); }
    else if (p) el.appendChild(document.createTextNode(p));
  });
}
document.documentElement.lang = WO_I18N.lang() === 'auto' ? browser.i18n.getUILanguage() : WO_I18N.lang();
browser.storage.onChanged.addListener(c => { if (c.lang) location.reload(); });
document.querySelectorAll('[data-i]').forEach(e => { const m = WO_T(e.dataset.i); if (m) render(e, m); });
document.querySelectorAll('[data-i-ph]').forEach(e => { const m = WO_T(e.dataset.iPh); if (m) e.placeholder = m; });

// ---- sao lưu / khôi phục ----
(function () {
  const st = browser.storage.local, say = m => { s.textContent = m; setTimeout(() => { if (s.textContent === m) s.textContent = ''; }, 2500); };
  document.getElementById('bk-export').addEventListener('click', async () => {
    const all = Object.assign({}, WO_DEFAULTS, await st.get(null)), out = {};
    for (const k in WO_DEFAULTS) out[k] = all[k];
    const blob = new Blob([JSON.stringify({ app: 'onipat', exportedAt: new Date().toISOString(), settings: out }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'), d = new Date();
    a.href = URL.createObjectURL(blob);
    a.download = 'onipat-settings-' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '.json';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    say(WO_T('bkExported'));
  });
  const file = document.getElementById('bk-file');
  document.getElementById('bk-import').addEventListener('click', () => file.click());
  file.addEventListener('change', async () => {
    const f = file.files && file.files[0]; file.value = '';
    if (!f) return;
    try {
      const j = JSON.parse(await f.text()), src = j && typeof j === 'object' && j.settings && typeof j.settings === 'object' ? j.settings : j, ok = {};
      for (const k in WO_DEFAULTS) if (k in src && typeof src[k] === typeof WO_DEFAULTS[k]) ok[k] = src[k];
      const n = Object.keys(ok).length;
      if (!n) { say(WO_T('bkInvalid')); return; }
      await st.set(ok); say(WO_T('bkImported', n));
      setTimeout(() => location.reload(), 700);
    } catch (_) { say(WO_T('bkInvalid')); }
  });
  document.getElementById('bk-reset').addEventListener('click', async () => {
    if (!confirm(WO_T('bkResetConfirm'))) return;
    await st.clear(); location.reload();
  });
})();
