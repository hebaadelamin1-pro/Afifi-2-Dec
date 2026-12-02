// ===================== USERS MANAGEMENT =====================
// كتالوج الصلاحيات: كل قسم له "دخول" + إجراءات تفصيلية [المفتاح, الاسم, الوصف, الافتراضي (true لو غير مذكور)]
const PERM_CATALOG = [
  { key: 'general', name: 'الحاسبة العامة', desc: 'حساب تكلفة وسعر المنتجات وطباعة العروض', acts: [
    ['edit', 'إدخال وتعديل بيانات الحاسبة', 'تعبئة الصفوف والأسعار وتغيير القيم'],
    ['print', 'طباعة عرض السعر وإذن التسليم', 'أزرار «طباعة عرض سعر» و«إذن تسليم»']] },
  { key: 'customers', name: 'عميل الشركة (مؤكد)', desc: 'حسابات العملاء المؤكدين وحاسباتهم وطلباتهم', acts: [
    ['edit', 'إضافة وتعديل العملاء والحاسبات والطلبات', 'إضافة عميل، حاسبة جديدة، تعديل الطلبات'],
    ['del', 'حذف العملاء والحاسبات والطلبات', 'حذف أي سجل من حساب العميل'],
    ['collect', 'تسجيل التحصيل والدفعات', 'زر «+ تحصيل» وتسجيل العربون'],
    ['sales', 'المبيعات (عرض سعر / أمر توريد / تصنيع / إذن مخازن)', 'زر «مبيعات» داخل كل طلب'],
    ['print', 'طباعة الحاسبات وكشف الحساب', 'الطباعة بسعر وبدون سعر']] },
  { key: 'prospects', name: 'عميل محتمل', desc: 'العملاء المحتملون واعتمادهم كعملاء مؤكدين', acts: [
    ['edit', 'إضافة وتعديل العملاء المحتملين', ''],
    ['del', 'حذف العملاء المحتملين', ''],
    ['approve', 'اعتماد العميل كعميل مؤكد', 'زر «✓ معتمد»'],
    ['sales', 'المبيعات للعملاء المحتملين', 'زر «مبيعات» داخل الطلب'],
    ['print', 'طباعة الحاسبات', 'الطباعة بسعر وبدون سعر']] },
  { key: 'collections', name: 'التحصيل', desc: 'تسجيل الدفعات ومتابعة المتبقي', acts: [
    ['edit', 'تسجيل التحصيل', 'زر «تسجيل تحصيل» في شاشة التحصيل']] },
  { key: 'quotes', name: 'عروض أسعار العملاء', desc: 'إنشاء وطباعة عروض الأسعار الخاصة بالعملاء', acts: [
    ['edit', 'إنشاء وتعديل عروض الأسعار', ''],
    ['del', 'حذف عروض الأسعار', ''],
    ['print', 'طباعة عرض السعر', ''],
    ['toAccount', 'إضافة العرض لحساب العميل', 'زر «➕ لحساب العميل»']] },
  { key: 'suppliers', name: 'الموردون', desc: 'سجل الموردين وحساباتهم', acts: [
    ['edit', 'إضافة وتعديل الموردين', ''], ['del', 'حذف الموردين وحساباتهم', '']] },
  { key: 'purchases', name: 'المشتريات', desc: 'تسجيل المشتريات والسداد وكشف حساب المورد', acts: [
    ['edit', 'تسجيل المشتريات والسداد', ''], ['del', 'حذف المشتريات والدفعات', '']] },
  { key: 'cubic', name: 'تكعيب الموردين', desc: 'تكعيبات الخشب الخاصة بالموردين', acts: [
    ['edit', 'إنشاء وتعديل التكعيبات', ''], ['del', 'حذف التكعيبات', '']] },
  { key: 'inventory', name: 'المخزون', desc: 'مخزون الخشب وربطه بطلبات العملاء وتسجيل التصنيع', acts: [
    ['edit', 'تعديل المخزون وتسجيل التصنيع', ''], ['del', 'حذف حركات المخزون', '']] },
  { key: 'company', name: 'بيانات الشركة', desc: 'الشعار والعناوين وأرقام التواصل', acts: [
    ['edit', 'تعديل بيانات الشركة', '']] },
  { key: 'users', name: 'المستخدمون', desc: 'إدارة الحسابات والصلاحيات', acts: [
    ['edit', 'إنشاء وتعديل المستخدمين', 'زر «إنشاء مستخدم جديد» وتعديل البيانات'],
    ['perms', 'إدارة الصلاحيات', 'فتح صفحة صلاحيات أي مستخدم'],
    ['branches', 'ربط المستخدمين بالفروع والمخازن', ''],
    ['del', 'حذف المستخدمين', '']] },
  { key: 'system', name: 'النظام والبيانات', desc: 'النسخ الاحتياطي واستعادة البيانات', access: false, acts: [
    ['backup', 'حفظ نسخة احتياطية', 'تنزيل ملف بكل بيانات البرنامج', false],
    ['restore', 'استعادة نسخة احتياطية', 'استبدال كل البيانات بنسخة محفوظة', false]] }
];
// أشكال قديمة تستخدمها باقي الملفات: [المفتاح, الاسم, الوصف, [الإجراءات]]
const PERM_SECTIONS = PERM_CATALOG.map(s => [s.key, s.name, s.desc, s.acts.map(a => a[0])]);
const PERM_ACT_LABEL = { edit: 'إضافة وتعديل', del: 'حذف' };
function permActDef(key, act) {
  const s = PERM_CATALOG.find(x => x.key === key), a = s && s.acts.find(x => x[0] === act);
  return a ? a[3] !== false : true;
}
function defaultPerms() {
  // كل مستخدم جديد يبدأ بدون أي صلاحية — المدير العام هو اللي يحددها له
  const p = {};
  PERM_CATALOG.forEach(s => { p[s.key] = s.access === false; });
  return p;
}
function normalizeUser(u) {
  if (u.active === undefined) u.active = true;
  if (u.canLogin === undefined) u.canLogin = true;
  if (u.mustChange === undefined) u.mustChange = false;
  if (!u.fullName) u.fullName = u.username;
  if (!u.branches) u.branches = [];
  return u;
}
// صلاحيات مستخدم (مع توريث الأقسام الجديدة من الأقسام القديمة المقابلة لها)
function permsOf(u) {
  const saved = (u && u.perms) || {};
  const p = Object.assign(defaultPerms(), saved);
  if (saved.prospects === undefined) p.prospects = p.customers;
  p.system = true;
  return p;
}
// can('customers') = دخول القسم ، can('customers','edit') = إجراء محدد (edit/del/collect/print/...)
function can(key, act) {
  if (!currentUser) return false;
  if (currentUser.role === 'admin') return true;
  const p = permsOf(currentUser);
  if (!p[key]) return false;
  if (!act) return true;
  const v = p[key + '_' + act];
  return (v === undefined ? permActDef(key, act) : v) !== false;
}
// عدد الصلاحيات المفعّلة لمستخدم (للعرض في الجدول)
function permCount(u) {
  if (u.role === 'admin') return null;
  const p = permsOf(u); let n = 0, t = 0;
  PERM_CATALOG.forEach(s => {
    if (s.access !== false) { t++; if (p[s.key]) n++; }
    s.acts.forEach(a => { t++; const v = p[s.key + '_' + a[0]]; if (p[s.key] && (v === undefined ? a[3] !== false : v)) n++; });
  });
  return { n, t };
}
const VIEW_PERM = {
  general: 'general', ctrboards: 'general', collections: 'collections', quotes: 'quotes', 'quote-form': 'quotes',
  suppliers: 'suppliers', 'supplier-detail': 'suppliers', purchases: 'purchases', cubic: 'cubic', 'cubic-edit': 'cubic', inventory: 'inventory',
  company: 'company', users: 'users', 'user-perms': 'users', 'clients-confirmed': 'customers', 'clients-prospect': 'prospects'
};
function canAccessView(view) {
  if (!currentUser) return false;
  if (view === 'customers') return can('customers') || can('prospects');
  if (['customer-detail', 'customer-calc', 'sales'].includes(view)) {
    const c = db && db.customers.find(x => x.id === currentCustomerId);
    return c ? can(c.status === 'prospect' ? 'prospects' : 'customers') : (can('customers') || can('prospects'));
  }
  const k = VIEW_PERM[view];
  return k ? can(k) : true;
}
const canAccess = canAccessView; // اسم قديم
function firstAllowedView() {
  return ['general', 'customers', 'collections', 'quotes', 'suppliers', 'purchases', 'cubic', 'inventory', 'company', 'users'].find(v => canAccessView(v));
}
function applyNavAccess() {
  document.querySelectorAll('.nav-btn[data-view]').forEach(el => { el.style.display = canAccessView(el.dataset.view) ? '' : 'none'; });
  document.querySelectorAll('.nav-parent[data-perm]').forEach(el => {
    const grp = el.closest('.nav-group');
    if (grp) grp.style.display = el.dataset.perm.split(',').some(k => can(k)) ? '' : 'none';
  });
  applyActionPerms();
}
// صلاحيات الإجراءات: تُطبَّق كـ classes على body ويخفي الـ CSS الأزرار المقابلة (np-<القسم>-<الإجراء>)
function applyActionPerms() {
  PERM_SECTIONS.forEach(([k, , , acts]) => acts.forEach(a => {
    document.body.classList.toggle('np-' + k + '-' + a, !!currentUser && !can(k, a));
  }));
}

let usersFilter = { q: '', status: 'all' };

function renderUsersList() {
  const root = document.getElementById('usersListRoot');
  const q = usersFilter.q.trim().toLowerCase();
  const list = db.users.filter(u => {
    if (q && !((u.fullName || '') + ' ' + u.username).toLowerCase().includes(q)) return false;
    if (usersFilter.status === 'active' && u.active === false) return false;
    if (usersFilter.status === 'inactive' && u.active !== false) return false;
    return true;
  });
  const tickOk = '<span class="tick-ok">' + IC.check + '</span>';
  const tickNo = '<span class="tick-no"><svg class="ic" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg></span>';
  root.innerHTML = `
  <div class="list-card users-card">
    <h3 class="users-title">قائمة المستخدمين</h3>
    <div class="users-filter">
      <div class="search-inp">${IC.search}<input type="text" id="userSearch" placeholder="بحث بالاسم أو اسم المستخدم" value="${escapeHtml(usersFilter.q)}"></div>
      <select id="userStatusFilter">
        <option value="all" ${usersFilter.status === 'all' ? 'selected' : ''}>كل الحالات</option>
        <option value="active" ${usersFilter.status === 'active' ? 'selected' : ''}>مفعّل</option>
        <option value="inactive" ${usersFilter.status === 'inactive' ? 'selected' : ''}>موقوف</option>
      </select>
      <button class="primary-btn" id="userFilterBtn">تصفية</button>
      <button class="secondary-btn" id="userResetBtn">إعادة ضبط</button>
    </div>
    <div class="scroll"><table class="tbl">
      <thead><tr><th>الاسم الكامل</th><th>اسم المستخدم لتسجيل الدخول</th><th>الحالة</th><th>يسمح بتسجيل الدخول</th><th>مدير عام</th><th>الصلاحيات</th><th>الإجراءات</th></tr></thead>
      <tbody>
      ${list.length ? list.map(u => `
        <tr data-id="${u.id}">
          <td><div class="cell-user"><div class="avatar">${escapeHtml(initial(u.fullName || u.username))}</div><b>${escapeHtml(u.fullName || u.username)}</b></div></td>
          <td><span class="uname">${escapeHtml(u.username)}</span></td>
          <td>${u.active === false ? '<span class="chip due">موقوف</span>' : '<span class="chip ok">مفعّل</span>'}</td>
          <td>${u.canLogin === false ? tickNo : tickOk}</td>
          <td>${u.role === 'admin' ? '<span class="chip purple">نعم</span>' : '<span class="chip gray">لا</span>'}</td>
          <td>${(() => { const c = permCount(u); return c ? `<span class="chip ${c.n ? 'info' : 'gray'}">${c.n} من ${c.t}</span>` : '<span class="chip purple">كل الصلاحيات</span>'; })()}</td>
          <td><div class="row-actions">
            <button class="btn-outline" data-action="perms">إدارة الصلاحيات</button>
            <button class="btn-outline" data-action="branches">الفروع والمخازن</button>
            <button class="btn-outline" data-action="edit">تعديل</button>
            <button class="btn-outline red" data-action="delete">حذف</button>
          </div></td>
        </tr>`).join('') : '<tr><td colspan="7" style="text-align:center;padding:30px;color:var(--m-mute);">لا يوجد مستخدمون مطابقون</td></tr>'}
      </tbody></table></div>
    <div class="users-foot">عرض <b>${list.length ? 1 : 0}</b> إلى <b>${list.length}</b> من إجمالي <b>${db.users.length}</b></div>
  </div>`;

  const apply = () => {
    usersFilter.q = document.getElementById('userSearch').value;
    usersFilter.status = document.getElementById('userStatusFilter').value;
    renderUsersList();
  };
  document.getElementById('userFilterBtn').addEventListener('click', apply);
  document.getElementById('userSearch').addEventListener('keydown', e => { if (e.key === 'Enter') apply(); });
  document.getElementById('userStatusFilter').addEventListener('change', apply);
  document.getElementById('userResetBtn').addEventListener('click', () => { usersFilter = { q: '', status: 'all' }; renderUsersList(); });

  root.querySelectorAll('tbody tr[data-id]').forEach(row => {
    const id = row.dataset.id;
    row.querySelector('[data-action="perms"]').addEventListener('click', () => openPermsPage(id));
    row.querySelector('[data-action="branches"]').addEventListener('click', () => openBranchesModal(id));
    row.querySelector('[data-action="edit"]').addEventListener('click', () => openUserModal(id));
    row.querySelector('[data-action="delete"]').addEventListener('click', () => {
      const u = db.users.find(x => x.id === id);
      if (currentUser && u.id === currentUser.id) { alert('لا يمكنك حذف حسابك الحالي وأنت مسجل دخول به'); return; }
      const adminsCount = db.users.filter(x => x.role === 'admin' && x.active !== false).length;
      if (u.role === 'admin' && u.active !== false && adminsCount <= 1) { alert('لا يمكن حذف آخر حساب مدير في البرنامج'); return; }
      openConfirm(`هل تريد حذف المستخدم "${u.username}"؟`, () => {
        db.users = db.users.filter(x => x.id !== id);
        persist();
        renderUsersList();
      });
    });
  });
}

function makeOverlay(html) {
  const ov = document.createElement('div');
  ov.className = 'modal-overlay';
  ov.style.display = 'flex';
  ov.innerHTML = html;
  document.body.appendChild(ov);
  ov.addEventListener('mousedown', e => { if (e.target === ov) ov.remove(); });
  return ov;
}

function openBranchesModal(id) {
  const u = db.users.find(x => x.id === id); if (!u) return;
  if (!db.branches) db.branches = [];
  const sel = new Set(u.branches || []);
  const ov = makeOverlay('<div class="modal"></div>');
  const box = ov.querySelector('.modal');
  const draw = () => {
    box.innerHTML = `
      <h2>الفروع والمخازن — ${escapeHtml(u.fullName || u.username)}</h2>
      <div class="soft-note">حدّد الفروع والمخازن التي يتبع لها المستخدم. يتم حفظ الربط الآن، ويمكن استخدامه لاحقاً لتقييد البيانات حسب الفرع.</div>
      <div class="perm-list">
        ${db.branches.map(b => `<div class="branch-row"><label><input type="checkbox" data-b="${b.id}" ${sel.has(b.id) ? 'checked' : ''}> ${escapeHtml(b.name)} <span class="chip info">${escapeHtml(b.kind || 'فرع')}</span></label><button class="del-payment" data-del="${b.id}" title="حذف">✕</button></div>`).join('') || '<div class="empty-state" style="padding:16px;">لا توجد فروع أو مخازن</div>'}
      </div>
      <div class="branch-add"><input type="text" id="newBranchName" placeholder="اسم فرع أو مخزن جديد"><select id="newBranchKind"><option>فرع</option><option>مخزن</option></select><button class="secondary-btn" id="addBranchBtn">إضافة</button></div>
      <div class="modal-actions"><button class="secondary-btn" data-x>إلغاء</button><button class="primary-btn" data-save>حفظ</button></div>`;
    box.querySelectorAll('[data-b]').forEach(c => c.addEventListener('change', () => { c.checked ? sel.add(c.dataset.b) : sel.delete(c.dataset.b); }));
    box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      db.branches = db.branches.filter(x => x.id !== b.dataset.del);
      db.users.forEach(x => { x.branches = (x.branches || []).filter(i => i !== b.dataset.del); });
      sel.delete(b.dataset.del); persist(); draw();
    }));
    box.querySelector('#addBranchBtn').addEventListener('click', () => {
      const n = box.querySelector('#newBranchName').value.trim(); if (!n) return;
      db.branches.push({ id: uid(), name: n, kind: box.querySelector('#newBranchKind').value });
      persist(); draw();
    });
    box.querySelector('[data-x]').addEventListener('click', () => ov.remove());
    box.querySelector('[data-save]').addEventListener('click', () => {
      u.branches = [...sel]; persist(); ov.remove(); showToast('تم حفظ الفروع والمخازن');
    });
  };
  draw();
}


let userModalMode = 'add';
let userModalEditId = null;
const uEl = id => document.getElementById(id);

function openUserModal(id) {
  userModalMode = id ? 'edit' : 'add';
  userModalEditId = id;
  uEl('userModalTitle').textContent = id ? 'تعديل مستخدم' : 'إنشاء مستخدم جديد';
  uEl('userPasswordInput').value = ''; uEl('userPassword2Input').value = '';
  uEl('userModalError').textContent = '';
  uEl('userPwStar').style.display = id ? 'none' : '';
  uEl('userPasswordInput').placeholder = id ? 'اتركها فارغة للإبقاء عليها' : '';
  if (id) {
    const u = db.users.find(x => x.id === id);
    uEl('userFullNameInput').value = u.fullName || '';
    uEl('userUsernameInput').value = u.username;
    uEl('userAdminInput').checked = u.role === 'admin';
    uEl('userActiveInput').checked = u.active !== false;
    uEl('userCanLoginInput').checked = u.canLogin !== false;
    uEl('userMustChangeInput').checked = !!u.mustChange;
  } else {
    uEl('userFullNameInput').value = ''; uEl('userUsernameInput').value = '';
    uEl('userAdminInput').checked = false; uEl('userActiveInput').checked = true;
    uEl('userCanLoginInput').checked = true; uEl('userMustChangeInput').checked = false;
  }
  syncUserModalHint();
  uEl('userModalOverlay').style.display = 'flex';
  setTimeout(() => uEl('userFullNameInput').focus(), 50);
}
function syncUserModalHint() {
  const admin = uEl('userAdminInput').checked;
  uEl('userModalHint').textContent = admin
    ? 'المدير العام يملك كل الصلاحيات دائمًا ولا تُقيَّد.'
    : (userModalMode === 'add' ? 'بعد الحفظ ستنتقل مباشرة إلى صفحة «إدارة الصلاحيات» لتحديد ما يستطيع هذا المستخدم فعله.' : 'لتغيير ما يستطيع المستخدم فعله استخدم زر «إدارة الصلاحيات» في صفه.');
}
function closeUserModal() { uEl('userModalOverlay').style.display = 'none'; }

uEl('userAdminInput').addEventListener('change', syncUserModalHint);
uEl('userPasswordInput').addEventListener('input', () => { if (userModalMode === 'edit' && uEl('userPasswordInput').value) uEl('userMustChangeInput').checked = true; });
uEl('addUserBtn').addEventListener('click', () => openUserModal(null));
uEl('cancelUserModalBtn').addEventListener('click', closeUserModal);
uEl('userModalX').addEventListener('click', closeUserModal);

uEl('saveUserModalBtn').addEventListener('click', async () => {
  const err = m => { uEl('userModalError').textContent = m; };
  const fullName = uEl('userFullNameInput').value.trim();
  const username = uEl('userUsernameInput').value.trim();
  const password = uEl('userPasswordInput').value, password2 = uEl('userPassword2Input').value;
  const role = uEl('userAdminInput').checked ? 'admin' : 'user';
  const active = uEl('userActiveInput').checked, canLogin = uEl('userCanLoginInput').checked, mustChange = uEl('userMustChangeInput').checked;
  err('');
  if (!fullName) { err('من فضلك أدخل الاسم الكامل'); return; }
  if (!username) { err('من فضلك أدخل اسم المستخدم'); return; }
  if (userModalMode === 'add' && !password) { err('من فضلك أدخل كلمة المرور'); return; }
  if (password && password.length < 4) { err('كلمة المرور قصيرة (4 أحرف على الأقل)'); return; }
  if (password !== password2) { err('كلمة المرور وتأكيدها غير متطابقين'); return; }
  let newUser = null;

  if (userModalMode === 'add') {
    if (db.users.some(u => u.username === username)) { err('اسم المستخدم موجود بالفعل'); return; }
    const passwordHash = await sha256(password);
    newUser = normalizeUser({ id: uid(), fullName, username, passwordHash, role, active, canLogin, mustChange, createdAt: todayStr(), perms: role === 'admin' ? undefined : defaultPerms() });
    db.users.push(newUser);
  } else {
    const u = db.users.find(x => x.id === userModalEditId);
    if (u) {
      if (db.users.some(x => x.username === username && x.id !== u.id)) { err('اسم المستخدم موجود بالفعل'); return; }
      const othersAdmins = db.users.filter(x => x.id !== u.id && x.role === 'admin' && x.active !== false).length;
      if ((role !== 'admin' || !active) && u.role === 'admin' && othersAdmins === 0) { err('لا يمكن تغيير أو إيقاف آخر مدير عام في البرنامج'); return; }
      if (currentUser && u.id === currentUser.id && (!active || !canLogin)) { err('لا يمكنك إيقاف حسابك الحالي'); return; }
      Object.assign(u, { fullName, username, role, active, canLogin, mustChange });
      if (role !== 'admin' && !u.perms) u.perms = defaultPerms();
      if (password) { u.passwordHash = await sha256(password); u.remember = []; }
      if (currentUser && currentUser.id === u.id) applyNavAccess();
    }
  }
  await persist();
  closeUserModal();
  renderUsersList();
  if (newUser && newUser.role !== 'admin') { showToast('تم إنشاء المستخدم — حدّد صلاحياته الآن'); openPermsPage(newUser.id); }
});
