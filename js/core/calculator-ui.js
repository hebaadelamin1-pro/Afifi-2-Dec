// ===================== CALCULATOR UI (reusable) =====================
function renderCalculator(container, calc, onChange, specsList) {
  (calc.rows || []).forEach(r => { if (r.pricePerM3 === undefined) r.pricePerM3 = calc.pricePerM3 ?? 15000; });
  if (!calc.type) calc.type = 'pallet';
  if (!calc.dims) calc.dims = ['', '', ''];
  if (!calc.costs) calc.costs = {};
  if (!calc.boxKind) calc.boxKind = 'normal';
  if (!Array.isArray(calc.counter)) calc.counter = [];
  if (!Array.isArray(calc.ready)) calc.ready = [];
  if (!Array.isArray(calc.accessories)) calc.accessories = [];
  const specs = specsList || specOptions;
  const counterOn = isCounterBox(calc);
  // تنظيف: صف فاضي (بدون أرقام) اسمه من أسماء نوع آخر → نفرّغ الاسم حتى لا تختلط الأسماء
  const hasNums = r => ['count', 'thickness', 'width', 'length'].some(k => parseFloat(r[k]) > 0);
  const mine = baseNamesOf(calc.type), others = Object.keys(TYPE_META).filter(t => t !== calc.type).flatMap(t => baseNamesOf(t));
  (calc.rows || []).forEach(r => { if (r.spec && !hasNums(r) && others.includes(r.spec) && !mine.includes(r.spec)) r.spec = ''; });
  container.innerHTML = `
    <div class="calc2">
      <div class="calc2-main">
        <div class="calc2-card calc2-top">
          <div class="calc2-row1">
            ${typesHtml(calc)}
            <div class="field grow">
              <label>${TYPE_META[calc.type || 'pallet'].nameLabel}</label>
              <input type="text" class="pallet-name-input" value="${escapeHtml(calc.palletName || '')}" placeholder="مثال: ${TYPE_META[calc.type || 'pallet'].example}">
            </div>
            <div class="field readonly-field date">
              <label>تاريخ الإضافة</label>
              <input type="text" value="${escapeHtml(calc.createdAt || '')}" readonly>
            </div>
          </div>
          <div class="calc2-params">
            <div class="field">
              <label>نسبة الربح %</label>
              <input type="number" class="profit-pct-input" value="${calc.profitPct ?? ''}">
            </div>
            <div class="field">
              <label>عدد الطلبية</label>
              <input type="number" class="quantity-input" min="1" value="${calc.quantity ?? 1}">
            </div>
            ${dimsHtml(calc)}
            ${calc.type === 'box' ? boxKindHtml(calc) : ''}
          </div>
        </div>

        <div class="calc2-card calc2-table">
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>المكوّن / الوصف</th>
                  <th>العدد</th>
                  <th>التخانة (مم)</th>
                  <th>العرض (مم)</th>
                  <th>الطول (سم)</th>
                  <th>سعر المتر المكعب (ج.م)</th><th>إجمالي التكعيب (سم)</th><th>التكلفة (ج.م)</th>
                  <th></th>
                </tr>
              </thead>
              <tbody class="rows-body"></tbody>
            </table>
          </div>
          <div class="calc2-tfoot"><button class="add-row-btn">+ إضافة صف</button></div>
        </div>

        ${counterOn ? `
        <div class="calc2-card calc2-table counter-card">
          <div class="sec-head"><h3>الكونتر (ألواح)</h3></div>
          <div class="table-wrap">
            <table class="mini">
              <thead><tr><th>#</th><th>الاسم</th><th>نوع الخشب</th><th>العدد</th><th>السماكة (مم)</th><th>العرض (سم)</th><th>الطول (سم)</th><th>سعر اللوح (ج.م)</th><th>الإجمالي (ج.م)</th><th></th></tr></thead>
              <tbody class="ctr-body"></tbody>
            </table>
          </div>
          <datalist id="ctrNames"><option value="جنب الصندوق"><option value="غطاء الصندوق"><option value="قاعدة الصندوق"></datalist>
          <div class="ctr-det"><div class="ctr-kpis"></div><div class="ctr-cards"></div></div>
          <div class="calc2-tfoot sec-foot"><button class="add-row-btn add-ctr-btn">+ إضافة كونتر</button><button type="button" class="add-row-btn add-ctr-type-btn" data-pickbtn="1">+ من أنواع الألواح</button><span class="card-total">إجمالي الكونتر للوحدة: <b class="ctrTotal">0</b> ج.م</span></div>
        </div>
` : ''}

        <div class="costs-box">
          <div class="costs-head">
            <h3>تكاليف إضافية للوحدة الواحدة (ج.م)</h3>
            <div class="extra-add"><input type="text" class="extra-new-name" placeholder="إضافة أخرى: اكتب الاسم"><input type="number" class="extra-new-val" placeholder="المبلغ"><button type="button" class="icon-btn open add-extra-btn">+ إضافة</button></div>
          </div>
          <div class="extras-list"></div>
        </div>

        <div class="calc2-card calc2-table acc-card">
          <div class="sec-head"><h3>الاكسسوارات (للوحدة الواحدة) — العدد × السعر</h3></div>
          <div class="table-wrap">
            <table class="mini">
              <thead><tr><th>#</th><th>الاسم</th><th>العدد</th><th>المقاس</th><th>السعر (ج.م)</th><th>الإجمالي (ج.م)</th><th></th></tr></thead>
              <tbody class="acc-body"></tbody>
            </table>
          </div>
          <datalist id="accNames"><option value="مسمار"><option value="دبوس"><option value="كلامب"><option value="مفصلة"><option value="قفل"><option value="براغي"></datalist>
          <div class="calc2-tfoot sec-foot"><button class="add-row-btn add-acc-btn">+ إضافة اكسسوار</button><span class="card-total">إجمالي الاكسسوارات للوحدة: <b class="accTotal">0</b> ج.م</span></div>
        </div>
      </div>

      <aside class="calc2-side">
        <div class="summary-box">
          <div class="summary-row"><span class="lbl">إجمالي التكعيب للوحدة (سم)</span><span class="val sumVolume">0</span></div>
          <div class="summary-row"><span class="lbl">إجمالي التكعيب للطلبية (سم)</span><span class="val sumVolumeOrder">0</span></div>
          <div class="summary-row"><span class="lbl">سعر الخشب للوحدة الواحدة</span><span class="val sumWoodPricePerUnit">0 ج.م</span></div>
          <div class="summary-row"><span class="lbl">إجمالي سعر الخشب (بعد الكمية)</span><span class="val sumWoodPrice">0 ج.م</span></div>
          ${counterOn ? `<div class="summary-row"><span class="lbl">سعر الكونتر للوحدة الواحدة</span><span class="val sumCounter">0 ج.م</span></div>` : ''}
          <div class="summary-row"><span class="lbl">إجمالي الاكسسوارات للوحدة</span><span class="val sumAcc">0 ج.م</span></div>
          <div class="summary-row"><span class="lbl">إجمالي التكاليف الإضافية</span><span class="val sumCosts">0 ج.م</span></div>
          <div class="summary-row"><span class="lbl">إجمالي تكلفة التصنيع للطلبية</span><span class="val sumAfterCosts">0 ج.م</span></div>
          <div class="summary-row mfg"><span class="lbl">سعر التصنيع للقطعة الواحدة</span><span class="val sumUnitCost">0 ج.م</span></div>
          <div class="summary-row gain"><span class="lbl">سعر الربح للقطعة الواحدة</span><span class="val sumGainUnit">0 ج.م</span></div>
          <div class="summary-row"><span class="lbl">سعر بيع القطعة الواحدة</span><span class="val sumUnitPrice">0 ج.م</span></div>
          <div class="summary-row final"><span class="lbl">الإجمالي الكلي للطلبية (بعد الربحية)</span><span class="val finalPrice">0 ج.م</span></div>
          <div class="summary-row gain"><span class="lbl">إجمالي ربح الطلبية</span><span class="val sumGain">0 ج.م</span></div>
          <div class="summary-note">الهامش قبل المصروفات العامة، وليس صافي ربح.</div>
        </div>

        <div class="deposit-box2">
          <div class="dep-head"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4Z"/></svg><h3>تحديد العربون والتحصيل</h3></div>
          <div class="dep-grid">
            <div class="field">
              <label>نوع العربون</label>
              <select class="dep-type">
                <option value="pct" ${(calc.depositType || 'pct') === 'pct' ? 'selected' : ''}>نسبة مئوية (%)</option>
                <option value="fixed" ${calc.depositType === 'fixed' ? 'selected' : ''}>مبلغ ثابت (ج.م)</option>
              </select>
            </div>
            <div class="field">
              <label>قيمة العربون</label>
              <input type="number" step="any" min="0" class="dep-val" value="${calc.depositValue ?? ''}" placeholder="0">
            </div>
          </div>
          <div class="dep-sum">
            <div class="dep"><small>العربون المستحق</small><b class="depAmount">0 ج.م</b></div>
            <div class="rem"><small>المتبقي عند التسليم</small><b class="depRemaining">0 ج.م</b></div>
          </div>
          <div class="dep-warn depWarn"></div>
        </div>

        <div class="images-box">
          <div class="images-head">
            <h3>صور المنتج</h3>
            <label class="upload-btn">📷 رفع صورة
              <input type="file" class="image-upload-input" accept="image/*" multiple>
            </label>
          </div>
          <div class="images-grid"></div>
        </div>
      </aside>
    </div>
  `;

  container.querySelector('.pallet-name-input').addEventListener('input', e => {
    calc.palletName = e.target.value; onChange();
  });

  container.querySelector('.profit-pct-input').addEventListener('input', e => {
    calc.profitPct = e.target.value; onChange(); recomputeSummary(container, calc);
  });
  container.querySelector('.quantity-input').addEventListener('input', e => {
    calc.quantity = e.target.value; onChange(); recomputeSummary(container, calc);
  });
  container.querySelectorAll('.dim-input').forEach(inp => inp.addEventListener('input', e => {
    const i = +inp.dataset.i;
    if (calc.type === 'pallet' || !calc.type) { if (i === 0) calc.palletLength = e.target.value; else calc.palletWidth = e.target.value; }
    else { if (!calc.dims) calc.dims = ['', '', '']; calc.dims[i] = e.target.value; }
    onChange();
  }));
  container.querySelectorAll('.type-btn[data-type]').forEach(b => b.addEventListener('click', () => {
    const nt = b.dataset.type; if (nt === calc.type) return;
    // كل نوع (بالتة/صندوق/بكرة) له صفوفه الخاصة: نحفظ صفوف النوع الحالي ونفتح صفوف النوع الجديد
    const price = (calc.rows[0] && calc.rows[0].pricePerM3) ?? calc.pricePerM3 ?? 15000;
    calc.rowsByType = calc.rowsByType || {};
    calc.rowsByType[calc.type] = calc.rows;
    calc.rows = calc.rowsByType[nt] || Array.from({ length: 10 }, () => ({ _id: uid(), spec: '', count: '', thickness: '', width: '', length: '', pricePerM3: price }));
    calc.type = nt; onChange(); renderCalculator(container, calc, onChange, specs);
  }));
  container.querySelectorAll('[data-boxkind]').forEach(b => b.addEventListener('click', () => {
    calc.boxKind = b.dataset.boxkind; onChange(); renderCalculator(container, calc, onChange, specs);
  }));
  const addCtrType = container.querySelector('.add-ctr-type-btn');
  if (addCtrType) addCtrType.addEventListener('click', e => openBoardPicker(e.currentTarget, b => {
    calc.counter.push({ _id: uid(), name: b.name || '', wood: b.wood || '', count: '', th: b.th || '', w: b.w || '', l: b.l || '', price: b.price || '' });
    buildCounter(container, calc, onChange); onChange(); recomputeSummary(container, calc);
  }));
  const addCtr = container.querySelector('.add-ctr-btn');
  if (addCtr) addCtr.addEventListener('click', () => { calc.counter.push({ _id: uid(), name: '', wood: '', count: '', th: '', w: '', l: '', price: '' }); buildCounter(container, calc, onChange); onChange(); });
  container.querySelector('.add-acc-btn').addEventListener('click', () => { calc.accessories.push({ _id: uid(), name: '', count: '', size: '', price: '' }); buildAccessories(container, calc, onChange); onChange(); });

  container.querySelector('.add-row-btn').addEventListener('click', () => {
    calc.rows.push({ _id: uid(), spec: '', count: '', thickness: '', width: '', length: '', pricePerM3: (calc.rows.length ? calc.rows[calc.rows.length - 1].pricePerM3 : calc.pricePerM3) ?? 15000 });
    buildRows(container, calc, onChange, specs);
    onChange();
  });

  container.querySelector('.dep-type').addEventListener('change', e => { calc.depositType = e.target.value; onChange(); recomputeSummary(container, calc); });
  container.querySelector('.dep-val').addEventListener('input', e => { calc.depositValue = e.target.value; onChange(); recomputeSummary(container, calc); });

  renderExtras(container, calc, onChange);

  container.querySelector('.image-upload-input').addEventListener('change', e => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        calc.images.push(reader.result);
        renderImages(container, calc, onChange);
        onChange();
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  });

  buildRows(container, calc, onChange, specs);
  buildCounter(container, calc, onChange);
  buildAccessories(container, calc, onChange);
  renderImages(container, calc, onChange);
  recomputeSummary(container, calc);
}


// ---- صورة ماتريال لأي صف (مصغّرة، وتتكبّر بملء الشاشة بالضغط عليها) ----
function rowImgHtml(row) {
  return row.img
    ? `<span class="row-thumb"><img src="${row.img}" alt="صورة"><button type="button" class="rimg-x" title="حذف الصورة">✕</button></span>`
    : `<button type="button" class="rimg-add" title="إضافة صورة">📷</button>`;
}
function shrinkImage(file, max, q) {
  return new Promise(res => {
    const fr = new FileReader();
    fr.onerror = () => res('');
    fr.onload = () => {
      const im = new Image();
      im.onerror = () => res(fr.result);
      im.onload = () => {
        const k = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
        c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        const cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height); cx.drawImage(im, 0, 0, c.width, c.height);
        try { res(c.toDataURL('image/jpeg', q)); } catch (e) { res(fr.result); }
      };
      im.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
}
function bindRowImg(tr, row, onChange) {
  const box = tr.querySelector('.rimg'); if (!box) return;
  const paint = () => {
    box.innerHTML = rowImgHtml(row);
    const add = box.querySelector('.rimg-add'), x = box.querySelector('.rimg-x');
    if (add) add.addEventListener('click', () => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
      inp.onchange = async () => { const f = inp.files && inp.files[0]; if (!f) return; const d = await shrinkImage(f, 1200, 0.82); if (!d) { showToast('تعذّر قراءة الصورة'); return; } row.img = d; onChange(); paint(); };
      inp.click();
    });
    if (x) x.addEventListener('click', e => { e.stopPropagation(); row.img = ''; onChange(); paint(); });
  };
  paint();
}

// ---- جدول بسيط (كونتر / اكسسوارات): كل سطر = اسم + عدد + حقل ثالث + سعر ----
function buildSimpleLines(container, list, bodySel, fields, onChange, calc) {
  const tbody = container.querySelector(bodySel); if (!tbody) return;
  tbody.innerHTML = '';
  list.forEach((row, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td class="rownum">${idx + 1}</td>` + fields.map(f => f.type === 'pick'
      ? `<td><button type="button" class="spec-pick ${row[f.key] ? 'has-value' : ''}" data-pickbtn="1" data-f="${f.key}">${row[f.key] ? escapeHtml(row[f.key]) : f.ph}</button></td>` :
      `<td><input type="${f.type}" ${f.type === 'number' ? 'step="any"' : ''} data-f="${f.key}" ${f.list ? `list="${f.list}"` : ''} value="${escapeHtml(row[f.key] ?? '')}" placeholder="${f.ph}"></td>`).join('') +
      `<td class="calc line-total">0</td><td class="del-cell"><span class="rimg"></span><button class="row-del-btn" title="حذف السطر">✕</button></td>`;
    bindRowImg(tr, row, onChange);
    tr.querySelectorAll('.spec-pick').forEach(btn => btn.addEventListener('click', () => {
      const f = fields.find(x => x.key === btn.dataset.f);
      openPickMenu(btn, f.pick, v => { row[f.key] = v; btn.textContent = v; btn.classList.add('has-value'); onChange(); recomputeSummary(container, calc); });
    }));
    tr.querySelectorAll('input').forEach(inp => inp.addEventListener('input', e => { row[inp.dataset.f] = e.target.value; onChange(); recomputeSummary(container, calc); }));
    tr.querySelector('.row-del-btn').addEventListener('click', () => {
      const i = list.indexOf(row); if (i >= 0) list.splice(i, 1);
      buildSimpleLines(container, list, bodySel, fields, onChange, calc); onChange(); recomputeSummary(container, calc);
    });
    tbody.appendChild(tr);
  });
}
function buildCounter(container, calc, onChange) {
  buildSimpleLines(container, calc.counter, '.ctr-body', [
    { key: 'name', type: 'pick', ph: 'اختر الاسم', pick: 'ctr' }, { key: 'wood', type: 'pick', ph: 'اختر النوع', pick: 'wood' }, { key: 'count', type: 'number', ph: '0' },
    { key: 'th', type: 'number', ph: '0' }, { key: 'w', type: 'number', ph: '0' }, { key: 'l', type: 'number', ph: '0' }, { key: 'price', type: 'number', ph: '0' }], onChange, calc);
}
function buildAccessories(container, calc, onChange) {
  buildSimpleLines(container, calc.accessories, '.acc-body', [
    { key: 'name', type: 'pick', ph: 'اختر الاسم', pick: 'acc' }, { key: 'count', type: 'number', ph: '0' },
    { key: 'size', type: 'text', ph: 'المقاس' }, { key: 'price', type: 'number', ph: '0' }], onChange, calc);
}

function buildRows(container, calc, onChange, specsList) {
  const specs = specsList || specOptions;
  const tbody = container.querySelector('.rows-body');
  tbody.innerHTML = '';
  calc.rows.forEach((row, idx) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="rownum">${idx + 1}</td>
      <td><button type="button" class="spec-pick ${row.spec ? 'has-value' : ''}" data-pickbtn="1">${row.spec ? escapeHtml(row.spec) : 'اختر المكوّن'}</button></td>
      <td><input type="number" class="count-input" value="${row.count ?? ''}" placeholder="0"></td>
      <td><input type="number" class="thickness-input" value="${row.thickness ?? ''}" placeholder="0"></td>
      <td><input type="number" class="width-input" value="${row.width ?? ''}" placeholder="0"></td>
      <td><input type="number" class="length-input" value="${row.length ?? ''}" placeholder="0"></td>
      <td><input type="number" class="price-input" value="${row.pricePerM3 ?? ''}" placeholder="0"></td>
      <td class="calc volume-cell">0</td>
      <td class="calc row-cost">0</td>
      <td class="del-cell"><span class="rimg"></span><button class="row-del-btn" title="حذف الصف">✕</button></td>
    `;
    bindRowImg(tr, row, onChange);
    const pickBtn = tr.querySelector('.spec-pick');
    pickBtn.addEventListener('click', () => openPickMenu(pickBtn, calc.type || 'pallet', v => {
      row.spec = v; pickBtn.textContent = v; pickBtn.classList.add('has-value'); onChange();
    }));
    tr.querySelector('.count-input').addEventListener('input', e => { row.count = e.target.value; onChange(); recomputeSummary(container, calc); });
    tr.querySelector('.thickness-input').addEventListener('input', e => { row.thickness = e.target.value; onChange(); recomputeSummary(container, calc); });
    tr.querySelector('.width-input').addEventListener('input', e => { row.width = e.target.value; onChange(); recomputeSummary(container, calc); });
    tr.querySelector('.length-input').addEventListener('input', e => { row.length = e.target.value; onChange(); recomputeSummary(container, calc); });
    tr.querySelector('.price-input').addEventListener('input', e => { row.pricePerM3 = e.target.value; onChange(); recomputeSummary(container, calc); });
    tr.querySelector('.row-del-btn').addEventListener('click', () => {
      calc.rows = calc.rows.filter(r => r._id !== row._id);
      buildRows(container, calc, onChange, specs);
      onChange();
    });
    tbody.appendChild(tr);
  });
  recomputeSummary(container, calc);
}

function renderImages(container, calc, onChange) {
  const grid = container.querySelector('.images-grid');
  grid.innerHTML = '';
  calc.images.forEach((src, idx) => {
    const div = document.createElement('div');
    div.className = 'img-thumb';
    div.innerHTML = `<img src="${src}"><button class="del-img" title="حذف الصورة">✕</button>`;
    div.querySelector('.del-img').addEventListener('click', () => {
      calc.images.splice(idx, 1);
      renderImages(container, calc, onChange);
      onChange();
    });
    grid.appendChild(div);
  });
}

function recomputeSummary(container, calc) {
  const computed = computeCalc(calc);
  const trs = container.querySelectorAll('.rows-body tr');
  trs.forEach((tr, idx) => {
    const vcell = tr.querySelector('.volume-cell');
    if (vcell && computed.rowsCalc[idx]) vcell.textContent = fmtV(computed.rowsCalc[idx].volume);
    const rc = vcell.parentElement.querySelector('.row-cost'); if (rc) rc.textContent = fmt(computed.rowsCalc[idx].rowPrice);
  });
  container.querySelectorAll('.ctr-body tr').forEach((tr, i) => { const c = tr.querySelector('.line-total'); if (c) c.textContent = fmt(computed.counterLines[i] || 0); });
  const dCards = container.querySelector('.ctr-cards');
  if (dCards) {
    const f4 = n => (Math.round((n + Number.EPSILON) * 10000) / 10000).toLocaleString('en-US', { maximumFractionDigits: 4 });
    const n0 = v => parseFloat(v) || 0, rowsD0 = (calc.counter || []).map((l, i) => ({ l, i })).filter(x => n0(x.l.count) && n0(x.l.l) && n0(x.l.w)), rowsD = rowsD0.length ? rowsD0 : [{ l: { name: '', count: 0, l: 0, w: 0, price: 0 }, i: -1 }];
    const det = container.querySelector('.ctr-det'); if (det) det.style.display = '';   // الملخص ثابت دائمًا (أصفار لو مفيش مقاسات)
    container.querySelector('.ctr-kpis').innerHTML = `<div><small>إجمالي عدد الألواح</small><b>${fmt(computed.counterBoards)} <i>لوح</i></b></div><div><small>إجمالي التكعيب</small><b>${f4(computed.counterArea)} <i>م²</i></b></div><div class="hl"><small>إجمالي تكلفة الكونتر</small><b>${fmt(computed.counterOnly)} <i>ج.م</i></b></div>`;
    dCards.innerHTML = rowsD.map((x, k) => { const one = (n0(x.l.l) / 100) * (n0(x.l.w) / 100), tot = one * n0(x.l.count);
      return `<div class="ctr-c"><div class="ctr-c-h"><span class="n">${k + 1}</span>${x.l.name ? `<b>${escapeHtml(x.l.name)}</b>` : ''}${x.l.wood ? `<em>${escapeHtml(x.l.wood)}</em>` : ''}</div>
        <div class="ctr-c-g"><div><small>عدد الألواح</small><b>${fmt(n0(x.l.count))}</b></div><div><small>مقاس اللوح (سم)</small><b>${fmt(n0(x.l.l))} × ${fmt(n0(x.l.w))}</b></div><div><small>سعر اللوح</small><b>${fmt(n0(x.l.price))} <i>ج.م</i></b></div>
        <div><small>مساحة اللوح الواحد</small><b>${f4(one)} <i>م²</i></b></div><div><small>إجمالي المساحة (التكعيب)</small><b>${f4(tot)} <i>م²</i></b></div><div class="hl"><small>التكلفة الإجمالية</small><b>${fmt(computed.counterLines[x.i] || 0)} <i>ج.م</i></b></div></div></div>`; }).join('');
  }
  container.querySelectorAll('.rdy-body tr').forEach((tr, i) => { const c = tr.querySelector('.line-total'); if (c) c.textContent = fmt(computed.readyLines[i] || 0); });
  container.querySelectorAll('.acc-body tr').forEach((tr, i) => { const c = tr.querySelector('.line-total'); if (c) c.textContent = fmt(computed.accLines[i] || 0); });
  const setT = (sel, v) => { const e = container.querySelector(sel); if (e) e.textContent = v; };
  setT('.ctrTotal', fmt(computed.counterOnly)); setT('.rdyTotal', fmt(computed.readyUnit)); setT('.accTotal', fmt(computed.accUnit));
  setT('.sumCounter', fmt3(computed.counterUnit) + ' ج.م'); setT('.sumAcc', fmt3(computed.accUnit) + ' ج.م');
  container.querySelector('.sumVolume').textContent = fmtV(computed.totalVolume);
  container.querySelector('.sumVolumeOrder').textContent = fmtV(computed.totalVolumeOrder);
  container.querySelector('.sumWoodPricePerUnit').textContent = fmt3(computed.totalWoodPricePerUnit) + ' ج.م';
  container.querySelector('.sumWoodPrice').textContent = fmt3(computed.totalWoodPrice) + ' ج.م';
  container.querySelector('.sumCosts').textContent = fmt3(computed.totalCosts) + ' ج.م';
  container.querySelector('.sumAfterCosts').textContent = fmt3(computed.afterCosts) + ' ج.م';
  container.querySelector('.finalPrice').textContent = fmt3(computed.finalPrice) + ' ج.م';
  container.querySelector('.sumUnitCost').textContent = fmt3(computed.unitCost) + ' ج.م';
  container.querySelector('.sumUnitPrice').textContent = fmt3(computed.unitPrice) + ' ج.م';
  container.querySelector('.sumGainUnit').textContent = fmt3(computed.gainUnit) + ' ج.م';
  container.querySelector('.sumGain').textContent = fmt3(computed.gain) + ' ج.م';
  const dp = calcDeposit(calc, computed);
  container.querySelector('.depAmount').textContent = fmt3(dp.amount) + ' ج.م';
  container.querySelector('.depRemaining').textContent = fmt3(dp.remaining) + ' ج.م';
  container.querySelector('.depWarn').textContent = dp.over ? '⚠ العربون أكبر من إجمالي الطلبية' : '';
}

function calcDeposit(calc, computed) {
  const c = computed || computeCalc(calc);
  const type = calc.depositType || 'pct';
  const val = parseFloat(calc.depositValue) || 0;
  const amount = type === 'pct' ? c.finalPrice * val / 100 : val;
  return { type, val, amount, remaining: c.finalPrice - amount, over: amount > c.finalPrice + 0.005 };
}
