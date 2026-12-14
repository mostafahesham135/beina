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
})();
