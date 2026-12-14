/* بينا — المية التانية. ملف مستقل بتحمّله index.html، بيشتغل مع نفس قاعدة البيانات وبيضيف تاب «أكتر». */
(function () {
  'use strict';
  var URL_ = 'https://ghfxifprjciospkulysa.supabase.co';
  var KEY_ = 'sb_publishable_4qtPKTTASQxtNNyoH-Ai3g_DK7oWo2W';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var nf = new Intl.NumberFormat('ar-EG', { useGrouping: false });
  var S = { sb: null, room: null, uid: null, me: null, partner: null, msgs: [], kv: {}, ready: false, readAt: null };

  /* ---------- helpers ---------- */
  function toast(t) {
    var h = document.createElement('div'); h.className = 'toast'; h.textContent = t;
    document.body.appendChild(h);
    setTimeout(function () { h.remove(); }, 2400);
  }
  function sheet(title, sub) {
    var sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = '<div class="sheet__top"><div><div class="sheet__t">' + esc(title) + '</div>' +
      (sub ? '<div style="font-size:11.5px;color:var(--ink2);margin-top:2px">' + esc(sub) + '</div>' : '') +
      '</div><button class="sheet__x" aria-label="قفل">×</button></div><div class="sheet__body"></div>';
    document.body.appendChild(sh);
    sh.querySelector('.sheet__x').onclick = function () { sh.remove(); };
    return { el: sh, body: sh.querySelector('.sheet__body') };
  }
  function ask(title, val) {
    return new Promise(function (res) {
      var m = document.createElement('div'); m.className = 'modal'; m.style.zIndex = '70';
      m.innerHTML = '<div class="modal__card"><p>' + esc(title) + '</p>' +
        '<textarea id="x-at" rows="3" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin:6px 0 12px"></textarea>' +
        '<div class="act"><button class="act__b" id="x-ok">تمام</button><button class="act__b" id="x-no">لأ</button></div></div>';
      document.body.appendChild(m);
      var i = m.querySelector('#x-at'); i.value = val || '';
      setTimeout(function () { try { i.focus(); } catch (e) {} }, 100);
      m.querySelector('#x-ok').onclick = function () { var v = i.value; m.remove(); res(v); };
      m.querySelector('#x-no').onclick = function () { m.remove(); res(null); };
    });
  }
  function askYes(title, yes) {
    return new Promise(function (res) {
      var m = document.createElement('div'); m.className = 'modal'; m.style.zIndex = '70';
      m.innerHTML = '<div class="modal__card"><p>' + esc(title) + '</p><div class="act"><button class="act__b" id="x-y">' + esc(yes || 'تمام') + '</button><button class="act__b" id="x-n">لأ</button></div></div>';
      document.body.appendChild(m);
      m.querySelector('#x-y').onclick = function () { m.remove(); res(true); };
      m.querySelector('#x-n').onclick = function () { m.remove(); res(false); };
    });
  }
  function ls(k, d) { try { var v = localStorage.getItem('b2_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lss(k, v) { try { localStorage.setItem('b2_' + k, JSON.stringify(v)); } catch (e) {} }
  function who(m) { return m.sender === S.uid ? 'أنا' : ((S.partner && S.partner.name) || 'التاني'); }
  function txtOf(m) {
    var t = (m.body || '').trim();
    if (!t) t = m.kind === 'voice' ? '🎙️ فويس' : m.kind === 'photo' ? '📷 صورة' : m.kind === 'video' ? '🎬 فيديو' : m.kind === 'sticker' ? '🙂 ستيكر' : m.kind === 'listen' ? '🎵 أغنية' : (m.kind || 'رسالة');
    return t.replace(/\s+/g, ' ').slice(0, 70);
  }
  function ago(iso) {
    if (!iso) return '';
    var d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    if (d <= 0) return 'النهارده';
    if (d === 1) return 'امبارح';
    return 'من ' + nf.format(d) + ' يوم';
  }
  function dur(ms) { var s = Math.max(1, Math.round((ms || 0) / 1000)); var m = Math.floor(s / 60); return (m ? m + ':' : '') + String(s % 60).padStart(m ? 2 : 1, '0'); }

  /* ---------- bridge للداتا ---------- */
  function loadKv() {
    if (!S.room) return Promise.resolve();
    return S.sb.from('room_kv').select('key,value').eq('room', S.room).then(function (r) {
      (r.data || []).forEach(function (x) { S.kv[x.key] = x.value; });
    }).catch(function () {});
  }
  function loadMsgs() {
    if (!S.room) return Promise.resolve();
    return S.sb.from('messages').select('*').eq('room', S.room).order('created_at', { ascending: true }).limit(400).then(function (r) {
      if (r.data) S.msgs = r.data;
    }).catch(function () {});
  }
  function setKv(key, value) {
    S.kv[key] = value;
    return S.sb.from('room_kv').upsert({ room: S.room, key: key, value: value, updated_at: new Date().toISOString() }, { onConflict: 'room,key' }).then(function (r) {
      if (r.error) { toast('مش عارفة أحفظ: ' + (r.error.message || '')); return false; }
      return true;
    });
  }
  function send(body) {
    var row = { room: S.room, sender: S.uid, sender_name: (S.me && S.me.name) || '', kind: 'text', body: body, reply_id: null };
    return S.sb.from('messages').insert(row).select().single().then(function (r) {
      if (r.error) { toast('مبعتتش، جرّب تاني'); return null; }
      S.msgs.push(r.data);
      return r.data;
    });
  }
  function mediaUrl(path) {
    if (!path) return Promise.resolve('');
    return S.sb.storage.from('media').createSignedUrl(path, 60 * 60 * 6).then(function (r) {
      return (r.data && r.data.signedUrl) || '';
    }).catch(function () { return ''; });
  }
  function boot() {
    if (S.ready || !window.supabase || !window.supabase.createClient) return;
    if (!S.sb) {
      try { S.sb = window.supabase.createClient(URL_, KEY_, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }); }
      catch (e) { return; }
    }
    S.sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      if (!s) return;
      S.uid = s.user.id;
      return S.sb.rpc('my_room').then(function (rm) {
        if (!rm || !rm.data) return;
        S.room = rm.data;
        return S.sb.from('members').select('uid,name,alias').then(function (m) {
          var rows = m.data || [];
          S.me = rows.filter(function (x) { return x.uid === S.uid; })[0] || { name: '' };
          S.partner = rows.filter(function (x) { return x.uid !== S.uid; })[0] || null;
          S.ready = true;
          loadKv().then(function () { loadMsgs().then(function () { initUI(); }); });
        });
      });
    }).catch(function () {});
  }
  setInterval(boot, 1200);

  /* ---------- CSS ---------- */
  var css = document.createElement('style');
  css.textContent = '.pinbar{display:flex;align-items:center;gap:8px;padding:8px 14px;background:#fbf0f2;border-bottom:1px solid var(--line);font-size:12.5px;color:var(--rose2)}' +
    '.pinbar__t{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.pinbar__x{width:24px;height:24px;border-radius:50%;background:#f2dfe4;color:var(--rose2);flex:none}' +
    '.qrbar{display:flex;gap:8px;overflow-x:auto;padding:8px 12px 2px;-webkit-overflow-scrolling:touch}' +
    '.qrchip{flex:none;background:#f7e9ee;color:var(--rose2);border-radius:14px;padding:8px 14px;font-size:13px;white-space:nowrap}' +
    '.f2grp{font-size:12px;color:var(--gold);letter-spacing:.06em;margin:18px 2px 8px;font-weight:600}' +
    '.f2grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
    '.f2tile{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px;text-align:right;box-shadow:var(--shadow);display:flex;flex-direction:column;gap:4px;min-height:64px}' +
    '.f2num{font-size:10px;color:var(--gold);letter-spacing:.06em}' +
    '.f2t{font-size:13.5px;color:var(--ink);font-weight:600;line-height:1.5}' +
    '.f2hint{font-size:11px;color:var(--ink2);line-height:1.7;margin:6px 2px 0}' +
    '.vp{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px;margin-bottom:10px}' +
    '.vp__p{width:40px;height:40px;border-radius:50%;background:#f7e9ee;color:var(--rose2);display:grid;place-items:center;flex:none;font-size:14px}' +
    '.vp__i{flex:1;min-width:0}' +
    '.vp__t{font-size:12.5px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.vp__m{font-size:10.5px;color:var(--ink2);margin-top:2px}' +
    '.vprate{display:flex;gap:6px;margin:0 0 12px}' +
    '.vprate button{flex:1;border-radius:12px;padding:9px 0;font-size:12.5px;font-weight:600;background:#f7e9ee;color:var(--rose2)}' +
    '.vprate button.on{background:linear-gradient(135deg,var(--rose),var(--rose2));color:#fff}' +
    '.nrow{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin-bottom:10px}' +
    '.nrow__t{font-size:13px;color:var(--ink);line-height:1.8}' +
    '.nrow__m{font-size:10.5px;color:var(--ink2);margin-top:4px}' +
    '.nrow__b{display:flex;gap:8px;margin-top:8px}' +
    '.nrow__b button{border-radius:10px;padding:6px 12px;font-size:11.5px;font-weight:600;background:#f7e9ee;color:var(--rose2)}' +
    '.nrow__b .d{background:#fdeaea;color:#b34242}' +
    '.f2row{display:flex;gap:8px;align-items:center;margin-bottom:8px}' +
    '.f2row__b{flex:1;text-align:right;background:#f9f1f2;border-radius:12px;padding:9px 12px;font-size:12.5px;color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.f2row__x{width:32px;height:32px;border-radius:50%;background:#f7e9ee;color:var(--rose2);flex:none}';
  document.head.appendChild(css);

  /* ---------- registry ---------- */
  var F2 = [], F2BY = {};
  function reg(id, t, g, open) { var f = { id: id, t: t, g: g, open: open }; F2.push(f); F2BY[id] = f; }
  var GROUPS = ['الرسايل', 'الذكريات والصور', 'ألعاب', 'بينا وعلاقتنا', 'أدوات الصور', 'الصوت', 'الخصوصية والأمان', 'الشكل', 'إدارة الأبلكيشن', 'ذكاء'];
  function openF(id) { var f = F2BY[id]; if (!f) return; try { f.open(); } catch (e) { console.error('f2', id, e); toast('مش عارفة أفتحها'); } }
  function rows(list, fn) { return list.map(function (m, i) { return '<div class="f2row"><button class="f2row__b" data-i="' + i + '">' + esc(fn(m)) + '</button></div>'; }).join(''); }
  function wire(box, list, fn) {
    $$('[data-i]', box).forEach(function (b) {
      b.onclick = function () { var m = list[parseInt(b.dataset.i, 10)]; if (m) fn(m); };
    });
  }

  /* ---------- tab + screen ---------- */
  function initUI() {
    if (document.getElementById('tab-more')) { refresh(); return; }
    var nav = $('.tabs'); if (!nav) return;
    var b = document.createElement('button'); b.id = 'tab-more';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="6" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18" cy="12" r="1.3" fill="currentColor"/></svg><span>أكتر</span>';
    nav.appendChild(b);
    var app = document.getElementById('app');
    var sc = document.createElement('main');
    sc.className = 'screen'; sc.id = 'scr-more'; sc.hidden = true;
    sc.innerHTML = '<header class="top"><div><div class="top__title">أكتر</div><div class="top__sub" id="more-count"></div></div></header><div class="mem" id="more"></div>';
    app.insertBefore(sc, nav);
    b.onclick = function () { showMore(); };
    refresh();
  }
  function showMore() {
    ['scr-us', 'scr-chat', 'scr-story', 'scr-mem'].forEach(function (id) { var e = document.getElementById(id); if (e) e.hidden = true; });
    ['tab-us', 'tab-chat', 'tab-story', 'tab-mem'].forEach(function (id) { var e = document.getElementById(id); if (e) e.classList.remove('on'); });
    var sc = document.getElementById('scr-more'); if (sc) sc.hidden = false;
    var tb = document.getElementById('tab-more'); if (tb) tb.classList.add('on');
    renderMore();
  }
  // لما يدوس تاب تاني، اخفي شاشتي
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('.tabs button') : null;
    if (!t || t.id === 'tab-more') return;
    var sc = document.getElementById('scr-more'); if (sc) sc.hidden = true;
  }, true);

  function renderMore() {
    var box = document.getElementById('more'); if (!box) return;
    var cnt = document.getElementById('more-count');
    if (cnt) cnt.textContent = nf.format(F2.length) + ' حاجة جديدة';
    var h = '<div style="margin:0 0 6px"><input id="more-q" type="text" placeholder="دوّر على حاجة… (ألبوم، فويس، ثيم)" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px 14px;font-size:15px;background:var(--card);outline:none" /></div>';
    GROUPS.forEach(function (g) {
      var items = F2.filter(function (f) { return f.g === g; });
      if (!items.length) return;
      h += '<div class="f2grp" data-g="1">' + esc(g) + '</div><div class="f2grid" data-grid="1">' + items.map(function (f) {
        return '<button class="f2tile" data-f="' + f.id + '" data-t="' + esc(f.t) + '"><span class="f2num">' + f.id + '</span><span class="f2t">' + esc(f.t) + '</span></button>';
      }).join('') + '</div>';
    });
    if (!F2.length) h = '<p class="f2hint">لسه بتتبني…</p>';
    box.innerHTML = h;
    var q = document.getElementById('more-q');
    if (q) q.oninput = function () {
      var v = (this.value || '').trim();
      $$('.f2tile', box).forEach(function (t) { t.style.display = (!v || t.dataset.t.indexOf(v) >= 0) ? '' : 'none'; });
      $$('[data-g]', box).forEach(function (g) {
        var grid = g.nextElementSibling, any = false;
        if (grid) $$('.f2tile', grid).forEach(function (t) { if (t.style.display !== 'none') any = true; });
        g.style.display = any ? '' : 'none';
        if (grid) grid.style.display = any ? '' : 'none';
      });
    };
    $$('[data-f]', box).forEach(function (t) { t.onclick = function () { openF(parseInt(t.dataset.f, 10)); }; });
  }
  function refresh() { loadKv(); loadMsgs(); paintPin(); paintQR(); }
  setInterval(function () { if (S.ready) { loadKv(); loadMsgs(); } }, 8000);

  /* ================= 101 تثبيت رسالة ================= */
  function paintPin() {
    var bar = document.getElementById('pinbar');
    var pin = S.kv && S.kv.pin;
    if (!pin) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'pinbar'; bar.className = 'pinbar';
      var msgs = document.getElementById('msgs');
      if (msgs && msgs.parentNode) msgs.parentNode.insertBefore(bar, msgs);
    }
    bar.innerHTML = '<span class="pinbar__t">📌 ' + esc(pin.body || '') + '</span><button class="pinbar__x" aria-label="شيل">×</button>';
    bar.querySelector('.pinbar__x').onclick = function (ev) {
      ev.stopPropagation();
      setKv('pin', null).then(function () { paintPin(); toast('اتشال التثبيت'); });
    };
    bar.onclick = function () {
      var el = pin.id ? document.querySelector('#msgs [data-id="' + pin.id + '"]') : null;
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
  }
  reg(101, 'تثبيت رسالة', 'الرسايل', function () {
    loadMsgs().then(function () {
      var s = sheet('تثبيت رسالة', 'بتظهر في شريط فوق الكلام للاتنين');
      function paint() {
        var pin = S.kv.pin || null;
        var list = S.msgs.slice(-30).reverse();
        var h = '';
        if (pin) h += '<div class="card"><p class="card__t">المثبتة دلوقتي</p><p class="q__s">' + esc(pin.body || '') + '</p><button class="add" id="pn-off">شيل التثبيت</button></div>';
        h += '<div class="card"><p class="card__t">اختار رسالة (آخر ٣٠)</p>' + (list.length ? rows(list, function (m) { return who(m) + ': ' + txtOf(m); }) : '<p class="q__s">لسه مفيش رسايل</p>') + '</div>';
        s.body.innerHTML = h;
        var off = s.body.querySelector('#pn-off');
        if (off) off.onclick = function () { setKv('pin', null).then(function () { paintPin(); paint(); toast('اتشال'); }); };
        wire(s.body, list, function (m) {
          setKv('pin', { id: m.id, body: txtOf(m).slice(0, 120), at: m.created_at }).then(function (ok) { if (ok) { paintPin(); paint(); toast('اتثبتت'); } });
        });
      }
      paint();
    });
  });

  /* ================= 102 أرشفة ================= */
  function archIds() { return (S.kv && S.kv.arch && S.kv.arch.ids) || []; }
  function applyArchive() {
    var ids = archIds(); if (!ids.length) return;
    var box = document.getElementById('msgs'); if (!box) return;
    $$('[data-id]', box).forEach(function (el) { el.style.display = ids.indexOf(el.dataset.id) >= 0 ? 'none' : ''; });
  }
  setInterval(function () { if (S.ready) applyArchive(); }, 2500);
  reg(102, 'أرشفة رسائل', 'الرسايل', function () {
    loadMsgs().then(function () {
      var s = sheet('أرشفة', 'المؤرشف بيتشال من الكلام عند الاتنين، وبيرجع من هنا');
      function paint() {
        var ids = archIds();
        var live = S.msgs.filter(function (m) { return ids.indexOf(m.id) < 0; }).slice(-40).reverse();
        var arch = S.msgs.filter(function (m) { return ids.indexOf(m.id) >= 0; }).reverse();
        s.body.innerHTML = '<div class="card"><p class="card__t">أرشف</p>' + (live.length ? rows(live, function (m) { return who(m) + ': ' + txtOf(m); }) : '<p class="q__s">مفيش رسايل</p>') + '</div>' +
          '<div class="card"><p class="card__t">المؤرشف (' + nf.format(arch.length) + ')</p>' + (arch.length ? rows(arch, function (m) { return who(m) + ': ' + txtOf(m); }) : '<p class="q__s">مفيش حاجة مؤرشفة</p>') + '</div>';
        var cards = $$('.card', s.body);
        var lBox = cards[0], aBox = cards[1];
        wire(lBox, live, function (m) {
          var cur = archIds().slice(); cur.push(m.id);
          setKv('arch', { ids: cur }).then(function (ok) { if (ok) { applyArchive(); paint(); toast('اتأرشفت'); } });
        });
        if (aBox) wire(aBox, arch, function (m) {
          var cur = archIds().filter(function (x) { return x !== m.id; });
          setKv('arch', { ids: cur }).then(function (ok) { if (ok) { applyArchive(); paint(); toast('رجعت'); } });
        });
      }
      paint();
    });
  });

  /* ================= 103 ردود سريعة ================= */
  function paintQR() {
    var old = document.getElementById('qrbar'); if (old) old.remove();
    var on = ls('qron', 0);
    var list = (S.kv && S.kv.qr && S.kv.qr.list) || [];
    if (!on || !list.length) return;
    var comp = document.querySelector('#scr-chat .composer'); if (!comp || !comp.parentNode) return;
    var bar = document.createElement('div'); bar.id = 'qrbar'; bar.className = 'qrbar';
    bar.innerHTML = list.slice(0, 10).map(function (t, i) { return '<button class="qrchip" data-qr="' + i + '">' + esc(t) + '</button>'; }).join('');
    comp.parentNode.insertBefore(bar, comp);
    $$('[data-qr]', bar).forEach(function (b) {
      b.onclick = function () {
        var t = list[parseInt(b.dataset.qr, 10)]; if (!t) return;
        askYes('أبعت «' + t + '»؟', 'ابعت').then(function (ok) {
          if (!ok) return;
          send(t).then(function () { toast('اتبعتت'); });
        });
      };
    });
  }
  reg(103, 'ردود سريعة', 'الرسايل', function () {
    var s = sheet('ردود سريعة', 'شريط جاهز فوق خانة الكتابة');
    function paint() {
      var on = ls('qron', 0);
      var list = (S.kv.qr && S.kv.qr.list) || [];
      s.body.innerHTML = '<div class="card"><p class="card__t">الشريط ' + (on ? 'شغال' : 'مقفول') + '</p>' +
        '<p class="q__s">' + (on ? 'بيظهر فوق خانة الكتابة، والدوسة بتسألك الأول قبل ما تبعت.' : 'مش ظاهر.') + '</p>' +
        '<button class="add" id="qr-on">' + (on ? 'اقفله' : 'شغّله') + '</button></div>' +
        '<div class="card"><p class="card__t">ردودك</p>' +
        (list.length ? list.map(function (t, i) { return '<div class="f2row"><span class="f2row__b" style="background:none">' + esc(t) + '</span><button class="f2row__x" data-d="' + i + '">×</button></div>'; }).join('') : '<p class="q__s">لسه مفيش ردود</p>') +
        '<button class="add" id="qr-add">ضيف رد</button></div>';
      s.body.querySelector('#qr-on').onclick = function () { lss('qron', on ? 0 : 1); paintQR(); paint(); };
      s.body.querySelector('#qr-add').onclick = function () {
        ask('الرد', '').then(function (v) {
          if (!v || !v.trim()) return;
          var cur = list.slice(); cur.push(v.trim().slice(0, 120));
          setKv('qr', { list: cur }).then(function (ok) { if (ok) { paintQR(); paint(); toast('اتضاف'); } });
        });
      };
      $$('[data-d]', s.body).forEach(function (b) {
        b.onclick = function () {
          var cur = list.slice(); cur.splice(parseInt(b.dataset.d, 10), 1);
          setKv('qr', { list: cur }).then(function () { paintQR(); paint(); });
        };
      });
    }
    paint();
  });

  /* ================= 104 مسودة تتحفظ ================= */
  function draftKey() { return 'b2_draft_' + (S.room || 'x'); }
  var draftT = null;
  document.addEventListener('input', function (e) {
    if (!e.target || e.target.id !== 'input') return;
    var v = e.target.value;
    clearTimeout(draftT);
    draftT = setTimeout(function () { try { if (v && v.trim()) localStorage.setItem(draftKey(), v); else localStorage.removeItem(draftKey()); } catch (er) {} }, 500);
  }, true);
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#btn-send') : null;
    if (!t) return;
    setTimeout(function () { try { localStorage.removeItem(draftKey()); } catch (er) {} }, 900);
  }, true);
  function restoreDraft() {
    try {
      var v = localStorage.getItem(draftKey());
      var inp = document.getElementById('input');
      if (v && inp && !inp.value) { inp.value = v; inp.dispatchEvent(new Event('input')); toast('رجعتلك المسودة اللي كنت كاتبها'); }
    } catch (e) {}
  }
  reg(104, 'مسودة تتحفظ', 'الرسايل', function () {
    var s = sheet('مسودة تتحفظ', 'الكلام اللي بتكتبه وبتقفل بيرجع لوحده');
    function paint() {
      var v = '';
      try { v = localStorage.getItem(draftKey()) || ''; } catch (e) {}
      s.body.innerHTML = '<div class="card"><p class="card__t">المسودة</p><p class="q__s">' + (v ? esc(v) : 'مفيش مسودة دلوقتي') + '</p>' +
        (v ? '<div class="act"><button class="act__b" id="dr-in">حطها في الخانة</button><button class="act__b" id="dr-del">امسحها</button></div>' : '') +
        '<p class="f2hint">بتتحفظ على الجهاز ده بس، وبتتمسح لما تبعت.</p></div>';
      var a = s.body.querySelector('#dr-in'), d = s.body.querySelector('#dr-del');
      if (a) a.onclick = function () { var inp = document.getElementById('input'); if (inp) { inp.value = v; inp.focus(); } s.el.remove(); };
      if (d) d.onclick = function () { try { localStorage.removeItem(draftKey()); } catch (e) {} paint(); toast('اتمسحت'); };
    }
    paint();
  });

  /* ================= 105 إرسال مجدول ================= */
  function schedList() { return (S.kv && S.kv.sched && S.kv.sched.list) || []; }
  setInterval(function () {
    if (!S.ready) return;
    var list = schedList(); if (!list.length) return;
    var now = Date.now(), changed = false;
    list.forEach(function (x) {
      if (x.sent || x.by !== S.uid) return;
      if (new Date(x.at).getTime() <= now) { x.sent = true; changed = true; send(x.body).then(function () { toast('اتبعتت الرسالة المجدولة'); }); }
    });
    if (changed) setKv('sched', { list: list });
  }, 20000);
  reg(105, 'إرسال مجدول', 'الرسايل', function () {
    var s = sheet('إرسال مجدول', 'بيتبعت لوحده في الوقت اللي تختاره');
    function paint() {
      var list = schedList();
      s.body.innerHTML = '<div class="card"><p class="card__t">رسالة جديدة</p>' +
        '<textarea id="sc-b" rows="3" placeholder="اكتب الرسالة"></textarea>' +
        '<input id="sc-at" type="datetime-local" style="margin-top:8px;width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px" />' +
        '<button class="add" id="sc-add" style="margin-top:10px">جدولها</button></div>' +
        '<div class="card"><p class="card__t">المجدول</p>' +
        (list.length ? list.map(function (x, i) {
          return '<div class="f2row"><span class="f2row__b" style="background:none;white-space:normal">' + esc((x.body || '').slice(0, 50)) +
            '<br><span style="color:var(--ink2);font-size:10.5px">' + esc(new Date(x.at).toLocaleString('ar-EG')) + (x.sent ? ' · اتبعتت' : '') + '</span></span>' +
            (x.sent ? '' : '<button class="f2row__x" data-scd="' + i + '">×</button>') + '</div>';
        }).join('') : '<p class="q__s">مفيش حاجة مجدولة</p>') +
        '<p class="f2hint">بيتبعت لما الأبلكيشن يبقى مفتوح عند اللي جدولها — مفيش سيرفر بيبعت بدالك.</p></div>';
      s.body.querySelector('#sc-add').onclick = function () {
        var b = (s.body.querySelector('#sc-b').value || '').trim();
        var at = s.body.querySelector('#sc-at').value;
        if (!b) return toast('اكتب الرسالة');
        if (!at) return toast('اختار الوقت');
        var cur = list.slice();
        cur.push({ id: 's' + Date.now(), at: new Date(at).toISOString(), body: b.slice(0, 500), by: S.uid, sent: false });
        setKv('sched', { list: cur }).then(function (ok) { if (ok) { paint(); toast('اتجدولت'); } });
      };
      $$('[data-scd]', s.body).forEach(function (x) {
        x.onclick = function () {
          var cur = list.slice(); cur.splice(parseInt(x.dataset.scd, 10), 1);
          setKv('sched', { list: cur }).then(paint);
        };
      });
    }
    paint();
  });

  /* ================= 106 كتم الغرفة ================= */
  reg(106, 'كتم الغرفة', 'الرسايل', function () {
    var s = sheet('كتم الغرفة', 'بيمنع نغمة التنبيه جوّه الأبلكيشن');
    function paint() {
      var on = ls('mute', 0);
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (on ? 'مكتوم' : 'مش مكتوم') + '</p>' +
        '<p class="q__s">' + (on ? 'الأبلكيشن مش هيصوّت على الرسايل الجديدة.' : 'بتسمع التنبيه عادي.') + '</p>' +
        '<button class="add" id="mt">' + (on ? 'شيل الكتم' : 'اكتم') + '</button>' +
        '<p class="f2hint">النغمة بتتوقف من جوه الأبلكيشن. الإشعار اللي جاي من برّه (على شاشة الموبايل) لسه بيوصل لأنه بيتبعت من السيرفر.</p></div>';
      s.body.querySelector('#mt').onclick = function () { lss('mute', on ? 0 : 1); paint(); toast(on ? 'رجع الصوت' : 'اتكتم'); };
    }
    paint();
  });

  /* ================= مشغل الفويس (107 · 108 · 159 · 160) ================= */
  var vAudio = null, vRate = 1;
  function voiceMsgs() { return S.msgs.filter(function (m) { return m.kind === 'voice' && m.media_path; }); }
  function stopVoice() { try { if (vAudio) { vAudio.pause(); vAudio = null; } } catch (e) {} }
  function playVoice(m, onEnd) {
    stopVoice();
    return mediaUrl(m.media_path).then(function (u) {
      if (!u) { toast('الصوت مش موجود'); return; }
      var a = new Audio(u);
      a.playbackRate = vRate;
      vAudio = a;
      a.onended = function () { if (onEnd) onEnd(); };
      a.play().catch(function () { toast('مش عارفة أشغل الصوت'); });
    });
  }
  function voicePlayer(opt) {
    opt = opt || {};
    loadMsgs().then(function () {
      var s = sheet(opt.title || 'مشغل الفويس', opt.sub || '');
      var list = voiceMsgs().reverse();
      var idx = 0;
      if (opt.speed) vRate = opt.speed;
      function rateBar() {
        return '<div class="vprate">' + [1, 1.25, 1.5, 2].map(function (r) {
          return '<button data-vr="' + r + '" class="' + (Math.abs(vRate - r) < 0.01 ? 'on' : '') + '">' + (r === 1 ? 'عادي' : r + '×') + '</button>';
        }).join('') + '</div>';
      }
      function paint() {
        if (!list.length) { s.body.innerHTML = '<p class="f2hint">لسه مفيش فويس في الغرفة.</p>'; return; }
        s.body.innerHTML = rateBar() +
          '<div class="act" style="margin-bottom:12px"><button class="act__b" id="vp-next">اللي بعده</button><button class="act__b" id="vp-stop">وقف</button></div>' +
          list.map(function (m, i) {
            return '<div class="vp"><button class="vp__p" data-vp="' + i + '">▶</button><div class="vp__i"><div class="vp__t">' + esc(m.body || 'فويس من غير كلام') + '</div>' +
              '<div class="vp__m">' + esc(who(m)) + ' · ' + ago(m.created_at) + ' · ' + dur(m.media_ms) + '</div></div></div>';
          }).join('');
        $$('[data-vr]', s.body).forEach(function (b) {
          b.onclick = function () {
            vRate = parseFloat(b.dataset.vr);
            lss('vrate', vRate);
            if (vAudio) { try { vAudio.playbackRate = vRate; } catch (e) {} }
            paint();
          };
        });
        $$('[data-vp]', s.body).forEach(function (b) {
          b.onclick = function () { idx = parseInt(b.dataset.vp, 10); playVoice(list[idx], function () { next(true); }); toast('شغال ' + (vRate === 1 ? 'عادي' : vRate + '×')); };
        });
        s.body.querySelector('#vp-stop').onclick = function () { stopVoice(); toast('اتوقف'); };
        s.body.querySelector('#vp-next').onclick = function () { next(false); };
      }
      function next(auto) {
        if (idx + 1 >= list.length) { if (!auto) toast('دي آخر واحدة'); return; }
        idx++;
        playVoice(list[idx], function () { next(true); });
      }
      paint();
    });
  }
  reg(107, 'تشغيل الفويس ١.٥', 'الصوت', function () { vRate = 1.5; voicePlayer({ title: 'الفويس بسرعة ١.٥', sub: 'بيبدأ على ١.٥× وتقدر تغيّرها' }); });
  reg(108, 'تخطي للرسالة التالية', 'الصوت', function () { voicePlayer({ title: 'تخطي', sub: '«اللي بعده» بينقلك للفويس اللي بعده ويشغله' }); });

  /* ================= 109 رسالة لملاحظة ================= */
  function notes() { return (S.kv && S.kv.notes && S.kv.notes.list) || []; }
  reg(109, 'رسالة لملاحظة', 'الرسايل', function () {
    loadMsgs().then(function () {
      var s = sheet('رسالة لملاحظة', 'احفظ أي رسالة في قايمة ملاحظات');
      function paint() {
        var ns = notes();
        var list = S.msgs.slice(-30).reverse();
        s.body.innerHTML = '<div class="card"><p class="card__t">اختار رسالة تحفظها</p>' + (list.length ? rows(list, function (m) { return who(m) + ': ' + txtOf(m); }) : '<p class="q__s">مفيش رسايل</p>') + '</div>' +
          '<div class="card"><p class="card__t">ملاحظاتكم (' + nf.format(ns.length) + ')</p>' +
          (ns.length ? ns.slice().reverse().map(function (n) {
            return '<div class="nrow"><div class="nrow__t">' + esc(n.t) + '</div><div class="nrow__m">' + esc(n.from || '') + ' · ' + ago(n.at) + '</div>' +
              '<div class="nrow__b"><button data-ns="' + n.id + '">ابعتها في الكلام</button><button class="d" data-nd="' + n.id + '">امسحها</button></div></div>';
          }).join('') : '<p class="q__s">لسه مفيش ملاحظات</p>') + '</div>';
        wire($$('.card', s.body)[0], list, function (m) {
          var cur = notes().slice();
          cur.push({ id: 'n' + Date.now(), t: txtOf(m).slice(0, 200), at: m.created_at || new Date().toISOString(), from: who(m) });
          setKv('notes', { list: cur }).then(function (ok) { if (ok) { paint(); toast('اتحفظت'); } });
        });
        $$('[data-nd]', s.body).forEach(function (b) {
          b.onclick = function () {
            var cur = notes().filter(function (x) { return x.id !== b.dataset.nd; });
            setKv('notes', { list: cur }).then(paint);
          };
        });
        $$('[data-ns]', s.body).forEach(function (b) {
          b.onclick = function () {
            var n = notes().filter(function (x) { return x.id === b.dataset.ns; })[0];
            if (!n) return;
            send(n.t).then(function () { toast('اتبعتت'); });
          };
        });
      }
      paint();
    });
  });

  /* ================= 110 تنبيه القراءة ================= */
  var prSeen = null;
  setInterval(function () {
    if (!S.ready || !ls('readalert', 0)) return;
    S.sb.from('members').select('uid,last_read_at').then(function (r) {
      var p = (r.data || []).filter(function (x) { return x.uid !== S.uid; })[0];
      var pr = p && p.last_read_at ? p.last_read_at : null;
      if (pr && prSeen && pr !== prSeen) {
        toast('«' + ((S.partner && S.partner.name) || 'التاني') + '» قريت الكلام');
        try { if (navigator.vibrate) navigator.vibrate(40); } catch (e) {}
      }
      if (pr) prSeen = pr;
    }).catch(function () {});
  }, 8000);
  reg(110, 'تنبيه القراءة', 'الرسايل', function () {
    var s = sheet('تنبيه القراءة', 'بيقولهالك لما التاني يقرا');
    function paint() {
      var on = ls('readalert', 0);
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (on ? 'شغال' : 'مقفول') + '</p>' +
        '<p class="q__s">' + (on ? 'هيظهرلك تنبيه صغير لما التاني يقرا رسايلك.' : 'مفيش تنبيه.') + '</p>' +
        '<button class="add" id="ra">' + (on ? 'اقفله' : 'شغّله') + '</button>' +
        '<p class="f2hint">بيقرا علامة القراءة اللي الأبلكيشن بيسجلها، كل ٨ ثواني.</p></div>';
      s.body.querySelector('#ra').onclick = function () {
        lss('readalert', on ? 0 : 1);
        if (!on) prSeen = null;
        paint(); toast(on ? 'اتقفل' : 'اتشغل');
      };
    }
    paint();
  });

  /* ---------- أول ما الأبلكيشن يفتح ---------- */
  var draftDone = false;
  setInterval(function () {
    if (!S.ready) return;
    if (!draftDone) { draftDone = true; restoreDraft(); }
    paintPin(); paintQR(); applyArchive();
  }, 4000);

  /* ================= أدوات مشتركة للصور ================= */
  function photos() { return S.msgs.filter(function (m) { return m.media_path && (m.kind === 'photo' || m.kind === 'video'); }); }
  function photoOnly() { return S.msgs.filter(function (m) { return m.media_path && m.kind === 'photo'; }); }
  function fillImgs(box) {
    $$('[data-mp]', box).forEach(function (im) {
      mediaUrl(im.dataset.mp).then(function (u) { if (u) im.src = u; });
    });
  }
  function monthKey(iso) { var d = new Date(iso); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); }
  var MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function monthName(k) { var p = k.split('-'); return (MN[parseInt(p[1], 10) - 1] || '') + ' ' + p[0]; }

  /* ================= 111 خط زمني ================= */
  reg(111, 'خط زمني', 'الذكريات والصور', function () {
    loadMsgs().then(function () {
      var s = sheet('خط زمني', 'كل شهر فيه كام رسالة وصورة وصوت');
      var by = {};
      S.msgs.forEach(function (m) {
        var k = monthKey(m.created_at);
        by[k] = by[k] || { t: 0, p: 0, v: 0, ph: null };
        if (m.kind === 'text') by[k].t++;
        else if (m.kind === 'photo' || m.kind === 'video') { by[k].p++; if (!by[k].ph && m.media_path && m.kind === 'photo') by[k].ph = m.media_path; }
        else if (m.kind === 'voice') by[k].v++;
      });
      var keys = Object.keys(by).sort().reverse();
      if (!keys.length) { s.body.innerHTML = '<p class="f2hint">لسه مفيش كلام يتعمله خط زمني.</p>'; return; }
      s.body.innerHTML = keys.map(function (k) {
        var d = by[k];
        return '<div class="nrow"><div class="nrow__t">' + esc(monthName(k)) + '</div>' +
          (d.ph ? '<div class="shot" style="margin:8px 0;aspect-ratio:16/9"><img data-mp="' + esc(d.ph) + '" alt="" /></div>' : '') +
          '<div class="nrow__m"><span>' + nf.format(d.t) + ' رسالة · ' + nf.format(d.p) + ' صورة · ' + nf.format(d.v) + ' فويس</span></div></div>';
      }).join('');
      fillImgs(s.body);
    });
  });

  /* ================= 112 خريطة الذكريات ================= */
  reg(112, 'خريطة الذكريات', 'الذكريات والصور', function () {
    var s = sheet('خريطة الذكريات', 'الأماكن اللي بتضيفوها بتفتح على خرائط جوجل');
    function paint() {
      var list = (S.kv.places && S.kv.places.list) || [];
      s.body.innerHTML = '<div class="card"><p class="card__t">أماكنكم (' + nf.format(list.length) + ')</p>' +
        (list.length ? list.map(function (p) {
          return '<div class="f2row"><a class="f2row__b" style="text-decoration:none;color:var(--rose2)" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p) + '" target="_blank" rel="noopener">📍 ' + esc(p) + '</a></div>';
        }).join('') : '<p class="q__s">لسه مفيش أماكن</p>') +
        '<button class="add" id="mp-add" style="margin-top:8px">ضيف مكان</button>' +
        '<p class="f2hint">الرسايل نفسها مش فيها إحداثيات، فالخريطة دي بتبنيها من الأماكن اللي بتكتبها بنفسك وبتفتحها في خرائط جوجل.</p></div>';
      s.body.querySelector('#mp-add').onclick = function () {
        ask('اسم المكان (مثلاً: كورنيش المنصورة)', '').then(function (v) {
          if (!v || !v.trim()) return;
          var cur = ((S.kv.places && S.kv.places.list) || []).slice();
          cur.push(v.trim().slice(0, 80));
          setKv('places', { list: cur }).then(function (ok) { if (ok) { paint(); toast('اتضاف'); } });
        });
      };
    }
    paint();
  });

  /* ================= 113 أفضل ٩ صور ================= */
  reg(113, 'أفضل ٩ صور', 'الذكريات والصور', function () {
    loadMsgs().then(function () {
      var s = sheet('أفضل ٩ صور', 'الأكتر تعليقاً في الشهر — ولو مفيش تعليقات، الأحدث');
      var ms = {};
      photoOnly().forEach(function (m) { var k = monthKey(m.created_at); (ms[k] = ms[k] || []).push(m); });
      var keys = Object.keys(ms).sort().reverse();
      if (!keys.length) { s.body.innerHTML = '<p class="f2hint">لسه مفيش صور.</p>'; return; }
      var cur = keys[0];
      function paint() {
        var list = ms[cur] || [];
        s.body.innerHTML = '<div class="act" style="flex-wrap:wrap;gap:6px;margin-bottom:12px">' +
          keys.slice(0, 6).map(function (k) { return '<button class="act__b" data-mk="' + k + '" style="' + (k === cur ? 'background:#f5e7ea' : '') + '">' + esc(monthName(k)) + '</button>'; }).join('') + '</div>' +
          '<div id="b9" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">' +
          list.slice(0, 9).map(function (m) { return '<div class="shot" style="aspect-ratio:1"><img data-mp="' + esc(m.media_path) + '" alt="" /></div>'; }).join('') + '</div>' +
          '<p class="f2hint">' + nf.format(list.length) + ' صورة في ' + esc(monthName(cur)) + '. الصور دي مرتبة بالأحدث.</p>';
        fillImgs(s.body);
        $$('[data-mk]', s.body).forEach(function (b) { b.onclick = function () { cur = b.dataset.mk; paint(); }; });
      }
      paint();
    });
  });

  /* ================= 114 فيديو سنوي ================= */
  reg(114, 'فيديو سنوي', 'الذكريات والصور', function () {
    loadMsgs().then(function () {
      var list = photoOnly();
      if (list.length < 2) return toast('محتاج صورتين على الأقل');
      var i = 0;
      var s = sheet('فيديو سنوي', 'عرض متحرك لصور السنة');
      s.body.innerHTML = '<div class="shot" style="aspect-ratio:4/5;background:#000"><img id="yv" style="object-fit:contain" alt="" /></div>' +
        '<div class="act" style="margin-top:10px"><button class="act__b" id="yv-next">اللي بعده</button><button class="act__b" id="yv-play">شغّل</button></div>' +
        '<p class="f2hint">ده عرض جوه الأبلكيشن (مش ملف فيديو تتصدّره) — كل ٢.٥ ثانية صورة.</p>';
      var im = s.body.querySelector('#yv');
      function show() { mediaUrl(list[i % list.length].media_path).then(function (u) { if (u) im.src = u; }); }
      show();
      s.body.querySelector('#yv-next').onclick = function () { i++; show(); };
      var t = null;
      s.body.querySelector('#yv-play').onclick = function () {
        if (t) { clearInterval(t); t = null; this.textContent = 'شغّل'; return; }
        this.textContent = 'وقف';
        t = setInterval(function () { i++; show(); }, 2500);
      };
      s.el.addEventListener('click', function (e) { if (e.target.classList.contains('sheet__x')) clearInterval(t); });
    });
  });

  /* ================= 115 ألبوم سري ================= */
  function secretList() { return (S.kv && S.kv.secret && S.kv.secret.list) || []; }
  function secretPin() { return (S.kv && S.kv.secret && S.kv.secret.pin) || ''; }
  reg(115, 'ألبوم سري', 'الذكريات والصور', function () {
    var s = sheet('ألبوم سري', 'صور مختارة بكلمة سر');
    function locked() {
      var pin = secretPin();
      if (!pin) return false;
      var ok = ls('secret_ok', '');
      return ok !== pin;
    }
    function paint() {
      var pin = secretPin();
      if (locked()) {
        s.body.innerHTML = '<div class="card"><p class="card__t">مقفول</p><input id="sp-in" type="password" placeholder="الكلمة" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px" /><button class="add" id="sp-go" style="margin-top:8px">افتح</button></div>';
        s.body.querySelector('#sp-go').onclick = function () {
          if (s.body.querySelector('#sp-in').value === pin) { lss('secret_ok', pin); paint(); } else toast('الكلمة غلط');
        };
        return;
      }
      var list = secretList();
      var all = photoOnly().slice(-60).reverse();
      s.body.innerHTML = '<div class="card"><p class="card__t">كلمة السر</p><p class="q__s">' + (pin ? 'متظبطة' : 'مفيش كلمة — الألبوم مفتوح') + '</p>' +
        '<button class="add" id="sp-set">' + (pin ? 'غيّر الكلمة' : 'حط كلمة') + '</button></div>' +
        '<div class="card"><p class="card__t">في الألبوم (' + nf.format(list.length) + ')</p>' +
        (list.length ? '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">' + list.map(function (p) { return '<div class="shot" style="aspect-ratio:1"><img data-mp="' + esc(p) + '" alt="" /></div>'; }).join('') + '</div>' : '<p class="q__s">فاضي</p>') + '</div>' +
        '<div class="card"><p class="card__t">ضيف صور</p>' + (all.length ? rows(all.slice(0, 25), function (m) { return ago(m.created_at) + ' · ' + txtOf(m); }) : '<p class="q__s">مفيش صور</p>') +
        '<p class="f2hint">القفل بيمنع فتح الشاشة دي من غير الكلمة. الصور نفسها متخزنة في نفس مكان باقي الصور، مش مشفّرة.</p></div>';
      fillImgs(s.body);
      s.body.querySelector('#sp-set').onclick = function () {
        ask('كلمة السر (٤ حروف أو أرقام على الأقل)', '').then(function (v) {
          if (!v || v.trim().length < 4) return toast('قصيرة أوي');
          setKv('secret', { list: secretList(), pin: v.trim() }).then(function (ok) { if (ok) { lss('secret_ok', v.trim()); paint(); toast('اتظبطت'); } });
        });
      };
      var card = $$('.card', s.body)[2];
      if (card) wire(card, all.slice(0, 25), function (m) {
        var cur = secretList().slice();
        if (cur.indexOf(m.media_path) < 0) cur.push(m.media_path);
        setKv('secret', { list: cur, pin: secretPin() }).then(function (ok) { if (ok) { paint(); toast('اتضافت'); } });
      });
    }
    paint();
  });

  /* ================= 116 ذكرى الأسبوع ================= */
  reg(116, 'ذكرى الأسبوع', 'الذكريات والصور', function () {
    loadMsgs().then(function () {
      var s = sheet('ذكرى الأسبوع', 'حاجة من نفس اليوم من أسبوع أو شهر أو سنة');
      var now = new Date();
      var targets = [7, 30, 90, 365];
      var found = null;
      targets.forEach(function (d) {
        if (found) return;
        var t = new Date(now.getTime() - d * 86400000);
        var same = S.msgs.filter(function (m) { return new Date(m.created_at).toDateString() === t.toDateString(); });
        if (same.length) found = { d: d, list: same };
      });
      if (!found) {
        s.body.innerHTML = '<p class="f2hint">مفيش رسايل في نفس اليوم من أسبوع أو شهر أو سنة. جرّب بكرة.</p>';
        return;
      }
      var m = found.list[Math.floor(Math.random() * found.list.length)];
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (found.d === 7 ? 'من أسبوع' : found.d === 30 ? 'من شهر' : found.d === 90 ? 'من ٣ شهور' : 'من سنة') + '</p>' +
        (m.media_path && m.kind === 'photo' ? '<div class="shot" style="margin:8px 0"><img data-mp="' + esc(m.media_path) + '" alt="" /></div>' : '') +
        '<p class="q__s">«' + esc(txtOf(m)) + '»</p><p class="q__s">' + esc(who(m)) + ' · ' + esc(new Date(m.created_at).toLocaleDateString('ar-EG')) + '</p>' +
        '<button class="add" id="mw-send" style="margin-top:8px">ابعتها تاني</button></div>';
      fillImgs(s.body);
      s.body.querySelector('#mw-send').onclick = function () { send('فاكرة اليوم ده؟ «' + txtOf(m) + '»').then(function () { toast('اتبعتت'); }); };
    });
  });

  /* ================= 117 تعليق صوتي على صورة ================= */
  function vnotes() { return (S.kv && S.kv.vnotes && S.kv.vnotes.list) || []; }
  reg(117, 'تعليق صوتي على صورة', 'الذكريات والصور', function () {
    loadMsgs().then(function () {
      var s = sheet('تعليق صوتي على صورة', 'اختار صورة، وسجّل تعليق عليها');
      var list = photoOnly().slice(-25).reverse();
      var sel = null;
      function paint() {
        s.body.innerHTML = '<div class="card"><p class="card__t">' + (sel ? 'الصورة المختارة' : 'اختار صورة') + '</p>' +
          (sel ? '<div class="shot" style="margin:8px 0"><img data-mp="' + esc(sel.media_path) + '" alt="" /></div>' : '') +
          '<button class="add" id="vn-rec">' + (sel ? 'سجّل تعليق' : 'اختار من تحت') + '</button></div>' +
          '<div class="card"><p class="card__t">الصور</p>' + (list.length ? rows(list, function (m) { return ago(m.created_at) + ' · ' + txtOf(m); }) : '<p class="q__s">مفيش صور</p>') + '</div>' +
          '<div class="card"><p class="card__t">تعليقاتكم (' + nf.format(vnotes().length) + ')</p>' +
          (vnotes().length ? vnotes().slice().reverse().map(function (v) {
            return '<div class="nrow"><div class="nrow__t">🎙️ تعليق صوتي</div><div class="nrow__m">' + esc(ago(v.at)) + '</div>' +
              '<div class="nrow__b"><button data-vp2="' + v.id + '">شغّله</button><button data-vpx="' + v.id + '">امسحه</button></div></div>';
          }).join('') : '<p class="q__s">لسه مفيش تعليقات</p>') + '</div>';
        fillImgs(s.body);
        wire($$('.card', s.body)[1], list, function (m) { sel = m; paint(); });
        var rec = s.body.querySelector('#vn-rec');
        if (rec) rec.onclick = function () {
          if (!sel) return toast('اختار صورة الأول');
          if (!navigator.mediaDevices || !window.MediaRecorder) return toast('التسجيل مش متاح هنا');
          toast('بنطلب المايك…');
          navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
            var mr = new MediaRecorder(st);
            var chunks = [];
            mr.ondataavailable = function (e) { chunks.push(e.data); };
            mr.onstop = function () {
              st.getTracks().forEach(function (t) { t.stop(); });
              var blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
              var path = S.room + '/' + crypto.randomUUID() + '.webm';
              S.sb.storage.from('media').upload(path, blob, { contentType: 'audio/webm' }).then(function (r) {
                if (r.error) { toast('الرفع فشل'); return; }
                var cur = vnotes().slice();
                cur.push({ id: 'v' + Date.now(), p: path, photo: sel.media_path, at: new Date().toISOString() });
                setKv('vnotes', { list: cur }).then(function (ok) { if (ok) { paint(); toast('اتسجل'); } });
              });
            };
            mr.start();
            toast('بنسجل… دوس لما تخلص');
            var stopBtn = s.body.querySelector('#vn-rec');
            stopBtn.textContent = 'خلص التسجيل';
            stopBtn.onclick = function () { try { mr.stop(); } catch (e) {} };
          }).catch(function () { toast('مش قادرة أوصل للمايك'); });
        };
        $$('[data-vp2]', s.body).forEach(function (b) {
          b.onclick = function () {
            var v = vnotes().filter(function (x) { return x.id === b.dataset.vp2; })[0];
            if (!v) return;
            mediaUrl(v.p).then(function (u) { if (u) { try { new Audio(u).play(); } catch (e) {} } });
          };
        });
        $$('[data-vpx]', s.body).forEach(function (b) {
          b.onclick = function () {
            var cur = vnotes().filter(function (x) { return x.id !== b.dataset.vpx; });
            setKv('vnotes', { list: cur }).then(paint);
          };
        });
      }
      paint();
    });
  });

  /* ================= 118 مقارنة سنة بسنة ================= */
  reg(118, 'مقارنة سنة بسنة', 'الذكريات والصور', function () {
    loadMsgs().then(function () {
      var s = sheet('سنة بسنة', 'كام رسالة وصورة وصوت كل سنة');
      var by = {};
      S.msgs.forEach(function (m) {
        var y = new Date(m.created_at).getFullYear();
        by[y] = by[y] || { t: 0, p: 0, v: 0 };
        if (m.kind === 'text') by[y].t++;
        else if (m.kind === 'photo' || m.kind === 'video') by[y].p++;
        else if (m.kind === 'voice') by[y].v++;
      });
      var ys = Object.keys(by).sort();
      if (!ys.length) { s.body.innerHTML = '<p class="f2hint">مفيش داتا كفاية.</p>'; return; }
      s.body.innerHTML = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' + ys.map(function (y) {
        var d = by[y];
        return '<div class="card" style="margin:0"><p class="card__t">' + y + '</p><p class="q__s">' + nf.format(d.t) + ' رسالة<br>' + nf.format(d.p) + ' صورة<br>' + nf.format(d.v) + ' فويس</p></div>';
      }).join('') + '</div>' + (ys.length === 1 ? '<p class="f2hint">لسه عندكم سنة واحدة مسجلة — المقارنة هتبقى مفيدة بعد سنة كمان.</p>' : '');
    });
  });

  /* ================= 119 تصدير ألبوم ================= */
  var CRC_T = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zipStore(files) {
    var enc = new TextEncoder(), parts = [], central = [], off = 0;
    files.forEach(function (f) {
      var name = enc.encode(f.name), crc = crc32(f.data), size = f.data.length;
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, 0, true); lh.setUint16(12, 0, true); lh.setUint32(14, crc, true); lh.setUint32(18, size, true); lh.setUint32(22, size, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, f.data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0, true); ch.setUint32(16, crc, true);
      ch.setUint32(20, size, true); ch.setUint32(24, size, true); ch.setUint16(28, name.length, true);
      ch.setUint32(42, off, true);
      central.push(new Uint8Array(ch.buffer), name);
      off += 30 + name.length + size;
    });
    var csize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, csize, true); end.setUint32(16, off, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/zip' });
  }
  reg(119, 'تصدير ألبوم', 'الذكريات والصور', function () {
    loadMsgs().then(function () {
      var s = sheet('تصدير ألبوم', 'بينزّل صوركم في ملف zip واحد');
      var list = photoOnly();
      s.body.innerHTML = '<div class="card"><p class="card__t">' + nf.format(list.length) + ' صورة</p>' +
        '<p class="q__s">التنزيل بيحصل على الجهاز ده. الصور الكبيرة ممكن تاخد وقت.</p>' +
        '<button class="add" id="ex-go">نزّل الألبوم</button><p class="q__s" id="ex-st" style="margin-top:8px"></p></div>';
      s.body.querySelector('#ex-go').onclick = async function () {
        if (!list.length) return toast('مفيش صور');
        var st = s.body.querySelector('#ex-st');
        var files = [], i = 0;
        for (i = 0; i < list.length; i++) {
          st.textContent = 'بنجهز ' + nf.format(i + 1) + ' من ' + nf.format(list.length) + '…';
          try {
            var u = await mediaUrl(list[i].media_path);
            if (!u) continue;
            var res = await fetch(u);
            var buf = await res.arrayBuffer();
            var ext = (list[i].media_path.split('.').pop() || 'jpg').slice(0, 5);
            files.push({ name: 'beina-' + String(i + 1).padStart(3, '0') + '.' + ext, data: new Uint8Array(buf) });
          } catch (e) {}
        }
        if (!files.length) { st.textContent = 'مفيش صور اتنزلت'; return; }
        st.textContent = 'بنضغط…';
        var blob = zipStore(files);
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'beina-album-' + new Date().toISOString().slice(0, 10) + '.zip';
        document.body.appendChild(a); a.click(); a.remove();
        st.textContent = 'خلص — ' + nf.format(files.length) + ' صورة';
        toast('الألبوم اتنزل');
      };
    });
  });

  /* ================= 120 ذكرى عشوائية ================= */
  reg(120, 'ذكرى عشوائية', 'الذكريات والصور', function () {
    loadMsgs().then(function () {
      var s = sheet('ذكرى عشوائية', 'حاجة من الماضي، كل مرة حاجة');
      function paint() {
        var pool = S.msgs.filter(function (m) { return m.body || m.media_path; });
        if (!pool.length) { s.body.innerHTML = '<p class="f2hint">لسه مفيش ذكريات.</p>'; return; }
        var m = pool[Math.floor(Math.random() * pool.length)];
        s.body.innerHTML = '<div class="card"><p class="card__t">' + esc(new Date(m.created_at).toLocaleDateString('ar-EG')) + '</p>' +
          (m.media_path && m.kind === 'photo' ? '<div class="shot" style="margin:8px 0"><img data-mp="' + esc(m.media_path) + '" alt="" /></div>' : '') +
          '<p class="q__s">' + esc(txtOf(m)) + '</p><p class="q__s">' + esc(who(m)) + ' · ' + esc(ago(m.created_at)) + '</p>' +
          '<div class="act"><button class="act__b" id="rn-2">واحدة تانية</button><button class="act__b" id="rn-s">ابعتها</button></div></div>';
        fillImgs(s.body);
        s.body.querySelector('#rn-2').onclick = paint;
        s.body.querySelector('#rn-s').onclick = function () { send('فاكرة اليوم ده؟ «' + txtOf(m) + '»').then(function () { toast('اتبعتت'); }); };
      }
      paint();
    });
  });


  /* ================= أدوات الألعاب ================= */
  function sendK(kind, body) {
    var row = { room: S.room, sender: S.uid, sender_name: (S.me && S.me.name) || '', kind: kind, body: body, reply_id: null };
    return S.sb.from('messages').insert(row).select().single().then(function (r) {
      if (r.error) { toast('مبعتتش، جرّب تاني'); return null; }
      S.msgs.push(r.data);
      return r.data;
    });
  }
  function gameMsgs(prefix) {
    return S.msgs.filter(function (m) { return m.kind === 'game' && (m.body || '').indexOf(prefix) === 0; });
  }
  function scoreAdd(n) {
    var sc = (S.kv && S.kv.scores && S.kv.scores.map) || {};
    sc[S.uid] = (sc[S.uid] || 0) + n;
    return setKv('scores', { map: sc });
  }
  function myScore() { var sc = (S.kv && S.kv.scores && S.kv.scores.map) || {}; return sc[S.uid] || 0; }
  function partnerScore() { var sc = (S.kv && S.kv.scores && S.kv.scores.map) || {}; return (S.partner && sc[S.partner.uid]) || 0; }

  /* ================= 121 إكس أو ================= */
  reg(121, 'إكس أو', 'ألعاب', function () {
    loadMsgs().then(function () {
      var s = sheet('إكس أو', 'كل حركة بتوصل للتاني في الشات');
      function state() {
        var g = gameMsgs('XO:').slice(-1)[0];
        if (!g) return { b: '---------', last: null };
        try { var d = JSON.parse(g.body.slice(3)); return { b: d.b || '---------', last: g.sender }; } catch (e) { return { b: '---------', last: g.sender }; }
      }
      function starter() {
        var gm = gameMsgs('XO:');
        for (var i = gm.length - 1; i >= 0; i--) {
          try { var d = JSON.parse(gm[i].body.slice(3)); if ((d.b || '').replace(/-/g, '') === '') return gm[i].sender; } catch (e) {}
        }
        return gm.length ? gm[0].sender : S.uid;
      }
      function winner(b) {
        var L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
        for (var i = 0; i < L.length; i++) {
          var a = b[L[i][0]], c = b[L[i][1]], d = b[L[i][2]];
          if (a !== '-' && a === c && c === d) return a;
        }
        return b.indexOf('-') < 0 ? 'draw' : null;
      }
      function paint() {
        var st = state(), b = st.b, w = winner(b);
        var mine = starter() === S.uid ? 'X' : 'O';
        var turnIsMine = !w && (!st.last || st.last !== S.uid);
        s.body.innerHTML = '<div class="card"><p class="card__t">' + (w === 'draw' ? 'تعادل' : w ? 'كسب ' + (w === mine ? 'انت' : (S.partner && S.partner.name) || 'التاني') : turnIsMine ? 'دورك (' + mine + ')' : 'دور التاني (' + (mine === 'X' ? 'O' : 'X') + ')') + '</p>' +
          '<div id="xo" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:10px 0">' +
          b.split('').map(function (c, i) {
            return '<button data-c="' + i + '" style="aspect-ratio:1;border-radius:14px;background:#f9f1f2;font-size:28px;font-family:var(--disp);color:var(--rose2)">' + (c === '-' ? '' : c) + '</button>';
          }).join('') + '</div>' +
          '<button class="add" id="xo-new">لعبة جديدة</button>' +
          '<p class="f2hint">انت X والتاني O. اللعبة بتتحفظ في الشات، فأي واحد يفتح يلاقي الدور.</p></div>';
        $$('[data-c]', s.body).forEach(function (btn) {
          btn.onclick = function () {
            var st2 = state(), b2 = st2.b;
            if (winner(b2)) return toast('اللعبة خلصت');
            if (st2.last === S.uid) return toast('دور التاني');
            var i = parseInt(btn.dataset.c, 10);
            if (b2[i] !== '-') return;
            var arr = b2.split('');
            arr[i] = starter() === S.uid ? 'X' : 'O';
            var nb = arr.join('');
            var w2 = winner(nb);
            sendK('game', 'XO:' + JSON.stringify({ b: nb })).then(function () { paint(); });
            if (w2 && w2 !== 'draw') scoreAdd(3);
          };
        });
        s.body.querySelector('#xo-new').onclick = function () {
          sendK('game', 'XO:' + JSON.stringify({ b: '---------' })).then(function () { paint(); });
        };
      }
      paint();
    });
  });

  /* ================= 122 ذاكرة أرقام ================= */
  reg(122, 'ذاكرة أرقام', 'ألعاب', function () {
    var s = sheet('ذاكرة أرقام', 'شوف الرقم واحفظه، واكتبه');
    var seq = '', level = 0, showing = false;
    function start() {
      level = 1; seq = String(Math.floor(Math.random() * 9) + 1); paint();
    }
    function paint(msg) {
      s.body.innerHTML = '<div class="card"><p class="card__t">مرحلة ' + nf.format(level) + '</p>' +
        '<p class="q__s" style="font-size:34px;letter-spacing:.12em;direction:ltr;text-align:center;font-family:var(--disp)">' + (showing ? seq : '••••') + '</p>' +
        (msg ? '<p class="q__s">' + esc(msg) + '</p>' : '') +
        '<input id="mn-in" type="text" inputmode="numeric" placeholder="اكتب الرقم" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:18px;direction:ltr;text-align:center" />' +
        '<div class="act" style="margin-top:10px"><button class="act__b" id="mn-show">شوف الرقم</button><button class="act__b" id="mn-ok">تأكيد</button></div>' +
        '<p class="f2hint">أعلى نتيجة عندك: ' + nf.format(ls('mnbest', 0)) + '</p></div>';
      s.body.querySelector('#mn-show').onclick = function () {
        showing = true; paint();
        setTimeout(function () { showing = false; paint(); }, 1800);
      };
      s.body.querySelector('#mn-ok').onclick = function () {
        var v = (s.body.querySelector('#mn-in').value || '').trim();
        if (v === seq) {
          level++;
          seq += String(Math.floor(Math.random() * 9) + 1);
          showing = true; paint('صح! الرقم الجديد أهو');
          setTimeout(function () { showing = false; paint(); }, 2200);
          if (level - 1 > ls('mnbest', 0)) lss('mnbest', level - 1);
        } else {
          var best = ls('mnbest', 0);
          sendK('game', 'لعبة ذاكرة: وصلت لمرحلة ' + nf.format(level - 1) + ' (أعلى نتيجة ' + nf.format(best) + ')').then(function () {});
          scoreAdd(level - 1);
          paint('غلط. الرقم كان ' + seq + ' — بدأنا من الأول');
          level = 0;
        }
      };
    }
    start();
  });

  /* ================= 123 من سيربح ================= */
  var QUIZ = [
    { q: 'إيه أطول نهر في العالم؟', o: ['النيل', 'الأمازون', 'دجلة'], a: 0 },
    { q: 'عاصمة المغرب؟', o: ['الدار البيضاء', 'الرباط', 'فاس'], a: 1 },
    { q: 'كام محافظة في مصر؟', o: ['٢٥', '٢٧', '٣٠'], a: 1 },
    { q: 'أكبر كوكب في المجموعة الشمسية؟', o: ['زحل', 'المشتري', 'نبتون'], a: 1 },
    { q: 'الهرم الأكبر بناه؟', o: ['خوفو', 'خفرع', 'منقرع'], a: 0 },
    { q: 'أسرع حيوان بري؟', o: ['الأسد', 'الفهد', 'الحصان'], a: 1 },
    { q: 'عدد أيام السنة الكبيسة؟', o: ['٣٦٥', '٣٦٦', '٣٦٤'], a: 1 },
    { q: 'أطول سورة في القرآن؟', o: ['البقرة', 'آل عمران', 'النساء'], a: 0 }
  ];
  reg(123, 'من سيربح', 'ألعاب', function () {
    var s = sheet('من سيربح', '٨ أسئلة، وكل صح نقطة');
    var i = 0, pts = 0;
    function paint() {
      if (i >= QUIZ.length) {
        sendK('game', 'من سيربح: جبت ' + nf.format(pts) + ' من ' + nf.format(QUIZ.length)).then(function () {});
        scoreAdd(pts);
        s.body.innerHTML = '<div class="card"><p class="card__t">خلصت</p><p class="q__s">جبت ' + nf.format(pts) + ' من ' + nf.format(QUIZ.length) + '</p><button class="add" id="qz-again">العب تاني</button></div>';
        s.body.querySelector('#qz-again').onclick = function () { i = 0; pts = 0; paint(); };
        return;
      }
      var q = QUIZ[i];
      s.body.innerHTML = '<div class="card"><p class="card__t">سؤال ' + nf.format(i + 1) + ' من ' + nf.format(QUIZ.length) + '</p>' +
        '<p class="q__s" style="font-size:16px">' + esc(q.q) + '</p>' +
        q.o.map(function (o, k) { return '<button class="add" data-qo="' + k + '" style="display:block;width:100%;text-align:right;margin-top:8px">' + esc(o) + '</button>'; }).join('') + '</div>';
      $$('[data-qo]', s.body).forEach(function (b) {
        b.onclick = function () {
          if (parseInt(b.dataset.qo, 10) === q.a) { pts++; toast('صح'); } else toast('غلط');
          i++; paint();
        };
      });
    }
    paint();
  });

  /* ================= 124 كلمات ================= */
  reg(124, 'كلمات', 'ألعاب', function () {
    loadMsgs().then(function () {
      var s = sheet('كلمات', 'كل كلمة تبدأ بآخر حرف من اللي قبلها');
      function last() {
        var all = S.msgs.filter(function (m) { return m.kind === 'game' && (m.body || '').indexOf('كلمة:') === 0; });
        return all.slice(-1)[0] || null;
      }
      function paint(msg) {
        var m = last();
        var word = m ? (m.body.slice(5) || '').trim() : '';
        var need = word ? word.slice(-1) : '';
        s.body.innerHTML = '<div class="card"><p class="card__t">' + (word ? 'الكلمة: ' + esc(word) : 'ابدأ انت') + '</p>' +
          (word ? '<p class="q__s">لازم تبدأ بحرف «' + esc(need) + '» — ' + esc(who(m)) + ' · ' + esc(ago(m.created_at)) + '</p>' : '<p class="q__s">اكتب أول كلمة وابعت</p>') +
          (msg ? '<p class="q__s">' + esc(msg) + '</p>' : '') +
          '<input id="wd-in" type="text" placeholder="كلمة" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:16px" />' +
          '<button class="add" id="wd-go" style="margin-top:10px">ابعت</button></div>';
        s.body.querySelector('#wd-go').onclick = function () {
          var v = (s.body.querySelector('#wd-in').value || '').trim();
          if (!v) return;
          if (need && v.charAt(0) !== need) return toast('لازم تبدأ بحرف ' + need);
          sendK('game', 'كلمة: ' + v).then(function () { paint(); });
        };
      }
      paint();
    });
  });

  /* ================= 125 أكمل الجملة ================= */
  var FILL = ['أحلى حاجة في يومي…', 'لو سافرنا بكرة…', 'أول مرة شفتك…', 'بحب فيك…', 'حاجة نفسي نعملها قبل آخر السنة…', 'أكتر لحظة بضحك فيها…', 'لو رجع بنا الزمن…', 'حاجة صغيرة بتفرحني…'];
  reg(125, 'أكمل الجملة', 'ألعاب', function () {
    var s = sheet('أكمل الجملة', 'جملة ناقصة، والاتنين يكمّلوها');
    var cur = FILL[Math.floor(Math.random() * FILL.length)];
    function paint() {
      s.body.innerHTML = '<div class="card"><p class="card__t">' + esc(cur) + '</p>' +
        '<input id="fl-in" type="text" placeholder="كمّل…" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:16px" />' +
        '<div class="act" style="margin-top:10px"><button class="act__b" id="fl-send">ابعتها</button><button class="act__b" id="fl-new">جملة تانية</button></div></div>';
      s.body.querySelector('#fl-send').onclick = function () {
        var v = (s.body.querySelector('#fl-in').value || '').trim();
        if (!v) return;
        sendK('text', cur + ' ' + v).then(function () { toast('اتبعتت'); });
      };
      s.body.querySelector('#fl-new').onclick = function () { cur = FILL[Math.floor(Math.random() * FILL.length)]; paint(); };
    }
    paint();
  });

  /* ================= 126 تحدي الصور ================= */
  reg(126, 'تحدي الصور', 'ألعاب', function () {
    loadMsgs().then(function () {
      var s = sheet('تحدي الصور', 'صورة عشوائية، والاتنين يخمّنوا حكايتها');
      var list = photoOnly();
      if (!list.length) { s.body.innerHTML = '<p class="f2hint">محتاجين صور الأول.</p>'; return; }
      var cur = list[Math.floor(Math.random() * list.length)];
      s.body.innerHTML = '<div class="card"><p class="card__t">دي من امتى؟</p>' +
        '<div class="shot" style="margin:8px 0"><img data-mp="' + esc(cur.media_path) + '" alt="" /></div>' +
        '<p class="q__s" id="ph-ans" style="display:none">دي من ' + esc(new Date(cur.created_at).toLocaleDateString('ar-EG')) + '</p>' +
        '<div class="act"><button class="act__b" id="ph-show">وريني الإجابة</button><button class="act__b" id="ph-send">ابعت التحدي</button></div>' +
        '<button class="add" id="ph-new" style="margin-top:10px">صورة تانية</button></div>';
      fillImgs(s.body);
      s.body.querySelector('#ph-show').onclick = function () { s.body.querySelector('#ph-ans').style.display = ''; };
      s.body.querySelector('#ph-send').onclick = function () { sendK('text', 'تحدي: الصورة دي من امتى؟ 😄').then(function () { toast('اتبعت'); }); };
      s.body.querySelector('#ph-new').onclick = function () { s.el.remove(); openF(126); };
    });
  });

  /* ================= 127 أسئلة عميقة ================= */
  var DEEP = ['إيه الحاجة اللي بتخاف تقولها لي؟', 'إمتى حسيت إنك مرتاح معايا أكتر؟', 'إيه اللي محتاجه مني ومش بتطلبه؟', 'إيه أكتر حاجة بتخليك تحس إنك مش مفهوم؟', 'لو عندك أمنية واحدة تتحقق بكرة؟', 'إيه الحاجة اللي بتفتخر بيها في نفسك ومحدش عارفها؟', 'إيه أصعب حاجة عدّيت بيها لوحدك؟', 'إيه اللي نفسك نغيره في علاقتنا؟'];
  reg(127, 'أسئلة عميقة', 'ألعاب', function () {
    var s = sheet('أسئلة عميقة', 'سؤال واحد في المرة، وجاوبوا بصراحة');
    var cur = DEEP[Math.floor(Math.random() * DEEP.length)];
    function paint() {
      s.body.innerHTML = '<div class="card"><p class="card__t">السؤال</p><p class="q__s" style="font-size:16px">' + esc(cur) + '</p>' +
        '<div class="act"><button class="act__b" id="dp-send">ابعته</button><button class="act__b" id="dp-new">سؤال تاني</button></div>' +
        '<p class="f2hint">' + nf.format(DEEP.length) + ' سؤال في القايمة.</p></div>';
      s.body.querySelector('#dp-send').onclick = function () { sendK('text', cur).then(function () { toast('اتبعت'); }); };
      s.body.querySelector('#dp-new').onclick = function () { cur = DEEP[Math.floor(Math.random() * DEEP.length)]; paint(); };
    }
    paint();
  });

  /* ================= 128 لعبة الصدق ================= */
  var TRUTH = ['قول حاجة عملتها وماندمتش عليها', 'قول أكتر حاجة بتخاف منها', 'قول حاجة فيّ نفسك تغيرها', 'قول أول انطباع عني', 'قول أكبر كدبة صغيرة قلتها', 'قول حاجة نفسك تجربها ومجربتهاش'];
  reg(128, 'لعبة الصدق', 'ألعاب', function () {
    var s = sheet('لعبة الصدق', 'سؤال صريح، واللي يتهرب يخسر نقطة');
    var cur = TRUTH[Math.floor(Math.random() * TRUTH.length)];
    function paint() {
      s.body.innerHTML = '<div class="card"><p class="card__t">' + esc(cur) + '</p>' +
        '<div class="act"><button class="act__b" id="tr-send">ابعته</button><button class="act__b" id="tr-new">سؤال تاني</button></div>' +
        '<button class="add" id="tr-lose" style="margin-top:10px">اللي يتهرب: نقصه نقطة</button></div>';
      s.body.querySelector('#tr-send').onclick = function () { sendK('text', 'صدق: ' + cur).then(function () { toast('اتبعت'); }); };
      s.body.querySelector('#tr-new').onclick = function () { cur = TRUTH[Math.floor(Math.random() * TRUTH.length)]; paint(); };
      s.body.querySelector('#tr-lose').onclick = function () { sendK('game', 'لعبة الصدق: واحد فينا تهرب 😄').then(function () { toast('اتبعت'); }); };
    }
    paint();
  });

  /* ================= 129 مسابقة سرعة ================= */
  reg(129, 'مسابقة سرعة', 'ألعاب', function () {
    var s = sheet('مسابقة سرعة', '٥ عمليات حساب في ٣٠ ثانية');
    var i = 0, pts = 0, q = null, t0 = 0, timer = null;
    function newQ() {
      var a = Math.floor(Math.random() * 12) + 2, b = Math.floor(Math.random() * 12) + 2;
      var op = Math.random() < 0.5 ? '+' : '×';
      q = { t: a + ' ' + op + ' ' + b, a: op === '+' ? a + b : a * b };
    }
    function paint(msg) {
      if (i >= 5) {
        clearInterval(timer);
        var secs = ((Date.now() - t0) / 1000).toFixed(1);
        sendK('game', 'مسابقة سرعة: ' + nf.format(pts) + '/5 في ' + secs + ' ثانية').then(function () {});
        scoreAdd(pts);
        s.body.innerHTML = '<div class="card"><p class="card__t">خلصت</p><p class="q__s">' + nf.format(pts) + ' من ٥ في ' + esc(secs) + ' ثانية</p><button class="add" id="sp2-again">العب تاني</button></div>';
        s.body.querySelector('#sp2-again').onclick = function () { i = 0; pts = 0; t0 = Date.now(); newQ(); paint(); };
        return;
      }
      s.body.innerHTML = '<div class="card"><p class="card__t">سؤال ' + nf.format(i + 1) + ' من ٥</p>' +
        '<p class="q__s" style="font-size:30px;direction:ltr;text-align:center;font-family:var(--disp)">' + esc(q.t) + ' = ?</p>' +
        (msg ? '<p class="q__s">' + esc(msg) + '</p>' : '') +
        '<input id="sq-in" type="text" inputmode="numeric" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:18px;direction:ltr;text-align:center" />' +
        '<button class="add" id="sq-ok" style="margin-top:10px">تأكيد</button>' +
        '<p class="f2hint">الوقت بدأ. النتيجة بتتبعت في الشات.</p></div>';
      var inp = s.body.querySelector('#sq-in');
      try { inp.focus(); } catch (e) {}
      s.body.querySelector('#sq-ok').onclick = function () {
        var v = parseInt((inp.value || '').trim(), 10);
        if (v === q.a) { pts++; i++; newQ(); paint('صح'); } else { i++; newQ(); paint('غلط — الجواب ' + q.a); }
      };
    }
    t0 = Date.now();
    timer = setInterval(function () { if ((Date.now() - t0) / 1000 > 30 && i < 5) { i = 5; paint(); } }, 1000);
    newQ();
    paint();
  });

  /* ================= 130 بطولة بنقاط ================= */
  reg(130, 'بطولة بنقاط', 'ألعاب', function () {
    var s = sheet('بطولة بنقاط', 'مجموع نقاطكم من كل الألعاب');
    function paint() {
      var me = myScore(), pr = partnerScore();
      var games = S.msgs.filter(function (m) { return m.kind === 'game'; }).length;
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (me === pr ? 'متعادلين' : me > pr ? 'انت متقدم' : ((S.partner && S.partner.name) || 'التاني') + ' متقدم') + '</p>' +
        '<p class="q__s">انت: ' + nf.format(me) + ' نقطة<br>' + esc((S.partner && S.partner.name) || 'التاني') + ': ' + nf.format(pr) + ' نقطة</p>' +
        '<p class="q__s">' + nf.format(games) + ' لعبة اتلعبت في الشات</p>' +
        '<button class="add" id="tp-reset">صفر النقاط</button>' +
        '<p class="f2hint">النقاط بتتجمع من إكس أو، ذاكرة الأرقام، من سيربح ومسابقة السرعة.</p></div>';
      s.body.querySelector('#tp-reset').onclick = function () {
        askYes('تصفير نقاط الاتنين؟', 'صفّر').then(function (ok) { if (ok) setKv('scores', { map: {} }).then(function () { paint(); toast('اتصفرت'); }); });
      };
    }
    paint();
  });


  /* ================= 131 خطة مواعيد ================= */
  function plans() { return (S.kv && S.kv.plans && S.kv.plans.list) || []; }
  reg(131, 'خطة مواعيد', 'بينا وعلاقتنا', function () {
    var s = sheet('خطة مواعيد', 'اتفقوا على خروجة وثبتوها');
    function paint() {
      var list = plans();
      s.body.innerHTML = '<div class="card"><p class="card__t">موعد جديد</p>' +
        '<input id="pl-w" type="text" placeholder="الخروجة (سينما، قهوة، مشي)" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px" />' +
        '<input id="pl-d" type="date" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin-top:8px" />' +
        '<button class="add" id="pl-add" style="margin-top:10px">ثبت الموعد</button></div>' +
        '<div class="card"><p class="card__t">مواعيدنا (' + nf.format(list.length) + ')</p>' +
        (list.length ? list.slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; }).map(function (p, i) {
          var dd = Math.ceil((new Date(p.d + 'T00:00:00').getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
          return '<div class="f2row"><span class="f2row__b" style="white-space:normal">' + esc(p.w) + '<br><span style="color:var(--ink2);font-size:10.5px">' + esc(p.d) + ' · ' + (dd > 0 ? 'فاضل ' + nf.format(dd) + ' يوم' : dd === 0 ? 'النهارده' : 'عدّى') + '</span></span><button class="f2row__x" data-pld="' + esc(p.id) + '">×</button></div>';
        }).join('') : '<p class="q__s">مفيش مواعيد</p>') + '</div>';
      s.body.querySelector('#pl-add').onclick = function () {
        var w = (s.body.querySelector('#pl-w').value || '').trim();
        var d = s.body.querySelector('#pl-d').value;
        if (!w || !d) return toast('اكتب الخروجة والتاريخ');
        var cur = plans().slice();
        cur.push({ id: 'p' + Date.now(), w: w.slice(0, 80), d: d });
        setKv('plans', { list: cur }).then(function (ok) {
          if (!ok) return;
          send('موعدنا: ' + w + ' يوم ' + d).then(function () {});
          paint(); toast('اتثبت');
        });
      };
      $$('[data-pld]', s.body).forEach(function (b) {
        b.onclick = function () {
          var cur = plans().filter(function (x) { return x.id !== b.dataset.pld; });
          setKv('plans', { list: cur }).then(paint);
        };
      });
    }
    paint();
  });

  /* ================= 132 سجل أول مرة ================= */
  reg(132, 'سجل أول مرة', 'بينا وعلاقتنا', function () {
    loadMsgs().then(function () {
      var s = sheet('سجل أول مرة', 'أول رسالة، أول صورة، أول فويس — والباقي بتضيفه');
      function firstOf(kind) { return S.msgs.filter(function (m) { return m.kind === kind; })[0] || null; }
      var auto = [
        ['أول كلام', firstOf('text')],
        ['أول صورة', firstOf('photo')],
        ['أول فويس', firstOf('voice')],
        ['أول ستيكر', firstOf('sticker')]
      ].filter(function (x) { return x[1]; });
      var manual = (S.kv && S.kv.firsts && S.kv.firsts.list) || [];
      s.body.innerHTML = '<div class="card"><p class="card__t">من الكلام</p>' +
        (auto.length ? auto.map(function (x) {
          return '<div class="nrow"><div class="nrow__t">' + esc(x[0]) + '</div><div class="nrow__m"><span>' + esc(new Date(x[1].created_at).toLocaleDateString('ar-EG')) + ' · ' + esc(who(x[1])) + '</span></div></div>';
        }).join('') : '<p class="q__s">لسه مفيش</p>') + '</div>' +
        '<div class="card"><p class="card__t">حاجات بتفتكروها</p>' +
        (manual.length ? manual.map(function (x, i) {
          return '<div class="f2row"><span class="f2row__b" style="white-space:normal">' + esc(x.t) + '<br><span style="color:var(--ink2);font-size:10.5px">' + esc(x.d || '') + '</span></span><button class="f2row__x" data-fd="' + i + '">×</button></div>';
        }).join('') : '<p class="q__s">ضيف أول مرة من عندك</p>') +
        '<button class="add" id="fs-add" style="margin-top:8px">ضيف</button></div>';
      s.body.querySelector('#fs-add').onclick = function () {
        ask('إيه أول مرة؟ (أول خروجة، أول هدية…)', '').then(function (v) {
          if (!v || !v.trim()) return;
          var cur = manual.slice();
          cur.push({ t: v.trim().slice(0, 90), d: new Date().toISOString().slice(0, 10) });
          setKv('firsts', { list: cur }).then(function (ok) { if (ok) { s.el.remove(); openF(132); } });
        });
      };
      $$('[data-fd]', s.body).forEach(function (b) {
        b.onclick = function () {
          var cur = manual.slice(); cur.splice(parseInt(b.dataset.fd, 10), 1);
          setKv('firsts', { list: cur }).then(function () { s.el.remove(); openF(132); });
        };
      });
    });
  });

  /* ================= 133 أسباب بحبك ================= */
  var REASONS = ['عشان بتسمعني من غير ما تستعجلني', 'عشان ضحكتك', 'عشان بتفتكر التفاصيل الصغيرة', 'عشان بتخليني أحس إني في البيت', 'عشان بتقف معايا وقت الزنقة', 'عشان صوتك في الصبح', 'عشان بتفهمني من نص كلمة', 'عشان طيبتك مع اللي حواليك'];
  reg(133, 'أسباب بحبك', 'بينا وعلاقتنا', function () {
    var s = sheet('أسباب بحبك', 'قايمة بتكبر، وكل مرة واحد');
    function paint() {
      var list = (S.kv && S.kv.reasons && S.kv.reasons.list) || [];
      var cur = list.length ? list[Math.floor(Math.random() * list.length)] : REASONS[Math.floor(Math.random() * REASONS.length)];
      s.body.innerHTML = '<div class="card"><p class="card__t">سبب</p><p class="q__s" style="font-size:16px">' + esc(cur) + '</p>' +
        '<div class="act"><button class="act__b" id="rs-send">ابعته</button><button class="act__b" id="rs-new">واحد تاني</button></div>' +
        '<button class="add" id="rs-add" style="margin-top:10px">ضيف سبب من عندك</button></div>' +
        '<div class="card"><p class="card__t">القايمة (' + nf.format(list.length) + ')</p>' +
        (list.length ? list.map(function (t) { return '<div class="lbx__cm">• ' + esc(t) + '</div>'; }).join('') : '<p class="q__s">لسه فاضية — الأساسي ' + nf.format(REASONS.length) + ' أسباب جاهزة</p>') + '</div>';
      s.body.querySelector('#rs-send').onclick = function () { send('بحبك ' + cur).then(function () { toast('اتبعت'); }); };
      s.body.querySelector('#rs-new').onclick = function () { s.el.remove(); openF(133); };
      s.body.querySelector('#rs-add').onclick = function () {
        ask('السبب', '').then(function (v) {
          if (!v || !v.trim()) return;
          var l = list.slice(); l.push(v.trim().slice(0, 120));
          setKv('reasons', { list: l }).then(function (ok) { if (ok) { s.el.remove(); openF(133); } });
        });
      };
    }
    paint();
  });

  /* ================= 134 عداد الضحك ================= */
  reg(134, 'عداد الضحك', 'بينا وعلاقتنا', function () {
    loadMsgs().then(function () {
      var s = sheet('عداد الضحك', 'مين بيضحك أكتر');
      var LAUGH = ['هههه', 'ههه', '😂', '🤣', 'ههههه'];
      var a = 0, b = 0;
      S.msgs.forEach(function (m) {
        if (!m.body || m.kind !== 'text') return;
        var hit = LAUGH.some(function (w) { return m.body.indexOf(w) >= 0; });
        if (!hit) return;
        if (m.sender === S.uid) a++; else b++;
      });
      var top = a === b ? 'متعادلين' : a > b ? 'انت بتضحك أكتر' : ((S.partner && S.partner.name) || 'التاني') + ' بيضحك أكتر';
      s.body.innerHTML = '<div class="card"><p class="card__t">' + esc(top) + '</p>' +
        '<p class="q__s">انت: ' + nf.format(a) + ' مرة<br>' + esc((S.partner && S.partner.name) || 'التاني') + ': ' + nf.format(b) + ' مرة</p>' +
        '<p class="f2hint">بينحسب كل رسالة فيها «هههه» أو 😂 أو 🤣 — رسالة واحدة = مرة.</p></div>';
    });
  });

  /* ================= 135 تحدي ٣٠ يوم ================= */
  var CHAL = ['قولي حاجة بحبها فيك', 'ابعتلها فويس من غير مناسبة', 'صورة مع بعض النهارده', 'اطبخوا حاجة مع بعض', 'امشوا ٢٠ دقيقة من غير موبايل', 'اسألها سؤال جديد', 'قولها شكراً على حاجة صغيرة', 'بصوا لصور قديمة', 'ابعتلها أغنية', 'خطة خروجة الأسبوع'];
  reg(135, 'تحدي ٣٠ يوم', 'بينا وعلاقتنا', function () {
    var s = sheet('تحدي ٣٠ يوم', 'مهمة كل يوم، وعلّموا اللي خلص');
    function done() { return (S.kv && S.kv.chal && S.kv.chal.done) || []; }
    function paint() {
      var d = done();
      var today = Math.min(29, Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 1).getTime()) / 86400000) % 30);
      s.body.innerHTML = '<div class="card"><p class="card__t">' + nf.format(d.length) + ' من ٣٠ خلصوا</p>' +
        '<div style="height:8px;border-radius:6px;background:#f2e4e7;overflow:hidden;margin:10px 0"><div style="height:100%;width:' + Math.round(d.length / 30 * 100) + '%;background:var(--rose)"></div></div>' +
        '<p class="q__s">مهمة النهارده: ' + esc(CHAL[today % CHAL.length]) + '</p>' +
        '<button class="add" id="ch-today">علّم النهارده خلص</button>' +
        '<p class="f2hint">التقدم بيتحفظ للاتنين. المهام بتتكرر كل ١٠ أيام.</p></div>' +
        '<div class="card"><p class="card__t">المهام</p>' + CHAL.map(function (t, i) { return '<div class="lbx__cm">' + (d.indexOf(i) >= 0 ? '✅ ' : '• ') + esc(t) + '</div>'; }).join('') + '</div>';
      s.body.querySelector('#ch-today').onclick = function () {
        var cur = done().slice();
        if (cur.indexOf(today) < 0) cur.push(today);
        setKv('chal', { done: cur }).then(function (ok) { if (ok) { paint(); toast('تمام'); } });
      };
    }
    paint();
  });

  /* ================= 136 رسالة صباح ================= */
  var MORNING = ['صباح الخير يا أحلى حاجة في يومي', 'صباحك سكر، قومي بقى', 'صباح الفل — النهارده يومك', 'صباح الورد يا ورد', 'صباح الخير، وحشتيني من امبارح'];
  reg(136, 'رسالة صباح', 'بينا وعلاقتنا', function () {
    var s = sheet('رسالة صباح', 'واحدة جاهزة تبعتها في ثانية');
    var cur = MORNING[Math.floor(Math.random() * MORNING.length)];
    function paint() {
      s.body.innerHTML = '<div class="card"><p class="card__t">' + esc(cur) + '</p>' +
        '<div class="act"><button class="act__b" id="mg-send">ابعتها</button><button class="act__b" id="mg-new">واحدة تانية</button></div>' +
        '<p class="f2hint">مفيش إرسال تلقائي — دي بتتبعت لما تدوس بس.</p></div>';
      s.body.querySelector('#mg-send').onclick = function () { send(cur).then(function () { toast('اتبعتت'); }); };
      s.body.querySelector('#mg-new').onclick = function () { cur = MORNING[Math.floor(Math.random() * MORNING.length)]; paint(); };
    }
    paint();
  });

  /* ================= 137 ملخص الشهر ================= */
  reg(137, 'ملخص الشهر', 'بينا وعلاقتنا', function () {
    loadMsgs().then(function () {
      var s = sheet('ملخص الشهر', 'الشهر ده في أرقام');
      var now = new Date(), m0 = new Date(now.getFullYear(), now.getMonth(), 1);
      var cur = S.msgs.filter(function (m) { return new Date(m.created_at) >= m0; });
      var t = cur.filter(function (m) { return m.kind === 'text'; }).length;
      var p = cur.filter(function (m) { return m.kind === 'photo' || m.kind === 'video'; }).length;
      var v = cur.filter(function (m) { return m.kind === 'voice'; }).length;
      var days = {};
      cur.forEach(function (m) { var k = new Date(m.created_at).toDateString(); days[k] = (days[k] || 0) + 1; });
      var best = Object.keys(days).sort(function (a, b) { return days[b] - days[a]; })[0];
      var mine = cur.filter(function (m) { return m.sender === S.uid; }).length;
      s.body.innerHTML = '<div class="card"><p class="card__t">' + esc(monthName(monthKey(now.toISOString()))) + '</p>' +
        '<p class="q__s">' + nf.format(t) + ' رسالة · ' + nf.format(p) + ' صورة · ' + nf.format(v) + ' فويس</p>' +
        '<p class="q__s">انت بعتت ' + nf.format(mine) + ' والتاني ' + nf.format(cur.length - mine) + '</p>' +
        (best ? '<p class="q__s">أكتر يوم كلام: ' + esc(new Date(best).toLocaleDateString('ar-EG')) + ' (' + nf.format(days[best]) + ' رسالة)</p>' : '') +
        '<button class="add" id="ms-send" style="margin-top:8px">ابعت الملخص</button></div>';
      s.body.querySelector('#ms-send').onclick = function () {
        send('ملخص الشهر: ' + t + ' رسالة و' + p + ' صورة و' + v + ' فويس ♥').then(function () { toast('اتبعت'); });
      };
    });
  });

  /* ================= 138 أهداف سوا ================= */
  reg(138, 'أهداف سوا', 'بينا وعلاقتنا', function () {
    var s = sheet('أهداف سوا', 'هدف وهدفين، وعلّموا اللي خلص');
    function goals() { return (S.kv && S.kv.goals && S.kv.goals.list) || []; }
    function paint() {
      var g = goals();
      s.body.innerHTML = '<div class="card"><p class="card__t">هدف جديد</p>' +
        '<input id="gl-in" type="text" placeholder="مثلاً: نحوش لرحلة" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px" />' +
        '<button class="add" id="gl-add" style="margin-top:10px">ضيف هدف</button></div>' +
        '<div class="card"><p class="card__t">الأهداف (' + nf.format(g.filter(function (x) { return !x.done; }).length) + ' مفتوح)</p>' +
        (g.length ? g.map(function (x, i) {
          return '<div class="f2row"><button class="f2row__b" data-gl="' + i + '" style="' + (x.done ? 'text-decoration:line-through;opacity:.6' : '') + '">' + (x.done ? '✅ ' : '') + esc(x.t) + '</button></div>';
        }).join('') : '<p class="q__s">مفيش أهداف</p>') + '</div>';
      s.body.querySelector('#gl-add').onclick = function () {
        var v = (s.body.querySelector('#gl-in').value || '').trim();
        if (!v) return;
        var cur = g.slice(); cur.push({ t: v.slice(0, 90), done: false });
        setKv('goals', { list: cur }).then(function (ok) { if (ok) { paint(); toast('اتضاف'); } });
      };
      $$('[data-gl]', s.body).forEach(function (b) {
        b.onclick = function () {
          var cur = g.slice(); var i = parseInt(b.dataset.gl, 10);
          cur[i].done = !cur[i].done;
          setKv('goals', { list: cur }).then(paint);
        };
      });
    }
    paint();
  });

  /* ================= 139 تذكير تصالح ================= */
  reg(139, 'تذكير تصالح', 'بينا وعلاقتنا', function () {
    loadMsgs().then(function () {
      var s = sheet('تذكير تصالح', 'لو السكوت طال، دي كلمة تفتح الكلام');
      var last = S.msgs.length ? new Date(S.msgs[S.msgs.length - 1].created_at) : null;
      var days = last ? Math.floor((Date.now() - last.getTime()) / 86400000) : 0;
      var LINES = ['وحشتني، نتصالح؟', 'أنا مش عايز نفضل كده، تعال نتكلم', 'زعلي مش أهم منك', 'ممكن نتكلم بهدوء شوية؟'];
      var cur = LINES[Math.floor(Math.random() * LINES.length)];
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (days >= 1 ? 'بقالكم ' + nf.format(days) + ' يوم من غير كلام' : 'الكلام لسه ماشي') + '</p>' +
        '<p class="q__s">' + esc(cur) + '</p>' +
        '<div class="act"><button class="act__b" id="rr-send">ابعتها</button><button class="act__b" id="rr-new">كلام تاني</button></div>' +
        '<p class="f2hint">التنبيه ده بيظهرلك هنا بس، مفيش إشعار تلقائي.</p></div>';
      s.body.querySelector('#rr-send').onclick = function () { send(cur).then(function () { toast('اتبعتت'); }); };
      s.body.querySelector('#rr-new').onclick = function () { cur = LINES[Math.floor(Math.random() * LINES.length)]; s.el.remove(); openF(139); };
    });
  });

  /* ================= 140 يوم مميز ================= */
  reg(140, 'يوم مميز', 'بينا وعلاقتنا', function () {
    var s = sheet('يوم مميز', 'حدد يوم وخلّينا نعدّ له');
    function paint() {
      var d = (S.kv && S.kv.bigday) || null;
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (d ? esc(d.n) : 'مفيش يوم محدد') + '</p>' +
        (d ? '<p class="q__s">فاضل ' + nf.format(Math.max(0, Math.ceil((new Date(d.d + 'T00:00:00').getTime() - Date.now()) / 86400000))) + ' يوم</p>' : '<p class="q__s">حدد يوم مهم — فرح، سفر، ذكرى.</p>') +
        '<input id="bd-n" type="text" placeholder="اسم اليوم" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin-top:8px" />' +
        '<input id="bd-d" type="date" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin-top:8px" />' +
        '<button class="add" id="bd-set" style="margin-top:10px">احفظ</button>' +
        (d ? '<button class="add" id="bd-send" style="margin-top:8px">ابعت العدّاد</button>' : '') + '</div>';
      s.body.querySelector('#bd-set').onclick = function () {
        var n = (s.body.querySelector('#bd-n').value || '').trim();
        var dd = s.body.querySelector('#bd-d').value;
        if (!n || !dd) return toast('اكتب الاسم والتاريخ');
        setKv('bigday', { n: n.slice(0, 60), d: dd }).then(function (ok) { if (ok) { paint(); toast('اتحفظ'); } });
      };
      var sb = s.body.querySelector('#bd-send');
      if (sb) sb.onclick = function () { send('فاضل ' + Math.max(0, Math.ceil((new Date(d.d + 'T00:00:00').getTime() - Date.now()) / 86400000)) + ' يوم على ' + d.n + ' ♥').then(function () { toast('اتبعت'); }); };
    }
    paint();
  });


  /* ================= أدوات الصور ================= */
  function loadImg(url) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = function () { res(im); };
      im.onerror = function () { rej(new Error('load')); };
      im.src = url;
    });
  }
  async function signedOf(path) { return await mediaUrl(path); }
  function downloadBlob(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
  }
  function canvasToBlob(cv, type, q) { return new Promise(function (res) { cv.toBlob(res, type || 'image/jpeg', q || 0.9); }); }
  async function uploadBlobToMedia(blob, ext) {
    var path = S.room + '/' + crypto.randomUUID() + '.' + ext;
    var r = await S.sb.storage.from('media').upload(path, blob, { contentType: blob.type || 'image/jpeg' });
    if (r.error) throw r.error;
    return path;
  }

  /* ================= 141 كولاج ================= */
  reg(141, 'كولاج', 'أدوات الصور', function () {
    loadMsgs().then(function () {
      var s = sheet('كولاج', '٤ صور في صورة واحدة — وتنزّلها');
      var list = photoOnly().slice(-40).reverse();
      var pick = [];
      function paint() {
        s.body.innerHTML = '<div class="card"><p class="card__t">اختار ٤ صور (' + nf.format(pick.length) + '/٤)</p>' +
          (list.length ? rows(list, function (m) { return (pick.indexOf(m.media_path) >= 0 ? '✅ ' : '') + ago(m.created_at) + ' · ' + txtOf(m); }) : '<p class="q__s">مفيش صور</p>') +
          '<button class="add" id="cl-go" style="margin-top:8px">اعمل الكولاج</button><p class="q__s" id="cl-st"></p></div>';
        wire($$('.card', s.body)[0], list, function (m) {
          var i = pick.indexOf(m.media_path);
          if (i >= 0) pick.splice(i, 1); else if (pick.length < 4) pick.push(m.media_path);
          paint();
        });
        s.body.querySelector('#cl-go').onclick = async function () {
          if (!pick.length) return toast('اختار صورة واحدة على الأقل');
          var st = s.body.querySelector('#cl-st');
          st.textContent = 'بنجهز…';
          var cv = document.createElement('canvas');
          cv.width = 1080; cv.height = 1080;
          var ctx = cv.getContext('2d');
          ctx.fillStyle = '#fdf7f1'; ctx.fillRect(0, 0, 1080, 1080);
          var n = pick.length, cols = n <= 1 ? 1 : 2, rowsN = Math.ceil(n / cols);
          var w = 1080 / cols, h = 1080 / rowsN;
          for (var i = 0; i < n; i++) {
            try {
              var u = await signedOf(pick[i]);
              var im = await loadImg(u);
              var sc = Math.max(w / im.width, h / im.height);
              var dw = im.width * sc, dh = im.height * sc;
              var cx = (i % cols) * w + (w - dw) / 2, cy = Math.floor(i / cols) * h + (h - dh) / 2;
              ctx.save(); ctx.beginPath(); ctx.rect((i % cols) * w, Math.floor(i / cols) * h, w, h); ctx.clip();
              ctx.drawImage(im, cx, cy, dw, dh); ctx.restore();
            } catch (e) {}
          }
          var blob = await canvasToBlob(cv, 'image/jpeg', 0.9);
          st.textContent = 'جاهز';
          downloadBlob(blob, 'beina-collage.jpg');
          toast('الكولاج اتنزل');
        };
      }
      paint();
    });
  });

  /* ================= 142 إطارات ================= */
  reg(142, 'إطارات', 'أدوات الصور', function () {
    loadMsgs().then(function () {
      var s = sheet('إطارات', 'إطار حوالين الصورة وتنزّلها');
      var list = photoOnly().slice(-40).reverse();
      var cur = null, style = 'heart';
      function paint() {
        s.body.innerHTML = '<div class="card"><p class="card__t">' + (cur ? 'الصورة' : 'اختار صورة') + '</p>' +
          (cur ? '<div class="shot" style="margin:8px 0"><img data-mp="' + esc(cur) + '" alt="" /></div>' : '') +
          '<div class="act" style="flex-wrap:wrap;gap:6px">' + [['heart', 'قلوب'], ['gold', 'ذهبي'], ['soft', 'وردي ناعم']].map(function (x) {
            return '<button class="act__b" data-fr="' + x[0] + '" style="' + (style === x[0] ? 'background:#f5e7ea' : '') + '">' + x[1] + '</button>';
          }).join('') + '</div>' +
          '<button class="add" id="fr-go" style="margin-top:10px">اعمل الإطار</button></div>' +
          '<div class="card"><p class="card__t">الصور</p>' + (list.length ? rows(list, function (m) { return ago(m.created_at) + ' · ' + txtOf(m); }) : '<p class="q__s">مفيش صور</p>') + '</div>';
        fillImgs(s.body);
        $$('[data-fr]', s.body).forEach(function (b) { b.onclick = function () { style = b.dataset.fr; paint(); }; });
        wire($$('.card', s.body)[1], list, function (m) { cur = m.media_path; paint(); });
        s.body.querySelector('#fr-go').onclick = async function () {
          if (!cur) return toast('اختار صورة');
          var u = await signedOf(cur);
          var im = await loadImg(u);
          var pad = 60;
          var cv = document.createElement('canvas');
          cv.width = im.width + pad * 2; cv.height = im.height + pad * 2;
          var ctx = cv.getContext('2d');
          ctx.fillStyle = style === 'gold' ? '#c9a35a' : style === 'soft' ? '#f7ece1' : '#fbf0f2';
          ctx.fillRect(0, 0, cv.width, cv.height);
          ctx.drawImage(im, pad, pad);
          if (style === 'heart') {
            ctx.fillStyle = '#b3566a'; ctx.font = (pad * 0.8) + 'px serif';
            ['♥', '♥', '♥', '♥'].forEach(function (ch, i) {
              var x = i % 2 ? cv.width - pad * 0.7 : pad * 0.2;
              var y = i < 2 ? pad * 0.8 : cv.height - pad * 0.25;
              ctx.fillText(ch, x, y);
            });
          }
          var blob = await canvasToBlob(cv, 'image/jpeg', 0.92);
          downloadBlob(blob, 'beina-frame.jpg');
          toast('اتنزلت');
        };
      }
      paint();
    });
  });

  /* ================= 143 تعديل سريع ================= */
  var QUICKF = [['none', 'زي ما هي'], ['saturate(1.2) contrast(1.05) sepia(.1)', 'دافي'], ['grayscale(1)', 'أبيض وأسود'], ['saturate(1.3) hue-rotate(-10deg)', 'حالم']];
  reg(143, 'تعديل سريع', 'أدوات الصور', function () {
    var s = sheet('تعديل سريع', 'صورة من جهازك، فلتر، وبعتها');
    var file = null, f = 'none', cap = '';
    function paint() {
      s.body.innerHTML = '<div class="card"><p class="card__t">صورة</p>' +
        (file ? '<div class="shot" style="margin:8px 0"><img id="qf-prev" alt="" /></div>' : '<p class="q__s">اختار صورة من جهازك</p>') +
        '<input type="file" id="qf-file" accept="image/*" hidden />' +
        '<button class="add" id="qf-pick">' + (file ? 'غيّر الصورة' : 'اختار صورة') + '</button>' +
        '<div class="act" style="flex-wrap:wrap;gap:6px;margin-top:10px">' + QUICKF.map(function (x) {
          return '<button class="act__b" data-qf="' + esc(x[0]) + '" style="' + (f === x[0] ? 'background:#f5e7ea' : '') + '">' + x[1] + '</button>';
        }).join('') + '</div>' +
        '<input id="qf-cap" type="text" placeholder="تعليق (اختياري)" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin-top:10px" />' +
        '<button class="add" id="qf-send" style="margin-top:10px">ابعت في الشات</button>' +
        '<p class="f2hint">الفلتر بيتطبق على الصورة قبل الرفع، فالتاني بيشوفها معدّلة.</p></div>';
      var prev = s.body.querySelector('#qf-prev');
      if (prev && file) { prev.src = URL.createObjectURL(file); prev.style.filter = f; }
      s.body.querySelector('#qf-pick').onclick = function () { s.body.querySelector('#qf-file').click(); };
      s.body.querySelector('#qf-file').onchange = function () { file = this.files && this.files[0]; if (file) paint(); };
      $$('[data-qf]', s.body).forEach(function (b) { b.onclick = function () { f = b.dataset.qf; paint(); }; });
      s.body.querySelector('#qf-send').onclick = async function () {
        if (!file) return toast('اختار صورة');
        var capv = (s.body.querySelector('#qf-cap').value || '').trim();
        var u = URL.createObjectURL(file);
        var im = await loadImg(u);
        var maxS = 1600, sc = Math.min(1, maxS / Math.max(im.width, im.height));
        var cv = document.createElement('canvas');
        cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc);
        var ctx = cv.getContext('2d');
        ctx.filter = f;
        ctx.drawImage(im, 0, 0, cv.width, cv.height);
        var blob = await canvasToBlob(cv, 'image/jpeg', 0.86);
        try {
          var path = await uploadBlobToMedia(blob, 'jpg');
          await sendK('photo', capv);
          var last = S.msgs[S.msgs.length - 1];
          if (last) {
            await S.sb.from('messages').update({ media_path: path, media_mime: 'image/jpeg' }).eq('id', last.id);
          }
          toast('اتبعتت');
          s.el.remove();
        } catch (e) { toast('مش عارفة أرفعها'); }
      };
    }
    paint();
  });

  /* ================= 144 ضغط الصور ================= */
  reg(144, 'ضغط الصور', 'أدوات الصور', function () {
    var s = sheet('ضغط الصور', 'صوّر وابعت بحجم أصغر');
    var file = null, q = 0.6;
    function paint() {
      s.body.innerHTML = '<div class="card"><p class="card__t">الجودة</p>' +
        '<div class="act" style="gap:6px">' + [[0.4, 'أصغر'], [0.6, 'متوسط'], [0.8, 'أعلى']].map(function (x) {
          return '<button class="act__b" data-cq="' + x[0] + '" style="' + (Math.abs(q - x[0]) < 0.01 ? 'background:#f5e7ea' : '') + '">' + x[1] + '</button>';
        }).join('') + '</div>' +
        '<input type="file" id="cp-file" accept="image/*" hidden />' +
        '<button class="add" id="cp-pick" style="margin-top:10px">' + (file ? 'صورة تانية' : 'اختار صورة') + '</button>' +
        '<p class="q__s" id="cp-info" style="margin-top:8px">' + (file ? esc(Math.round(file.size / 1024)) + ' كيلوبايت قبل' : 'مفيش صورة') + '</p>' +
        '<button class="add" id="cp-send">اضغط وابعت</button></div>';
      s.body.querySelector('#cp-pick').onclick = function () { s.body.querySelector('#cp-file').click(); };
      s.body.querySelector('#cp-file').onchange = function () { file = this.files && this.files[0]; if (file) paint(); };
      $$('[data-cq]', s.body).forEach(function (b) { b.onclick = function () { q = parseFloat(b.dataset.cq); paint(); }; });
      s.body.querySelector('#cp-send').onclick = async function () {
        if (!file) return toast('اختار صورة');
        var im = await loadImg(URL.createObjectURL(file));
        var sc = Math.min(1, 1280 / Math.max(im.width, im.height));
        var cv = document.createElement('canvas');
        cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        var blob = await canvasToBlob(cv, 'image/jpeg', q);
        try {
          var path = await uploadBlobToMedia(blob, 'jpg');
          await sendK('photo', '');
          var last = S.msgs[S.msgs.length - 1];
          if (last) await S.sb.from('messages').update({ media_path: path, media_mime: 'image/jpeg' }).eq('id', last.id);
          toast('اتبعتت (' + Math.round(blob.size / 1024) + ' كيلوبايت)');
          s.el.remove();
        } catch (e) { toast('الرفع فشل'); }
      };
    }
    paint();
  });

  /* ================= 145 بحث في الصور ================= */
  reg(145, 'بحث في الصور', 'أدوات الصور', function () {
    loadMsgs().then(function () {
      var s = sheet('بحث في الصور', 'دوّر بتعليق الصورة أو بتاريخها');
      var list = photoOnly().reverse();
      function paint(q) {
        var hit = list.filter(function (m) {
          if (!q) return true;
          var t = (m.body || '') + ' ' + new Date(m.created_at).toLocaleDateString('ar-EG') + ' ' + monthName(monthKey(m.created_at));
          return t.indexOf(q) >= 0;
        });
        s.body.innerHTML = '<input id="ps-q" type="text" placeholder="كلمة من التعليق أو شهر…" value="' + esc(q || '') + '" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin-bottom:10px" />' +
          '<p class="f2hint">' + nf.format(hit.length) + ' صورة</p>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">' + hit.slice(0, 60).map(function (m) {
            return '<div class="shot" style="aspect-ratio:1"><img data-mp="' + esc(m.media_path) + '" alt="" /></div>';
          }).join('') + '</div>';
        fillImgs(s.body);
        var inp = s.body.querySelector('#ps-q');
        inp.oninput = function () { var v = this.value.trim(); paint(v); var i2 = s.body.querySelector('#ps-q'); i2.focus(); i2.setSelectionRange(v.length, v.length); };
      }
      paint('');
    });
  });

  /* ================= 146 تنظيم بالتاريخ ================= */
  reg(146, 'تنظيم بالتاريخ', 'أدوات الصور', function () {
    loadMsgs().then(function () {
      var s = sheet('تنظيم بالتاريخ', 'كل صوركم مقسّمة بالشهر');
      var by = {};
      photoOnly().forEach(function (m) { var k = monthKey(m.created_at); (by[k] = by[k] || []).push(m); });
      var keys = Object.keys(by).sort().reverse();
      if (!keys.length) { s.body.innerHTML = '<p class="f2hint">مفيش صور.</p>'; return; }
      s.body.innerHTML = keys.map(function (k) {
        return '<div class="f2grp">' + esc(monthName(k)) + ' · ' + nf.format(by[k].length) + ' صورة</div>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">' + by[k].slice(0, 12).map(function (m) {
            return '<div class="shot" style="aspect-ratio:1"><img data-mp="' + esc(m.media_path) + '" alt="" /></div>';
          }).join('') + '</div>';
      }).join('');
      fillImgs(s.body);
    });
  });

  /* ================= 147 مشاركة ألبوم ================= */
  reg(147, 'مشاركة ألبوم', 'أدوات الصور', function () {
    var s = sheet('مشاركة ألبوم', 'ابعت صور من جهازك للتاني في الشات');
    var files = [];
    s.body.innerHTML = '<div class="card"><p class="card__t">صور للرفع</p>' +
      '<input type="file" id="sh-file" accept="image/*" multiple hidden />' +
      '<button class="add" id="sh-pick">اختار صور</button>' +
      '<p class="q__s" id="sh-info" style="margin-top:8px">مفيش صور مختارة</p>' +
      '<button class="add" id="sh-go">ابعتهم</button>' +
      '<p class="f2hint">الصور بتترفع على نفس المكان المتخزنة فيه صوركم، والتاني بيشوفها في الشات. مفيش لينك مشاركة عام (ده محتاج سيرفر).</p></div>';
    s.body.querySelector('#sh-pick').onclick = function () { s.body.querySelector('#sh-file').click(); };
    s.body.querySelector('#sh-file').onchange = function () {
      files = Array.prototype.slice.call(this.files || []);
      s.body.querySelector('#sh-info').textContent = files.length ? files.length + ' صورة مختارة' : 'مفيش صور مختارة';
    };
    s.body.querySelector('#sh-go').onclick = async function () {
      if (!files.length) return toast('اختار صور');
      for (var i = 0; i < files.length; i++) {
        try {
          var im = await loadImg(URL.createObjectURL(files[i]));
          var sc = Math.min(1, 1600 / Math.max(im.width, im.height));
          var cv = document.createElement('canvas');
          cv.width = Math.round(im.width * sc); cv.height = Math.round(im.height * sc);
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          var blob = await canvasToBlob(cv, 'image/jpeg', 0.85);
          var path = await uploadBlobToMedia(blob, 'jpg');
          await sendK('photo', '');
          var last = S.msgs[S.msgs.length - 1];
          if (last) await S.sb.from('messages').update({ media_path: path, media_mime: 'image/jpeg' }).eq('id', last.id);
        } catch (e) {}
        s.body.querySelector('#sh-info').textContent = 'اتبعت ' + (i + 1) + ' من ' + files.length;
      }
      toast('خلص الرفع');
      s.el.remove();
    };
  });

  /* ================= 148 طباعة ألبوم ================= */
  reg(148, 'طباعة ألبوم', 'أدوات الصور', function () {
    loadMsgs().then(function () {
      var s = sheet('طباعة ألبوم', 'صفحة فيها صوركم تطبعها PDF من المتصفح');
      var list = photoOnly().slice(-24).reverse();
      s.body.innerHTML = '<div class="card"><p class="card__t">' + nf.format(list.length) + ' صورة</p>' +
        '<p class="q__s">هيفتح صفحة فيها الصور، وبعدها من مشاركة المتصفح اختار «طباعة» وحوّلها PDF.</p>' +
        '<button class="add" id="pr-go">افتح صفحة الطباعة</button></div>';
      s.body.querySelector('#pr-go').onclick = async function () {
        var w = window.open('', '_blank');
        if (!w) return toast('المتصفح منع الفتح');
        var html = '<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>ألبوم بينا</title><style>body{font-family:system-ui;background:#fff;margin:0;padding:16px}img{width:48%;margin:1%;border-radius:10px}h1{font-size:20px;text-align:center}</style></head><body><h1>ألبوم بينا ♥</h1>';
        for (var i = 0; i < list.length; i++) {
          var u = await signedOf(list[i].media_path);
          if (u) html += '<img src="' + u + '" />';
        }
        html += '</body></html>';
        w.document.write(html);
        w.document.close();
      };
    });
  });

  /* ================= 149 خلفية من صورة ================= */
  reg(149, 'خلفية من صورة', 'أدوات الصور', function () {
    loadMsgs().then(function () {
      var s = sheet('خلفية من صورة', 'صورة من ذكرياتكم تبقى خلفية الشات');
      var list = photoOnly().slice(-40).reverse();
      function paint() {
        var cur = localStorage.getItem('b2_bg') || '';
        s.body.innerHTML = '<div class="card"><p class="card__t">' + (cur ? 'في خلفية متظبطة' : 'مفيش خلفية') + '</p>' +
          '<div class="act"><button class="act__b" id="bg-off">شيلها</button></div>' +
          '<p class="f2hint">الخلفية بتتظبط على الجهاز ده بس.</p></div>' +
          '<div class="card"><p class="card__t">اختار صورة</p>' + (list.length ? rows(list, function (m) { return ago(m.created_at) + ' · ' + txtOf(m); }) : '<p class="q__s">مفيش صور</p>') + '</div>';
        s.body.querySelector('#bg-off').onclick = function () {
          localStorage.removeItem('b2_bg');
          var msgs = document.getElementById('msgs');
          if (msgs) { msgs.style.backgroundImage = ''; }
          paint(); toast('اتشالت');
        };
        wire($$('.card', s.body)[1], list, async function (m) {
          var u = await signedOf(m.media_path);
          if (!u) return toast('الصورة مش موجودة');
          localStorage.setItem('b2_bg', u);
          var msgs = document.getElementById('msgs');
          if (msgs) { msgs.style.backgroundImage = 'url(' + u + ')'; msgs.style.backgroundSize = 'cover'; msgs.style.backgroundPosition = 'center'; }
          paint(); toast('اتظبطت');
        });
      }
      paint();
      try {
        var bg = localStorage.getItem('b2_bg');
        var msgs = document.getElementById('msgs');
        if (bg && msgs) { msgs.style.backgroundImage = 'url(' + bg + ')'; msgs.style.backgroundSize = 'cover'; msgs.style.backgroundPosition = 'center'; }
      } catch (e) {}
    });
  });

  /* ================= 150 ملصقات على الصور ================= */
  reg(150, 'ملصقات على الصور', 'أدوات الصور', function () {
    loadMsgs().then(function () {
      var s = sheet('ملصقات على الصور', 'اكتب أو حط إيموجي على صورة ونزّلها');
      var list = photoOnly().slice(-30).reverse();
      var cur = null, sticker = '♥', text = '';
      function paint() {
        s.body.innerHTML = '<div class="card"><p class="card__t">' + (cur ? 'الصورة' : 'اختار صورة') + '</p>' +
          (cur ? '<div class="shot" style="margin:8px 0"><img data-mp="' + esc(cur) + '" alt="" /></div>' : '') +
          '<div class="act" style="flex-wrap:wrap;gap:6px">' + ['♥', '😍', '🎉', '☕'].map(function (e) {
            return '<button class="act__b" data-sk="' + e + '" style="' + (sticker === e ? 'background:#f5e7ea' : '') + '">' + e + '</button>';
          }).join('') + '</div>' +
          '<input id="st-t" type="text" placeholder="كلام على الصورة (اختياري)" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin-top:10px" />' +
          '<button class="add" id="st-go" style="margin-top:10px">نزّل الصورة</button></div>' +
          '<div class="card"><p class="card__t">الصور</p>' + (list.length ? rows(list, function (m) { return ago(m.created_at) + ' · ' + txtOf(m); }) : '<p class="q__s">مفيش صور</p>') + '</div>';
        fillImgs(s.body);
        $$('[data-sk]', s.body).forEach(function (b) { b.onclick = function () { sticker = b.dataset.sk; paint(); }; });
        wire($$('.card', s.body)[1], list, function (m) { cur = m.media_path; paint(); });
        s.body.querySelector('#st-go').onclick = async function () {
          if (!cur) return toast('اختار صورة');
          var t = (s.body.querySelector('#st-t').value || '').trim();
          var u = await signedOf(cur);
          var im = await loadImg(u);
          var cv = document.createElement('canvas');
          cv.width = im.width; cv.height = im.height;
          var ctx = cv.getContext('2d');
          ctx.drawImage(im, 0, 0);
          ctx.font = Math.round(cv.width * 0.16) + 'px serif';
          ctx.fillText(sticker, cv.width * 0.04, cv.height * 0.2);
          if (t) {
            ctx.font = 'bold ' + Math.round(cv.width * 0.055) + 'px system-ui';
            ctx.fillStyle = 'rgba(0,0,0,.45)';
            var tw = ctx.measureText(t).width;
            ctx.fillRect(cv.width * 0.04 - 8, cv.height * 0.86 - Math.round(cv.width * 0.06), tw + 16, Math.round(cv.width * 0.085));
            ctx.fillStyle = '#fff';
            ctx.fillText(t, cv.width * 0.04, cv.height * 0.86);
          }
          var blob = await canvasToBlob(cv, 'image/jpeg', 0.9);
          downloadBlob(blob, 'beina-sticker.jpg');
          toast('اتنزلت');
        };
      }
      paint();
    });
  });


  /* ================= أدوات الصوت ================= */
  function recAudio(onDone) {
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast('التسجيل مش متاح هنا'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) {
      var mr = new MediaRecorder(st), chunks = [];
      mr.ondataavailable = function (e) { chunks.push(e.data); };
      mr.onstop = function () {
        st.getTracks().forEach(function (t) { t.stop(); });
        onDone(new Blob(chunks, { type: mr.mimeType || 'audio/webm' }));
      };
      mr.start();
      toast('بنسجل… دوس تاني لما تخلص');
      window.__b2rec = { stop: function () { try { mr.stop(); } catch (e) {} }, mr: mr };
    }).catch(function () { toast('مش قادرة أوصل للمايك'); });
  }
  async function uploadVoice(blob) {
    var path = await uploadBlobToMedia(blob, 'webm');
    return path;
  }

  /* ================= 151 تسجيل مشترك ================= */
  function duet() { return (S.kv && S.kv.duet && S.kv.duet.list) || []; }
  reg(151, 'تسجيل مشترك', 'الصوت', function () {
    var s = sheet('تسجيل مشترك', 'كل واحد يسجل جزء، والاتنين يسمعوا التسجيل كامل');
    function paint() {
      var list = duet();
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (list.length ? nf.format(list.length) + ' جزء' : 'لسه مفيش أجزاء') + '</p>' +
        '<div class="act"><button class="act__b" id="du-rec">سجّل جزء</button><button class="act__b" id="du-play">شغّل الكل</button></div>' +
        '<button class="add" id="du-clear" style="margin-top:10px">ابدأ من الأول</button>' +
        '<p class="f2hint">ده مش تسجيل متزامن — كل واحد بيسجل جزء في وقته، والتسجيل بيتجمع بالترتيب.</p></div>' +
        '<div class="card"><p class="card__t">الأجزاء</p>' +
        (list.length ? list.map(function (x, i) { return '<div class="f2row"><span class="f2row__b">' + nf.format(i + 1) + '. ' + esc(x.n || 'جزء') + ' · ' + esc(ago(x.at)) + '</span><button class="f2row__x" data-du="' + i + '">▶</button></div>'; }).join('') : '<p class="q__s">مفيش أجزاء</p>') + '</div>';
      s.body.querySelector('#du-rec').onclick = function () {
        recAudio(async function (blob) {
          try {
            var path = await uploadVoice(blob);
            var cur = duet().slice();
            cur.push({ p: path, at: new Date().toISOString(), n: (S.me && S.me.name) || '' });
            setKv('duet', { list: cur }).then(function (ok) { if (ok) { paint(); toast('اتضاف'); } });
          } catch (e) { toast('الرفع فشل'); }
        });
      };
      s.body.querySelector('#du-play').onclick = async function () {
        var l = duet();
        for (var i = 0; i < l.length; i++) {
          var u = await mediaUrl(l[i].p);
          if (!u) continue;
          await new Promise(function (res) { var a = new Audio(u); a.onended = res; a.onerror = res; a.play().catch(res); });
        }
        toast('خلص');
      };
      s.body.querySelector('#du-clear').onclick = function () { setKv('duet', { list: [] }).then(paint); };
      $$('[data-du]', s.body).forEach(function (b) {
        b.onclick = async function () {
          var x = duet()[parseInt(b.dataset.du, 10)];
          if (!x) return;
          var u = await mediaUrl(x.p);
          if (u) { try { new Audio(u).play(); } catch (e) {} }
        };
      });
    }
    paint();
  });

  /* ================= 152 فلاتر صوت ================= */
  reg(152, 'فلاتر صوت', 'الصوت', function () {
    var s = sheet('فلاتر صوت', 'سجّل وصوتك يطلع بفلتر');
    var mode = 'echo';
    function paint() {
      s.body.innerHTML = '<div class="card"><p class="card__t">الفلتر</p>' +
        '<div class="act" style="flex-wrap:wrap;gap:6px">' + [['echo', 'صدى'], ['deep', 'غليظ'], ['fast', 'سريع'], ['radio', 'راديو']].map(function (x) {
          return '<button class="act__b" data-af="' + x[0] + '" style="' + (mode === x[0] ? 'background:#f5e7ea' : '') + '">' + x[1] + '</button>';
        }).join('') + '</div>' +
        '<button class="add" id="af-rec" style="margin-top:10px">سجّل وابعت بالفلتر</button>' +
        '<p class="f2hint">الفلتر بيتطبق على التسجيل قبل الرفع، فالتاني بيسمعه كده على طول.</p></div>';
      $$('[data-af]', s.body).forEach(function (b) { b.onclick = function () { mode = b.dataset.af; paint(); }; });
      s.body.querySelector('#af-rec').onclick = function () {
        recAudio(async function (blob) {
          try {
            var ctx = new (window.AudioContext || window.webkitAudioContext)();
            var buf = await ctx.decodeAudioData(await blob.arrayBuffer());
            var src = ctx.createBufferSource();
            src.buffer = buf;
            var node = src;
            if (mode === 'echo') {
              var d = ctx.createDelay(); d.delayTime.value = 0.22;
              var g = ctx.createGain(); g.gain.value = 0.35;
              var out = ctx.createGain();
              src.connect(out); src.connect(d); d.connect(g); g.connect(out); node = out;
            } else if (mode === 'deep') {
              var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
              src.connect(lp); node = lp;
            } else if (mode === 'radio') {
              var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 1.2;
              src.connect(bp); node = bp;
            }
            src.playbackRate.value = mode === 'fast' ? 1.35 : 1;
            var dest = ctx.createMediaStreamDestination();
            node.connect(dest);
            var mr = new MediaRecorder(dest.stream);
            var chunks = [];
            mr.ondataavailable = function (e) { chunks.push(e.data); };
            mr.onstop = async function () {
              try {
                var outBlob = new Blob(chunks, { type: 'audio/webm' });
                var path = await uploadVoice(outBlob);
                await sendK('voice', '');
                var last = S.msgs[S.msgs.length - 1];
                if (last) await S.sb.from('messages').update({ media_path: path, media_mime: 'audio/webm', media_ms: Math.round(buf.duration * 1000) }).eq('id', last.id);
                toast('اتبعتت');
                ctx.close();
              } catch (e) { toast('الرفع فشل'); }
            };
            mr.start();
            src.start();
            setTimeout(function () { try { mr.stop(); } catch (e) {} }, buf.duration * 1000 / (mode === 'fast' ? 1.35 : 1) + 400);
          } catch (e) { toast('الفلتر مش اشتغل'); }
        });
      };
    }
    paint();
  });

  /* ================= 153 مشغل موسيقى ================= */
  function tracks() { return (S.kv && S.kv.tracks && S.kv.tracks.list) || []; }
  var playerA = null;
  reg(153, 'مشغل موسيقى', 'الصوت', function () {
    var s = sheet('مشغل موسيقى', 'أغاني بلينك صوت مباشر، بتتشغل جوه الأبلكيشن');
    function paint() {
      var list = tracks();
      s.body.innerHTML = '<div class="card"><p class="card__t">ضيف أغنية</p>' +
        '<input id="tr-n" type="text" placeholder="اسم الأغنية" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px" />' +
        '<input id="tr-u" type="text" placeholder="لينك ملف صوت (mp3/ogg)" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin-top:8px" />' +
        '<button class="add" id="tr-add" style="margin-top:10px">ضيف</button>' +
        '<p class="f2hint">المشغل بيشتغل مع لينكات ملفات صوت مباشرة. لينك يوتيوب مش هيتشغل جوه الأبلكيشن — هيفتح برّه.</p></div>' +
        '<div class="card"><p class="card__t">القايمة (' + nf.format(list.length) + ')</p>' +
        (list.length ? list.map(function (t, i) {
          return '<div class="f2row"><button class="f2row__b" data-tr="' + i + '">▶ ' + esc(t.n) + '</button><button class="f2row__x" data-trd="' + i + '">×</button></div>';
        }).join('') : '<p class="q__s">مفيش أغاني</p>') +
        '<button class="add" id="tr-stop" style="margin-top:8px">وقف</button></div>';
      s.body.querySelector('#tr-add').onclick = function () {
        var n = (s.body.querySelector('#tr-n').value || '').trim();
        var u = (s.body.querySelector('#tr-u').value || '').trim();
        if (!n || !u) return toast('اكتب الاسم واللينك');
        var cur = list.slice(); cur.push({ n: n.slice(0, 60), u: u });
        setKv('tracks', { list: cur }).then(function (ok) { if (ok) { paint(); toast('اتضاف'); } });
      };
      $$('[data-tr]', s.body).forEach(function (b) {
        b.onclick = function () {
          var t = list[parseInt(b.dataset.tr, 10)];
          if (!t) return;
          try { if (playerA) playerA.pause(); playerA = new Audio(t.u); playerA.play().catch(function () { toast('مش عارفة أشغلها — يمكن اللينك مش ملف صوت'); }); } catch (e) {}
        };
      });
      $$('[data-trd]', s.body).forEach(function (b) {
        b.onclick = function () {
          var cur = list.slice(); cur.splice(parseInt(b.dataset.trd, 10), 1);
          setKv('tracks', { list: cur }).then(paint);
        };
      });
      s.body.querySelector('#tr-stop').onclick = function () { try { if (playerA) playerA.pause(); } catch (e) {} toast('اتوقف'); };
    }
    paint();
  });

  /* ================= 154 قايمة تشغيل ================= */
  reg(154, 'قايمة تشغيل', 'الصوت', function () {
    var s = sheet('قايمة تشغيل', 'أغاني الشهر، الاتنين بيضيفوا فيها');
    function paint() {
      var list = tracks();
      s.body.innerHTML = '<div class="card"><p class="card__t">قايمة التشغيل (' + nf.format(list.length) + ')</p>' +
        (list.length ? list.map(function (t, i) { return '<div class="lbx__cm">' + nf.format(i + 1) + '. ' + esc(t.n) + '</div>'; }).join('') : '<p class="q__s">فاضية</p>') +
        '<button class="add" id="pl-add" style="margin-top:10px">ضيف أغنية</button>' +
        '<p class="f2hint">نفس قايمة المشغل — أي أغنية بتضيفها من هنا بتظهر في 153.</p></div>';
      s.body.querySelector('#pl-add').onclick = function () {
        ask('اسم الأغنية ولينكها (سطر جديد بينهم)', '').then(function (v) {
          if (!v) return;
          var parts = v.split('\n');
          var n = (parts[0] || '').trim();
          var u = (parts[1] || '').trim();
          if (!n) return;
          var cur = list.slice(); cur.push({ n: n.slice(0, 60), u: u });
          setKv('tracks', { list: cur }).then(function (ok) { if (ok) { paint(); toast('اتضافت'); } });
        });
      };
    }
    paint();
  });

  /* ================= 155 تسجيل أغنية ================= */
  reg(155, 'تسجيل أغنية', 'الصوت', function () {
    var s = sheet('تسجيل أغنية', 'سجّل صوتك وابعته للتاني');
    function paint() {
      var list = (S.kv && S.kv.songsRec && S.kv.songsRec.list) || [];
      s.body.innerHTML = '<div class="card"><p class="card__t">سجّل</p>' +
        '<div class="act"><button class="act__b" id="sr-rec">سجّل</button><button class="act__b" id="sr-stop">خلص</button></div>' +
        '<p class="f2hint">التسجيل بيتحفظ وبيتبعت في الشات كفويس عادي.</p></div>' +
        '<div class="card"><p class="card__t">تسجيلاتكم (' + nf.format(list.length) + ')</p>' +
        (list.length ? list.map(function (x, i) { return '<div class="f2row"><button class="f2row__b" data-sr="' + i + '">▶ ' + esc(x.n || 'تسجيل') + ' · ' + esc(ago(x.at)) + '</button></div>'; }).join('') : '<p class="q__s">مفيش تسجيلات</p>') + '</div>';
      s.body.querySelector('#sr-rec').onclick = function () {
        recAudio(async function (blob) {
          try {
            var path = await uploadVoice(blob);
            var cur = list.slice();
            cur.push({ p: path, n: (S.me && S.me.name) || '', at: new Date().toISOString() });
            await setKv('songsRec', { list: cur });
            await sendK('voice', '');
            var last = S.msgs[S.msgs.length - 1];
            if (last) await S.sb.from('messages').update({ media_path: path, media_mime: 'audio/webm' }).eq('id', last.id);
            toast('اتبعت');
            s.el.remove(); openF(155);
          } catch (e) { toast('الرفع فشل'); }
        });
      };
      s.body.querySelector('#sr-stop').onclick = function () { if (window.__b2rec) window.__b2rec.stop(); };
      $$('[data-sr]', s.body).forEach(function (b) {
        b.onclick = async function () {
          var x = list[parseInt(b.dataset.sr, 10)];
          if (!x) return;
          var u = await mediaUrl(x.p);
          if (u) { try { new Audio(u).play(); } catch (e) {} }
        };
      });
    }
    paint();
  });

  /* ================= 156 نص لصوت ================= */
  reg(156, 'نص لصوت', 'الصوت', function () {
    var s = sheet('نص لصوت', 'اكتب كلام وخلّي الموبايل يقراه بصوت');
    var rate = 1;
    function paint() {
      s.body.innerHTML = '<div class="card"><p class="card__t">الكلام</p>' +
        '<textarea id="tt-in" rows="4" placeholder="اكتب اللي عايز تسمعه" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px"></textarea>' +
        '<div class="act" style="gap:6px;margin-top:10px">' + [[0.9, 'هادي'], [1, 'عادي'], [1.3, 'سريع']].map(function (x) {
          return '<button class="act__b" data-tt="' + x[0] + '" style="' + (rate === x[0] ? 'background:#f5e7ea' : '') + '">' + x[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="act" style="margin-top:8px"><button class="act__b" id="tt-play">اقراها</button><button class="act__b" id="tt-stop">وقف</button></div>' +
        '<button class="add" id="tt-send" style="margin-top:10px">ابعت النص في الشات</button>' +
        '<p class="f2hint">بيقرا بصوت الموبايل (مش تسجيل) — مش بيتبعت كفويس للتاني.</p></div>';
      $$('[data-tt]', s.body).forEach(function (b) { b.onclick = function () { rate = parseFloat(b.dataset.tt); paint(); }; });
      s.body.querySelector('#tt-play').onclick = function () {
        var t = (s.body.querySelector('#tt-in').value || '').trim();
        if (!t) return toast('اكتب كلام');
        try {
          var u = new SpeechSynthesisUtterance(t);
          u.lang = 'ar-EG'; u.rate = rate;
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(u);
        } catch (e) { toast('القراءة مش متاحة'); }
      };
      s.body.querySelector('#tt-stop').onclick = function () { try { window.speechSynthesis.cancel(); } catch (e) {} };
      s.body.querySelector('#tt-send').onclick = function () {
        var t = (s.body.querySelector('#tt-in').value || '').trim();
        if (!t) return;
        send(t).then(function () { toast('اتبعت'); });
      };
    }
    paint();
  });

  /* ================= 157 نغمة لكل واحد ================= */
  var TONES = { soft: [660, 0.09], warm: [440, 0.14], bell: [880, 0.18], none: [0, 0] };
  function playTone(kind) {
    var t = TONES[kind] || TONES.soft;
    if (!t[0]) return;
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = t[0];
      g.gain.value = 0.0001;
      o.connect(g); g.connect(ctx.destination);
      o.start();
      g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t[1] * 2.2);
      o.stop(ctx.currentTime + t[1] * 2.4);
    } catch (e) {}
  }
  reg(157, 'نغمة لكل واحد', 'الصوت', function () {
    var s = sheet('نغمة لكل واحد', 'كل واحد يختار نغمة التنبيه بتاعته');
    function paint() {
      var cur = localStorage.getItem('b2_tone') || 'soft';
      s.body.innerHTML = '<div class="card"><p class="card__t">نغمتك</p>' +
        Object.keys(TONES).map(function (k) {
          return '<button class="add" data-tn="' + k + '" style="display:block;width:100%;text-align:right;margin-top:8px;' + (cur === k ? 'background:#f5e7ea' : '') + '">' + (k === 'soft' ? 'ناعمة' : k === 'warm' ? 'دافية' : k === 'bell' ? 'جرس' : 'من غير نغمة') + '</button>';
        }).join('') +
        '<p class="f2hint">النغمة دي بتتسمع على الجهاز ده لما تفتح الأبلكيشن. جرس الإشعارات برّه بيتظبط من إعدادات الموبايل.</p></div>';
      $$('[data-tn]', s.body).forEach(function (b) {
        b.onclick = function () { localStorage.setItem('b2_tone', b.dataset.tn); playTone(b.dataset.tn); paint(); toast('اتظبطت'); };
      });
    }
    paint();
  });

  /* ================= 158 فويس مجدول ================= */
  reg(158, 'فويس مجدول', 'الصوت', function () {
    loadMsgs().then(function () {
      var s = sheet('فويس مجدول', 'اختار فويس قديم وقوله يتبعت في وقت');
      var list = S.msgs.filter(function (m) { return m.kind === 'voice' && m.media_path; }).reverse();
      var sel = null;
      function paint() {
        var sch = (S.kv && S.kv.vsched && S.kv.vsched.list) || [];
        s.body.innerHTML = '<div class="card"><p class="card__t">' + (sel ? 'الفويس المختار' : 'اختار فويس') + '</p>' +
          '<input id="vs-at" type="datetime-local" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin:8px 0" />' +
          '<button class="add" id="vs-go">جدوله</button>' +
          '<p class="f2hint">بيتبعت لما الأبلكيشن يبقى مفتوح عندك في الوقت ده.</p></div>' +
          '<div class="card"><p class="card__t">الفويسات</p>' + (list.length ? rows(list, function (m) { return (sel === m.media_path ? '✅ ' : '') + ago(m.created_at) + ' · ' + dur(m.media_ms); }) : '<p class="q__s">مفيش فويس</p>') + '</div>' +
          '<div class="card"><p class="card__t">المجدول (' + nf.format(sch.length) + ')</p>' +
          (sch.length ? sch.map(function (x, i) { return '<div class="f2row"><span class="f2row__b">' + esc(new Date(x.at).toLocaleString('ar-EG')) + (x.sent ? ' · اتبعت' : '') + '</span>' + (x.sent ? '' : '<button class="f2row__x" data-vsd="' + i + '">×</button>') + '</div>'; }).join('') : '<p class="q__s">مفيش حاجة مجدولة</p>') + '</div>';
        wire($$('.card', s.body)[1], list, function (m) { sel = m.media_path; paint(); });
        s.body.querySelector('#vs-go').onclick = function () {
          var at = s.body.querySelector('#vs-at').value;
          if (!sel) return toast('اختار فويس');
          if (!at) return toast('اختار الوقت');
          var cur = sch.slice();
          cur.push({ id: 'v' + Date.now(), at: new Date(at).toISOString(), p: sel, by: S.uid, sent: false });
          setKv('vsched', { list: cur }).then(function (ok) { if (ok) { paint(); toast('اتجدول'); } });
        };
        $$('[data-vsd]', s.body).forEach(function (b) {
          b.onclick = function () { var cur = sch.slice(); cur.splice(parseInt(b.dataset.vsd, 10), 1); setKv('vsched', { list: cur }).then(paint); };
        });
      }
      paint();
    });
  });
  setInterval(function () {
    if (!S.ready) return;
    var list = (S.kv && S.kv.vsched && S.kv.vsched.list) || [];
    if (!list.length) return;
    var now = Date.now(), changed = false;
    list.forEach(function (x) {
      if (x.sent || x.by !== S.uid || new Date(x.at).getTime() > now) return;
      x.sent = true; changed = true;
      sendK('voice', '').then(function (m) {
        if (!m) return;
        S.sb.from('messages').update({ media_path: x.p, media_mime: 'audio/webm' }).eq('id', m.id).then(function () {});
      });
    });
    if (changed) setKv('vsched', { list: list });
  }, 25000);

  /* ================= 159 سرعة لكل رسالة ================= */
  reg(159, 'سرعة لكل رسالة', 'الصوت', function () {
    loadMsgs().then(function () {
      var s = sheet('سرعة لكل رسالة', 'كل فويس بسرعته — والسرعة بتتفتكر');
      var list = S.msgs.filter(function (m) { return m.kind === 'voice' && m.media_path; }).reverse();
      function rates() { try { return JSON.parse(localStorage.getItem('b2_vrates') || '{}'); } catch (e) { return {}; } }
      function paint() {
        var r = rates();
        if (!list.length) { s.body.innerHTML = '<p class="f2hint">مفيش فويسات.</p>'; return; }
        s.body.innerHTML = list.map(function (m) {
          var v = r[m.id] || 1;
          return '<div class="vp"><button class="vp__p" data-v159="' + m.id + '">▶</button><div class="vp__i"><div class="vp__t">' + esc(m.body || 'فويس') + '</div>' +
            '<div class="vp__m">' + esc(who(m)) + ' · ' + dur(m.media_ms) + ' · ' + (v === 1 ? 'سرعة عادية' : v + '×') + '</div></div>' +
            '<button class="vp__p" data-v159r="' + m.id + '" style="font-size:11px">' + (v === 1 ? '١×' : v + '×') + '</button></div>';
        }).join('');
        $$('[data-v159]', s.body).forEach(function (b) {
          b.onclick = async function () {
            var m = list.filter(function (x) { return x.id === b.dataset.v159; })[0];
            if (!m) return;
            var u = await mediaUrl(m.media_path);
            if (!u) return toast('الصوت مش موجود');
            var a = new Audio(u);
            a.playbackRate = rates()[m.id] || 1;
            a.play().catch(function () {});
          };
        });
        $$('[data-v159r]', s.body).forEach(function (b) {
          b.onclick = function () {
            var r2 = rates();
            var seq = [1, 1.25, 1.5, 2];
            var cur = r2[b.dataset.v159r] || 1;
            var next = seq[(seq.indexOf(cur) + 1) % seq.length];
            r2[b.dataset.v159r] = next;
            localStorage.setItem('b2_vrates', JSON.stringify(r2));
            paint();
          };
        });
      }
      paint();
    });
  });

  /* ================= 160 أرشيف الفويس ================= */
  reg(160, 'أرشيف الفويس', 'الصوت', function () {
    loadMsgs().then(function () {
      var s = sheet('أرشيف الفويس', 'كل الفويسات اللي بينكم');
      var list = S.msgs.filter(function (m) { return m.kind === 'voice' && m.media_path; }).reverse();
      var by = {};
      list.forEach(function (m) { var k = monthKey(m.created_at); (by[k] = by[k] || []).push(m); });
      var keys = Object.keys(by).sort().reverse();
      if (!keys.length) { s.body.innerHTML = '<p class="f2hint">مفيش فويسات لسه.</p>'; return; }
      s.body.innerHTML = keys.map(function (k) {
        return '<div class="f2grp">' + esc(monthName(k)) + ' · ' + nf.format(by[k].length) + ' فويس</div>' +
          by[k].map(function (m, i) {
            return '<div class="f2row"><button class="f2row__b" data-a160="' + esc(m.id) + '">▶ ' + esc(who(m)) + ' · ' + dur(m.media_ms) + ' · ' + esc(new Date(m.created_at).toLocaleDateString('ar-EG')) + '</button>' +
              '<button class="f2row__x" data-a160d="' + esc(m.media_path) + '">⤓</button></div>';
          }).join('');
      }).join('');
      $$('[data-a160]', s.body).forEach(function (b) {
        b.onclick = async function () {
          var m = list.filter(function (x) { return x.id === b.dataset.a160; })[0];
          if (!m) return;
          var u = await mediaUrl(m.media_path);
          if (u) { try { new Audio(u).play(); } catch (e) {} }
        };
      });
      $$('[data-a160d]', s.body).forEach(function (b) {
        b.onclick = async function () {
          var u = await mediaUrl(b.dataset.a160d);
          if (!u) return toast('مش موجود');
          var r = await fetch(u);
          var blob = await r.blob();
          downloadBlob(blob, 'beina-voice.webm');
        };
      });
    });
  });


  /* ================= الخصوصية والأمان ================= */
  function devId() {
    var d = ls('devid', '');
    if (!d) { d = 'd' + Math.random().toString(36).slice(2, 9); lss('devid', d); }
    return d;
  }
  function devName() {
    var ua = navigator.userAgent || '';
    var p = /iPhone/.test(ua) ? 'آيفون' : /iPad/.test(ua) ? 'آيباد' : /Android/.test(ua) ? 'أندرويد' : /Mac/.test(ua) ? 'ماك' : /Windows/.test(ua) ? 'ويندوز' : 'جهاز';
    var b = /Chrome/.test(ua) ? 'كروم' : /Safari/.test(ua) ? 'سفاري' : /Firefox/.test(ua) ? 'فايرفوكس' : '';
    return (p + (b ? ' · ' + b : '')).slice(0, 40);
  }
  function devices() { return (S.kv && S.kv.devices && S.kv.devices.list) || []; }
  function regDevice() {
    var id = devId(), list = devices().slice();
    var cur = list.filter(function (x) { return x.id === id; })[0];
    if (cur) { cur.at = new Date().toISOString(); cur.name = devName(); }
    else list.push({ id: id, name: devName(), at: new Date().toISOString(), who: (S.me && S.me.name) || '' });
    setKv('devices', { list: list.slice(-12) });
  }
  function lockPin() { return ls('lockpin', ''); }
  function lockScreenNow() {
    if (!lockPin()) return;
    if (document.getElementById('b2lock')) return;
    var d = document.createElement('div');
    d.id = 'b2lock';
    d.style.cssText = 'position:fixed;inset:0;z-index:90;background:var(--cream);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center';
    d.innerHTML = '<div style="font-family:var(--disp);font-size:26px;color:var(--rose2)">بينا مقفول 🔒</div>' +
      '<input id="b2lock-in" type="password" inputmode="numeric" placeholder="الكلمة" style="width:200px;text-align:center;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:18px" />' +
      '<button class="add" id="b2lock-go">افتح</button><p id="b2lock-msg" style="color:var(--rose2);font-size:12px"></p>';
    document.body.appendChild(d);
    d.querySelector('#b2lock-go').onclick = function () {
      if (d.querySelector('#b2lock-in').value === lockPin()) d.remove();
      else d.querySelector('#b2lock-msg').textContent = 'الكلمة غلط';
    };
  }
  function logEv(t) {
    var l = (S.kv && S.kv.log && S.kv.log.list) || [];
    l.push({ t: t, at: new Date().toISOString(), d: devId(), n: devName() });
    setKv('log', { list: l.slice(-50) });
  }

  /* ================= 161 قفل الغرفة بكلمة ================= */
  reg(161, 'قفل الغرفة بكلمة', 'الخصوصية والأمان', function () {
    var s = sheet('قفل الغرفة بكلمة', 'كلمة تمنع فتح الأبلكيشن على الجهاز ده');
    function paint() {
      var on = !!lockPin();
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (on ? 'مقفول بكلمة' : 'مفيش قفل') + '</p>' +
        '<p class="q__s">' + (on ? 'لما تفتح الأبلكيشن هيتطلب الكلمة.' : 'أي حد يفتح الموبايل هيلاقي الأبلكيشن مفتوح.') + '</p>' +
        '<div class="act"><button class="act__b" id="lk-set">' + (on ? 'غيّر الكلمة' : 'حط كلمة') + '</button>' + (on ? '<button class="act__b" id="lk-off">شيل القفل</button>' : '') + '</div>' +
        '<p class="f2hint">القفل ده على الجهاز ده. مش بيغيّر كود الغرفة ولا بيمنع الدخول من جهاز تاني.</p></div>';
      s.body.querySelector('#lk-set').onclick = function () {
        ask('كلمة القفل (٤ أرقام على الأقل)', '').then(function (v) {
          if (!v || v.trim().length < 4) return toast('قصيرة أوي');
          lss('lockpin', v.trim());
          logEv('كلمة قفل الأبلكيشن اتغيرت');
          paint(); toast('اتظبطت');
        });
      };
      var off = s.body.querySelector('#lk-off');
      if (off) off.onclick = function () { lss('lockpin', ''); logEv('قفل الأبلكيشن اتشال'); paint(); toast('اتشال'); };
    }
    paint();
  });

  /* ================= 162 جهاز موثوق ================= */
  reg(162, 'جهاز موثوق', 'الخصوصية والأمان', function () {
    var s = sheet('جهاز موثوق', 'حدد الأجهزة اللي بتفتح عليها');
    function paint() {
      var list = devices();
      var trusted = ls('trusted', []);
      s.body.innerHTML = '<div class="card"><p class="card__t">الأجهزة</p>' +
        (list.length ? list.map(function (d) {
          var t = trusted.indexOf(d.id) >= 0;
          return '<div class="f2row"><span class="f2row__b" style="white-space:normal">' + esc(d.name) + (d.id === devId() ? ' (ده جهازك)' : '') +
            '<br><span style="color:var(--ink2);font-size:10.5px">' + esc(d.who || '') + ' · ' + esc(ago(d.at)) + ' · ' + (t ? 'موثوق' : 'مش موثوق') + '</span></span>' +
            '<button class="f2row__x" data-td="' + esc(d.id) + '" style="font-size:11px">' + (t ? '✓' : '؟') + '</button></div>';
        }).join('') : '<p class="q__s">لسه مفيش أجهزة مسجلة</p>') +
        '<p class="f2hint">الموثوق ده علامة على الجهاز نفسه (بتتخزن عليه). مفيش سيرفر بيطرد جهاز تاني.</p></div>';
      $$('[data-td]', s.body).forEach(function (b) {
        b.onclick = function () {
          var t = ls('trusted', []);
          var i = t.indexOf(b.dataset.td);
          if (i >= 0) t.splice(i, 1); else t.push(b.dataset.td);
          lss('trusted', t);
          paint();
        };
      });
    }
    paint();
  });

  /* ================= 163 سجل دخول ================= */
  reg(163, 'سجل دخول', 'الخصوصية والأمان', function () {
    var s = sheet('سجل دخول', 'آخر مرات فتح الأبلكيشن');
    var l = ((S.kv && S.kv.log && S.kv.log.list) || []).slice().reverse();
    s.body.innerHTML = '<div class="card"><p class="card__t">' + nf.format(l.length) + ' حدث</p>' +
      (l.length ? l.slice(0, 40).map(function (x) {
        return '<div class="nrow"><div class="nrow__t">' + esc(x.t) + '</div><div class="nrow__m">' + esc(x.n || '') + ' · ' + esc(new Date(x.at).toLocaleString('ar-EG')) + '</div></div>';
      }).join('') : '<p class="q__s">مفيش أحداث لسه</p>') + '</div>';
  });

  /* ================= 164 تنبيه سكرين شوت ================= */
  reg(164, 'تنبيه سكرين شوت', 'الخصوصية والأمان', function () {
    var s = sheet('تنبيه سكرين شوت', 'حماية من النظر على الشاشة');
    function paint() {
      var on = ls('peek', 1);
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (on ? 'شغال' : 'مقفول') + '</p>' +
        '<p class="q__s">' + (on ? 'لما تسيب الأبلكيشن أو تروح لتطبيق تاني، الكلام بيتغطى ويرجع لما ترجع.' : 'الكلام بيفضل ظاهر.') + '</p>' +
        '<button class="add" id="pk">' + (on ? 'اقفله' : 'شغّله') + '</button>' +
        '<p class="f2hint">ده أقرب حاجة ممكنة: الويب مش بيقدر يعرف إن حد عمل سكرين شوت فعلاً. اللي بنعمله إننا بنغطي الشاشة لما تسيبها.</p></div>';
      s.body.querySelector('#pk').onclick = function () { lss('peek', on ? 0 : 1); paint(); toast(on ? 'اتقفل' : 'اتشغل'); };
    }
    paint();
  });
  document.addEventListener('visibilitychange', function () {
    if (!ls('peek', 1)) return;
    var box = document.getElementById('msgs');
    if (!box) return;
    if (document.hidden) { box.style.filter = 'blur(14px)'; }
    else { box.style.filter = ''; }
  });

  /* ================= 165 وضع التخفي ================= */
  reg(165, 'وضع التخفي', 'الخصوصية والأمان', function () {
    var s = sheet('وضع التخفي', 'مفيش نص رسايل ظاهر في المقدمة');
    function paint() {
      var on = ls('stealth', 0);
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (on ? 'شغال' : 'مقفول') + '</p>' +
        '<p class="q__s">' + (on ? 'آخر رسالة في الهيدر بتتشال، والإشعارات جوه الأبلكيشن بتقول «رسالة جديدة» بدل النص.' : 'النص بيظهر عادي.') + '</p>' +
        '<button class="add" id="st2">' + (on ? 'اقفله' : 'شغّله') + '</button>' +
        '<p class="f2hint">الإشعار اللي جاي من السيرفر على شاشة الموبايل نصه بيتحدد وقت الإرسال، فمش بيتأثر بالوضع ده.</p></div>';
      s.body.querySelector('#st2').onclick = function () {
        lss('stealth', on ? 0 : 1);
        var sub = document.getElementById('top-sub');
        if (sub && on) { /* رجّع الهيدر عادي */ }
        paint(); toast(on ? 'اتقفل' : 'اتشغل');
      };
    }
    paint();
  });

  /* ================= 166 حذف الحساب ================= */
  reg(166, 'حذف الحساب', 'الخصوصية والأمان', function () {
    var s = sheet('حذف بياناتي', 'اللي على الجهاز ده بس');
    s.body.innerHTML = '<div class="card"><p class="card__t">مسح من الجهاز</p>' +
      '<p class="q__s">بيمسح الكاش والمسودات والإعدادات من المتصفح ده، وبيسجّل خروج من المقعد. الرسايل نفسها بتفضل في الغرفة.</p>' +
      '<button class="add" id="ac-clear" style="background:#fdeaea;color:#b34242">امسح بياناتي من الجهاز</button>' +
      '<p class="f2hint">حذف الغرفة نفسها وكل رسايلها مش من هنا — ده من لوحة صاحب الكود. مش عملناه بزرار هنا عن قصد، عشان ضغطة غلط متضيّعش كلامكم.</p></div>';
    s.body.querySelector('#ac-clear').onclick = function () {
      askYes('هيتشال كل حاجة على الجهاز ده وترجع لشاشة الكود. متأكد؟', 'امسح').then(function (ok) {
        if (!ok) return;
        try {
          Object.keys(localStorage).forEach(function (k) { if (k.indexOf('sb-') === 0 || k.indexOf('b2_') === 0 || k === 'my_epoch' || k === 'seen_partner') localStorage.removeItem(k); });
        } catch (e) {}
        try { S.sb.auth.signOut(); } catch (e) {}
        setTimeout(function () { location.reload(); }, 400);
      });
    };
  });

  /* ================= 167 تصدير بياناتي ================= */
  reg(167, 'تصدير بياناتي', 'الخصوصية والأمان', function () {
    var s = sheet('تصدير بياناتي', 'ملف JSON فيه كلامكم');
    s.body.innerHTML = '<div class="card"><p class="card__t">التصدير</p>' +
      '<p class="q__s">بينزّل ملف فيه كل الرسايل (نص، تاريخ، مين بعت) وبيانات الغرفة.</p>' +
      '<button class="add" id="ex2-go">نزّل الملف</button><p class="q__s" id="ex2-st" style="margin-top:8px"></p></div>';
    s.body.querySelector('#ex2-go').onclick = function () {
      var data = {
        room: S.room,
        exported_at: new Date().toISOString(),
        me: (S.me && S.me.name) || '',
        partner: (S.partner && S.partner.name) || '',
        messages: S.msgs.map(function (m) {
          return { id: m.id, at: m.created_at, from: m.sender === S.uid ? 'me' : 'partner', kind: m.kind, body: m.body || '', media: !!m.media_path, ms: m.media_ms || null };
        }),
        kv_keys: Object.keys(S.kv || {})
      };
      var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      downloadBlob(blob, 'beina-data-' + new Date().toISOString().slice(0, 10) + '.json');
      s.body.querySelector('#ex2-st').textContent = 'نزل ' + data.messages.length + ' رسالة';
    };
  });

  /* ================= 168 إشعار تغيير كلمة ================= */
  reg(168, 'إشعار تغيير كلمة', 'الخصوصية والأمان', function () {
    var s = sheet('إشعار تغيير كلمة', 'سجل بكلمات السر اللي اتغيرت');
    var l = ((S.kv && S.kv.log && S.kv.log.list) || []).filter(function (x) { return (x.t || '').indexOf('كلمة') >= 0; }).reverse();
    s.body.innerHTML = '<div class="card"><p class="card__t">' + nf.format(l.length) + ' تغيير</p>' +
      (l.length ? l.map(function (x) { return '<div class="nrow"><div class="nrow__t">' + esc(x.t) + '</div><div class="nrow__m">' + esc(x.n || '') + ' · ' + esc(new Date(x.at).toLocaleString('ar-EG')) + '</div></div>'; }).join('') : '<p class="q__s">مفيش تغييرات مسجلة</p>') +
      '<p class="f2hint">بيتسجل لما تغيّر قفل الأبلكيشن أو كلمة الألبوم السري.</p></div>';
  });

  /* ================= 169 الأجهزة المتصلة ================= */
  reg(169, 'الأجهزة المتصلة', 'الخصوصية والأمان', function () {
    var s = sheet('الأجهزة المتصلة', 'الأجهزة اللي فتحت الغرفة');
    function paint() {
      var list = devices().slice().reverse();
      s.body.innerHTML = '<div class="card"><p class="card__t">' + nf.format(list.length) + ' جهاز</p>' +
        (list.length ? list.map(function (d) {
          return '<div class="nrow"><div class="nrow__t">' + esc(d.name) + (d.id === devId() ? ' · ده جهازك' : '') + '</div>' +
            '<div class="nrow__m"><span>' + esc(d.who || '') + ' · آخر فتح ' + esc(ago(d.at)) + '</span></div>' +
            (d.id === devId() ? '' : '<div class="nrow__b"><button class="d" data-rm="' + esc(d.id) + '">شيله من القايمة</button></div>') + '</div>';
        }).join('') : '<p class="q__s">لسه مفيش</p>') +
        '<p class="f2hint">شيله من القايمة بينضّف القايمة بس؛ مش بيطرد الجهاز من الغرفة.</p></div>';
      $$('[data-rm]', s.body).forEach(function (b) {
        b.onclick = function () {
          var cur = devices().filter(function (x) { return x.id !== b.dataset.rm; });
          setKv('devices', { list: cur }).then(function () { paint(); toast('اتشال'); });
        };
      });
    }
    paint();
  });

  /* ================= 170 خروج تلقائي ================= */
  reg(170, 'خروج تلقائي', 'الخصوصية والأمان', function () {
    var s = sheet('خروج تلقائي', 'يقفل الشاشة لوحدها بعد فترة سكوت');
    function paint() {
      var m = parseInt(ls('autolock', 0), 10) || 0;
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (m ? 'بيقفل بعد ' + nf.format(m) + ' دقيقة' : 'مقفول') + '</p>' +
        [0, 1, 5, 15].map(function (x) {
          return '<button class="add" data-al="' + x + '" style="display:block;width:100%;text-align:right;margin-top:8px;' + (m === x ? 'background:#f5e7ea' : '') + '">' + (x ? 'بعد ' + nf.format(x) + ' دقيقة' : 'من غير قفل تلقائي') + '</button>';
        }).join('') +
        '<p class="f2hint">محتاج تكون ظابط كلمة قفل من 161، وإلا مفيش حاجة تتقفل.</p></div>';
      $$('[data-al]', s.body).forEach(function (b) {
        b.onclick = function () { lss('autolock', parseInt(b.dataset.al, 10)); paint(); toast('اتظبط'); };
      });
    }
    paint();
  });
  var lastAct = Date.now();
  ['touchstart', 'keydown', 'click', 'scroll'].forEach(function (ev) {
    document.addEventListener(ev, function () { lastAct = Date.now(); }, true);
  });
  setInterval(function () {
    var m = parseInt(ls('autolock', 0), 10) || 0;
    if (!m || !lockPin()) return;
    if (Date.now() - lastAct > m * 60000) { lastAct = Date.now(); lockScreenNow(); }
  }, 20000);
  setInterval(function () {
    if (!S.ready) return;
    if (!ls('booted', '')) { lss('booted', new Date().toISOString()); regDevice(); logEv('فتح الأبلكيشن'); }
    if (lockPin()) lockScreenNow();
  }, 3000);


  /* ---------- تصدير للباقي + تحميل الملفات التانية ---------- */
  window.B2 = { S: S, reg: reg, F2: F2, setKv: setKv, send: send, sendK: sendK, sheet: sheet, ask: ask, askYes: askYes,
    toast: toast, ls: ls, lss: lss, who: who, txtOf: txtOf, ago: ago, dur: dur, mediaUrl: mediaUrl, photos: photos,
    photoOnly: photoOnly, fillImgs: fillImgs, rows: rows, wire: wire, monthKey: monthKey, monthName: monthName, nf: nf,
    esc: esc, downloadBlob: downloadBlob, canvasToBlob: canvasToBlob, loadImg: loadImg, uploadBlobToMedia: uploadBlobToMedia,
    playTone: playTone, recAudio: recAudio, devId: devId, devName: devName, devices: devices, logEv: logEv,
    lockPin: lockPin, lockScreenNow: lockScreenNow, openF: openF };
  ['extras2.js', 'extras3.js'].forEach(function (f) {
    var el = document.createElement('script');
    el.src = f + '?v=' + Date.now();
    el.onerror = function () { /* الملف لسه مش موجود */ };
    document.head.appendChild(el);
  });

})();
