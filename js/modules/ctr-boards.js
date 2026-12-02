// ===================== أنواع ألواح الكونتر والمقاسات =====================
(function () {
  const root = () => document.getElementById('ctrBoardsRoot');
  const E = s => escapeHtml(String(s ?? ''));
  const r2 = n => Math.round(n * 100) / 100;
  const list = () => (db.ctrBoards || (db.ctrBoards = []));
  const sel = new Set();

  function render() {
    const el = root(); if (!el) return;
    const rows = list();
    el.innerHTML = `
      <div class="cb-card">
        <h3>تعديل جماعي للمقاسات</h3>
        <div class="cb-bulk">
          <label>المقاس المراد تعديله
            <select id="cbField"><option value="w">العرض</option><option value="l">الطول</option><option value="wl">العرض والطول</option></select></label>
          <label>المقدار (سم)<input type="number" step="any" id="cbAmt" placeholder="0"></label>
          <button type="button" class="cb-btn cb-minus" id="cbMinus">− خصم</button>
          <button type="button" class="cb-btn cb-plus" id="cbPlus">+ زيادة</button>
          <span class="cb-note">${sel.size ? `يُطبَّق على ${sel.size} نوع محدد` : 'يُطبَّق على كل الأنواع (حدّد أنواعًا معينة لتقصره عليها)'}</span>
        </div>
      </div>
      <div class="cb-card">
        <div class="cb-tablewrap"><table class="cb-table">
          <thead><tr><th><input type="checkbox" id="cbAll" ${rows.length && sel.size === rows.length ? 'checked' : ''}></th><th>#</th><th>الاسم</th><th>نوع الخشب</th><th>السماكة (مم)</th><th>العرض (سم)</th><th>الطول (سم)</th><th>سعر اللوح (ج.م)</th><th></th></tr></thead>
          <tbody>${rows.map((b, i) => `<tr data-i="${i}">
            <td><input type="checkbox" class="cb-sel" ${sel.has(b.id) ? 'checked' : ''}></td><td>${i + 1}</td>
            <td><input type="text" data-k="name" value="${E(b.name)}" placeholder="مثال: جنب 114"></td>
            <td><input type="text" data-k="wood" list="cbWood" value="${E(b.wood)}" placeholder="بانوة / كونتر"></td>
            <td><input type="number" step="any" data-k="th" value="${E(b.th)}" placeholder="0"></td>
            <td><input type="number" step="any" data-k="w" value="${E(b.w)}" placeholder="0"></td>
            <td><input type="number" step="any" data-k="l" value="${E(b.l)}" placeholder="0"></td>
            <td><input type="number" step="any" data-k="price" value="${E(b.price)}" placeholder="0"></td>
            <td><button type="button" class="cb-del" title="حذف">✕</button></td></tr>`).join('') || '<tr><td colspan="9" class="cb-empty">لا توجد أنواع بعد. اضغط «إضافة نوع».</td></tr>'}</tbody>
        </table></div>
        <datalist id="cbWood"><option value="بانوة"><option value="كونتر"></datalist>
        <button type="button" class="cb-btn cb-add" id="cbAdd">+ إضافة نوع</button>
      </div>`;

    el.querySelector('#cbAdd').onclick = () => { list().push({ id: uid(), name: '', wood: '', th: '', w: '', l: '', price: '' }); persist(); render(); };
    el.querySelector('#cbAll').onchange = e => { sel.clear(); if (e.target.checked) list().forEach(b => sel.add(b.id)); render(); };
    el.querySelectorAll('tbody tr[data-i]').forEach(tr => {
      const b = list()[+tr.dataset.i];
      tr.querySelectorAll('input[data-k]').forEach(inp => inp.addEventListener('input', () => { b[inp.dataset.k] = inp.value; persist(); }));
      tr.querySelector('.cb-sel').onchange = e => { e.target.checked ? sel.add(b.id) : sel.delete(b.id); render(); };
      tr.querySelector('.cb-del').onclick = () => openConfirm('حذف هذا النوع من القائمة؟', () => { db.ctrBoards = list().filter(x => x !== b); sel.delete(b.id); persist(); render(); });
    });
    const bulk = sign => {
      const amt = parseFloat(el.querySelector('#cbAmt').value);
      if (!amt) { showToast('اكتب المقدار بالسنتيمتر'); return; }
      const f = el.querySelector('#cbField').value, keys = f === 'wl' ? ['w', 'l'] : [f];
      list().filter(b => !sel.size || sel.has(b.id)).forEach(b => keys.forEach(k => {
        if (b[k] === '' || b[k] == null) return;
        b[k] = String(Math.max(0, r2((parseFloat(b[k]) || 0) + sign * amt)));
      }));
      persist(); render(); showToast((sign > 0 ? 'تمت زيادة ' : 'تم خصم ') + amt + ' سم');
    };
    el.querySelector('#cbPlus').onclick = () => bulk(1);
    el.querySelector('#cbMinus').onclick = () => bulk(-1);
  }
  window.renderCtrBoards = render;
})();
