// ===================== CALCULATION =====================
function rowM3Price(r, fb) { return r.pricePerM3 === undefined ? fb : (parseFloat(r.pricePerM3) || 0); }
// ---- الأسماء الأساسية لكل نوع (بالتة / صندوق / بكرة) — منفصلة تمامًا عن بعض وقابلة للتعديل ----
const DEFAULT_BASE_NAMES = { pallet: ['شاسيه', 'فرش', 'دكم', 'روباط'], box: ['جنب', 'غطاء', 'قاعدة'], reel: [], wood: ['بانوة', 'كونتر'], ctr: ['جنب الصندوق', 'غطاء الصندوق', 'قاعدة الصندوق'], acc: ['مسمار', 'فلانش حديد', 'دبوس', 'كلامب', 'مفصلة', 'قفل', 'براغي'] };
const PICK_LABELS = { ctr: 'اسم الكونتر', acc: 'الاكسسوارات', wood: 'نوع الخشب' };
function baseNamesOf(type) {
  db.baseNames = db.baseNames || {};
  if (!Array.isArray(db.baseNames[type])) db.baseNames[type] = [...(DEFAULT_BASE_NAMES[type] || [])];
  return db.baseNames[type];
}
function extraNamesOf(type) {
  if (!db.extraNames) {
    // ترحيل الأسماء المضافة قديمًا (كانت مشتركة) إلى البالتة فقط حتى لا تختلط بالصندوق
    const base = baseNamesOf('pallet');
    db.extraNames = { pallet: (db.componentLib || []).filter(n => !base.includes(n)), box: [], reel: [] };
  }
  if (!Array.isArray(db.extraNames[type])) db.extraNames[type] = [];
  return db.extraNames[type];
}

// سطر = العدد × السعر (يُستخدم للكونتر والاكسسوارات)
function lineTotal(l) { return (parseFloat(l.count) || 0) * (parseFloat(l.price) || 0); }
// الكونتر: لكل سطر — التكلفة = العدد × سعر اللوح ، والتكعيب (م²) = العدد × (الطول ÷ 100) × (العرض ÷ 100). السماكة للبيان فقط
function counterLineTotal(l) { return (parseFloat(l.count) || 0) * (parseFloat(l.price) || 0); }
function counterLineArea(l) { return (parseFloat(l.count) || 0) * ((parseFloat(l.l) || 0) / 100) * ((parseFloat(l.w) || 0) / 100); }
function isCounterBox(calc) { return calc.type === 'box' && calc.boxKind === 'counter'; }

function computeCalc(calc) {
  const price = parseFloat(calc.pricePerM3) || 0;
  const profit = parseFloat(calc.profitPct) || 0;
  const q = parseFloat(calc.quantity) || 1;
  let totalVolume = 0, woodUnit = 0;
  const rowsCalc = calc.rows.map(r => {
    const volume = (parseFloat(r.count) || 0) * (parseFloat(r.thickness) || 0) * (parseFloat(r.width) || 0) * (parseFloat(r.length) || 0); // تكعيب الإكسل
    const rowPrice = volume * rowM3Price(r, price) / 100000000; // تخانة مم × عرض مم × طول سم ÷ 1e8 = م³
    totalVolume += volume; woodUnit += rowPrice;
    return { volume, rowPrice };
  });
  // الكونتر (صندوق كونتر فقط): ألواح بسعر القطعة × العدد
  const counterLines = isCounterBox(calc) ? (calc.counter || []).map(counterLineTotal) : [];
  const readyLines = isCounterBox(calc) ? (calc.ready || []).map(lineTotal) : [];   // بنود قديمة فقط (الجدول اتشال من الشاشة)
  const counterOnly = counterLines.reduce((a, b) => a + b, 0), readyUnit = readyLines.reduce((a, b) => a + b, 0);
  const counterUnit = counterOnly + readyUnit;
  // الاكسسوارات: العدد × السعر
  const accLines = (calc.accessories || []).map(lineTotal);
  const accUnit = accLines.reduce((a, b) => a + b, 0);
  let extras = 0, loss = 0;
  Object.entries(calc.costs || {}).forEach(([k, v]) => { const n = parseFloat(v) || 0; if (k === 'خسارة') loss = n; else extras += n; });
  extras += accUnit;
  // الخسارة تُخصم مرة واحدة بقيمتها بالضبط (بدون أن تتضاعف بنسبة الربح)
  const baseCost = woodUnit + counterUnit + extras;    // الخشب + الكونتر + التكاليف الإضافية والاكسسوارات (قبل الخسارة)
  const unitCost = baseCost - loss;                    // سعر التصنيع للقطعة
  const unitPrice = baseCost * (1 + profit / 100) - loss; // سعر بيع القطعة: الربح على الأساس، ثم تُخصم الخسارة مرة واحدة
  return { rowsCalc, totalVolume, totalVolumeOrder: totalVolume * q, totalWoodPricePerUnit: woodUnit, totalWoodPrice: woodUnit * q,
    counterLines, counterBoards: (isCounterBox(calc) ? (calc.counter || []) : []).reduce((a, l) => a + (parseFloat(l.count) || 0), 0), counterArea: (isCounterBox(calc) ? (calc.counter || []) : []).reduce((a, l) => a + counterLineArea(l), 0), counterOnly, readyLines, readyUnit, counterUnit, totalCounter: counterUnit * q, accLines, accUnit, totalAcc: accUnit * q,
    totalCosts: (extras - loss) * q, afterCosts: unitCost * q, unitCost, finalPrice: unitPrice * q, unitPrice,
    gainUnit: unitPrice - unitCost, gain: (unitPrice - unitCost) * q, quantity: q };
}

function calcThicknessSummary(calc) {
  const thicknesses = calc.rows.map(r => parseFloat(r.thickness)).filter(t => t > 0);
  if (!thicknesses.length) return '';
  const uniq = [...new Set(thicknesses)];
  return uniq.map(t => t + ' مللي').join(' / ');
}

const TYPE_META = {
  pallet: { label: 'بالتة خشبية', nameLabel: 'اسم البالتة', example: 'بالتة 113×113 دكم جديدة', dims: ['طول الطبلية (سم)', 'عرض الطبلية (سم)'] },
  box: { label: 'صندوق خشبي', nameLabel: 'اسم الصندوق', example: 'صندوق خشبي 80×60×50 سم', dims: ['العرض (سم)', 'الارتفاع (سم)', 'الطول (سم)'] },
  reel: { label: 'بكرة سحاب', nameLabel: 'اسم بكرة السحاب', example: 'بكرة سحاب 120×80 سم', dims: ['طول البكرة (سم)', 'قطر البكرة (سم)'] }
};
const EXTRA_PRESETS = ['مصانعية', 'مسمار', 'اكرامية', 'نقل', 'تبخير', 'خسارة'];
function fmtV(n) {
  if (isNaN(n) || n === null || n === undefined) n = 0;
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
}
function typesHtml(calc) {
  return `<div class="types-row">${Object.keys(TYPE_META).map(k => `<button type="button" class="type-btn ${calc.type === k ? 'on' : ''}" data-type="${k}">${TYPE_META[k].label}</button>`).join('')}</div>`;
}
function dimsHtml(calc) {
  const t = calc.type || 'pallet';
  return TYPE_META[t].dims.map((label, i) => {
    const val = t === 'pallet' ? (i === 0 ? calc.palletLength : calc.palletWidth) : (calc.dims || [])[i];
    return `<div class="field"><label>${label}</label><input type="number" class="dim-input" data-i="${i}" value="${val ?? ''}"></div>`;
  }).join('');
}
let pickMenuEl = null;
const pickLabel = type => (TYPE_META[type] ? TYPE_META[type].label : (PICK_LABELS[type] || ''));
// قائمة اختيار اسم المكوّن: الأسماء الأساسية للنوع + الأسماء المضافة + إضافة اسم جديد + تعديل الأسماء الأساسية
// قائمة اختيار نوع لوح كونتر محفوظ (من صفحة «أنواع ألواح الكونتر»)
function openBoardPicker(btn, onPick) {
  if (!pickMenuEl) {
    pickMenuEl = document.createElement('div'); pickMenuEl.id = 'pickMenu'; document.body.appendChild(pickMenuEl);
    document.addEventListener('click', e => { if (!e.target.closest('#pickMenu') && !e.target.closest('[data-pickbtn]')) pickMenuEl.style.display = 'none'; });
  }
  const m = pickMenuEl, E = escapeHtml, list = db.ctrBoards || [];
  m.innerHTML = '<div class="pm-head">أنواع ألواح الكونتر</div>' + (list.length
    ? list.map((b, i) => `<button type="button" data-i="${i}">${E(b.name || 'بدون اسم')} — ${E(b.wood || '')} ${b.w || 0}×${b.l || 0} سم</button>`).join('')
    : '<div class="pm-empty">لا توجد أنواع محفوظة. أضفها من صفحة «أنواع ألواح الكونتر».</div>');
  m.style.display = 'block';
  const r = btn.getBoundingClientRect();
  m.style.top = Math.max(8, Math.min(r.bottom + 4, innerHeight - m.offsetHeight - 10)) + 'px';
  m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + 'px';
  m.querySelectorAll('button[data-i]').forEach(b => b.onclick = () => { m.style.display = 'none'; onPick(list[+b.dataset.i]); });
}
function openPickMenu(btn, type, onPick) {
  if (!pickMenuEl) {
    pickMenuEl = document.createElement('div');
    pickMenuEl.id = 'pickMenu';
    document.body.appendChild(pickMenuEl);
    document.addEventListener('click', e => { if (!e.target.closest('#pickMenu') && !e.target.closest('[data-pickbtn]')) pickMenuEl.style.display = 'none'; });
  }
  const m = pickMenuEl, E = escapeHtml;
  const extras = () => { const base = baseNamesOf(type); return extraNamesOf(type).filter(n => !base.includes(n)); };
  const place = () => {
    const r = btn.getBoundingClientRect();
    m.style.top = Math.max(8, Math.min(r.bottom + 4, innerHeight - m.offsetHeight - 10)) + 'px';
    m.style.left = Math.max(8, Math.min(r.left, innerWidth - m.offsetWidth - 8)) + 'px';
  };
  const close = () => { m.style.display = 'none'; };
  const pick = v => { v = (v || '').trim(); if (!v) return; onPick(v); close(); };
  const addOwn = v => {
    v = (v || '').trim(); if (!v) return;
    if (!baseNamesOf(type).includes(v) && !extraNamesOf(type).includes(v)) { extraNamesOf(type).push(v); persist(); }
    pick(v);
  };
  const showList = () => {
    const base = baseNamesOf(type), ex = extras();
    m.innerHTML = `<div class="pm-head">الأسماء الأساسية — ${E(pickLabel(type))}</div>` +
      (base.length ? base.map((n, i) => `<button type="button" data-kind="base" data-idx="${i}">${E(n)}</button>`).join('') : `<div class="pm-empty">لا توجد أسماء أساسية بعد. اضغط «تعديل الأسماء الأساسية» لإضافتها.</div>`) +
      (ex.length ? `<div class="pm-head">أسماء مضافة</div>` + ex.map((n, i) => `<div class="pm-row"><button type="button" data-kind="extra" data-idx="${i}">${E(n)}</button><button type="button" class="pm-x" data-kind="extra-del" data-idx="${i}" title="حذف من القائمة">✕</button></div>`).join('') : '') +
      `<div class="own"><input type="text" placeholder="إضافة اسم آخر (يُحفظ لهذا النوع فقط)"><button type="button" class="own-add" data-kind="own">إضافة</button></div>` +
      `<button type="button" class="pm-edit" data-kind="edit">⚙ تعديل الأسماء الأساسية</button>`;
    m.style.display = 'block'; place();
    const inp = m.querySelector('.own input'); inp.onkeydown = e => { if (e.key === 'Enter') addOwn(inp.value); }; inp.focus();
  };
  const edRow = n => `<div class="pm-edrow"><input type="text" value="${E(n)}"><button type="button" class="pm-x" data-kind="ed-del" title="حذف">✕</button></div>`;
  const showEditor = () => {
    m.innerHTML = `<div class="pm-head">تعديل الأسماء الأساسية — ${E(pickLabel(type))}</div><div class="pm-ed">${baseNamesOf(type).map(edRow).join('')}</div>` +
      `<div class="own"><input type="text" class="ed-new" placeholder="اسم أساسي جديد"><button type="button" class="own-add" data-kind="ed-add">+ إضافة اسم</button></div>` +
      `<button type="button" class="own-add pm-save" data-kind="ed-save">حفظ</button>`;
    place();
    const inp = m.querySelector('.ed-new'); inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addEd(); } }; inp.focus();
  };
  const addEd = () => {
    const inp = m.querySelector('.ed-new'), v = inp.value.trim(); if (!v) return;
    m.querySelector('.pm-ed').insertAdjacentHTML('beforeend', edRow(v)); inp.value = ''; inp.focus(); place();
  };
  const saveEd = () => {
    const pending = m.querySelector('.ed-new').value.trim();
    const vals = [...m.querySelectorAll('.pm-edrow input')].map(i => i.value.trim()).concat(pending ? [pending] : []).filter(Boolean);
    db.baseNames = db.baseNames || {}; db.baseNames[type] = [...new Set(vals)];
    persist(); showList();
  };
  m.onclick = e => {
    e.stopPropagation();
    const b = e.target.closest('button'); if (!b) return;
    const k = b.dataset.kind, i = +b.dataset.idx;
    if (k === 'base') pick(baseNamesOf(type)[i]);
    else if (k === 'extra') pick(extras()[i]);
    else if (k === 'extra-del') { const arr = extraNamesOf(type), name = extras()[i]; arr.splice(arr.indexOf(name), 1); persist(); showList(); }
    else if (k === 'own') addOwn(m.querySelector('.own input').value);
    else if (k === 'edit') showEditor();
    else if (k === 'ed-del') { b.closest('.pm-edrow').remove(); place(); }
    else if (k === 'ed-add') addEd();
    else if (k === 'ed-save') saveEd();
  };
  showList();
}
function boxKindHtml(calc) {
  const k = calc.boxKind || 'normal';
  return `<div class="field boxkind-field"><label>نوع الصندوق</label><div class="types-row boxkind-row"><button type="button" class="type-btn ${k === 'normal' ? 'on' : ''}" data-boxkind="normal">صندوق عادي</button><button type="button" class="type-btn ${k === 'counter' ? 'on' : ''}" data-boxkind="counter">صندوق كونتر</button></div></div>`;
}
function renderExtras(container, calc, onChange) {
  if (!calc.costs) calc.costs = {};
  EXTRA_PRESETS.forEach(k => { if (!(k in calc.costs)) calc.costs[k] = 0; });
  const keys = [...EXTRA_PRESETS, ...Object.keys(calc.costs).filter(k => !EXTRA_PRESETS.includes(k))];
  const list = container.querySelector('.extras-list');
  list.innerHTML = keys.map(k => `<div class="extra-cell"><label><span>${escapeHtml(k)}${k === 'خسارة' ? ' (تُخصم)' : ''}</span>${EXTRA_PRESETS.includes(k) ? '' : `<button type="button" class="extra-del" data-del="${escapeHtml(k)}" title="حذف">✕</button>`}</label><input type="number" step="any" class="extra-input" data-k="${escapeHtml(k)}" value="${calc.costs[k] ?? 0}"></div>`).join('');
  list.querySelectorAll('.extra-input').forEach(inp => inp.addEventListener('input', e => { calc.costs[inp.dataset.k] = e.target.value; onChange(); recomputeSummary(container, calc); }));
  list.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => { delete calc.costs[b.dataset.del]; onChange(); renderExtras(container, calc, onChange); recomputeSummary(container, calc); }));
  const nm = container.querySelector('.extra-new-name'), vl = container.querySelector('.extra-new-val');
  container.querySelector('.add-extra-btn').onclick = () => {
    const name = nm.value.trim(); if (!name) { nm.focus(); return; }
    calc.costs[name] = parseFloat(vl.value) || 0; onChange(); renderExtras(container, calc, onChange); recomputeSummary(container, calc);
  };
}