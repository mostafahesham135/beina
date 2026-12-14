/* بينا — المية التالتة (201-300). الملف ده أساس مشترك: بيوصّل شاشات «أكتر» بالكود القديم وبيحمّل باقي الملفات. */
(function () {
  'use strict';
  var V3 = window.V3 = window.V3 || {};
  var F = [], BY = {}, queue = [], booted = false, B = null;
  var GROUPS = ['السرعة', 'أول مرة', 'شكل أنضف', 'الاعتمادية', 'البيع', 'لمسات'];
  V3.FILES = ['perf3.js', 'first3.js', 'look3.js', 'rel3.js', 'sell3.js', 'joy3.js'];

  function flush() { while (queue.length) { try { queue.shift()(); } catch (e) { console.error('v3', e); } } }

  function boot(b) {
    if (booted) return; booted = true; B = b;
    V3.B = b; V3.S = b.S;
    ['sheet', 'toast', 'ask', 'askYes', 'esc', 'nf', 'ls', 'lss', 'setKv', 'mediaUrl', 'downloadBlob',
      'rows', 'wire', 'ago', 'who', 'photos', 'photoOnly', 'send', 'sendK', 'uploadBlobToMedia',
      'canvasToBlob', 'loadImg', 'playTone', 'devices', 'devId', 'devName', 'logEv', 'lockPin', 'dur', 'txtOf'
    ].forEach(function (k) { if (typeof b[k] === 'function') V3[k] = b[k]; });
    V3.nf = b.nf || new Intl.NumberFormat('ar-EG', { useGrouping: false });
    V3.ready = true;
    V3.q = function (s, r) { return (r || document).querySelector(s); };
    V3.qq = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
    V3.css = function (t) { var e = document.createElement('style'); e.textContent = t; document.head.appendChild(e); };
    V3.kv = function (k, d) { var v = b.S.kv && b.S.kv[k]; return v == null ? d : v; };
    V3.kvSave = function (k, v) { return b.setKv(k, v); };
    V3.sb = function () { return b.S.sb; };
    V3.room = function () { return b.S.room; };
    V3.uid = function () { return b.S.uid; };
    V3.msgs = function () { return b.S.msgs || []; };
    V3.me = function () { return b.S.me || {}; };
    V3.partner = function () { return b.S.partner || null; };
    V3.when = function (fn) { if (b.S.ready) { try { fn(); } catch (e) { console.error('v3', e); } } else queue.push(fn); };
    V3.after = function (fn, ms) { return setTimeout(fn, ms || 600); };
    V3.onChange = function (root, fn, ms) {
      if (!root) return; var t = null;
      var ob = new MutationObserver(function () {
        clearTimeout(t); t = setTimeout(function () { try { fn(); } catch (e) {} }, ms || 120);
      });
      ob.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'class'] });
      return ob;
    };
    V3.bytes = function (n) {
      n = n || 0;
      if (n < 1024) return n + ' بايت';
      if (n < 1048576) return (n / 1024).toFixed(0) + ' كيلو';
      return (n / 1048576).toFixed(1) + ' ميجا';
    };
    V3.wrap = function (title, sub, build) { var s = b.sheet(title, sub); try { build(s); } catch (e) { s.body.innerHTML = '<p class="f2hint">حصلت مشكلة في الشاشة دي.</p>'; console.error('v3', e); } return s; };
    V3.card = function (t, body) { return '<div class="card"><p class="card__t">' + b.esc(t) + '</p>' + body + '</div>'; };
    V3.note = function (t) { return '<p class="f2hint">' + b.esc(t) + '</p>'; };
    V3.btn = function (label, id, extra) { return '<button class="add" id="' + id + '" style="margin-top:10px;' + (extra || '') + '">' + b.esc(label) + '</button>'; };
    V3.reg = function (id, t, g, open) {
      var f = { id: id, t: t, g: g, open: open };
      F.push(f); BY[id] = f;
      try { b.reg(id, t, g, open); } catch (e) {}
    };
    V3.open = function (id) { var f = BY[id]; if (f) { try { f.open(); } catch (e) { console.error('v3', id, e); b.toast('مش عارفة أفتحها'); } } };
    V3.css('.v3card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px 16px;margin-bottom:12px;box-shadow:var(--shadow)}' +
      '.v3k{display:flex;justify-content:space-between;gap:10px;font-size:12.5px;color:var(--ink);padding:7px 0;border-bottom:1px dashed var(--line)}' +
      '.v3k:last-child{border:0}.v3k b{color:var(--rose2);font-weight:600}' +
      '.v3ok{color:#2f7d4f}.v3bad{color:#b34242}' +
      '.v3pill{display:inline-block;background:#f7e9ee;color:var(--rose2);border-radius:10px;padding:3px 9px;font-size:11px;margin:0 0 0 6px}');
    V3.css('#tab-more{display:none}html.v3more #tab-more{display:flex}');
    flush();
    applyTab();
    load(0);
    V3.setOwn = setOwn; V3.advOn = advOn; V3.setAdv = setAdv;

    /* صاحب الأبلكيشن: أول جهاز يدخل الغرفة وهي لسه فاضية. غير كده يقفل/يفتح بـ٧ دوسات على العنوان. */
    var claimed = false;
    (function claim() {
      if (claimed) return;
      var sb = b.S && b.S.sb;
      if (!sb || !b.S.room) { setTimeout(claim, 900); return; }
      claimed = true;
      if (localStorage.getItem('v3_owner') !== null) { applyTab(); return; }
      sb.from('members').select('uid').then(function (r) {
        var n = (r.data || []).length;
        try { localStorage.setItem('v3_owner', n <= 1 ? '1' : '0'); } catch (e) {}
        applyTab();
      }).catch(function () {});
    })();

    /* الفتح المخفي: ٧ دوسات على عنوان الشاشة في ٤ ثواني */
    var taps = [];
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('.top__title') : null;
      if (!t) return;
      var now = Date.now();
      taps.push(now);
      taps = taps.filter(function (x) { return now - x < 4000; });
      if (taps.length < 7) return;
      taps = [];
      var on = !own();
      setOwn(on);
      if (on) setTimeout(paint, 80);
      try { b.toast(on ? 'الأكتر اتفعّل على الجهاز ده' : 'الأكتر اتقفل على الجهاز ده'); } catch (err) {}
    }, true);
  }

  /* ---------- تاب «أكتر»: لصاحب الأبلكيشن بس، والحاجات المتقدمة مخفية ---------- */
  var ADV = ['ألعاب', 'بينا وعلاقتنا', 'ذكاء', 'لمسات'];
  function own() { try { return localStorage.getItem('v3_owner') === '1'; } catch (e) { return false; } }
  function advOn() { try { return localStorage.getItem('v3_adv') === '1'; } catch (e) { return false; } }
  function setOwn(on) { try { localStorage.setItem('v3_owner', on ? '1' : '0'); } catch (e) {} applyTab(); }
  function setAdv(on) { try { localStorage.setItem('v3_adv', on ? '1' : '0'); } catch (e) {} applyAdv(); }

  function applyTab() {
    var show = own();
    var tb = document.getElementById('tab-more');
    if (tb) tb.style.display = show ? '' : 'none';
    document.documentElement.classList.toggle('v3more', show);
    if (!show) {
      var w = document.getElementById('v3more'); if (w) w.remove();
      var sc = document.getElementById('scr-more');
      if (sc && !sc.hidden) { var c = document.getElementById('tab-chat'); if (c) c.click(); }
    } else {
      setTimeout(paint, 40);
    }
  }

  function applyAdv() {
    var box = document.getElementById('more'); if (!box) return;
    var on = advOn();
    Array.prototype.forEach.call(box.children, function (el) {
      if (!el.classList || !el.classList.contains('f2grp')) return;
      var hide = !on && ADV.indexOf((el.textContent || '').trim()) >= 0;
      el.style.display = hide ? 'none' : '';
      var nx = el.nextElementSibling;
      if (nx && nx.getAttribute && nx.getAttribute('data-grid') === '1') nx.style.display = hide ? 'none' : '';
    });
    var bar = document.getElementById('v3advbar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'v3advbar';
      bar.style.cssText = 'display:flex;align-items:center;gap:8px;margin:4px 0 10px;font-size:11.5px;color:var(--ink2)';
      box.insertBefore(bar, box.firstChild);
    }
    bar.innerHTML = '<span style="flex:1">' + (on ? 'كل الحاجات ظاهرة' : 'الحاجات المتقدمة مخفية') + '</span>' +
      '<button id="v3advt" style="background:#f7e9ee;color:var(--rose2);border-radius:10px;padding:6px 12px;font-weight:600">' + (on ? 'خبّيها' : 'وريني كل حاجة') + '</button>';
    document.getElementById('v3advt').onclick = function () { setAdv(!advOn()); paint(); };
  }

  /* ---------- شاشة «أكتر»: نضيف مجموعاتنا بعد ما الكود القديم يرسم ---------- */
  /* ---------- شاشة «أكتر»: نضيف مجموعاتنا بعد ما الكود القديم يرسم ---------- */
  function paint() {
    if (!own()) return;
    var box = document.getElementById('more');
    if (!box) return;
    var old = document.getElementById('v3more');
    if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.id = 'v3more';
    var h = '';
    GROUPS.forEach(function (g) {
      var items = F.filter(function (f) { return f.g === g; }).sort(function (a, b) { return a.id - b.id; });
      if (!items.length) return;
      h += '<div class="f2grp" data-g="1">' + B.esc(g) + '</div><div class="f2grid" data-grid="1">' +
        items.map(function (f) {
          return '<button class="f2tile" data-f="' + f.id + '" data-t="' + B.esc(f.t) + '"><span class="f2num">' + f.id + '</span><span class="f2t">' + B.esc(f.t) + '</span></button>';
        }).join('') + '</div>';
    });
    if (!h) return;
    wrap.innerHTML = h;
    wrap.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-f]') : null;
      if (t) V3.open(parseInt(t.dataset.f, 10));
    });
    box.appendChild(wrap);
    applyAdv();
  }
  function watchMore() {
    var box = document.getElementById('more');
    if (!box) { setTimeout(watchMore, 700); return; }
    new MutationObserver(function () { applyTab(); if (!document.getElementById('v3more')) setTimeout(paint, 30); else applyAdv(); })
      .observe(box, { childList: true });
    applyTab();
  }

  function load(i) {
    if (i >= V3.FILES.length) return;
    var s = document.createElement('script');
    s.src = V3.FILES[i] + '?v=' + Date.now();
    s.async = false;
    s.onload = s.onerror = function () { setTimeout(function () { load(i + 1); }, 0); };
    document.head.appendChild(s);
  }

  function wait() {
    if (window.B2 && window.B2.S) { boot(window.B2); watchMore(); return; }
    setTimeout(wait, 150);
  }
  wait();
})();
