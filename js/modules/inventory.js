/* ===================== قسم المخزون =====================
   مخزون الخشب بالمتر المكعب (م³) — مربوط بطلبات العملاء:
   - كل طلب له كمية خشب مطلوبة (تُحسب من حاسبة الطلب تلقائياً أو تُكتب يدوياً)
   - الطلبات غير المصنّعة تتوزع عليها الكمية المتاحة بالترتيب (الأقدم أولاً) فيظهر المغطّى والناقص
   - "تم التصنيع" يخصم الخشب من المخزون بتكلفة المتوسط المرجّح، ويمكن التراجع عنه
*/
(function () {
'use strict';

const $ = id => document.getElementById(id);
const esc = s => escapeHtml(s);
const num = v => { const n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const rd = (x, d = 3) => { if (!isFinite(x)) return 0; const s = String(x); if (/e/i.test(s)) return Math.round(x * 10 ** d) / 10 ** d; return Number(Math.round(s + 'e' + d) + 'e-' + d); };
const m3f = n => rd(n, 3).toLocaleString('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const egp = n => rd(n, 2).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dmy = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso || ''); };

const MOVE_LABEL = { in: 'وارد', out: 'صرف يدوي', adj: 'تسوية', prod: 'تصنيع طلب' };

function inv() {
  if (!db.inventory) db.inventory = { moves: [] };
  if (!db.inventory.moves) db.inventory.moves = [];
  return db.inventory;
}

/* ---------- حساب المخزون (متوسط مرجّح متحرك) ---------- */
function ledger() {
  const moves = inv().moves.map((m, i) => ({ m, i }))
    .sort((a, b) => (a.m.date || '').localeCompare(b.m.date || '') || a.i - b.i).map(x => x.m);
  let qty = 0, val = 0;
  const rows = moves.map(m => {
    const q = rd(num(m.m3));
    let cost = 0;
    if (m.type === 'in') { cost = rd(q * num(m.pricePerM3), 2); qty = rd(qty + q); val = rd(val + cost, 2); }
    else {
      const signed = m.type === 'adj' ? q : -q;           // التسوية تقبل موجب/سالب، الباقي صرف
      const avg = qty > 0 ? val / qty : 0;
      cost = rd(Math.abs(signed) * avg, 2) * (signed < 0 ? -1 : 1);
      qty = rd(qty + signed); val = rd(val + cost, 2);
      if (qty <= 0) { qty = rd(qty); if (qty === 0) val = 0; }
    }
    return { m, qty, val, cost };
  });
  return { rows, qty, val, avg: qty > 0 ? val / qty : 0 };
}
function avgCost() { return ledger().avg; }

/* ---------- كمية الخشب المطلوبة للطلب ---------- */
function needOf(order, cust) {
  if (order.woodM3 !== undefined && order.woodM3 !== '' && order.woodM3 !== null) return { m3: rd(num(order.woodM3)), src: 'manual' };
  const calc = order.calcId && cust ? (cust.calculators || []).find(c => c.id === order.calcId) : null;
  if (calc) { try { return { m3: rd(computeCalc(calc).totalVolumeOrder / 100000000), src: 'calc' }; } catch (e) { } }
  return { m3: 0, src: '' };
}
function allOrders() {
  const out = [];
  db.customers.filter(c => c.status !== 'prospect').forEach(c => (c.accounts || []).forEach(o => out.push({ c, o })));
  return out;
}

/* chip صغير يظهر في كارت الطلب داخل حساب العميل */
window.invOrderChip = function (order) {
  if (order && order.mfg && order.mfg.done) return `<span class="chip ok">${IC.check} تم التصنيع${order.mfg.date ? ' ' + dmy(order.mfg.date) : ''}</span>`;
  return '<span class="chip gray">لم يُصنَّع بعد</span>';
};

/* ---------- الواجهة ---------- */
function render() {
  const root = $('inventoryRoot'); if (!root) return;
  const L = ledger();
  const all = allOrders();
  const open = all.filter(x => !(x.o.mfg && x.o.mfg.done))
    .sort((a, b) => (a.o.date || '').localeCompare(b.o.date || ''));
  const done = all.filter(x => x.o.mfg && x.o.mfg.done)
    .sort((a, b) => (b.o.mfg.date || '').localeCompare(a.o.mfg.date || ''));

  // توزيع المتاح على الطلبات المفتوحة بالترتيب
  let remain = Math.max(L.qty, 0), demand = 0, unset = 0;
  const alloc = open.map(x => {
    const n = needOf(x.o, x.c);
    if (!n.m3) { unset++; return { ...x, need: 0, src: n.src, cover: 0, miss: 0 }; }
    const cover = rd(Math.min(n.m3, remain)); remain = rd(remain - cover);
    demand = rd(demand + n.m3);
    return { ...x, need: n.m3, src: n.src, cover, miss: rd(n.m3 - cover) };
  });
  const shortage = rd(Math.max(demand - Math.max(L.qty, 0), 0));
  const leftover = rd(Math.max(Math.max(L.qty, 0) - demand, 0));

  root.innerHTML = `
  <div class="inv-kpis">
    <div class="inv-k"><span>الخشب في المخزن</span><b>${m3f(L.qty)} <small>م³</small></b></div>
    <div class="inv-k"><span>قيمة المخزون</span><b>${egp(L.val)} <small>ج.م</small></b><em>متوسط ${egp(L.avg)} ج.م / م³</em></div>
    <div class="inv-k"><span>مطلوب للطلبات غير المصنّعة</span><b>${m3f(demand)} <small>م³</small></b></div>
    <div class="inv-k ${shortage > 0 ? 'bad' : 'good'}"><span>${shortage > 0 ? 'الناقص المطلوب شراؤه' : 'الفائض بعد تغطية الطلبات'}</span><b>${m3f(shortage > 0 ? shortage : leftover)} <small>م³</small></b>${shortage > 0 ? `<em>تقريباً ${egp(shortage * L.avg)} ج.م بمتوسط التكلفة</em>` : ''}</div>
  </div>

  <div class="list-card inv-card">
    <div class="inv-head"><h3>طلبات العملاء غير المصنّعة <span class="chip info">${open.length}</span></h3>
      <div class="inv-tools">
        <button class="primary-btn inv-edit" id="invAddIn">+ إضافة خشب للمخزن</button>
        <button class="secondary-btn inv-edit" id="invAddOther">صرف يدوي / تسوية</button>
      </div></div>
    ${unset ? `<div class="soft-note">يوجد ${unset} طلب بدون كمية خشب محددة — اكتب الكمية (م³) في خانة "الخشب المطلوب" ليدخل في الحساب.</div>` : ''}
    <div class="scroll"><table class="tbl inv-tbl">
      <thead><tr><th>العميل</th><th>الطلب</th><th>التاريخ</th><th>الخشب المطلوب (م³)</th><th>المغطّى من المخزن</th><th>الناقص</th><th>الحالة</th><th>الإجراء</th></tr></thead>
      <tbody>${alloc.length ? alloc.map(x => {
        const st = !x.need ? '<span class="chip gray">حدّد الكمية</span>' : x.miss <= 0 ? '<span class="chip ok">الخشب متوفر</span>' : x.cover > 0 ? `<span class="chip warn">متوفر جزئياً</span>` : '<span class="chip due">الخشب غير متوفر</span>';
        return `<tr data-c="${x.c.id}" data-o="${x.o.id}">
          <td><b>${esc(x.c.name)}</b></td><td>${esc(x.o.description || 'طلب شغل')}</td><td>${dmy(x.o.date)}</td>
          <td><input type="number" class="inv-need inv-edit-in" step="0.001" min="0" value="${x.need ? x.need : ''}" placeholder="0.000">${x.src === 'calc' ? '<small class="inv-src">من الحاسبة</small>' : ''}</td>
          <td class="num">${x.need ? m3f(x.cover) : '—'}</td>
          <td class="num ${x.miss > 0 ? 'inv-miss' : ''}">${x.need ? m3f(x.miss) : '—'}</td>
          <td>${st}</td>
          <td><button class="btn-outline inv-edit" data-act="done">تم التصنيع</button></td></tr>`;
      }).join('') : '<tr><td colspan="8" class="inv-empty">لا توجد طلبات غير مصنّعة</td></tr>'}</tbody></table></div>
  </div>

  <div class="list-card inv-card">
    <div class="inv-head"><h3>طلبات تم تصنيعها <span class="chip ok">${done.length}</span></h3></div>
    <div class="scroll"><table class="tbl inv-tbl">
      <thead><tr><th>العميل</th><th>الطلب</th><th>تاريخ التصنيع</th><th>الخشب المصروف (م³)</th><th>تكلفته (ج.م)</th><th>الإجراء</th></tr></thead>
      <tbody>${done.length ? done.map(x => {
        const mv = L.rows.find(r => r.m.id === x.o.mfg.moveId);
        return `<tr data-c="${x.c.id}" data-o="${x.o.id}"><td><b>${esc(x.c.name)}</b></td><td>${esc(x.o.description || 'طلب شغل')}</td><td>${dmy(x.o.mfg.date)}</td>
          <td class="num">${mv ? m3f(mv.m.m3) : '—'}</td><td class="num">${mv ? egp(Math.abs(mv.cost)) : '—'}</td>
          <td><button class="btn-outline red inv-del" data-act="undo">تراجع</button></td></tr>`;
      }).join('') : '<tr><td colspan="6" class="inv-empty">لم يُصنَّع أي طلب بعد</td></tr>'}</tbody></table></div>
  </div>

  <div class="list-card inv-card">
    <div class="inv-head"><h3>حركة المخزون <span class="chip info">${L.rows.length}</span></h3></div>
    <div class="scroll"><table class="tbl inv-tbl">
      <thead><tr><th>التاريخ</th><th>النوع</th><th>الكمية (م³)</th><th>سعر المتر (ج.م)</th><th>القيمة (ج.م)</th><th>المورد / الطلب / ملاحظة</th><th>الرصيد بعدها (م³)</th><th></th></tr></thead>
      <tbody>${L.rows.length ? [...L.rows].reverse().map(r => {
        const m = r.m, sign = m.type === 'in' || (m.type === 'adj' && num(m.m3) >= 0) ? '+' : '−';
        const who = m.type === 'prod' ? esc(m.note || '') : [m.supplier, m.note].filter(Boolean).map(esc).join(' — ');
        return `<tr data-m="${m.id}"><td>${dmy(m.date)}</td>
          <td><span class="chip ${m.type === 'in' ? 'ok' : m.type === 'prod' ? 'info' : 'warn'}">${MOVE_LABEL[m.type] || m.type}</span></td>
          <td class="num">${sign}${m3f(Math.abs(num(m.m3)))}</td>
          <td class="num">${m.type === 'in' ? egp(num(m.pricePerM3)) : '—'}</td>
          <td class="num">${egp(Math.abs(r.cost))}</td><td>${who || '—'}</td><td class="num">${m3f(r.qty)}</td>
          <td>${m.type === 'prod' ? '' : '<button class="btn-outline red inv-del" data-act="delmove">حذف</button>'}</td></tr>`;
      }).join('') : '<tr><td colspan="8" class="inv-empty">لا توجد حركات — ابدأ بـ "إضافة خشب للمخزن"</td></tr>'}</tbody></table></div>
  </div>`;

  $('invAddIn').onclick = () => openMoveModal('in');
  $('invAddOther').onclick = () => openMoveModal('out');

  root.querySelectorAll('.inv-need').forEach(inp => inp.addEventListener('change', () => {
    const tr = inp.closest('tr'), o = findOrder(tr.dataset.c, tr.dataset.o); if (!o) return;
    o.woodM3 = inp.value === '' ? '' : String(rd(num(inp.value))); persist(); render();
  }));
  root.querySelectorAll('[data-act="done"]').forEach(b => b.addEventListener('click', () => {
    const tr = b.closest('tr'), x = findOrderFull(tr.dataset.c, tr.dataset.o); if (x) markDone(x.c, x.o);
  }));
  root.querySelectorAll('[data-act="undo"]').forEach(b => b.addEventListener('click', () => {
    const tr = b.closest('tr'), x = findOrderFull(tr.dataset.c, tr.dataset.o); if (!x) return;
    openConfirm(`التراجع عن تصنيع "${x.o.description || 'الطلب'}"؟ سيرجع الخشب للمخزن.`, () => {
      inv().moves = inv().moves.filter(m => m.id !== (x.o.mfg && x.o.mfg.moveId));
      delete x.o.mfg; persist(); render(); showToast('تم التراجع وإرجاع الخشب للمخزن');
    });
  }));
  root.querySelectorAll('[data-act="delmove"]').forEach(b => b.addEventListener('click', () => {
    const id = b.closest('tr').dataset.m;
    openConfirm('حذف هذه الحركة من المخزون؟', () => { inv().moves = inv().moves.filter(m => m.id !== id); persist(); render(); });
  }));
}
function findOrderFull(cid, oid) { const c = db.customers.find(x => x.id === cid); const o = c && (c.accounts || []).find(x => x.id === oid); return o ? { c, o } : null; }
function findOrder(cid, oid) { const x = findOrderFull(cid, oid); return x && x.o; }

function markDone(c, o) {
  const n = needOf(o, c);
  if (!n.m3) { alert('حدّد كمية الخشب المطلوبة للطلب أولاً (خانة "الخشب المطلوب").'); return; }
  const L = ledger();
  if (n.m3 > L.qty + 0.0005) { alert(`المخزون لا يكفي لهذا الطلب.\nالمطلوب: ${m3f(n.m3)} م³\nالمتاح: ${m3f(Math.max(L.qty, 0))} م³\nالناقص: ${m3f(n.m3 - Math.max(L.qty, 0))} م³\n\nأضف خشباً للمخزن أولاً.`); return; }
  openConfirm(`تسجيل أن "${o.description || 'الطلب'}" (${c.name}) تم تصنيعه؟ سيُخصم ${m3f(n.m3)} م³ من المخزون.`, () => {
    const mv = { id: uid(), type: 'prod', date: todayStr(), m3: String(n.m3), orderId: o.id, customerId: c.id, note: `${c.name} — ${o.description || 'طلب شغل'}` };
    inv().moves.push(mv);
    o.mfg = { done: true, date: todayStr(), moveId: mv.id };
    persist(); render(); showToast('تم تسجيل التصنيع وخصم الخشب من المخزن');
  });
}

/* ---------- نافذة إضافة حركة ---------- */
function openMoveModal(kind) {
  const isIn = kind === 'in';
  const ov = makeOverlay(`<div class="modal">
    <h2>${isIn ? 'إضافة خشب للمخزن' : 'صرف يدوي / تسوية'}</h2>
    ${isIn ? '' : `<div class="modal-field"><label>نوع الحركة</label><select id="mvType"><option value="out">صرف يدوي (استهلاك / هالك)</option><option value="adj">تسوية جرد (زيادة أو نقص)</option></select></div>`}
    <div class="modal-grid2">
      <div class="modal-field"><label>الكمية (م³)</label><input type="number" id="mvQty" step="0.001" placeholder="0.000"></div>
      <div class="modal-field"><label>التاريخ</label><input type="date" id="mvDate" value="${todayStr()}"></div>
    </div>
    ${isIn ? `<div class="modal-grid2">
      <div class="modal-field"><label>سعر المتر المكعب (ج.م)</label><input type="number" id="mvPrice" step="0.01" placeholder="0.00"></div>
      <div class="modal-field"><label>المورد (اختياري)</label><input type="text" id="mvSup" list="invSupDL"><datalist id="invSupDL">${(db.suppliers || []).map(s => `<option value="${esc(s.name)}">`).join('')}</datalist></div>
    </div>` : '<div class="inv-hint" id="mvHint"></div>'}
    <div class="modal-field"><label>ملاحظة (اختياري)</label><input type="text" id="mvNote"></div>
    <div class="modal-actions"><button class="secondary-btn" data-x>إلغاء</button><button class="primary-btn" data-save>حفظ</button></div></div>`);
  const hint = ov.querySelector('#mvHint');
  const sync = () => { if (!hint) return; hint.textContent = ov.querySelector('#mvType').value === 'adj' ? 'للتسوية اكتب الكمية موجبة للزيادة أو سالبة (مثال: -0.5) للنقص.' : 'الصرف اليدوي يخصم الكمية من المخزون بتكلفة المتوسط.'; };
  const t = ov.querySelector('#mvType'); if (t) t.addEventListener('change', sync); sync();
  ov.querySelector('[data-x]').onclick = () => ov.remove();
  ov.querySelector('[data-save]').onclick = () => {
    const type = isIn ? 'in' : ov.querySelector('#mvType').value;
    const q = rd(num(ov.querySelector('#mvQty').value));
    if (!q || (type !== 'adj' && q < 0)) { alert('اكتب الكمية بالمتر المكعب'); return; }
    const mv = { id: uid(), type, date: ov.querySelector('#mvDate').value || todayStr(), m3: String(q), note: ov.querySelector('#mvNote').value.trim() };
    if (isIn) { mv.pricePerM3 = String(num(ov.querySelector('#mvPrice').value)); mv.supplier = ov.querySelector('#mvSup').value.trim(); }
    if (type !== 'in') {
      const eff = type === 'adj' ? q : -q;
      if (ledger().qty + eff < -0.0005) { alert('الكمية أكبر من المتاح في المخزن'); return; }
    }
    inv().moves.push(mv); persist(); ov.remove(); render(); showToast('تم تسجيل الحركة');
  };
}

window.renderInventory = render;
})();
