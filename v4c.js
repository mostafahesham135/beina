/* بينا — الدفعة الرابعة (371-…): حاجات جديدة حقيقية.
   ٣٧١ ابعت مكانك · ٣٧٢ انسخ الرسالة · ٣٧٣ تفاعلات على الرسالة · ٣٧٤ حجم خط الكلام
   ٣٧٥ قايمة مشتريات مشتركة · ٣٧٦ صدّر الكلام كملف */
(function () {
  'use strict';
  var V = window.V3; if (!V) return;
  var NF = new Intl.NumberFormat('ar-EG', { useGrouping: false });
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function toast(t) { try { window.B2.toast(t); } catch (e) {} }
  function kv(k, d) { return V.kv(k, d); }
  function save(k, v) { return V.kvSave(k, v); }
  function sb() { return (window.B2 && window.B2.S && window.B2.S.sb) || null; }
  function msgs() { return (window.B2 && window.B2.S && window.B2.S.msgs) || []; }

  /* ================= ٣٧١: ابعت مكانك ================= */
  function locationButton() {
    if (document.getElementById('v4c-loc')) return;
    var mic = document.getElementById('btn-mic');
    if (!mic || !mic.parentNode) return;
    var b = document.createElement('button');
    b.className = 'cbtn';
    b.id = 'v4c-loc';
    b.setAttribute('aria-label', 'ابعت مكانك');
    b.innerHTML = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.6-4.6-8.3-8.3A4.9 4.9 0 0 1 12 6.6a4.9 4.9 0 0 1 8.3 6.1C18.6 16.4 12 21 12 21z"/><circle cx="12" cy="11" r="2.1"/></svg>';
    b.onclick = sendLocation;
    mic.parentNode.insertBefore(b, mic);
  }
  function sendLocation() {
    if (!navigator.geolocation) return toast('المتصفح ده مش بيدعم الموقع');
    /* شاشة تأكيد: مفيش حاجة بتتبعت غير لما يدوس «ابعت مكاني» */
    var pos = null;
    var s = V.wrap('مكانك الحالي', 'مش بيتبعت لحد غير لما تدوس ابعت', function (s2) {
      s2.body.innerHTML = '<div class="card"><p class="card__t">مكانك</p>' +
        '<p class="q__s" id="v4c-locst">بندور على مكانك… (المتصفح ممكن يسألك تأذن للموقع)</p>' +
        '<div class="v3k" id="v4c-locrow" style="display:none"><span>الإحداثيات</span><b id="v4c-locval">—</b></div>' +
        '</div>' +
        '<p class="f2hint">لما تدوس «ابعت مكاني»، مريم هتستلم رسالة فيها مكانك الحالي ولينك يفتح الخريطة. لو مش عايز، دوس «إلغاء» — مفيش حاجة بتتبعت لوحدها.</p>' +
        '<button class="add" id="v4c-locsend" style="margin-top:10px;opacity:.5" disabled>ابعت مكاني</button>' +
        '<button class="add" id="v4c-loccancel" style="margin-top:8px;background:#f3e4e0;color:var(--rose2)">إلغاء</button>';
      var sendB = document.getElementById('v4c-locsend');
      var cancelB = document.getElementById('v4c-loccancel');
      cancelB.onclick = function () { s2.el.remove(); toast('مبعتش حاجة'); };
      sendB.onclick = function () {
        if (!pos) return;
        sendB.disabled = true;
        var la = pos.latitude.toFixed(5), lo = pos.longitude.toFixed(5);
        var txt = '📍 مكاني دلوقتي\nhttps://maps.google.com/?q=' + la + ',' + lo;
        Promise.resolve(V.send(txt)).then(function () {
          s2.el.remove(); toast('اتبعت مكانك');
        }).catch(function () { sendB.disabled = false; toast('مبعتش — جرّب تاني'); });
      };
      navigator.geolocation.getCurrentPosition(function (p) {
        pos = p.coords;
        var st = document.getElementById('v4c-locst');
        var row = document.getElementById('v4c-locrow');
        if (st) st.textContent = 'لقيت مكانك. دوس «ابعت مكاني» لو عايز تبعته.';
        if (row) row.style.display = '';
        var val = document.getElementById('v4c-locval');
        if (val) val.textContent = pos.latitude.toFixed(4) + ', ' + pos.longitude.toFixed(4) + (pos.accuracy ? ' · ±' + Math.round(pos.accuracy) + 'م' : '');
        var b = document.getElementById('v4c-locsend');
        if (b) { b.disabled = false; b.style.opacity = '1'; }
      }, function (err) {
        var st = document.getElementById('v4c-locst');
        if (st) st.textContent = err && err.code === 1 ? 'إذن الموقع مقفول في المتصفح. افتحه من إعدادات الموقع وبعدين جرّب تاني.' : 'معرفتش أجيب مكانك دلوقتي.';
      }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
    });
    return s;
  }
  /* خلي لينك الخريطة دوس عليه */
  function linkify() {
    Array.prototype.forEach.call(document.querySelectorAll('#msgs .b__t, #msgs .b'), function (el) {
      if (el.dataset.v4cl) return;
      var t = el.textContent || '';
      if (t.indexOf('maps.google.com/?q=') < 0) return;
      el.dataset.v4cl = '1';
      var parts = t.split(/(https:\/\/maps\.google\.com\/\?q=[-0-9.]+,[-0-9.]+)/g);
      el.innerHTML = parts.map(function (p) {
        return /^https:\/\/maps\.google\.com/.test(p) ? '<a href="' + p + '" target="_blank" rel="noopener" style="color:var(--rose2);text-decoration:underline">افتح الخريطة</a>' : esc(p);
      }).join('').replace(/\n/g, '<br>');
    });
  }

  /* ================= ٣٧٢ + ٣٧٣: انسخ + تفاعلات ================= */
  var REACTS = ['😂', '😢', '👍', '🥰'];
  function bubbleFor(text) {
    var list = Array.prototype.slice.call(document.querySelectorAll('#msgs .b'));
    var t = (text || '').trim().slice(0, 40);
    for (var i = list.length - 1; i >= 0; i--) {
      if ((list[i].innerText || '').indexOf(t) >= 0) return list[i];
    }
    return null;
  }
  function setReaction(id, emoji, el) {
    var s = sb(); if (!s) return;
    s.from('messages').update({ reaction: emoji }).eq('id', id).then(function (r) {
      if (r.error) return toast('مش عارفة أحطها');
      var old = el.querySelector('.v4c-rx');
      if (old) old.remove();
      if (emoji) {
        var sp = document.createElement('span');
        sp.className = 'v4c-rx';
        sp.textContent = emoji;
        sp.style.cssText = 'font-size:12px;margin-inline-start:6px';
        el.appendChild(sp);
      }
      toast(emoji ? 'اتحطت' : 'اتشالت');
    });
  }
  function decorateActions() {
    var mo = document.querySelector('.modal .modal__card');
    if (!mo || mo.dataset.v4c) return;
    var p = mo.querySelector('p');
    if (!p) return;
    mo.dataset.v4c = '1';
    var text = p.textContent || '';
    var acts = mo.querySelector('.act') || mo;
    var cp = document.createElement('button');
    cp.className = 'act__b';
    cp.textContent = 'انسخ';
    cp.onclick = function () {
      var t = (bubbleFor(text) || {}).innerText || text;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(function () { toast('اتنسخت'); }).catch(function () { toast('مش عارفة أنسخ'); });
      } else toast('النسخ مش متاح هنا');
    };
    acts.appendChild(cp);
    var rm = document.createElement('button');
    rm.className = 'act__b';
    rm.textContent = 'فكرني';
    rm.onclick = function () {
      var el = bubbleFor(text);
      var id = el ? el.dataset.id : '';
      mo.remove();
      V.ask('بعد كام؟ اكتب: 1 = ساعة، 3 = ٣ ساعات، 24 = بكرة', '1').then(function (v) {
        var h = parseInt(v, 10);
        if (!h || h <= 0) return;
        addReminder(id, text, Math.min(72, h) * 3600000);
      });
    };
    acts.appendChild(rm);
    var bar = document.createElement('div');
    bar.style.cssText = 'display:flex;gap:8px;justify-content:center;margin:10px 0 4px';
    REACTS.forEach(function (e) {
      var rb = document.createElement('button');
      rb.textContent = e;
      rb.style.cssText = 'font-size:20px;background:#f9f1f2;border:0;border-radius:12px;padding:6px 10px';
      rb.onclick = function () {
        var el = bubbleFor(text);
        var id = el ? el.dataset.id : '';
        mo.remove();
        if (!id) return toast('مش لاقي الرسالة');
        setReaction(id, e, el);
      };
      bar.appendChild(rb);
    });
    mo.appendChild(bar);
  }

  /* ================= ٣٧٤: حجم خط الكلام ================= */
  function fontSize(px) {
    try { localStorage.setItem('v4c_fs', String(px)); } catch (e) {}
    applyFont();
  }
  function applyFont() {
    var px = parseInt(localStorage.getItem('v4c_fs') || '15', 10);
    var st = document.getElementById('v4c-fs-css');
    if (!st) { st = document.createElement('style'); st.id = 'v4c-fs-css'; document.head.appendChild(st); }
    st.textContent = '#msgs .b{font-size:' + px + 'px !important;line-height:1.65}' +
      '#msgs .b .b__t{font-size:' + px + 'px !important}';
  }

  /* ================= ٣٧٥: قايمة مشتريات ================= */
  function shopList() { return ((kv('shop', {}) || {}).list) || []; }
  function paintShop() {
    var us = document.getElementById('us');
    if (!us) return;
    var old = document.getElementById('v4c-shop');
    if (!old) { old = document.createElement('div'); old.id = 'v4c-shop'; }
    var list = shopList();
    var open = list.filter(function (x) { return !x.done; }).length;
    old.innerHTML = '<div class="card"><p class="card__t">قايمة المشتريات' + (list.length ? ' · ' + NF.format(open) + ' فاضل' : '') + '</p>' +
      (list.length ? list.map(function (x, i) {
        return '<button data-v4s="' + i + '" style="display:flex;width:100%;text-align:start;gap:8px;align-items:center;background:none;border:0;border-bottom:1px dashed var(--line);padding:8px 0;font-family:inherit;font-size:13.5px;color:var(--ink);' + (x.done ? 'opacity:.55;text-decoration:line-through' : '') + '">' +
          '<span>' + (x.done ? '✅' : '⬜') + '</span><span style="flex:1">' + esc(x.t) + '</span></button>';
      }).join('') : '<p class="q__s">فاضية — ضيف أول حاجة</p>') +
      '<div style="display:flex;gap:6px;margin-top:10px"><input id="v4c-shop-in" placeholder="عيش، لبن، حاجة للبيت…" style="flex:1;border:1px solid var(--line);border-radius:12px;padding:9px 11px;font-size:13.5px;font-family:inherit" />' +
      '<button id="v4c-shop-add" style="background:var(--rose);color:#fff;border:0;border-radius:12px;padding:9px 14px;font-weight:600;font-family:inherit">ضيف</button></div>' +
      (list.some(function (x) { return x.done; }) ? '<button id="v4c-shop-clear" style="margin-top:8px;background:#f3e4e0;color:var(--rose2);border:0;border-radius:12px;padding:8px 12px;font-size:12.5px;font-family:inherit">شيل اللي اتشطب</button>' : '') +
      '</div>';
    if (!old.parentNode) us.appendChild(old);
    Array.prototype.forEach.call(old.querySelectorAll('[data-v4s]'), function (b) {
      b.onclick = function () {
        var i = parseInt(b.dataset.v4s, 10), l = shopList().slice();
        l[i].done = !l[i].done;
        save('shop', { list: l }).then(paintShop);
      };
    });
    var inp = old.querySelector('#v4c-shop-in');
    var add = function () {
      var v = (inp.value || '').trim();
      if (!v) return;
      var l = shopList().slice(); l.push({ t: v.slice(0, 70), done: false });
      inp.value = '';
      save('shop', { list: l }).then(paintShop);
    };
    old.querySelector('#v4c-shop-add').onclick = add;
    inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); add(); } };
    var cl = old.querySelector('#v4c-shop-clear');
    if (cl) cl.onclick = function () { save('shop', { list: shopList().filter(function (x) { return !x.done; }) }).then(paintShop); };
  }

  /* ================= ٣٧٦: صدّر الكلام ================= */
  function transcript() {
    var list = msgs().slice();
    if (!list.length) return '';
    var out = ['بينا — نسخة من الكلام', 'عدد الرسايل: ' + NF.format(list.length), ''];
    var lastDay = '';
    list.forEach(function (m) {
      var d = new Date(m.created_at);
      var day = d.toLocaleDateString('ar-EG');
      if (day !== lastDay) { out.push('— ' + day + ' —'); lastDay = day; }
      var who = m.sender === (window.B2.S.uid) ? 'أنا' : ((window.B2.S.partner && window.B2.S.partner.name) || 'التاني');
      var body = (m.body || '').trim();
      if (!body) body = m.kind === 'photo' ? '[صورة]' : m.kind === 'voice' ? '[رسالة صوتية]' : '[' + (m.kind || 'رسالة') + ']';
      out.push(d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) + ' · ' + who + ': ' + body.replace(/\s+/g, ' '));
    });
    return out.join('\n');
  }


  /* ================= ٣٧٧: مصاريف البيت ================= */
  function money() { return ((kv('money', {}) || {}).list) || []; }
  function moneyBalance() {
    var me = (window.B2.S.uid) || '';
    var bal = 0;
    money().forEach(function (x) { bal += (x.who === me ? 1 : -1) * (Number(x.amount) || 0); });
    return bal;
  }
  function paintMoney() {
    var us = document.getElementById('us');
    if (!us) return;
    var old = document.getElementById('v4c-money');
    if (!old) { old = document.createElement('div'); old.id = 'v4c-money'; }
    var l = money().slice(-8).reverse();
    var bal = moneyBalance();
    var me = (window.B2.S.uid) || '';
    old.innerHTML = '<div class="card"><p class="card__t">مصاريف البيت</p>' +
      '<div class="v3k"><span>' + (bal === 0 ? 'متعادلين' : bal > 0 ? 'دفعت أكتر بـ' : 'عليك') + '</span><b class="' + (bal >= 0 ? 'v3ok' : 'v3bad') + '">' + (bal === 0 ? '—' : NF.format(Math.abs(bal)) + ' جنيه') + '</b></div>' +
      (l.length ? l.map(function (x) {
        return '<div class="v3k"><span>' + esc(x.t) + ' · ' + (x.who === me ? 'أنا' : 'التاني') + '</span><b>' + NF.format(x.amount) + '</b></div>';
      }).join('') : '<p class="q__s">مفيش مصاريف مسجلة</p>') +
      '<div style="display:flex;gap:6px;margin-top:10px"><input id="v4c-mo-t" placeholder="إيه؟ (أكل، بنزين…)" style="flex:1;border:1px solid var(--line);border-radius:12px;padding:9px 11px;font-size:13px;font-family:inherit" />' +
      '<input id="v4c-mo-a" type="number" inputmode="numeric" placeholder="جنيه" style="width:78px;border:1px solid var(--line);border-radius:12px;padding:9px 11px;font-size:13px;font-family:inherit" /></div>' +
      '<div style="display:flex;gap:6px;margin-top:6px"><button id="v4c-mo-add" style="flex:1;background:var(--rose);color:#fff;border:0;border-radius:12px;padding:9px;font-weight:600;font-family:inherit">ضيف مصروف</button></div>' +
      '<p class="f2hint" style="margin-top:8px">اللي بتسجله هنا بيقول مين دفع إيه، والفرق بينكوا بيظهر فوق.</p></div>';
    if (!old.parentNode) us.appendChild(old);
    old.querySelector('#v4c-mo-add').onclick = function () {
      var t = (old.querySelector('#v4c-mo-t').value || '').trim();
      var a = parseInt(old.querySelector('#v4c-mo-a').value, 10);
      if (!t || !a || a <= 0) return toast('اكتب الحاجة والمبلغ');
      var list = money().slice();
      list.push({ t: t.slice(0, 50), amount: a, who: me, at: new Date().toISOString() });
      save('money', { list: list }).then(paintMoney);
    };
  }

  /* ================= ٣٧٨: المناسبات على تقويم الموبايل ================= */
  function icsFor(name, dateStr) {
    var d = (dateStr || '').replace(/-/g, '');
    var stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//beina//ar//', 'BEGIN:VEVENT',
      'UID:' + Date.now() + '@beina', 'DTSTAMP:' + stamp, 'DTSTART;VALUE=DATE:' + d,
      'SUMMARY:' + name, 'DESCRIPTION:من بينا', 'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY',
      'DESCRIPTION:' + name, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }

  /* ================= ٣٧٩: ميزانية الفرح ================= */
  function budget() { return (kv('budget', {}) || {}); }
  function paintBudget(s, rerender) {
    var b = budget();
    var items = b.items || [];
    var spent = items.reduce(function (a, x) { return a + (Number(x.amount) || 0); }, 0);
    var total = Number(b.total) || 0;
    var left = total - spent;
    s.body.innerHTML = V.card('الموقف', '<div class="v3k"><span>الميزانية</span><b>' + (total ? NF.format(total) + ' جنيه' : 'لسه محددة') + '</b></div>' +
      '<div class="v3k"><span>اتصرف</span><b>' + NF.format(spent) + '</b></div>' +
      '<div class="v3k"><span>فاضل</span><b class="' + (left >= 0 ? 'v3ok' : 'v3bad') + '">' + (total ? NF.format(left) : '—') + '</b></div>' +
      (total ? '<div style="height:8px;border-radius:6px;background:#f2e4e7;overflow:hidden;margin:10px 0"><div style="height:100%;width:' + Math.min(100, Math.round(spent / total * 100)) + '%;background:var(--rose)"></div></div>' : '')) +
      V.card('حدّد الميزانية', '<input id="v4b-total" type="number" inputmode="numeric" placeholder="مثلاً ٥٠٠٠٠" value="' + (total || '') + '" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14px;font-family:inherit" />' +
        V.btn('احفظ', 'v4b-save')) +
      V.card('المصروفات', (items.length ? items.map(function (x, i) {
        return '<div class="v3k"><span>' + esc(x.t) + '</span><b>' + NF.format(x.amount) + ' <button data-bd="' + i + '" style="background:none;border:0;color:var(--ink2)">×</button></b></div>';
      }).join('') : '<p class="q__s">مفيش مصروفات</p>') +
        '<div style="display:flex;gap:6px;margin-top:10px"><input id="v4b-it" placeholder="إيه؟ (فستان، قاعة…)" style="flex:1;border:1px solid var(--line);border-radius:12px;padding:9px 11px;font-size:13px;font-family:inherit" />' +
        '<input id="v4b-am" type="number" inputmode="numeric" placeholder="جنيه" style="width:80px;border:1px solid var(--line);border-radius:12px;padding:9px 11px;font-size:13px;font-family:inherit" /></div>' +
        V.btn('ضيف مصروف', 'v4b-addit'));
    document.getElementById('v4b-save').onclick = function () {
      var v = parseInt(s.body.querySelector('#v4b-total').value, 10);
      if (!v || v <= 0) return toast('اكتب رقم');
      save('budget', { total: v, items: budget().items || [] }).then(rerender);
    };
    document.getElementById('v4b-addit').onclick = function () {
      var t = (s.body.querySelector('#v4b-it').value || '').trim();
      var a = parseInt(s.body.querySelector('#v4b-am').value, 10);
      if (!t || !a || a <= 0) return toast('اكتب الحاجة والمبلغ');
      var items2 = (budget().items || []).slice();
      items2.push({ t: t.slice(0, 50), amount: a });
      save('budget', { total: budget().total || 0, items: items2 }).then(rerender);
    };
    Array.prototype.forEach.call(s.body.querySelectorAll('[data-bd]'), function (x) {
      x.onclick = function () {
        var items3 = (budget().items || []).slice();
        items3.splice(parseInt(x.dataset.bd, 10), 1);
        save('budget', { total: budget().total || 0, items: items3 }).then(rerender);
      };
    });
  }


  /* ================= ٣٨٠: فكرني بالرسالة ================= */
  function reminders() { try { return JSON.parse(localStorage.getItem('v4c_rem') || '[]'); } catch (e) { return []; } }
  function saveRem(l) { try { localStorage.setItem('v4c_rem', JSON.stringify(l.slice(-20))); } catch (e) {} }
  function addReminder(id, text, ms) {
    var l = reminders();
    l.push({ id: id, t: String(text || '').slice(0, 80), at: Date.now() + ms });
    saveRem(l);
    toast('هفكرك');
  }
  function checkReminders() {
    var due = reminders().filter(function (r) { return r.at <= Date.now(); });
    var box = document.getElementById('v4c-rembar');
    if (!due.length) { if (box) box.remove(); return; }
    var msgsBox = document.getElementById('msgs');
    if (!msgsBox || !msgsBox.parentNode) return;
    if (!box) {
      box = document.createElement('div');
      box.id = 'v4c-rembar';
      box.style.cssText = 'display:flex;align-items:center;gap:8px;background:#fdf0e6;color:#7a4a1e;border-radius:12px;padding:8px 12px;margin:6px 10px;font-size:12.5px';
      msgsBox.parentNode.insertBefore(box, msgsBox);
    }
    box.innerHTML = '<span style="flex:1">⏰ فاكر؟ ' + esc(due[0].t) + '</span>' +
      '<button id="v4c-remok" style="background:#7a4a1e;color:#fff;border:0;border-radius:10px;padding:5px 10px;font-family:inherit">تم</button>';
    box.querySelector('#v4c-remok').onclick = function () {
      var l = reminders().filter(function (r) { return r.at > Date.now(); });
      saveRem(l); box.remove();
    };
  }

  /* ================= ٣٨١: حالة سريعة ================= */
  var STATUS = [['في الطريق', '🚗'], ['وصلت', '📍'], ['هتأخر شوية', '⏰']];
  function sendStatus(txt, emo) {
    var d = new Date();
    var t = d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
    return Promise.resolve(V.send(emo + ' ' + txt + ' — ' + t)).then(function () { toast('اتبعت'); });
  }
  function paintStatus() {
    var us = document.getElementById('us');
    if (!us) return;
    var old = document.getElementById('v4c-status');
    if (!old) { old = document.createElement('div'); old.id = 'v4c-status'; }
    old.innerHTML = '<div class="card"><p class="card__t">قولها إنت فين</p><div style="display:flex;gap:6px;flex-wrap:wrap">' +
      STATUS.map(function (x, i) { return '<button data-st="' + i + '" style="flex:1;min-width:96px;background:#f7e9ee;color:var(--rose2);border:0;border-radius:12px;padding:9px;font-weight:600;font-family:inherit;font-size:12.5px">' + x[1] + ' ' + esc(x[0]) + '</button>'; }).join('') +
      '</div><p class="f2hint" style="margin-top:8px">بتبعت رسالة عادية بالساعة — تظهر في الشات على طول.</p></div>';
    if (!old.parentNode) us.appendChild(old);
    Array.prototype.forEach.call(old.querySelectorAll('[data-st]'), function (b) {
      b.onclick = function () { var x = STATUS[parseInt(b.dataset.st, 10)]; sendStatus(x[0], x[1]); };
    });
  }

  function regAll() {
    if (!V.GROUPS || V.GROUPS.indexOf('جديد') < 0) { try { V.GROUPS.push('جديد'); } catch (e) {} }
    V.reg(371, 'ابعت مكانك', 'جديد', function () {
      V.wrap('ابعت مكانك', 'الطرف التاني يفتح الخريطة بضغطة', function (s) {
        s.body.innerHTML = V.card('إزاي', V.note('فيه زرار علامة المكان جنب المايك في الشات. تدوس عليه، بيجيب مكانك، وبيوريك شاشة فيها مكانك وزرارين: «ابعت مكاني» و«إلغاء». مفيش حاجة بتتبعت غير لما تدوس ابعت.') ) +
          V.btn('ابعت مكاني دلوقتي', 'v4c-loc2') +
          V.note('لو المتصفح رافض الموقع، الرسالة مش هتتبعت وهيقلّك السبب.');
        document.getElementById('v4c-loc2').onclick = function () { s.el.remove(); sendLocation(); };
      });
    });
    V.reg(372, 'انسخ الرسالة', 'جديد', function () {
      V.wrap('انسخ الرسالة', 'من قائمة الرسالة نفسها', function (s) {
        s.body.innerHTML = V.card('فين؟', V.note('دوس مطوّل على أي رسالة، هتلاقي «انسخ» جوه القائمة جنب رد و♥ وتعديل.') ) +
          V.note('بينسخ نص الرسالة زي ما هو، وينفع تلزقه في أي مكان.');
      });
    });
    V.reg(373, 'تفاعلات على الرسالة', 'جديد', function () {
      V.wrap('تفاعلات على الرسالة', '😂 😢 👍 🥰 غير القلب', function (s) {
        s.body.innerHTML = V.card('إزاي', V.note('من قائمة الرسالة (دوس مطوّل) هتلاقي أربع تفاعلات تحت. اللي تختاره بيتحفظ على الرسالة وبيبان للاتنين.') ) +
          V.note('لو حبيت تشيله، دوس نفس التفاعل تاني.');
      });
    });
    V.reg(374, 'حجم خط الكلام', 'جديد', function () {
      V.wrap('حجم خط الكلام', 'كبّر أو صغّر كلام الشات', function (s) {
        var cur = parseInt(localStorage.getItem('v4c_fs') || '15', 10);
        function paint() {
          s.body.innerHTML = V.card('المقاس دلوقتي', '<div class="v3k"><span>الخط</span><b>' + NF.format(cur) + ' بكسل</b></div>') +
            '<div class="card"><p class="card__t">اختار</p><div class="f2sw">' +
            [13, 15, 17, 19].map(function (x) { return '<button data-fs="' + x + '" class="' + (cur === x ? 'on' : '') + '">' + NF.format(x) + '</button>'; }).join('') +
            '</div></div>' +
            V.note('التغيير بيبان في الشات على الجهاز ده بس — مش بيغيّر شكل شاشة الطرف التاني.');
          Array.prototype.forEach.call(s.body.querySelectorAll('[data-fs]'), function (b) {
            b.onclick = function () { cur = parseInt(b.dataset.fs, 10); fontSize(cur); paint(); };
          });
        }
        paint();
      });
    });
    V.reg(375, 'قايمة مشتريات', 'جديد', function () {
      V.wrap('قايمة مشتريات', 'حاجة للبيت — بتتشطب وانتوا شايفينها', function (s) {
        var l = shopList();
        s.body.innerHTML = V.card('دلوقتي', l.length ? l.map(function (x) { return '<div class="v3k"><span>' + (x.done ? '✅ ' : '⬜ ') + esc(x.t) + '</span></div>'; }).join('') : V.note('فاضية لسه.')) +
          V.note('القايمة موجودة كمان على شاشة «بينا» تحت — تضيف وتشطب من هناك.');
      });
    });
    V.reg(380, 'فكرني بالرسالة', 'جديد', function () {
      V.wrap('فكرني بالرسالة', 'تذكير يظهر لك انت بس', function (s) {
        s.body.innerHTML = V.card('إزاي', V.note('من قائمة أي رسالة (دوس مطوّل) هتلاقي «فكرني». تختار بعد ساعة أو ٣ ساعات أو بكرة، وأول ما تفتح الأبلكيشن بعد الميعاد بيظهر شريط فوق الشات فيه الرسالة وزرار «تم».') ) +
          V.note('التذكير على الجهاز ده بس — مش بيوصل للطرف التاني.');
      });
    });
    V.reg(381, 'حالة سريعة', 'جديد', function () {
      V.wrap('حالة سريعة', 'في الطريق · وصلت · هتأخر', function (s) {
        s.body.innerHTML = V.card('الزراير', '<div style="display:flex;gap:6px;flex-wrap:wrap">' +
          STATUS.map(function (x, i) { return '<button data-st2="' + i + '" style="flex:1;min-width:96px;background:#f7e9ee;color:var(--rose2);border:0;border-radius:12px;padding:10px;font-weight:600;font-family:inherit">' + x[1] + ' ' + esc(x[0]) + '</button>'; }).join('') +
          '</div>') + V.note('الكارت موجود على شاشة «بينا» تحت، والضغط بيبعت رسالة عادية في الشات بالساعة.');
        Array.prototype.forEach.call(s.body.querySelectorAll('[data-st2]'), function (b) {
          b.onclick = function () { var x = STATUS[parseInt(b.dataset.st2, 10)]; sendStatus(x[0], x[1]); };
        });
      });
    });
    V.reg(382, 'انسخ قايمة المشتريات', 'جديد', function () {
      V.wrap('انسخ قايمة المشتريات', 'تبعتھا على واتساب أو لأي حد', function (s) {
        var l = shopList();
        if (!l.length) { s.body.innerHTML = V.card('القايمة فاضية', V.note('ضيف حاجات من كارت «قايمة المشتريات» على شاشة بينا الأول.')); return; }
        var txt = 'قايمة المشتريات:\n' + l.map(function (x) { return (x.done ? '✅ ' : '• ') + x.t; }).join('\n');
        s.body.innerHTML = V.card('النص', '<p class="q__s" style="white-space:pre-wrap;background:#f9f1f2;border-radius:14px;padding:12px">' + esc(txt) + '</p>' +
          V.btn('انسخ', 'v4c-copyshop')) + V.note('بينسخ القايمة كنص عادي.');
        document.getElementById('v4c-copyshop').onclick = function () {
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { toast('اتنسخت'); }).catch(function () { toast('مش عارفة أنسخ'); });
          else toast('النسخ مش متاح هنا');
        };
      });
    });
    V.reg(383, 'نزّل المصاريف', 'جديد', function () {
      V.wrap('نزّل المصاريف', 'ملف يفتح في إكسل', function (s) {
        var l = money();
        if (!l.length) { s.body.innerHTML = V.card('مفيش مصاريف', V.note('سجّل مصروف من كارت «مصاريف البيت» على شاشة بينا الأول.')); return; }
        var me = (window.B2.S.uid) || '';
        var rows = [['الحاجة', 'المبلغ', 'مين دفع', 'التاريخ']].concat(l.map(function (x) {
          return [x.t, x.amount, x.who === me ? 'أنا' : 'التاني', new Date(x.at || Date.now()).toLocaleDateString('ar-EG')];
        }));
        var csv = '\ufeff' + rows.map(function (r) { return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
        var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        s.body.innerHTML = V.card('الملف', '<div class="v3k"><span>مصاريف</span><b>' + NF.format(l.length) + '</b></div>' +
          '<div class="v3k"><span>الإجمالي</span><b>' + NF.format(l.reduce(function (a, x) { return a + (Number(x.amount) || 0); }, 0)) + ' جنيه</b></div>') +
          '<a href="' + url + '" download="beina-expenses.csv" class="add" style="display:block;text-align:center;text-decoration:none;margin-top:8px">نزّل الملف</a>' +
          V.note('الملف بيتعمل على جهازك من المصاريف المسجلة.');
      });
    });
    V.reg(384, 'نبّه العميل على واتساب', 'جديد', function () {
      V.wrap('نبّه العميل على واتساب', 'رسالة تجديد جاهزة لكل كود قرب يخلص', function (s) {
        if (!localStorage.getItem('adm_token')) { s.body.innerHTML = V.card('محتاج تدخل من لوحة الأكواد', V.note('افتح لينك اللوحة على الجهاز ده الأول.')); return; }
        s.body.innerHTML = '<p class="f2hint">بجيب الأكواد…</p>';
        window.B2.S.sb.rpc('admin_list', { p_token: localStorage.getItem('adm_token') }).then(function (r) {
          if (r.error) throw r.error;
          var rows = (r.data || []).filter(function (x) { return x.trial_until; });
          if (!rows.length) { s.body.innerHTML = V.card('مفيش أكواد بمدة', V.note('كل الأكواد من غير مدة محددة — مفيش حد محتاج تنبيه.')); return; }
          rows.sort(function (a, b) { return new Date(a.trial_until) - new Date(b.trial_until); });
          s.body.innerHTML = rows.map(function (x) {
            var d = Math.ceil((new Date(x.trial_until).getTime() - Date.now()) / 86400000);
            var msg = 'السلام عليكم 👋\nاشتراككم في بينا (' + (x.label || '') + ') فاضل عليه ' + NF.format(Math.max(0, d)) + ' يوم.\nلو عايزين تجددوا، رد عليّا وأنا أفعّله على طول.\nكود الغرفة: ' + x.code;
            return V.card((x.label || x.code), '<div class="v3k"><span>الكود</span><b>' + esc(x.code) + '</b></div>' +
              '<div class="v3k"><span>المدة</span><b class="' + (d > 3 ? 'v3ok' : 'v3bad') + '">' + (d > 0 ? 'فاضل ' + NF.format(d) + ' يوم' : 'خلص') + '</b></div>' +
              '<a href="https://wa.me/?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener" class="add" style="display:block;text-align:center;text-decoration:none;margin-top:8px">ابعته على واتساب</a>');
          }).join('') + V.note('الرسالة فيها اسم الكود والمدة المتبقية — بتفتح واتساب جاهزة، وانت اللي بتدوس إرسال.');
        }).catch(function (e) { console.error('v4c 384', e); s.body.innerHTML = V.card('مش عارفة أجيب الأكواد', V.note('اتأكد إنك داخل بلينك اللوحة.')); });
      });
    });
    V.reg(377, 'مصاريف البيت', 'جديد', function () {
      V.wrap('مصاريف البيت', 'مين دفع إيه والفرق بينكوا', function (s) {
        var l = money();
        s.body.innerHTML = V.card('دلوقتي', '<div class="v3k"><span>مصاريف مسجلة</span><b>' + NF.format(l.length) + '</b></div>') +
          V.note('الكارت موجود على شاشة «بينا» تحت — بتسجل المصروف ومين دفعه، والفرق بيظهر للاتنين.');
      });
    });
    V.reg(378, 'المناسبات على التقويم', 'جديد', function () {
      V.wrap('المناسبات على التقويم', 'تنزّل اليوم المميز ملف يفتح في تقويم موبايلك', function (s) {
        var b = kv('bigday', null);
        if (!b || !b.d) { s.body.innerHTML = V.card('مفيش يوم محدد', V.note('حدد «يوم مميز» الأول من تاب أكتر (١٤٠)، وبعدها ارجع هنا.')); return; }
        var txt = icsFor(b.n || 'يوم مميز', b.d);
        var blob = new Blob([txt], { type: 'text/calendar;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        s.body.innerHTML = V.card('الملف', '<div class="v3k"><span>المناسبة</span><b>' + esc(b.n || '') + '</b></div>' +
          '<div class="v3k"><span>التاريخ</span><b>' + esc(b.d) + '</b></div>') +
          '<a href="' + url + '" download="beina-event.ics" class="add" style="display:block;text-align:center;text-decoration:none;margin-top:8px">نزّل ملف التقويم</a>' +
          V.note('بينزّل ملف صغير، تدوس عليه فيفتح في تقويم الموبايل ويضيف اليوم مع تنبيه قبله بيوم.');
      });
    });
    V.reg(379, 'ميزانية الفرح', 'جديد', function () {
      V.wrap('ميزانية الفرح', 'الميزانية، اللي اتصرف، واللي فاضل', function (s) {
        function render() { paintBudget(s, render); }
        render();
      });
    });
    V.reg(376, 'صدّر الكلام', 'جديد', function () {
      V.wrap('صدّر الكلام', 'ملف نصي فيه كل رسايلكم', function (s) {
        var txt = transcript();
        if (!txt) { s.body.innerHTML = V.card('مفيش كلام', V.note('لسه مفيش رسايل في الغرفة.')); return; }
        var blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        s.body.innerHTML = V.card('الملف', '<div class="v3k"><span>رسايل</span><b>' + NF.format(msgs().length) + '</b></div>' +
          '<div class="v3k"><span>حجم</span><b>' + V.bytes(blob.size) + '</b></div>') +
          '<div class="card"><p class="card__t">أول كام سطر</p><p class="q__s" style="white-space:pre-wrap;font-size:12px;max-height:160px;overflow:auto">' + esc(txt.slice(0, 500)) + '</p></div>' +
          '<a href="' + url + '" download="beina-messages.txt" class="add" style="display:block;text-align:center;text-decoration:none;margin-top:8px">نزّل الملف</a>' +
          V.note('الملف بيتعمل على جهازك من الرسايل اللي متحمّلة هنا — مفيش حاجة بتطلع لسيرفر تاني.');
      });
    });
  }

  function start() {
    regAll();
    try { V.repaint && V.repaint(); } catch (e) {}
    locationButton();
    applyFont();
    paintShop();
    paintMoney();
    paintStatus();
    checkReminders();
    setInterval(checkReminders, 30000);
    var ob = new MutationObserver(function () { decorateActions(); linkify(); });
    ob.observe(document.body, { childList: true, subtree: true });
    setInterval(function () { locationButton(); decorateActions(); linkify(); }, 1500);
    setInterval(function () {
      var us = document.getElementById('scr-us');
      if (us && !us.hidden) { if (!document.getElementById('v4c-shop')) paintShop(); if (!document.getElementById('v4c-money')) paintMoney(); if (!document.getElementById('v4c-status')) paintStatus(); }
    }, 2000);
    V.v4c = { sendLocation: sendLocation, transcript: transcript, fontSize: fontSize, paintShop: paintShop };
  }
  (function wait() {
    if (typeof V.when !== 'function' || !V.ready) { setTimeout(wait, 250); return; }
    start();
  })();
})();
