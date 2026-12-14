/* بينا — الدفعة الرابعة (301+)، حزمة ١:
   ١) الحاجات المشتركة اللي كانت بتتحفظ ومش بتظهر في أي شاشة — بقت ظاهرة على «بينا».
   ٢) «فيديو سنوي» مكانش بيقول حاجة غير توست بيختفي — بقى شاشة بتقول محتاج إيه.
   ٣) تسجيل فويس قصير جداً كان بيختفي في صمت — بقى بيقولك. */
(function () {
  'use strict';
  var V = window.V3; if (!V) return;
  var NF = new Intl.NumberFormat('ar-EG', { useGrouping: false });
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function F2() { return (window.B2 && window.B2.F2) || []; }
  function openId(id) {
    var f = F2().filter(function (x) { return x.id === id; })[0];
    if (!f) return;
    try { f.open(); } catch (e) { console.error('v4a', id, e); }
  }
  function kv() { return (window.B2 && window.B2.S && window.B2.S.kv) || {}; }

  /* ---------- ١) حاجاتكوا المشتركة ---------- */
  function rowsOf() {
    var k = kv(), rows = [];
    var goals = (k.goals && k.goals.list) || [];
    var open = goals.filter(function (g) { return !g.done; });
    var chal = (k.chal && k.chal.done) || [];
    var big = k.bigday || null;
    var firsts = (k.firsts && k.firsts.list) || [];
    if (goals.length) rows.push({ i: 138, t: 'أهداف سوا', v: NF.format(open.length) + ' مفتوح من ' + NF.format(goals.length), s: open.length ? open[0].t : 'كله خلص' });
    if (chal.length) rows.push({ i: 135, t: 'تحدي ٣٠ يوم', v: NF.format(chal.length) + ' من ٣٠', s: '' });
    if (big && big.n && big.d) {
      var left = Math.max(0, Math.ceil((new Date(big.d + 'T00:00:00').getTime() - Date.now()) / 86400000));
      rows.push({ i: 140, t: big.n, v: 'فاضل ' + NF.format(left) + ' يوم', s: '' });
    }
    if (firsts.length) rows.push({ i: 132, t: 'سجل أول مرة', v: NF.format(firsts.length) + ' حاجة', s: firsts[firsts.length - 1].t || '' });
    return rows;
  }
  function paintShared() {
    var us = document.getElementById('us'); if (!us) return;
    var rows = rowsOf();
    var old = document.getElementById('v4shared');
    if (!rows.length) { if (old) old.remove(); return; }
    if (!old) { old = document.createElement('div'); old.id = 'v4shared'; }
    old.innerHTML = '<div class="card"><p class="card__t">حاجاتكوا المشتركة</p>' +
      rows.map(function (r) {
        return '<button data-v4="' + r.i + '" style="display:flex;width:100%;text-align:start;align-items:center;gap:8px;background:none;border:0;border-bottom:1px dashed var(--line);padding:9px 0;font-family:inherit">' +
          '<span style="flex:1"><span style="display:block;font-size:13.5px;color:var(--ink)">' + esc(r.t) + '</span>' +
          (r.s ? '<span style="display:block;font-size:11px;color:var(--ink2);margin-top:2px">' + esc(r.s) + '</span>' : '') + '</span>' +
          '<span style="font-size:12px;color:var(--rose2);font-weight:600;white-space:nowrap">' + esc(r.v) + '</span></button>';
      }).join('') +
      '<p class="f2hint" style="margin-top:8px">دوس على أي سطر تفتحه وتعدّله — التعديل بيوصل للاتنين.</p></div>';
    if (!old.parentNode) us.appendChild(old);
    Array.prototype.forEach.call(old.querySelectorAll('[data-v4]'), function (b) {
      b.onclick = function () { openId(parseInt(b.dataset.v4, 10)); };
    });
  }
  function watchShared() {
    var n = 0;
    setInterval(function () {
      var us = document.getElementById('scr-us');
      if (!us || us.hidden) return;
      if (n++ % 3 === 0) paintShared();
    }, 1200);
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('.tabs button') : null;
      if (t && /بينا/.test(t.textContent || '')) setTimeout(paintShared, 250);
    }, true);
  }

  /* ---------- ٢) فيديو سنوي: مفيش طريق مسدود ---------- */
  function fixYearVideo() {
    var f = F2().filter(function (x) { return x.id === 114; })[0];
    if (!f || f.__v4) return;
    var orig = f.open; f.__v4 = 1;
    f.open = function () {
      var pics = [];
      try { pics = V.photoOnly ? V.photoOnly() : []; } catch (e) { pics = []; }
      if (pics.length >= 2) return orig();
      var s = V.wrap('فيديو سنوي', 'عرض متحرك لصور السنة', function (s2) {
        s2.body.innerHTML = V.card('محتاج صورتين على الأقل',
          V.note('لسه عندكم ' + NF.format(pics.length) + ' صورة في الغرفة. ابعتوا صورتين في «الكلام» وارجعوا هنا، وهتلاقي عرض متحرك بيقلّب صور السنة.') ) +
          V.btn('روح للكلام وابعت صورة', 'v4a-go') +
          V.note('العرض بيشتغل جوه الأبلكيشن — مش ملف فيديو بيتصدّر. ده حد المتصفح.');
        document.getElementById('v4a-go').onclick = function () {
          s2.el.remove();
          var t = document.getElementById('tab-chat') || Array.prototype.filter.call(document.querySelectorAll('.tabs button'), function (b) { return /الكلام/.test(b.textContent || ''); })[0];
          if (t) t.click();
          var p = document.getElementById('btn-photo');
          if (p) setTimeout(function () { p.click(); }, 350);
        };
      });
      return s;
    };
  }

  /* ---------- ٣) تسجيل قصير جداً ---------- */
  function watchVoice() {
    var t0 = 0;
    var ob = new MutationObserver(function (muts) {
      muts.forEach(function (mu) {
        Array.prototype.forEach.call(mu.addedNodes || [], function (n) {
          if (n.nodeType === 1 && n.querySelector && n.querySelector('.rec__card')) t0 = Date.now();
        });
        Array.prototype.forEach.call(mu.removedNodes || [], function (n) {
          if (!t0 || n.nodeType !== 1 || !n.querySelector || !n.querySelector('.rec__card')) return;
          var ms = Date.now() - t0; t0 = 0;
          if (ms > 900) return;
          var before = ((window.B2.S.msgs || []).length);
          setTimeout(function () {
            var after = ((window.B2.S.msgs || []).length);
            if (after === before) {
              try { window.B2.toast('التسجيل كان قصير جداً — سيب المايك شوية أطول المرة الجاية'); } catch (e) {}
            }
          }, 1600);
        });
      });
    });
    ob.observe(document.body, { childList: true, subtree: true });
  }

  /* ---------- ٤) ١٦٨ كان نسخة مفلترة من ١٦٣ — اتشال خلاص ---------- */
  function removeFeature(id) {
    var f2 = F2(), i = -1;
    for (var k = 0; k < f2.length; k++) if (f2[k].id === id) { i = k; break; }
    if (i >= 0) f2.splice(i, 1);
    try { if (V.BY) delete V.BY[id]; } catch (e) {}
    try { if (V.F) for (var j = V.F.length - 1; j >= 0; j--) if (V.F[j].id === id) V.F.splice(j, 1); } catch (e) {}
    var el = document.querySelector('[data-f="' + id + '"]');
    if (el) {
      var grid = el.parentNode;
      el.remove();
      if (grid && !grid.children.length) grid.remove();
    }
    var cnt = Array.prototype.filter.call(document.querySelectorAll('#more *'), function (x) { return /حاجة جديدة/.test(x.textContent || '') && x.children.length === 0; })[0];
    if (cnt) cnt.textContent = NF.format(F2().length) + ' حاجة جديدة';
    try { if (V.repaint) setTimeout(V.repaint, 60); } catch (e) {}
  }

  function start() {
    removeFeature(168);
    watchShared(); paintShared();
    fixYearVideo();
    watchVoice();
    V.v4 = { open: openId, paintShared: paintShared };
  }
  /* v3.js بيجهّز V.when جوه boot، وboot بيستنى extras.js — فالملف ده ممكن يوصل قبله */
  (function wait() {
    if (!window.B2 || !window.B2.S || !window.B2.S.ready || typeof V.when !== 'function') { setTimeout(wait, 250); return; }
    V.when(start);
  })();
})();
