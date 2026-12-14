/* بينا — 201-220: السرعة والخفة. */
(function () {
  'use strict';
  var V = window.V3; if (!V) return;
  var STAT = V.stat = { up: 0, saved: 0, held: 0, thumbs: 0 };

  /* ---------- مخزن على الجهاز ---------- */
  var DB = null;
  function db() {
    if (DB) return Promise.resolve(DB);
    return new Promise(function (res, rej) {
      var r = indexedDB.open('beina3', 1);
      r.onupgradeneeded = function () {
        var d = r.result;
        ['thumbs', 'log', 'bk', 'misc'].forEach(function (n) { if (!d.objectStoreNames.contains(n)) d.createObjectStore(n); });
      };
      r.onsuccess = function () { DB = r.result; res(DB); };
      r.onerror = function () { rej(r.error); };
    });
  }
  function put(store, k, v) { return db().then(function (d) { return new Promise(function (res) { var t = d.transaction(store, 'readwrite'); t.objectStore(store).put(v, k); t.oncomplete = function () { res(true); }; t.onerror = function () { res(false); }; }); }).catch(function () { return false; }); }
  function get(store, k) { return db().then(function (d) { return new Promise(function (res) { var t = d.transaction(store, 'readonly'); var q = t.objectStore(store).get(k); q.onsuccess = function () { res(q.result); }; q.onerror = function () { res(null); }; }); }).catch(function () { return null; }); }
  function all(store) { return db().then(function (d) { return new Promise(function (res) { var t = d.transaction(store, 'readonly'), s = t.objectStore(store), ks = [], vs = []; var c = s.openCursor(); c.onsuccess = function (e) { var cur = e.target.result; if (cur) { ks.push(cur.key); vs.push(cur.value); cur.continue(); } else res({ keys: ks, values: vs }); }; c.onerror = function () { res({ keys: [], values: [] }); }; }); }).catch(function () { return { keys: [], values: [] }; }); }
  function del(store, k) { return db().then(function (d) { return new Promise(function (res) { var t = d.transaction(store, 'readwrite'); t.objectStore(store).delete(k); t.oncomplete = function () { res(true); }; }); }).catch(function () { return false; }); }
  function wipe(store) { return db().then(function (d) { return new Promise(function (res) { var t = d.transaction(store, 'readwrite'); t.objectStore(store).clear(); t.oncomplete = function () { res(true); }; }); }).catch(function () { return false; }); }
  V.put = put; V.get = get; V.all = all; V.del = del; V.wipe = wipe;

  /* ---------- 202 + 211: ضغط قبل الرفع ---------- */
  function shrinkBlob(blob, max, q) {
    return new Promise(function (res, rej) {
      var img = new Image(), u = URL.createObjectURL(blob);
      img.onload = function () {
        try {
          var s = Math.min(1, max / Math.max(img.width, img.height));
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(u);
          c.toBlob(function (b) { b ? res(b) : rej(new Error('blob')); }, 'image/jpeg', q);
        } catch (e) { URL.revokeObjectURL(u); rej(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(u); rej(new Error('img')); };
      img.src = u;
    });
  }
  function maybeCompress(file, opts) {
    var isImg = file && file.type && file.type.indexOf('image/') === 0;
    if (!isImg || file.type === 'image/gif') return Promise.resolve(file);
    var wantJpeg = V.ls('jpeg', 1) !== 0;
    if (!wantJpeg && file.size < 600 * 1024) return Promise.resolve(file);
    var max = file.size > 1200 * 1024 ? 1100 : 1400;
    return shrinkBlob(file, max, 0.72).then(function (b) {
      if (b.size < file.size) {
        STAT.up++; STAT.saved += (file.size - b.size);
        try { localStorage.setItem('v3_up', JSON.stringify({ n: STAT.up, s: STAT.saved })); } catch (e) {}
        var nm = (file.name || 'photo').replace(/\.[a-z0-9]+$/i, '') + '.jpg';
        try { return new File([b], nm, { type: 'image/jpeg' }); } catch (e) { b.name = nm; return b; }
      }
      return file;
    }).catch(function () { return file; });
  }
  function hookUpload() {
    var tries = 0;
    (function tick() {
      var sb = V.B && V.B.S && V.B.S.sb;
      if (!sb || !sb.storage) { if (tries++ < 120) setTimeout(tick, 500); return; }
      try {
        var proto = Object.getPrototypeOf(sb.storage.from('media'));
        if (!proto || proto.__v3hook || typeof proto.upload !== 'function') return;
        var orig = proto.upload;
        proto.upload = function (path, file, opts) {
          var self = this, args = arguments;
          return maybeCompress(file, opts).then(function (f) {
            args[1] = f;
            return orig.apply(self, args);
          });
        };
        proto.__v3hook = 1;
      } catch (e) { console.error('v3 upload', e); }
    })();
  }
  try { var st = JSON.parse(localStorage.getItem('v3_up') || '{}'); STAT.up = st.n || 0; STAT.saved = st.s || 0; } catch (e) {}

  /* ---------- 201 + 203: صور أسرع + صورة صغيرة ---------- */
  function pathOf(src) {
    var m = /\/media\/([^?]+)/.exec(src || '');
    return m ? decodeURIComponent(m[1]) : '';
  }
  function enhanceImg(img) {
    if (img.dataset.v3i) return; img.dataset.v3i = '1';
    try { img.loading = 'lazy'; img.decoding = 'async'; } catch (e) {}
    var p = pathOf(img.src);
    if (!p) return;
    get('thumbs', p).then(function (b) {
      if (!b) return;
      try {
        var u = URL.createObjectURL(b);
        img.style.backgroundImage = 'url(' + u + ')';
        img.style.backgroundSize = 'cover';
        img.style.backgroundPosition = 'center';
        STAT.thumbs++;
      } catch (e) {}
    });
    if (!img.complete) {
      img.addEventListener('load', function once() {
        img.removeEventListener('load', once);
        try {
          if (img.naturalWidth < 700) return;
          var c = document.createElement('canvas');
          var s = 360 / img.naturalWidth;
          c.width = 360; c.height = Math.max(1, Math.round(img.naturalHeight * s));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          c.toBlob(function (bl) { if (bl) put('thumbs', p, bl); }, 'image/jpeg', 0.6);
        } catch (e) {}
      });
    }
  }
  function sweepImgs() { V.qq('#msgs img').forEach(enhanceImg); }

  /* ---------- 206: الفيديو لما تشوفه ---------- */
  var vio = null;
  function videoSetup() {
    if (!vio) vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (v.dataset.v3src && !v.getAttribute('src')) { v.src = v.dataset.v3src; delete v.dataset.v3src; }
        } else if (v.getAttribute('src') && v.paused && !v.dataset.v3held) {
          v.dataset.v3src = v.getAttribute('src');
          v.removeAttribute('src'); v.load();
          v.dataset.v3held = '1'; STAT.held++;
        }
      });
    }, { rootMargin: '400px' });
    V.qq('#msgs video').forEach(function (v) {
      if (v.dataset.v3v) return; v.dataset.v3v = '1';
      try { v.preload = 'none'; } catch (e) {}
      vio.observe(v);
    });
  }

  /* ---------- 204 + 219: سقف الرسم ---------- */
  var revealed = 0;
  function capN() { var n = parseInt(V.ls('cap', 40), 10); return isNaN(n) ? 40 : n; }
  function collapse() {
    var box = document.getElementById('msgs'); if (!box) return;
    var lim = capN();
    var kids = Array.prototype.slice.call(box.children).filter(function (k) { return k.id !== 'v3more-msgs'; });
    if (!lim || kids.length <= lim + revealed) {
      kids.forEach(function (k) { if (k.style.display === 'none') k.style.display = ''; });
      var b0 = document.getElementById('v3more-msgs'); if (b0) b0.remove();
      return;
    }
    var cut = kids.length - (lim + revealed);
    kids.forEach(function (k, i) {
      if (i < cut) { if (k.style.display !== 'none') k.style.display = 'none'; }
      else if (k.style.display === 'none') k.style.display = '';
    });
    var btn = document.getElementById('v3more-msgs');
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'v3more-msgs'; btn.className = 'add';
      btn.style.cssText = 'display:block;width:100%;margin:8px 0';
      box.insertBefore(btn, box.firstChild);
    }
    btn.textContent = 'شوف ' + Math.min(lim, cut) + ' رسالة أقدم — فاضل ' + cut;
    btn.onclick = function () {
      var h = box.scrollHeight;
      revealed += lim;
      collapse();
      box.scrollTop = box.scrollTop + (box.scrollHeight - h);
    };
  }

  /* ---------- 207: تحميل واضح ---------- */
  V.css('.v3sk{display:flex;flex-direction:column;gap:10px;padding:14px}' +
    '.v3sk i{display:block;height:44px;border-radius:14px;background:linear-gradient(90deg,#f3e8e0 25%,#faf3ec 50%,#f3e8e0 75%);background-size:200% 100%;animation:v3sh 1.2s linear infinite}' +
    '.v3sk i:nth-child(2){width:70%;align-self:flex-end}.v3sk i:nth-child(3){width:55%}' +
    '@keyframes v3sh{from{background-position:200% 0}to{background-position:-200% 0}}' +
    '@media (prefers-reduced-motion:reduce){.v3sk i{animation:none}}');
  function skeleton() {
    var box = document.getElementById('msgs');
    if (!box || box.dataset.v3sk) return;
    if (box.children.length) return;
    var app = document.getElementById('app');
    if (!app || app.hidden) return;
    box.dataset.v3sk = '1';
    var d = document.createElement('div');
    d.className = 'v3sk'; d.id = 'v3sk';
    d.innerHTML = '<i></i><i></i><i></i>';
    box.appendChild(d);
    var t = setInterval(function () {
      if (box.children.length > 1 || !d.parentNode) { clearInterval(t); d.remove(); delete box.dataset.v3sk; }
    }, 250);
    setTimeout(function () { clearInterval(t); if (d.parentNode) d.remove(); delete box.dataset.v3sk; }, 6000);
  }

  /* ---------- 208: إرسال فوري ---------- */
  V.css('.v3send{position:fixed;bottom:calc(96px + var(--safe-b));right:50%;transform:translateX(50%);background:rgba(141,61,78,.92);color:#fff;font-size:12px;padding:7px 14px;border-radius:14px;z-index:40;pointer-events:none;opacity:0;transition:opacity .2s}' +
    '.v3send.on{opacity:1}');
  var sendPill = null, sendT = null;
  function flashSend(txt) {
    if (V.ls('instant', 1) === 0) return;
    if (!sendPill) { sendPill = document.createElement('div'); sendPill.className = 'v3send'; document.body.appendChild(sendPill); }
    sendPill.textContent = txt || '✈️ بيتبعت…';
    sendPill.classList.add('on');
    clearTimeout(sendT);
    sendT = setTimeout(function () { if (sendPill) sendPill.classList.remove('on'); }, 1600);
  }

  /* ---------- 209 + 210: طابور وإعادة محاولة ---------- */
  function queueRows() { try { return JSON.parse(localStorage.getItem('outbox') || '[]'); } catch (e) { return []; } }
  var retryAt = 0;
  function retryNow(force) {
    var q = queueRows();
    if (!q.length || navigator.onLine === false) return Promise.resolve(0);
    if (!force && Date.now() - retryAt < 20000) return Promise.resolve(0);
    retryAt = Date.now();
    var sb = V.sb(); if (!sb) return Promise.resolve(0);
    var ok = 0, rest = [];
    return q.reduce(function (p, row) {
      return p.then(function () {
        return sb.from('messages').insert(row).then(function (r) {
          if (r.error) rest.push(row); else ok++;
        }).catch(function () { rest.push(row); });
      });
    }, Promise.resolve()).then(function () {
      localStorage.setItem('outbox', JSON.stringify(rest));
      if (ok) V.toast('اتبعت ' + ok + ' رسالة كانت مستنية');
      return ok;
    });
  }

  /* ---------- 215: مؤشر الاتصال ---------- */
  V.css('.v3conn{position:fixed;top:0;right:0;left:0;z-index:60;background:#b34242;color:#fff;font-size:12px;text-align:center;padding:calc(4px + var(--safe-t)) 10px 4px;display:none}' +
    '.v3conn.on{display:block}.v3conn.ok{background:#2f7d4f}');
  var connBar = null;
  function conn(state) {
    if (!connBar) { connBar = document.createElement('div'); connBar.className = 'v3conn'; document.body.appendChild(connBar); }
    if (state === 'off') { connBar.textContent = 'مفيش نت — اللي بتكتبه بيتحفظ ويتبعت لوحده'; connBar.className = 'v3conn on'; }
    else if (state === 'back') { connBar.textContent = 'رجع النت ✓'; connBar.className = 'v3conn on ok'; setTimeout(function () { connBar.className = 'v3conn'; }, 2200); }
    else connBar.className = 'v3conn';
  }

  /* ---------- 216: إعادة اتصال صامتة ---------- */
  function checkFresh() {
    var sb = V.sb(); if (!sb || !V.room()) return;
    sb.from('messages').select('id').eq('room', V.room()).order('created_at', { ascending: false }).limit(1).then(function (r) {
      var row = (r.data || [])[0]; if (!row) return;
      var box = document.getElementById('msgs'); if (!box) return;
      var has = box.querySelector('[data-id="' + row.id + '"]') || V.msgs().some(function (m) { return m.id === row.id; });
      if (!has) chip('في رسالة جديدة — اضغط للتحديث');
    }).catch(function () {});
  }
  var chipEl = null;
  function chip(t) {
    if (chipEl) chipEl.remove();
    chipEl = document.createElement('button');
    chipEl.className = 'add';
    chipEl.style.cssText = 'position:fixed;top:calc(58px + var(--safe-t));right:50%;transform:translateX(50%);z-index:45;background:var(--rose2);color:#fff';
    chipEl.textContent = t;
    chipEl.onclick = function () { location.reload(); };
    document.body.appendChild(chipEl);
    setTimeout(function () { if (chipEl) { chipEl.remove(); chipEl = null; } }, 12000);
  }

  /* ---------- 205 + 214: كاش الجهاز ---------- */
  function mediaCache() { return ('caches' in window) ? caches.open('beina-media-v1') : Promise.resolve(null); }
  function cacheInfo() {
    var out = { n: 0, bytes: 0 };
    return mediaCache().then(function (c) {
      if (!c) return out;
      return c.keys().then(function (ks) {
        out.n = ks.length;
        return Promise.all(ks.slice(0, 200).map(function (k) {
          return c.match(k).then(function (r) { return r ? r.clone().blob().then(function (b) { out.bytes += b.size; }).catch(function () {}) : null; }).catch(function () {});
        }));
      }).then(function () { return out; });
    }).catch(function () { return out; });
  }
  function clearCaches() {
    var before = 0;
    return cacheInfo().then(function (ci) {
      before = ci.bytes + (function () { var t = 0; try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('msgs_') === 0) t += (localStorage.getItem(k) || '').length; }); } catch (e) {} return t; })();
      var jobs = [wipe('thumbs')];
      if ('caches' in window) jobs.push(caches.delete('beina-media-v1'));
      try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('msgs_') === 0) localStorage.removeItem(k); }); } catch (e) {}
      return Promise.all(jobs).then(function () { return before; });
    });
  }

  /* ---------- 217 + 218: نعومة ---------- */
  function smooth(on) {
    var id = 'v3smooth';
    var e = document.getElementById(id);
    if (!on) { if (e) e.remove(); return; }
    if (e) return;
    var s = document.createElement('style'); s.id = id;
    s.textContent = '#msgs{scroll-behavior:smooth;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}' +
      '#msgs .row,#msgs .bub,#msgs .day{content-visibility:auto;contain-intrinsic-size:auto 64px}' +
      '.tabs button,.screen{transition:opacity .18s ease}' +
      '@media (prefers-reduced-motion:reduce){#msgs{scroll-behavior:auto}}';
    document.head.appendChild(s);
  }

  /* ---------- تشغيل ---------- */
  V.when(function () {
    hookUpload();
    smooth(V.ls('smooth', 1) !== 0);
    if (V.ls('lazyimg', 1) !== 0) {
      var box = document.getElementById('msgs');
      if (box) V.onChange(box, function () { sweepImgs(); videoSetup(); collapse(); skeleton(); });
      setTimeout(function () { sweepImgs(); videoSetup(); }, 800);
    }
    window.addEventListener('online', function () {
      conn('back');
      setTimeout(function () { retryNow(); checkFresh(); }, 3000);
    });
    window.addEventListener('offline', function () { conn('off'); });
    if (navigator.onLine === false) conn('off');
    setInterval(function () { retryNow(); }, 25000);
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('#btn-send') : null;
      if (t && !t.disabled) flashSend();
    }, true);
    setTimeout(skeleton, 400);
  });

  /* ================= الشاشات ================= */
  V.reg(201, 'صور أسرع', 'السرعة', function () {
    V.wrap('صور أسرع', 'الصور مش بتتحمّل غير وهي داخلة الشاشة', function (s) {
      var imgs = V.qq('#msgs img');
      var lazy = imgs.filter(function (i) { return i.loading === 'lazy'; }).length;
      s.body.innerHTML = V.card('الحالة', '<div class="v3k"><span>صور في الشات</span><b>' + V.nf.format(imgs.length) + '</b></div>' +
        '<div class="v3k"><span>بتتحمّل عند الظهور</span><b class="v3ok">' + V.nf.format(lazy) + '</b></div>' +
        '<div class="v3k"><span>جودة الرسم</span><b>async</b></div>') +
        V.card('عايز تسرّعها أكتر؟', V.note('الصور القديمة اللي بره الشاشة مش بتترسم ولا بتتحمّل، فالسكرول بيفضل خفيف.') +
          V.btn('حسّن الصور اللي في الشات دلوقتي', 'v3i1')) +
        V.note('الصورة الأصلية بتفضل زي ما هي لما تفتحها باللمس الطويل — اللي بيتغير هو التحميل بس.');
      document.getElementById('v3i1').onclick = function () { sweepImgs(); V.toast('اتظبطت'); };
    });
  });

  V.reg(202, 'ضغط قبل الرفع', 'السرعة', function () {
    V.wrap('ضغط قبل الرفع', 'الصورة بتتصغّر على الموبايل قبل ما تطلع للسيرفر', function (s) {
      s.body.innerHTML = V.card('اللي اتحفظ', '<div class="v3k"><span>صور اتضغطت</span><b>' + V.nf.format(STAT.up) + '</b></div>' +
        '<div class="v3k"><span>حجم اتوفّر</span><b class="v3ok">' + V.bytes(STAT.saved) + '</b></div>') +
        V.card('التفاصيل', V.note('الصورة الكبيرة بتتصغّر لأقصى عرض ١٤٠٠ بكسل وجودة ٠.٧٢، والصور اللي أكبر من ميجا بتتصغّر لـ١١٠٠. الصغيرة بتتبعت زي ما هي.')) +
        V.note('ده بيوفر نت ومساحة على حساب جودة مش باينة على الموبايل.');
    });
  });

  V.reg(203, 'صورة صغيرة في الشات', 'السرعة', function () {
    V.wrap('صورة صغيرة في الشات', 'بدل ما كل صورة تتحمّل كاملة كل مرة', function (s) {
      V.all('thumbs').then(function (r) {
        var bytes = (r.values || []).reduce(function (a, b) { return a + (b && b.size ? b.size : 0); }, 0);
        s.body.innerHTML = V.card('على الجهاز', '<div class="v3k"><span>صور مصغّرة محفوظة</span><b>' + V.nf.format((r.keys || []).length) + '</b></div>' +
          '<div class="v3k"><span>مساحتها</span><b>' + V.bytes(bytes) + '</b></div>') +
          V.card('إزاي بتشتغل', V.note('أول ما تشوف صورة، الأبلكيشن بيعمل منها نسخة ٣٦٠ بكسل ويحفظها على جهازك. المرة الجاية الصورة بتظهر فوراً وهي بتكمّل تحميل.')) +
          V.btn('امسح المصغّرات', 'v3t1');
        document.getElementById('v3t1').onclick = function () { V.wipe('thumbs').then(function () { V.toast('اتمسحت'); s.el.remove(); }); };
      });
    });
  });

  V.reg(204, 'تحميل الرسايل القديمة', 'السرعة', function () {
    V.wrap('تحميل الرسايل القديمة', 'الشات بيفتح على آخر رسايل بس', function (s) {
      var box = document.getElementById('msgs');
      var total = box ? box.children.length : 0;
      var hidden = box ? V.qq('#msgs > *').filter(function (k) { return k.style.display === 'none'; }).length : 0;
      s.body.innerHTML = V.card('دلوقتي', '<div class="v3k"><span>رسايل في الشات</span><b>' + V.nf.format(total) + '</b></div>' +
        '<div class="v3k"><span>مخفي لحد ما تطلبه</span><b>' + V.nf.format(hidden) + '</b></div>' +
        '<div class="v3k"><span>بيظهر</span><b>' + V.nf.format(capN()) + ' رسالة</b></div>') +
        '<div class="card"><p class="card__t">كام رسالة تظهر أول ما تفتح؟</p><div class="f2sw">' +
        [20, 40, 80, 0].map(function (n) { return '<button data-c="' + n + '" class="' + (capN() === n ? 'on' : '') + '">' + (n ? V.nf.format(n) : 'الكل') + '</button>'; }).join('') +
        '</div>' + V.note('لو الشات طويل، الأول بيتخفي وبيدخل الشات بسرعة. بتدوس «شوف رسايل أقدم» في أول الشات عشان تنزّل دفعة تانية.') + '</div>';
      V.qq('[data-c]', s.body).forEach(function (b) {
        b.onclick = function () {
          V.lss('cap', parseInt(b.dataset.c, 10));
          revealed = 0; collapse();
          V.toast('اتظبط'); s.el.remove();
        };
      });
    });
  });

  V.reg(205, 'كاش الصور على الجهاز', 'السرعة', function () {
    V.wrap('كاش الصور على الجهاز', 'الصور اللي شفتها بتفضل على جهازك', function (s) {
      s.body.innerHTML = '<p class="f2hint">بحسب…</p>';
      cacheInfo().then(function (c) {
        s.body.innerHTML = V.card('الكاش', '<div class="v3k"><span>صور محفوظة على الجهاز</span><b>' + V.nf.format(c.n) + '</b></div>' +
          '<div class="v3k"><span>مساحتها</span><b>' + V.bytes(c.bytes) + '</b></div>') +
          V.card('إيه اللي بيتحفظ', V.note('الصور والفويس اللي بتبان في الشات بتتحفظ على جهازك، فبتفتح فوراً وبتشتغل حتى لو النت قطع. اللي ما شفتوش مش بيتحفظ.')) +
          V.note('الكاش ده على الجهاز ده بس. لو مسحته الصور هتنزل تاني من السيرفر.');
      });
    });
  });

  V.reg(206, 'الفيديو مش بيتحمّل لوحده', 'السرعة', function () {
    V.wrap('الفيديو مش بيتحمّل لوحده', 'الفيديو بيبدأ يتحمّل لما تقرّب منه بس', function (s) {
      var vids = V.qq('#msgs video');
      var held = vids.filter(function (v) { return v.dataset.v3held === '1' || v.dataset.v3src; }).length;
      s.body.innerHTML = V.card('الحالة', '<div class="v3k"><span>فيديوهات في الشات</span><b>' + V.nf.format(vids.length) + '</b></div>' +
        '<div class="v3k"><span>متوقّف لحد ما تشوفه</span><b class="v3ok">' + V.nf.format(held) + '</b></div>') +
        V.card('ليه', V.note('الفيديو بياكل نت كتير. عشان كده مش بيتحمّل غير لما تقرّب منه في الشات، وبيسيب مكانه محجوز عشان الشات ما ينطّش.')) +
        V.note('لو الفيديو شغال مش بيتوقف — بنوقّف اللي مش شغال بس.');
    });
  });

  V.reg(207, 'تحميل واضح', 'السرعة', function () {
    V.wrap('تحميل واضح', 'بدل الشاشة الفاضية', function (s) {
      s.body.innerHTML = V.card('إيه اللي بيحصل', V.note('وانت بتفتح الشات، بتشوف مكان الرسايل بشكل خفيف بدل ما تكون فاضية، ولما الرسايل توصل بتتحول لها على طول.')) +
        V.btn('شوف الشكل', 'v3sk1') + V.note('الشكل بيختفي لوحده في أقل من ثانية على نت عادي.');
      document.getElementById('v3sk1').onclick = function () {
        var box = document.getElementById('msgs');
        if (!box) return;
        var d = document.createElement('div'); d.className = 'v3sk'; d.innerHTML = '<i></i><i></i><i></i>';
        box.appendChild(d);
        setTimeout(function () { d.remove(); }, 1600);
      };
    });
  });

  V.reg(208, 'إرسال فوري', 'السرعة', function () {
    V.wrap('إرسال فوري', 'بتحس إن الرسالة طلعت في نفس اللحظة', function (s) {
      var on = V.ls('instant', 1) !== 0;
      s.body.innerHTML = V.card('الحالة', '<div class="v3k"><span>إشارة الإرسال</span><b class="' + (on ? 'v3ok' : '') + '">' + (on ? 'شغالة' : 'مقفولة') + '</b></div>') +
        V.card('إزاي', V.note('أول ما تدوس إرسال، الكلام بيتشال من مكان الكتابة على طول وبتظهر علامة «بيتبعت». الرسالة بتوصل في الخلفية، ولو النت قطع بتتحفظ وتتبعت لوحدها.')) +
        '<div class="card"><p class="card__t">العلامة</p><div class="f2sw"><button data-i="1" class="' + (on ? 'on' : '') + '">شغالة</button><button data-i="0" class="' + (on ? '' : 'on') + '">مقفولة</button></div></div>';
      V.qq('[data-i]', s.body).forEach(function (b) { b.onclick = function () { V.lss('instant', b.dataset.i === '1' ? 1 : 0); V.toast('اتظبط'); s.el.remove(); }; });
    });
  });

  V.reg(209, 'إعادة محاولة لو النت قطع', 'السرعة', function () {
    V.wrap('إعادة محاولة لو النت قطع', 'الرسالة مش بتضيع لما الشبكة تهز', function (s) {
      var q = queueRows();
      s.body.innerHTML = V.card('دلوقتي', '<div class="v3k"><span>النت</span><b class="' + (navigator.onLine ? 'v3ok' : 'v3bad') + '">' + (navigator.onLine ? 'شغال' : 'قاطع') + '</b></div>' +
        '<div class="v3k"><span>رسايل مستنية</span><b>' + V.nf.format(q.length) + '</b></div>') +
        V.card('إزاي', V.note('الأبلكيشن بيحاول يبعت تاني كل ما النت يرجع، وكمان كل نص دقيقة لو فيه حاجة مستنية. اللي اتبعت بيتشال من الطابور.')) +
        V.btn('جرّب المحاولة دلوقتي', 'v3r1');
      document.getElementById('v3r1').onclick = function () {
        retryNow(true).then(function (n) { V.toast(n ? 'اتبعت ' + n : 'مفيش حاجة مستنية'); s.el.remove(); });
      };
    });
  });

  V.reg(210, 'طابور الأوفلاين', 'السرعة', function () {
    V.wrap('طابور الأوفلاين', 'اللي كتبته من غير نت', function (s) {
      function paint() {
        var q = queueRows();
        s.body.innerHTML = (q.length ? V.card('مستني ' + V.nf.format(q.length) + ' رسالة',
          q.map(function (r) { return '<div class="v3k"><span>' + V.esc(String(r.body || 'رسالة').slice(0, 40)) + '</span><b>' + V.esc(r.kind || 'text') + '</b></div>'; }).join('') +
          V.btn('ابعتهم دلوقتي', 'v3q1')) : V.card('فاضي', V.note('مفيش رسالة مستنية — كل حاجة اتبعتت.'))) +
          V.note('ده بيحصل لما النت يقطع وانت بتكتب. الرسالة بتتحفظ على جهازك وبتتبعت لوحدها أول ما يرجع.');
        var b = document.getElementById('v3q1');
        if (b) b.onclick = function () { retryNow(true).then(paint); };
      }
      paint();
    });
  });

  V.reg(211, 'صيغة أخف للصور', 'السرعة', function () {
    V.wrap('صيغة أخف للصور', 'الصور بتتحول JPEG قبل الرفع', function (s) {
      var on = V.ls('jpeg', 1) !== 0;
      s.body.innerHTML = V.card('الحالة', '<div class="v3k"><span>تحويل الصور لـJPEG</span><b class="' + (on ? 'v3ok' : '') + '">' + (on ? 'شغال' : 'مقفول') + '</b></div>') +
        '<div class="card"><p class="card__t">عايزه؟</p><div class="f2sw"><button data-j="1" class="' + (on ? 'on' : '') + '">شغال</button><button data-j="0" class="' + (on ? '' : 'on') + '">مقفول</button></div>' +
        V.note('JPEG بيطلع أصغر من PNG بكتير لنفس الصورة. لو قفلته، الصور بتتبعت بصيغتها الأصلية.') + '</div>';
      V.qq('[data-j]', s.body).forEach(function (b) { b.onclick = function () { V.lss('jpeg', b.dataset.j === '1' ? 1 : 0); V.toast('اتظبط'); s.el.remove(); }; });
    });
  });

  V.reg(212, 'تحميل عند الطلب', 'السرعة', function () {
    V.wrap('تحميل عند الطلب', 'شاشات الأكتر بتتبني وقت ما تفتحها', function (s) {
      var loaded = V.FILES.filter(function (f) { return !!document.querySelector('script[src^="' + f + '"]'); });
      s.body.innerHTML = V.card('الملفات', '<div class="v3k"><span>ملفات الأبلكيشن</span><b>' + V.nf.format(loaded.length + 1) + ' من ' + V.nf.format(V.FILES.length + 1) + '</b></div>' +
        '<div class="v3k"><span>شاشات مبنية دلوقتي</span><b>' + V.nf.format(document.querySelectorAll('.sheet').length) + '</b></div>') +
        V.card('إزاي', V.note('كل شاشة في «أكتر» بتتبني لحظة ما تفتحها، مش مع فتح الأبلكيشن. يعني فتحة الأبلكيشن مش بتستنى ٣٠٠ حاجة.')) +
        V.note('الملفات نفسها صغيرة ومقسمة، عشان أي تعديل ينزل من غير ما الأبلكيشن كله يتنزّل تاني.');
    });
  });

  V.reg(213, 'حجم الأبلكيشن', 'السرعة', function () {
    V.wrap('حجم الأبلكيشن', 'اللي بيتحمّل على جهازك فعلاً', function (s) {
      var rows = (performance.getEntriesByType ? performance.getEntriesByType('resource') : []).filter(function (r) {
        return r.name.indexOf(location.origin) === 0 && /\.(js|css|html|webmanifest)(\?|$)/.test(r.name);
      });
      var total = rows.reduce(function (a, r) { return a + (r.transferSize || 0); }, 0);
      var cached = rows.filter(function (r) { return (r.transferSize || 0) === 0; }).length;
      s.body.innerHTML = V.card('القياس', '<div class="v3k"><span>ملفات</span><b>' + V.nf.format(rows.length) + '</b></div>' +
        '<div class="v3k"><span>نزل من النت دلوقتي</span><b>' + V.bytes(total) + '</b></div>' +
        '<div class="v3k"><span>جه من الكاش</span><b class="v3ok">' + V.nf.format(cached) + '</b></div>') +
        V.card('أكبر ملف', (rows.slice().sort(function (a, b) { return (b.transferSize || 0) - (a.transferSize || 0); }).slice(0, 5).map(function (r) {
          return '<div class="v3k"><span>' + V.esc(r.name.split('/').pop().split('?')[0]) + '</span><b>' + V.bytes(r.transferSize || 0) + '</b></div>';
        }).join('') || V.note('مفيش قياس'))) +
        V.note('جيت هاب بيبعتها مضغوطة، فالحجم الحقيقي على الشبكة أصغر من حجم الملف.');
    });
  });

  V.reg(214, 'تنضيف الكاش', 'السرعة', function () {
    V.wrap('تنضيف الكاش', 'بنشيل اللي مش محتاجينه', function (s) {
      s.body.innerHTML = '<p class="f2hint">بحسب…</p>';
      Promise.all([cacheInfo(), V.all('thumbs')]).then(function (r) {
        var tb = (r[1].values || []).reduce(function (a, b) { return a + (b && b.size ? b.size : 0); }, 0);
        s.body.innerHTML = V.card('على الجهاز', '<div class="v3k"><span>صور في الكاش</span><b>' + V.bytes(r[0].bytes) + '</b></div>' +
          '<div class="v3k"><span>صور مصغّرة</span><b>' + V.bytes(tb) + '</b></div>' +
          '<div class="v3k"><span>نسخ الرسايل المحفوظة</span><b>' + V.nf.format(Object.keys(localStorage).filter(function (k) { return k.indexOf('msgs_') === 0; }).length) + '</b></div>') +
          V.card('التنضيف', V.note('بيمسح الكاش المحلي بس — الرسايل والصور على السيرفر مش بتتأثر، وهتنزل تاني لو احتجتها.') +
            V.btn('نضّف دلوقتي', 'v3c1', 'background:#fdeaea;color:#b34242')) +
          V.note('النسخة الاحتياطية (261) مش بتتمسح بالتنضيف.');
        document.getElementById('v3c1').onclick = function () {
          clearCaches().then(function (freed) { V.toast('اتنضف — حوالي ' + V.bytes(freed)); s.el.remove(); });
        };
      });
    });
  });

  V.reg(215, 'مؤشر الاتصال', 'السرعة', function () {
    V.wrap('مؤشر الاتصال', 'بتعرف إن النت قطع من غير ما تخمّن', function (s) {
      s.body.innerHTML = V.card('دلوقتي', '<div class="v3k"><span>الشبكة</span><b class="' + (navigator.onLine ? 'v3ok' : 'v3bad') + '">' + (navigator.onLine ? 'متصل' : 'قاطع') + '</b></div>' +
        '<div class="v3k"><span>نوع الاتصال</span><b>' + V.esc((navigator.connection && navigator.connection.effectiveType) || 'مش معروف') + '</b></div>') +
        V.card('إزاي بيبان', V.note('لما النت يقطع، بيظهر شريط أحمر فوق: «مفيش نت — اللي بتكتبه بيتحفظ ويتبعت لوحده». لما يرجع، الشريط بيبقى أخضر ثانيتين وبعدين يختفي.')) +
        V.note('ده بيقرا حالة الشبكة من الجهاز. لو الشبكة واصلة بس النت واقف، الأبلكيشن بيعرف من فشل الإرسال.');
    });
  });

  V.reg(216, 'إعادة اتصال صامتة', 'السرعة', function () {
    V.wrap('إعادة اتصال صامتة', 'الأبلكيشن بيرجع لوحده بعد ما النت يرجع', function (s) {
      s.body.innerHTML = V.card('إيه اللي بيحصل', V.note('لما النت يرجع، الأبلكيشن بيسأل السيرفر على آخر رسالة ويقارنها باللي عندك. لو فيه حاجة ناقصة بيظهرلك زر «في رسالة جديدة» — من غير ما الشات يتقفل ويقعد يحمّل من الأول.')) +
        V.card('جرّبه', V.btn('افحص دلوقتي', 'v3f1')) + V.note('لو الشات وقف عن التحديث خالص، الزر بيفتح الشات من جديد بضغطة واحدة.');
      document.getElementById('v3f1').onclick = function () { checkFresh(); V.toast('بفحص…'); };
    });
  });

  V.reg(217, 'مفيش تقطيع في الشات الطويل', 'السرعة', function () {
    V.wrap('مفيش تقطيع في الشات الطويل', 'السكرول بيفضل ناعم مهما كتر الكلام', function (s) {
      var on = V.ls('smooth', 1) !== 0;
      s.body.innerHTML = V.card('الحالة', '<div class="v3k"><span>رسم ذكي</span><b class="' + (on ? 'v3ok' : '') + '">' + (on ? 'شغال' : 'مقفول') + '</b></div>') +
        '<div class="card"><p class="card__t">عايزه؟</p><div class="f2sw"><button data-s="1" class="' + (on ? 'on' : '') + '">شغال</button><button data-s="0" class="' + (on ? '' : 'on') + '">مقفول</button></div>' +
        V.note('الرسايل اللي بره الشاشة مش بتترسم، فالجهاز مش بيتلخبط وانت بتنزل بسرعة.') + '</div>';
      V.qq('[data-s]', s.body).forEach(function (b) {
        b.onclick = function () { V.lss('smooth', b.dataset.s === '1' ? 1 : 0); smooth(b.dataset.s === '1'); V.toast('اتظبط'); s.el.remove(); };
      });
    });
  });

  V.reg(218, 'سكرول ناعم', 'السرعة', function () {
    V.wrap('سكرول ناعم', 'الشات بيتحرك بهدوء', function (s) {
      s.body.innerHTML = V.card('إيه اللي اتظبط', '<div class="v3k"><span>حركة ناعمة</span><b class="v3ok">شغالة</b></div>' +
        '<div class="v3k"><span>سحب الشات مش بيسحب الصفحة</span><b class="v3ok">مقفول</b></div>' +
        '<div class="v3k"><span>بيحترم تقليل الحركة</span><b class="v3ok">أيوة</b></div>') +
        V.note('لو جهازك مظبوط على «تقليل الحركة» في الإعدادات، السكرول بيرجع فوري عشان ما يدايقك.');
    });
  });

  V.reg(219, 'سقف الرسم', 'السرعة', function () {
    V.wrap('سقف الرسم', 'الشات بيفتح بسرعة مهما كتر الكلام', function (s) {
      var box = document.getElementById('msgs');
      var total = box ? box.children.length : 0;
      var shown = box ? V.qq('#msgs > *').filter(function (k) { return k.style.display !== 'none' && k.id !== 'v3more-msgs'; }).length : 0;
      s.body.innerHTML = V.card('القياس', '<div class="v3k"><span>رسايل في الشات</span><b>' + V.nf.format(total) + '</b></div>' +
        '<div class="v3k"><span>مرسومة دلوقتي</span><b>' + V.nf.format(shown) + '</b></div>' +
        '<div class="v3k"><span>السقف</span><b>' + (capN() ? V.nf.format(capN()) + ' رسالة' : 'من غير سقف') + '</b></div>') +
        V.card('ظبطه', '<div class="f2sw">' + [20, 40, 80, 0].map(function (n) { return '<button data-c2="' + n + '" class="' + (capN() === n ? 'on' : '') + '">' + (n ? V.nf.format(n) : 'الكل') + '</button>'; }).join('') + '</div>' +
          V.note('لو حبيت تشوف كل حاجة مرة واحدة، اختار «الكل».')) ;
      V.qq('[data-c2]', s.body).forEach(function (b) { b.onclick = function () { V.lss('cap', parseInt(b.dataset.c2, 10)); revealed = 0; collapse(); V.toast('اتظبط'); s.el.remove(); }; });
    });
  });

  V.reg(220, 'صحة السرعة', 'السرعة', function () {
    V.wrap('صحة السرعة', 'قياس حقيقي من الجهاز', function (s) {
      var nav = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
      var paints = performance.getEntriesByType ? performance.getEntriesByType('paint') : [];
      var fcp = paints.filter(function (p) { return p.name === 'first-contentful-paint'; })[0];
      var mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : 0;
      function ms(n) { return n ? (n < 1000 ? Math.round(n) + ' مللي' : (n / 1000).toFixed(1) + ' ثانية') : '—'; }
      s.body.innerHTML = V.card('الأرقام', '<div class="v3k"><span>أول رسم للشاشة</span><b>' + ms(fcp && fcp.startTime) + '</b></div>' +
        '<div class="v3k"><span>الشات جاهز</span><b>' + ms(nav && nav.domContentLoadedEventEnd) + '</b></div>' +
        '<div class="v3k"><span>كل حاجة حمّلت</span><b>' + ms(nav && nav.loadEventEnd) + '</b></div>' +
        '<div class="v3k"><span>الذاكرة المستخدمة</span><b>' + (mem ? mem + ' ميجا' : 'مش معروف') + '</b></div>' +
        '<div class="v3k"><span>الشبكة</span><b>' + V.esc((navigator.connection && navigator.connection.effectiveType) || '—') + '</b></div>') +
        V.card('لو بطيء', V.note('جرّب تنضيف الكاش (214) أو تقلل سقف الرسم (219). أول فتحة على جهاز جديد دايمًا أبطأ من التانية لأن الكاش بيكمّل.')) +
        V.note('الأرقام دي من جهازك دلوقتي، مش تقديرات.');
    });
  });
})();
