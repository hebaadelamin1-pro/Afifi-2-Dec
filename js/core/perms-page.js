// ===================== صفحة إدارة الصلاحيات (صفحة كاملة لكل مستخدم) =====================
const PERM_ICONS = {
  general: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h.01M16 19h.01"/>',
  customers: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>',
  prospects: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  collections: '<path d="M21 12V7a2 2 0 0 0-2-2H5a2 2 0 0 1 0-4h14"/><path d="M3 5v14a2 2 0 0 0 2 2h16v-5"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
  quotes: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  suppliers: '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  purchases: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>',
  cubic: '<path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z"/><path d="M3.3 7 12 12l8.7-5M12 22V12"/>',
  inventory: '<path d="M12 2 2 7l10 5 10-5-10-5z"/><path d="m2 12 10 5 10-5"/><path d="m2 17 10 5 10-5"/>',
  company: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
  users: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
  system: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.7-4 3-9 3s-9-1.3-9-3M3 5v14c0 1.7 4 3 9 3s9-1.3 9-3V5"/>'
};

let ppUserId = null, ppDraft = null, ppStart = '', ppQuery = '';

// صلاحيات كاملة صريحة (كل مفتاح له قيمة) لمستخدم
function ppFull(u) {
  const cur = permsOf(u), p = {};
  PERM_CATALOG.forEach(s => {
    p[s.key] = s.access === false ? true : !!cur[s.key];
    s.acts.forEach(a => { const v = cur[s.key + '_' + a[0]]; p[s.key + '_' + a[0]] = p[s.key] && (v === undefined ? a[3] !== false : !!v); });
  });
  return p;
}
function ppCounts(p) {
  let n = 0, t = 0;
  PERM_CATALOG.forEach(s => {
    if (s.access !== false) { t++; if (p[s.key]) n++; }
    s.acts.forEach(a => { t++; if (p[s.key] && p[s.key + '_' + a[0]]) n++; });
  });
  return { n, t };
}
// قوالب جاهزة
const PP_PRESETS = {
  none: { label: 'إلغاء الكل', fn: () => ppMake(() => false) },
  all: { label: 'تحديد الكل', fn: () => ppMake(() => true) },
  view: { label: 'عرض فقط', fn: () => ppMake((s, a) => a === null) },
  sales: { label: 'مبيعات', fn: () => ppMake((s, a) => ['general', 'customers', 'prospects', 'quotes', 'collections'].includes(s.key) && (a === null || !['del'].includes(a[0]))) },
  acc: { label: 'محاسب', fn: () => ppMake((s, a) => ['customers', 'collections', 'suppliers', 'purchases', 'cubic', 'quotes'].includes(s.key) && (a === null || ['edit', 'collect', 'print'].includes(a[0]))) },
  store: { label: 'أمين مخزن', fn: () => ppMake((s, a) => (s.key === 'inventory') || (['customers', 'general'].includes(s.key) && a === null)) }
};
// fn(section, act|null) → هل يُفعَّل؟ (act=null يعني دخول القسم)
function ppMake(fn) {
  const p = {};
  PERM_CATALOG.forEach(s => {
    p[s.key] = s.access === false ? true : !!fn(s, null);
    s.acts.forEach(a => { p[s.key + '_' + a[0]] = p[s.key] && !!fn(s, a); });
  });
  return p;
}

function openPermsPage(id) {
  const u = db.users.find(x => x.id === id); if (!u) return;
  ppUserId = id; ppDraft = ppFull(u); ppStart = JSON.stringify(ppDraft); ppQuery = '';
  renderPermsPage();
  showView('user-perms');
  setNavActive('users');
  window.scrollTo(0, 0);
}

function ppDirty() { return JSON.stringify(ppDraft) !== ppStart; }

function renderPermsPage() {
  const u = db.users.find(x => x.id === ppUserId); if (!u) return;
  const admin = u.role === 'admin', root = document.getElementById('view-user-perms');
  const sw = (k, on, dis) => `<input type="checkbox" class="switch" data-k="${k}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}>`;
  const others = db.users.filter(x => x.id !== u.id && x.role !== 'admin');
  root.innerHTML = `
  <div class="pp-top">
    <button type="button" class="secondary-btn pp-back" id="ppBack">→ رجوع للمستخدمين</button>
    <div class="pp-user">
      <div class="avatar pp-av">${escapeHtml(initial(u.fullName || u.username))}</div>
      <div><h1>صلاحيات: ${escapeHtml(u.fullName || u.username)}</h1>
        <div class="pp-sub"><span class="uname">${escapeHtml(u.username)}</span>
          ${u.active === false ? '<span class="chip due">موقوف</span>' : '<span class="chip ok">مفعّل</span>'}
          ${admin ? '<span class="chip purple">مدير عام</span>' : ''}</div></div>
    </div>
  </div>
  ${admin ? '<div class="pp-note admin">هذا الحساب <b>مدير عام</b>: يملك كل الصلاحيات دائمًا ولا تُقيَّد. لتحديد صلاحيات موظف أنشئ له مستخدمًا عاديًا.</div>' : `
  <div class="pp-bar">
    <div class="pp-search"><svg class="ic" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg><input type="text" id="ppSearch" placeholder="ابحث عن صلاحية… (مثال: حذف، طباعة، تحصيل)"></div>
    <div class="pp-presets"><span>قوالب جاهزة:</span>${Object.entries(PP_PRESETS).map(([k, v]) => `<button type="button" class="btn-outline" data-preset="${k}">${v.label}</button>`).join('')}</div>
    ${others.length ? `<div class="pp-copy"><select id="ppCopy"><option value="">نسخ صلاحيات من مستخدم…</option>${others.map(x => `<option value="${x.id}">${escapeHtml(x.fullName || x.username)}</option>`).join('')}</select></div>` : ''}
  </div>`}
  <div class="pp-grid" id="ppGrid">
    ${PERM_CATALOG.map(s => {
      const on = admin || ppDraft[s.key], master = s.access === false ? '' : sw(s.key, on, admin);
      return `<section class="pp-card ${on ? '' : 'off'}" data-sec="${s.key}">
        <header><span class="pp-ic"><svg class="ic" viewBox="0 0 24 24">${PERM_ICONS[s.key] || ''}</svg></span>
          <div class="pp-ct"><b>${s.name}</b><small>${s.desc}</small></div>
          ${s.access === false ? '' : `<label class="pp-master"><span>دخول القسم</span>${master}</label>`}</header>
        <div class="pp-acts">${s.acts.map(a => `
          <label class="pp-act" data-text="${(a[1] + ' ' + a[2] + ' ' + s.name).replace(/"/g, '')}">
            <span class="pp-at"><b>${a[1]}</b>${a[2] ? `<small>${a[2]}</small>` : ''}</span>
            ${sw(s.key + '_' + a[0], admin || ppDraft[s.key + '_' + a[0]], admin || (!on && s.access !== false))}
          </label>`).join('')}</div>
      </section>`; }).join('')}
  </div>
  <div class="pp-foot">
    <div class="pp-stat" id="ppStat"></div>
    ${admin ? '<button type="button" class="secondary-btn" id="ppClose">إغلاق</button>' : '<button type="button" class="secondary-btn" id="ppCancel">إلغاء</button><button type="button" class="primary-btn" id="ppSave">حفظ الصلاحيات</button>'}
  </div>`;

  const back = () => { if (!admin && ppDirty() && !confirm('لديك تغييرات غير محفوظة. هل تريد تجاهلها؟')) return; showView('users'); renderUsersList(); };
  root.querySelector('#ppBack').addEventListener('click', back);
  const cl = root.querySelector('#ppClose') || root.querySelector('#ppCancel'); if (cl) cl.addEventListener('click', back);
  if (admin) { ppStat(); return; }

  const paint = () => { // مزامنة الشاشة مع المسودة
    root.querySelectorAll('.switch').forEach(i => { i.checked = !!ppDraft[i.dataset.k]; });
    PERM_CATALOG.forEach(s => {
      const card = root.querySelector('.pp-card[data-sec="' + s.key + '"]'), on = s.access === false || ppDraft[s.key];
      card.classList.toggle('off', !on);
      s.acts.forEach(a => { card.querySelector('.switch[data-k="' + s.key + '_' + a[0] + '"]').disabled = !on; });
    });
    ppStat();
  };
  root.querySelector('#ppGrid').addEventListener('change', e => {
    const i = e.target.closest('.switch'); if (!i) return;
    const k = i.dataset.k, sec = PERM_CATALOG.find(s => s.key === k);
    if (sec) { // مفتاح دخول القسم
      ppDraft[k] = i.checked;
      sec.acts.forEach(a => { ppDraft[k + '_' + a[0]] = i.checked && a[3] !== false; });
    } else {
      ppDraft[k] = i.checked;
    }
    paint();
  });
  root.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => { ppDraft = PP_PRESETS[b.dataset.preset].fn(); paint(); showToast('تم تطبيق قالب «' + PP_PRESETS[b.dataset.preset].label + '» — اضغط حفظ لاعتماده'); }));
  const cp = root.querySelector('#ppCopy');
  if (cp) cp.addEventListener('change', () => { const src = db.users.find(x => x.id === cp.value); if (src) { ppDraft = ppFull(src); paint(); showToast('تم نسخ الصلاحيات — اضغط حفظ لاعتمادها'); } cp.value = ''; });
  const q = root.querySelector('#ppSearch');
  q.addEventListener('input', () => {
    const t = q.value.trim().toLowerCase();
    root.querySelectorAll('.pp-card').forEach(card => {
      let any = false;
      card.querySelectorAll('.pp-act').forEach(r => { const m = !t || r.dataset.text.toLowerCase().includes(t); r.style.display = m ? '' : 'none'; if (m) any = true; });
      card.style.display = (!t || any) ? '' : 'none';
    });
  });
  root.querySelector('#ppSave').addEventListener('click', async () => {
    const usr = db.users.find(x => x.id === ppUserId); if (!usr) return;
    usr.perms = Object.assign({}, ppDraft);
    await persist();
    if (currentUser && currentUser.id === usr.id) applyNavAccess();
    ppStart = JSON.stringify(ppDraft); ppStat();
    showToast('تم حفظ صلاحيات ' + (usr.fullName || usr.username));
    showView('users'); renderUsersList();
  });
  paint();
}

function ppStat() {
  const el = document.getElementById('ppStat'); if (!el) return;
  const u = db.users.find(x => x.id === ppUserId);
  if (u && u.role === 'admin') { el.innerHTML = 'كل الصلاحيات مفعّلة'; return; }
  const c = ppCounts(ppDraft);
  el.innerHTML = `مفعّل <b>${c.n}</b> من <b>${c.t}</b> صلاحية` + (ppDirty() ? ' <span class="pp-dirty">• تغييرات غير محفوظة</span>' : '');
}
