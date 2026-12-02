// ===================== AUTH =====================
let currentUser = null;

async function sha256(text) {
  const enc = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function isAdmin() { return !!currentUser && currentUser.role === 'admin'; }

function showApp() {
  document.getElementById('authScreen').style.display = 'none';
  document.getElementById('app').style.display = 'flex';
  document.getElementById('accountName').textContent = currentUser.username;
  document.getElementById('accountAvatar').textContent = initial(currentUser.username);
  document.getElementById('accountRole').textContent = currentUser.role === 'admin' ? 'مدير عام' : 'مستخدم';
  document.getElementById('accountName').textContent = currentUser.fullName || currentUser.username;
  applyNavAccess();
}

function afterLogin() {
  showApp();
  renderGeneralView();
  renderCustomersList();
  renderQuotesList();
  renderCompanyForm();
  renderUsersList();
  showView('general');
  postLoginChecks();
}

// ---------- أدوات: عشوائي / مفتاح الاسترداد / التذكّر ----------
const REM_KEY = 'afifi_remember_v1';
const aEl = id => document.getElementById(id);
const randHex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
function newRecoveryKey() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), x => A[x % A.length]).join('').match(/.{4}/g).join('-');
}
const normKey = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// «تذكّرني 30 يوم»: نتذكّر اسم المستخدم على هذا الجهاز، والمتصفح يتولى حفظ كلمة المرور وتعبئتها.
// صفحة تسجيل الدخول تظهر دائمًا — ولا يتم الدخول إلا بالضغط على «دخول».
const LAST_USER_KEY = 'afifi_last_user_v1';
function rememberUserName(username, on) {
  try { on ? localStorage.setItem(LAST_USER_KEY, JSON.stringify({ u: username, exp: Date.now() + 30 * 864e5 })) : localStorage.removeItem(LAST_USER_KEY); } catch (e) {}
}
async function prefillLogin() {
  try { localStorage.removeItem(REM_KEY); sessionStorage.removeItem(REM_KEY); } catch (e) {}   // تنظيف جلسات الدخول التلقائي القديمة
  let last = null;
  try { last = JSON.parse(localStorage.getItem(LAST_USER_KEY) || 'null'); } catch (e) {}
  if (last && last.exp > Date.now()) { aEl('loginUsername').value = last.u; aEl('loginRemember').checked = true; setTimeout(() => aEl('loginPassword').focus(), 50); }
  else { if (last) rememberUserName('', false); aEl('loginRemember').checked = false; }
  // لا نعبّي كلمة المرور تلقائيًا أبدًا: لازم المستخدم يكتبها ويضغط «دخول» بنفسه
  aEl('loginPassword').value = '';
}

// ---------- نوافذ بعد الدخول: تغيير كلمة المرور الإجباري + مفتاح الاسترداد ----------
function authOverlay(html) {
  const ov = document.createElement('div'); ov.className = 'modal-overlay'; ov.style.display = 'flex'; ov.style.zIndex = 400;
  ov.innerHTML = html; document.body.appendChild(ov); return ov;
}
function showRecoveryKey(key) {
  const ov = authOverlay(`<div class="modal rk-modal"><h2>مفتاح استرداد حسابك</h2>
    <p class="rk-p">احتفظ بهذا المفتاح في مكان آمن (صورة، ورقة، مدير كلمات المرور). ستحتاجه لو نسيت كلمة المرور. <b>يظهر لك هذه المرة فقط.</b></p>
    <div class="rk-key" id="rkKey">${key}</div>
    <div class="modal-actions"><button class="secondary-btn" id="rkCopy">نسخ المفتاح</button><button class="primary-btn" id="rkOk">حفظت المفتاح</button></div></div>`);
  ov.querySelector('#rkCopy').addEventListener('click', () => { try { navigator.clipboard.writeText(key); } catch (e) {} showToast('تم نسخ المفتاح'); });
  ov.querySelector('#rkOk').addEventListener('click', () => ov.remove());
}
function showForcePasswordChange(user, done) {
  const ov = authOverlay(`<div class="modal rk-modal"><h2>تغيير كلمة المرور</h2>
    <p class="rk-p">لأسباب أمنية، اختر كلمة مرور جديدة خاصة بك قبل المتابعة.</p>
    <div class="modal-field"><label>كلمة المرور الجديدة</label><input type="password" id="fpA" autocomplete="new-password"></div>
    <div class="modal-field"><label>تأكيد كلمة المرور</label><input type="password" id="fpB" autocomplete="new-password"></div>
    <div class="auth-error" id="fpErr"></div>
    <div class="modal-actions"><button class="primary-btn" id="fpOk">حفظ ومتابعة</button></div></div>`);
  ov.querySelector('#fpOk').addEventListener('click', async () => {
    const a = ov.querySelector('#fpA').value, b = ov.querySelector('#fpB').value, er = ov.querySelector('#fpErr');
    if (a.length < 4) { er.textContent = 'كلمة المرور قصيرة (4 أحرف على الأقل)'; return; }
    if (a !== b) { er.textContent = 'كلمة المرور وتأكيدها غير متطابقين'; return; }
    user.passwordHash = await sha256(a); user.mustChange = false; await persist(); ov.remove(); done();
  });
  setTimeout(() => ov.querySelector('#fpA').focus(), 50);
}
function postLoginChecks() {
  const u = currentUser; if (!u) return;
  const doRec = async () => {
    if (u.recoveryHash) return;
    const key = newRecoveryKey(); u.recoveryHash = await sha256(normKey(key)); await persist(); showRecoveryKey(key);
  };
  if (u.mustChange) showForcePasswordChange(u, doRec); else doRec();
}

async function handleSetupSubmit() {
  const fullName = (document.getElementById('setupFullName').value || '').trim();
  const username = document.getElementById('setupUsername').value.trim();
  const pass = document.getElementById('setupPassword').value;
  const pass2 = document.getElementById('setupPasswordConfirm').value;
  const errEl = document.getElementById('setupError');
  errEl.textContent = '';
  if (!username || !pass) { errEl.textContent = 'من فضلك أدخل اسم المستخدم وكلمة المرور'; return; }
  if (pass !== pass2) { errEl.textContent = 'كلمة المرور غير متطابقة'; return; }
  const passwordHash = await sha256(pass);
  const user = normalizeUser({ id: uid(), fullName: fullName || username, username, passwordHash, role: 'admin', createdAt: todayStr() });
  db.users.push(user);
  await persist();
  currentUser = user;
  afterLogin();
}

let loginFails = 0, loginLockUntil = 0;
async function handleLoginSubmit() {
  const username = aEl('loginUsername').value.trim();
  const pass = aEl('loginPassword').value;
  const errEl = aEl('loginError'); aEl('loginInfo').textContent = '';
  errEl.textContent = '';
  if (Date.now() < loginLockUntil) { errEl.textContent = 'محاولات كثيرة خاطئة. انتظر ' + Math.ceil((loginLockUntil - Date.now()) / 1000) + ' ثانية ثم أعد المحاولة'; return; }
  if (!username || !pass) { errEl.textContent = 'من فضلك أدخل اسم المستخدم وكلمة المرور'; return; }
  const user = db.users.find(u => u.username === username);
  const hash = await sha256(pass);
  if (!user || hash !== user.passwordHash) {
    if (++loginFails >= 5) { loginLockUntil = Date.now() + 30000; loginFails = 0; }
    errEl.textContent = 'اسم المستخدم أو كلمة المرور غير صحيحة'; return;
  }
  if (user.active === false || user.canLogin === false) { errEl.textContent = 'هذا الحساب موقوف أو غير مسموح له بتسجيل الدخول'; return; }
  loginFails = 0;
  currentUser = user;
  rememberUserName(username, aEl('loginRemember').checked);
  afterLogin();
}

// ---------- استعادة كلمة المرور بمفتاح الاسترداد ----------
function showAuthForm(id) {
  ['authSetupForm', 'authLoginForm', 'authForgotForm'].forEach(x => { aEl(x).style.display = x === id ? 'block' : 'none'; });
}
function resetForgotForm() {
  aEl('fgStep1').style.display = ''; aEl('fgStep2').style.display = 'none'; aEl('fgNoKey').style.display = 'none';
  aEl('fgError').textContent = ''; ['fgUser', 'fgKey', 'fgPass', 'fgPass2'].forEach(i => { aEl(i).value = ''; });
}
let fgUserObj = null;
aEl('forgotLink').addEventListener('click', e => { e.preventDefault(); resetForgotForm(); aEl('fgUser').value = aEl('loginUsername').value.trim(); showAuthForm('authForgotForm'); aEl('fgUser').focus(); });
aEl('fgBack').addEventListener('click', () => { showAuthForm('authLoginForm'); });
aEl('fgNext').addEventListener('click', () => {
  const er = aEl('fgError'); er.textContent = '';
  const name = aEl('fgUser').value.trim();
  fgUserObj = db.users.find(u => u.username === name);
  if (!fgUserObj) { er.textContent = 'لا يوجد حساب بهذا الاسم'; return; }
  aEl('fgStep1').style.display = 'none';
  if (!fgUserObj.recoveryHash) { aEl('fgNoKey').style.display = 'block'; return; }
  aEl('fgIntro').textContent = 'أدخل مفتاح الاسترداد الخاص بحساب «' + (fgUserObj.fullName || fgUserObj.username) + '» ثم اختر كلمة مرور جديدة.';
  aEl('fgStep2').style.display = '';
  aEl('fgKey').focus();
});
aEl('fgUser').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); aEl('fgNext').click(); } });
aEl('fgSubmit').addEventListener('click', async () => {
  const er = aEl('fgError'); er.textContent = '';
  const u = fgUserObj; if (!u) return;
  const key = normKey(aEl('fgKey').value), p1 = aEl('fgPass').value, p2 = aEl('fgPass2').value;
  if (!key) { er.textContent = 'أدخل مفتاح الاسترداد'; return; }
  if ((await sha256(key)) !== u.recoveryHash) { er.textContent = 'مفتاح الاسترداد غير صحيح'; return; }
  if (p1.length < 4) { er.textContent = 'كلمة المرور قصيرة (4 أحرف على الأقل)'; return; }
  if (p1 !== p2) { er.textContent = 'كلمة المرور وتأكيدها غير متطابقين'; return; }
  u.passwordHash = await sha256(p1); u.remember = []; u.mustChange = false;
  const nk = newRecoveryKey(); u.recoveryHash = await sha256(normKey(nk));   // مفتاح جديد بعد كل استخدام
  await persist();
  showAuthForm('authLoginForm'); aEl('loginUsername').value = u.username; aEl('loginPassword').value = '';
  aEl('loginInfo').textContent = 'تم تغيير كلمة المرور. سجّل الدخول بكلمة المرور الجديدة.';
  showRecoveryKey(nk);
});

document.getElementById('setupSubmitBtn').addEventListener('click', handleSetupSubmit);
aEl('loginForm').addEventListener('submit', e => { e.preventDefault(); if (!e.isTrusted) return; handleLoginSubmit(); });
['setupPassword', 'setupPasswordConfirm'].forEach(idn => {
  document.getElementById(idn).addEventListener('keydown', e => { if (e.key === 'Enter') handleSetupSubmit(); });
});

document.getElementById('logoutBtn').addEventListener('click', () => {
  currentUser = null;
  try { sessionStorage.clear(); localStorage.removeItem(REM_KEY); if (navigator.credentials && navigator.credentials.preventSilentAccess) navigator.credentials.preventSilentAccess(); } catch (e) {}
  document.getElementById('app').style.display = 'none';
  document.getElementById('authScreen').style.display = 'flex';
  location.reload();   // إعادة تحميل كاملة: تنظيف أي حالة والرجوع لصفحة الدخول
});
// لو الصفحة رجعت من الكاش (زر الرجوع) نعيد تحميلها عشان صفحة الدخول تظهر دائمًا
window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
