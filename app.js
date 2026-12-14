/* بينا — private app for two */
(function () {
  'use strict';
  var URL_ = 'https://ghfxifprjciospkulysa.supabase.co';
  var KEY_ = 'sb_publishable_4qtPKTTASQxtNNyoH-Ai3g_DK7oWo2W';
  var sb = window.supabase.createClient(URL_, KEY_, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var nf = new Intl.NumberFormat('ar-EG', { useGrouping: false });
  var HEART = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.7-9.4-9A5.3 5.3 0 0 1 12 6.3 5.3 5.3 0 0 1 21.4 12c-1.9 4.3-9.4 9-9.4 9z"/></svg>';

  var state = { uid: null, room: null, me: null, partner: null, story: null, msgs: [], urls: {}, opened: {}, isAdmin: false, session: null, kv: {} };

  /* ---------- tiny ui ---------- */
  function toast(t) { var h = document.createElement('div'); h.className = 'toast'; h.innerHTML = '<span></span>'; h.firstChild.textContent = t; document.body.appendChild(h); setTimeout(function () { h.remove(); }, 2200); }
  function modal(html) { var m = document.createElement('div'); m.className = 'modal'; m.innerHTML = html; m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.modal__close')) m.remove(); }); $('#modal-host').appendChild(m); return m; }
  function lightbox(src, m) {
    var l = document.createElement('div'); l.className = 'lightbox';
    var im = document.createElement('img'); im.src = src; l.appendChild(im);
    if (m && m.id) {
      var p = document.createElement('div'); p.className = 'lbx__panel';
      p.innerHTML = '<div class="lbx__c" id="lbx-c">بحمّل الكومنتات…</div>' +
        '<div class="lbx__row"><input id="lbx-in" placeholder="اكتب كومنت…" maxlength="200" /><button id="lbx-send">ابعته</button></div>';
      l.appendChild(p);
      var box = p.querySelector('#lbx-c');
      function paint(list) {
        if (!list.length) { box.innerHTML = '<div class="lbx__empty">لسه مفيش كومنت — اكتب أول واحد</div>'; return; }
        box.innerHTML = list.map(function (c) {
          return '<div class="lbx__cm"><b>' + esc(c.name || '') + '</b> ' + esc(c.body) + '</div>';
        }).join('');
        box.scrollTop = box.scrollHeight;
      }
      sb.from('photo_comments').select('name,body,created_at').eq('msg', m.id).order('created_at', { ascending: true }).then(function (r) { paint(r.data || []); });
      p.querySelector('#lbx-send').onclick = async function () {
        var inp = p.querySelector('#lbx-in'); var v = (inp.value || '').trim(); if (!v) return;
        inp.value = '';
        var r = await sb.from('photo_comments').insert({ room: state.room, msg: m.id, uid: state.uid, name: (state.me && state.me.name) || '', body: v });
        if (r.error) return toast('الكومنت مابعتش');
        var q = await sb.from('photo_comments').select('name,body,created_at').eq('msg', m.id).order('created_at', { ascending: true });
        paint(q.data || []);
      };
    }
    l.addEventListener('click', function (e) { if (e.target === l) l.remove(); });
    document.body.appendChild(l);
  }
  function hhmm(d) { try { return new Intl.DateTimeFormat('ar-EG', { hour: '2-digit', minute: '2-digit' }).format(d); } catch (e) { return d.toTimeString().slice(0, 5); } }
  function dayKey(d) { return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
  function dayLabel(d) { var t = new Date(), y = new Date(); y.setDate(y.getDate() - 1); if (dayKey(d) === dayKey(t)) return 'النهارده'; if (dayKey(d) === dayKey(y)) return 'امبارح'; try { return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' }).format(d); } catch (e) { return d.toLocaleDateString(); } }
  function dur(ms) { var s = Math.max(1, Math.round(ms / 1000)); var m = Math.floor(s / 60); return (m ? m + ':' : '') + String(s % 60).padStart(m ? 2 : 1, '0'); }

  /* ---------- media ---------- */
  function mediaUrl(path) {
    if (!path) return Promise.resolve('');
    if (state.urls[path]) return Promise.resolve(state.urls[path]);
    return sb.storage.from('media').createSignedUrl(path, 60 * 60 * 24).then(function (r) {
      if (r.data && r.data.signedUrl) { state.urls[path] = r.data.signedUrl; return r.data.signedUrl; }
      return '';
    });
  }
  function warmUrls(paths) {
    paths = paths.filter(function (p, i) { return p && !state.urls[p] && paths.indexOf(p) === i; });
    if (!paths.length) return Promise.resolve();
    return sb.storage.from('media').createSignedUrls(paths, 60 * 60 * 24).then(function (r) {
      (r.data || []).forEach(function (x) { if (x && x.signedUrl) state.urls[x.path] = x.signedUrl; });
    });
  }
  function shrink(file, max, q) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('blob')); }, 'image/jpeg', q);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('img')); };
      img.src = url;
    });
  }
  function upload(file, isImg, max, q) {
    return (isImg ? shrink(file, max || 1400, q || 0.76) : Promise.resolve(file)).then(function (blob) {
      var ext = isImg ? 'jpg' : (file.name && file.name.indexOf('.') > 0 ? file.name.split('.').pop().toLowerCase().slice(0, 5) : 'bin');
      var path = state.room + '/' + crypto.randomUUID() + '.' + ext;
      return sb.storage.from('media').upload(path, blob, { contentType: isImg ? 'image/jpeg' : (file.type || 'application/octet-stream') }).then(function (r) {
        if (r.error) throw r.error;
        state.urls[path] = URL.createObjectURL(blob);
        return path;
      });
    });
  }

  /* ---------- styles for injected ui ---------- */
  var css = document.createElement('style');
  css.textContent = `
  .sheet{position:fixed;inset:0;z-index:55;background:var(--cream);display:flex;flex-direction:column}
  .sheet__top{display:flex;align-items:center;justify-content:space-between;padding:calc(12px + env(safe-area-inset-top)) 16px 12px;border-bottom:1px solid var(--line);background:rgba(253,247,241,.95)}
  .sheet__t{font-family:var(--disp);font-size:22px;color:var(--rose2)}
  .sheet__x{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:#f5e7ea;color:var(--rose2);font-size:18px}
  .sheet__body{flex:1;overflow-y:auto;padding:18px 16px calc(20px + env(safe-area-inset-bottom))}
  .q{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:20px 18px;margin-bottom:14px;box-shadow:var(--shadow)}
  .q__t{font-family:var(--disp);font-size:21px;color:var(--rose2);margin:0 0 6px}
  .q__s{font-size:12.5px;color:var(--ink2);line-height:1.9;margin:0 0 14px}
  .q input[type=text],.q input[type=date],.q textarea{width:100%;border:1px solid var(--line);border-radius:14px;padding:12px 14px;font-size:16px;background:#fffdfa;outline:none}
  .q textarea{min-height:88px;resize:vertical;line-height:1.8}
  .q input:focus,.q textarea:focus{border-color:var(--rose3)}
  .q__row{display:flex;gap:8px;align-items:center;margin-bottom:8px}
  .q__row input{flex:1}
  .q__del{width:34px;height:34px;border-radius:50%;background:#f7e9ee;color:var(--rose2);display:grid;place-items:center;flex:none;font-size:16px}
  .add{display:inline-flex;align-items:center;gap:6px;background:#f7e9ee;color:var(--rose2);border-radius:12px;padding:9px 14px;font-size:13px;font-weight:600;margin-top:6px}
  .shot{width:100%;border-radius:16px;overflow:hidden;background:#f2e4da;aspect-ratio:4/3;display:grid;place-items:center;color:var(--ink2);font-size:13px;position:relative}
  .shot img{width:100%;height:100%;object-fit:cover;display:block}
  .shot--wide{aspect-ratio:4/5}
  .bar{display:flex;gap:10px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--line);background:rgba(253,247,241,.97)}
  .bar button{flex:1;border-radius:15px;padding:14px;font-size:15px;font-weight:600}
  .bar .primary{background:linear-gradient(135deg,var(--rose),var(--rose2));color:#fff;box-shadow:0 8px 20px rgba(141,61,78,.25)}
  .bar .ghost{background:#f4e7ea;color:var(--rose2);flex:0 0 96px}
  .prog{font-size:11.5px;color:var(--gold);letter-spacing:.14em;margin-bottom:10px}
  .code{font-family:ui-monospace,Menlo,monospace;font-size:24px;letter-spacing:.12em;color:var(--rose2);direction:ltr;text-align:center;background:#fbf0f2;border-radius:14px;padding:14px;margin:10px 0}
  .arow{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px 16px;margin-bottom:10px;box-shadow:var(--shadow)}
  .arow__l{font-size:14px;color:var(--ink);font-weight:600}
  .arow__m{font-size:11.5px;color:var(--ink2);margin-top:3px}
  .arow__b{display:flex;gap:8px;margin-top:10px}
  .arow__b button{border-radius:11px;padding:8px 14px;font-size:12.5px;font-weight:600;background:#f7e9ee;color:var(--rose2)}
  .arow__b .danger{background:#fdeaea;color:#b34242}
  .arow--off{opacity:.55}
  .gate__link{display:block;margin:18px auto 0;font-size:12.5px;color:var(--ink2);text-decoration:underline;background:none}
  .empty-cta{text-align:center;padding:30px 20px}
  .empty-cta h3{font-family:var(--disp);font-size:24px;color:var(--rose2);margin:0 0 8px;font-weight:400}
  .empty-cta p{font-size:13px;color:var(--ink2);line-height:2;margin:0 0 18px}
  .empty-cta button{background:linear-gradient(135deg,var(--rose),var(--rose2));color:#fff;border-radius:16px;padding:14px 26px;font-weight:600}
  `;
  document.head.appendChild(css);

  /* ================= GATE ================= */
  var gateCode = '';
  function gateHost() {
    var h = document.getElementById('gate-extra');
    if (!h) { h = document.createElement('div'); h.id = 'gate-extra'; $('#gate').appendChild(h); }
    return h;
  }
  function showGate(msg) {
    $('#boot').hidden = true; $('#gate').hidden = false; $('#app').hidden = true;
    $('#gate-form').hidden = true;
    var h = gateHost();
    h.innerHTML =
      '<form id="g1" class="gate__form" autocomplete="off">' +
      '<div class="field"><label>الكود اللي جالك</label><input id="g-code" type="text" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX" /></div>' +
      '<button class="gate__btn" type="submit">التالي</button><div class="gate__msg" id="g-msg"></div></form>' +
      '<p class="gate__note">الكود بيجي من صاحب الأبلكيشن، ومحدش يقدر يعمل كود لوحده.</p>' +
      '<a class="gate__link" id="g-nocode" target="_blank" rel="noopener" href="https://wa.me/201212332353?text=' + encodeURIComponent('السلام عليكم 👋\nعايز كود أبلكيشن بينا — أنا (اكتب اسمك هنا).\nاللينك: https://mostafahesham135.github.io/beina/') + '">مش معاك كود؟ اطلبه من هنا</a>' +
      '<button class="gate__link" id="g-owner">لوحة الأكواد</button>';
    if (msg) $('#g-msg').textContent = msg;
    $('#g1').onsubmit = async function (e) {
      e.preventDefault();
      var c = $('#g-code').value.trim().toUpperCase();
      if (!c) return;
      var r = await sb.rpc('check_code', { p_code: c });
      if (r.data !== 'ok') { $('#g-msg').textContent = r.data === 'revoked' ? 'الكود ده اتقفل' : r.data === 'full' ? 'المكان ده كامل' : 'الكود مش صح'; return; }
      gateCode = c;
      chooseRole();
    };
    $('#g-owner').onclick = async function () {
      var v = prompt('الصق لينك اللوحة بتاعك');
      if (!v) return;
      var m = v.match(/[#?&]adm=([A-Za-z0-9_-]+)/);
      var t = m ? m[1] : v.trim();
      var ok = await sb.rpc('admin_check', { p_token: t });
      if (ok.data !== true) { $('#g-msg').textContent = 'اللينك ده مش صح'; return; }
      state.adminToken = t; localStorage.setItem('adm_token', t); openAdmin();
    };
  }
  async function chooseRole() {
    var h = gateHost();
    h.innerHTML = '<p class="gate__note" style="margin:0 0 12px">لحظة…</p>';
    var names = [];
    try { var nr = await sb.rpc('code_names', { p_code: gateCode }); names = (nr.data || []).filter(Boolean); } catch (e) {}
    var two = names.length >= 2 ? names : ['الراجل', 'الست'];
    h.innerHTML =
      '<p class="gate__note" style="margin:0 0 12px">انت ' + esc(two[0]) + ' ولا ' + esc(two[1]) + '؟</p>' +
      '<div class="role"><button class="role__b" data-n="' + esc(two[0]) + '">' + esc(two[0]) + '</button>' +
      '<button class="role__b" data-n="' + esc(two[1]) + '">' + esc(two[1]) + '</button></div>' +
      '<div class="gate__msg" id="g-msg"></div>' +
      '<button class="gate__link" id="g-back">رجوع</button>';
    document.getElementById('g-back').onclick = function () { showGate(); };
    $$('.role__b', h).forEach(function (btn) {
      btn.onclick = async function () {
        var pick = btn.dataset.n;
        $$('.role__b', h).forEach(function (x) { x.disabled = true; });
        var msg = document.getElementById('g-msg');
        msg.textContent = 'بندخّلك…';
        try {
          var s = await sb.auth.getSession();
          if (!s.data.session) {
            var an = await sb.auth.signInAnonymously();
            if (an.error) { msg.textContent = 'مش قادرة أدخّلك، جرّب تاني'; $$('.role__b', h).forEach(function (x) { x.disabled = false; }); return; }
          }
          var r = await sb.rpc('join_room', { p_code: gateCode, p_pick: pick });
          if (r.data === 'taken') {
            var take = await askSeat(pick);
            if (!take) { msg.textContent = ''; $$('.role__b', h).forEach(function (x) { x.disabled = false; }); return; }
            r = await sb.rpc('join_room', { p_code: gateCode, p_pick: pick, p_force: true });
          }
          if (r.data === 'pin') {
            var pin = await askPin(pick);
            if (!pin) { msg.textContent = ''; $$('.role__b', h).forEach(function (x) { x.disabled = false; }); return; }
            r = await sb.rpc('join_room', { p_code: gateCode, p_pick: pick, p_force: true, p_pin: pin });
            if (r.data === 'pin') { msg.textContent = 'الرقم مش صح'; $$('.role__b', h).forEach(function (x) { x.disabled = false; }); return; }
          }
          var map = { bad: 'الكود مش صح', revoked: 'الكود ده اتقفل', full: 'المكان ده كامل', bad_pick: 'اختار من الاسمين', taken: 'الاسم ده اتاخد — انت التاني', no_auth: 'جرّب تاني' };
          if (r.data !== 'ok' && r.data !== 'already') {
            msg.textContent = map[r.data] || 'حصلت مشكلة';
            $$('.role__b', h).forEach(function (x) { x.disabled = false; });
            return;
          }
          localStorage.setItem('my_name', pick);
          await start();
        } catch (e) {
          console.error(e);
          msg.textContent = 'مش قادرة أوصل، اتأكد من النت';
          $$('.role__b', h).forEach(function (x) { x.disabled = false; });
        }
      };
    });
  }

  function askSeat(name) {
    return new Promise(function (resolve) {
      var m = modal('<div class="modal__card"><p>المقعد ده مشغول من جهاز تاني.<br>تاخده وتدخل انت؟</p>' +
        '<div class="act"><button class="act__b" id="seat-yes">خده</button><button class="act__b" id="seat-no">لأ</button></div></div>');
      m.querySelector('#seat-yes').onclick = function () { m.remove(); resolve(true); };
      m.querySelector('#seat-no').onclick = function () { m.remove(); resolve(false); };
    });
  }
  function askPin(name) {
    return new Promise(function (resolve) {
      var m = modal('<div class="modal__card"><p>المقعد ده مقفول بـ٤ أرقام.<br>اكتب رقم ' + esc(name) + ' اللي حطّته لما قفلت مقعدها.</p>' +
        '<input type="tel" id="pin-in" inputmode="numeric" maxlength="4" placeholder="٤ أرقام" style="width:100%;text-align:center;letter-spacing:8px;font-size:20px;padding:12px;border-radius:14px;border:1px solid #eadfe0;margin:6px 0 12px" />' +
        '<div class="act"><button class="act__b" id="pin-ok">تمام</button><button class="act__b" id="pin-no">لأ</button></div></div>');
      var inp = m.querySelector('#pin-in');
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 120);
      m.querySelector('#pin-ok').onclick = function () { var v = (inp.value || '').trim(); m.remove(); resolve(/^[0-9]{4}$/.test(v) ? v : null); };
      m.querySelector('#pin-no').onclick = function () { m.remove(); resolve(null); };
    });
  }
  function askText(title, val) {
    return new Promise(function (resolve) {
      var m = modal('<div class="modal__card"><p>' + esc(title) + '</p>' +
        '<textarea id="at-in" rows="3" style="width:100%;border:1px solid #eadfe0;border-radius:14px;padding:12px;font-size:15px;font-family:var(--text);margin:6px 0 12px;resize:none"></textarea>' +
        '<div class="act"><button class="act__b" id="at-ok">تمام</button><button class="act__b" id="at-no">لأ</button></div></div>');
      var inp = m.querySelector('#at-in'); inp.value = val || '';
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 120);
      m.querySelector('#at-ok').onclick = function () { var v = inp.value; m.remove(); resolve(v); };
      m.querySelector('#at-no').onclick = function () { m.remove(); resolve(null); };
    });
  }
  function askYes(title, yes) {
    return new Promise(function (resolve) {
      var m = modal('<div class="modal__card"><p>' + esc(title) + '</p>' +
        '<div class="act"><button class="act__b" id="ay-y">' + esc(yes || 'تمام') + '</button><button class="act__b" id="ay-n">لأ</button></div></div>');
      m.querySelector('#ay-y').onclick = function () { m.remove(); resolve(true); };
      m.querySelector('#ay-n').onclick = function () { m.remove(); resolve(false); };
    });
  }
  function gateMsg(t) { var m = document.getElementById('g-msg'); if (m) m.textContent = t || ''; }

  /* ================= ADMIN ================= */
  async function openAdmin() {
    var s = document.createElement('div'); s.className = 'sheet';
    s.innerHTML = '<div class="sheet__top"><div class="sheet__t">الأكواد</div><button class="sheet__x">×</button></div><div class="sheet__body" id="adm-body"></div>';
    document.body.appendChild(s);
    s.querySelector('.sheet__x').onclick = function () { s.remove(); };
    var body = s.querySelector('#adm-body');
    body.innerHTML = '<div style="text-align:center;padding:6px 0 14px"><button class="add" id="adm-link">انسخ لينك اللوحة</button><p class="q__s" style="margin-top:8px">اللينك ده هو مفتاحك. احفظه في المفضلة أو على الشاشة الرئيسية، وبلاش تبعته لحد.</p></div>' +
      '<div style="text-align:center;padding:0 0 12px"><button class="add" id="adm-pitch">شرح للعميل</button></div>' +
      '<div class="q"><p class="q__t">كود جديد</p><p class="q__s">اكتب اسمه واسمها زي ما هيبانوا في شاشة الدخول، وبعدين اعمل الكود.</p>' +
      '<input type="text" id="adm-na" placeholder="اسمه" maxlength="24" style="margin-bottom:8px" />' +
      '<input type="text" id="adm-nb" placeholder="اسمها" maxlength="24" />' +
      '<input type="text" id="adm-label" placeholder="اسم للكود عندك انت (مثلاً: أحمد وسارة)" maxlength="40" style="margin-top:8px" />' +
      '<div class="act" style="gap:8px;margin-top:8px"><button class="act__b" data-days="7">٧ أيام تجربة</button><button class="act__b" data-days="30">٣٠ يوم</button><button class="act__b" data-days="">بدون مدة</button></div>' +
      '<button class="add" id="adm-new" style="margin-top:12px">اعمل كود جديد</button><div id="adm-out"></div></div><div id="adm-list"></div>';
    body.querySelector('#adm-pitch').onclick = function () {
      var txt = 'بينا — أبليكيشن خاص ليكو انتو الاتنين 🤍\n\n• مكان مقفول عليكو انتو بس، مش على السوشيال ميديا.\n• رسايل وصور وفويس، وكل حاجة بتوصل في نفس اللحظة.\n• بيتثبت على الشاشة الرئيسية زي أي أبليكيشن.\n• رسايل حلوة بتوصلكو لوحدها، وألعاب وذكريات وعدّاد للأيام.\n• محدش يدخل غير بالكود اللي انت بتبعته، والغرفة مقفولة على مقعدين.\n\nالكود: ';
      var m = modal('<div class="modal__card"><p style="font-size:14px;line-height:1.7;white-space:pre-wrap" id="pitch-t"></p>' +
        '<div class="act"><a class="act__b" href="sell-page.html" target="_blank" rel="noopener" style="text-align:center;text-decoration:none">افتح صفحة الشرح</a><button class="act__b" id="pitch-copy">انسخ الشرح</button><a class="act__b" id="pitch-wa" target="_blank" rel="noopener" style="text-align:center;text-decoration:none">واتساب</a></div></div>');
      m.querySelector('#pitch-t').textContent = txt;
      m.querySelector('#pitch-copy').onclick = function () { navigator.clipboard.writeText(txt).then(function () { toast('اتنسخ'); }); };
      m.querySelector('#pitch-wa').href = 'https://wa.me/?text=' + encodeURIComponent(txt);
    };
    body.querySelector('#adm-link').onclick = function () {
      var u = 'https://mostafahesham135.github.io/beina/#adm=' + encodeURIComponent(state.adminToken);
      navigator.clipboard.writeText(u).then(function () { toast('اتنسخ — احفظه في مكان أمين'); }).catch(function () { prompt('انسخ اللينك ده', u); });
    };
    var pickDays = null;
    $$('[data-days]', body).forEach(function (b) {
      b.onclick = function () {
        pickDays = b.dataset.days ? parseInt(b.dataset.days, 10) : null;
        $$('[data-days]', body).forEach(function (x) { x.style.background = x === b ? '#f5e7ea' : ''; });
      };
    });
    body.querySelector('#adm-new').onclick = async function () {
      var label = body.querySelector('#adm-label').value.trim();
      var na = body.querySelector('#adm-na').value.trim();
      var nb = body.querySelector('#adm-nb').value.trim();
      if (!na || !nb) return toast('اكتب اسمه واسمها الأول');
      var r = await sb.rpc('admin_new_room', { p_token: state.adminToken, p_label: label, p_name_a: na, p_name_b: nb, p_days: pickDays });
      if (r.error) return toast('مش عارفة أعمل كود');
      var d = r.data;
      body.querySelector('#adm-out').innerHTML = '<div class="code">' + esc(d.code) + '</div><button class="add" id="adm-copy">انسخ الكود</button>';
      body.querySelector('#adm-copy').onclick = function () { navigator.clipboard.writeText(d.code).then(function () { toast('اتنسخ'); }); };
      body.querySelector('#adm-label').value = ''; body.querySelector('#adm-na').value = ''; body.querySelector('#adm-nb').value = '';
      loadAdminList(body);
    };
    loadAdminList(body);
  }
  async function loadAdminList(body) {
    var r = await sb.rpc('admin_list', { p_token: state.adminToken });
    var list = body.querySelector('#adm-list'); if (!list) return;
    var rows = r.data || [];
    if (!rows.length) { list.innerHTML = '<p class="q__s" style="text-align:center">لسه مفيش أكواد.</p>'; return; }
    list.innerHTML = rows.map(function (x) {
      var when = new Date(x.created_at);
      return '<div class="arow ' + (x.revoked_at ? 'arow--off' : '') + '">' +
        '<div class="arow__l">' + esc(x.label || 'بدون اسم') + '</div>' +
        '<div class="code" style="font-size:18px;padding:10px">' + esc(x.code) + '</div>' +
        '<div class="arow__m">' + nf.format(x.members) + ' داخل · ' + nf.format(x.msgs) + ' رسالة (' + nf.format(x.msgs7 || 0) + ' الأسبوع ده) · ' + esc(when.toLocaleDateString('ar-EG')) + (x.revoked_at ? ' · مقفول' : '') + '</div>' +
        (x.trial_until ? '<div class="arow__m" style="color:' + (new Date(x.trial_until) < new Date() ? '#b3261e' : '#1f7a4d') + '">' + (new Date(x.trial_until) < new Date() ? 'التجربة خلصت' : 'تجربة — فاضل ' + nf.format(Math.max(0, Math.ceil((new Date(x.trial_until) - new Date()) / 86400000))) + ' يوم') + '</div>' : '') +
        ((x.people || []).length ? '<div class="arow__m">' + (x.people || []).map(function (p) { return esc(p.name || '') + (p.email ? ' · ' + esc(p.email) : ''); }).join('<br>') + '</div>' : '') +
        '<div class="arow__b"><button data-copy="' + esc(x.code) + '">انسخ</button>' +
        '<a href="https://wa.me/?text=' + encodeURIComponent('دي دعوة أبلكيشن بينا 🤍\nكودكوا: ' + x.code + '\nhttps://mostafahesham135.github.io/beina/') + '" target="_blank" rel="noopener" style="border-radius:11px;padding:8px 14px;font-size:12.5px;font-weight:600;background:#e7f5ec;color:#1f7a4d;text-decoration:none">واتساب</a>' +

        '<button data-free="' + esc(x.id) + '">فاضي المقاعد</button>' +
        '<button class="' + (x.revoked_at ? '' : 'danger') + '" data-rev="' + esc(x.id) + '" data-on="' + (x.revoked_at ? '0' : '1') + '">' + (x.revoked_at ? 'رجّعه' : 'اقفله') + '</button></div></div>';
    }).join('');
    $$('[data-copy]', list).forEach(function (b) { b.onclick = function () { navigator.clipboard.writeText(b.dataset.copy).then(function () { toast('اتنسخ'); }); }; });
    $$('[data-reset]', list).forEach(function (b) {
      b.onclick = async function () {
        var pw = prompt('اكتب كلمة سر مؤقتة لـ ' + b.dataset.reset + ' (٦ حروف على الأقل)');
        if (!pw) return;
        var r = await sb.rpc('admin_reset_password', { p_token: state.adminToken, p_email: b.dataset.reset, p_new: pw });
        if (r.error) return toast('مش عارفة');
        toast(r.data === 'ok' ? 'اتغيرت — ابعتهاله' : r.data === 'short' ? 'قصيرة' : 'مفيش حساب بالإيميل ده');
      };
    });
    $$('[data-free]', list).forEach(function (b) {
      b.onclick = async function () {
        if (!confirm('أفاضي المقاعد التانية في المكان ده؟ الرسايل والصور هتفضل زي ما هي.')) return;
        var r = await sb.rpc('admin_free_seats', { p_token: state.adminToken, p_room: b.dataset.free });
        toast(r.error ? 'مش عارفة' : 'المقاعد فضيت');
        loadAdminList(body);
      };
    });
    $$('[data-rev]', list).forEach(function (b) {
      b.onclick = async function () {
        if (b.dataset.on === '1' && !confirm('تقفل الكود ده؟ اللي جواه مش هيقدروا يدخلوا تاني.')) return;
        await sb.rpc('admin_revoke', { p_token: state.adminToken, p_room: b.dataset.rev, p_on: b.dataset.on === '1' });
        loadAdminList(body);
      };
    });
  }

  /* ================= START ================= */
  async function start() {
    var u = await sb.auth.getUser();
    if (!u.data || !u.data.user) return showGate();
    state.uid = u.data.user.id;
    var rm = await sb.rpc('my_room');
    if (!rm.data) return showGate();
    state.room = rm.data;
    var mem = await sb.from('members').select('uid,name,alias');
    if (!mem.data || !mem.data.length) return showGate();
    state.me = mem.data.filter(function (m) { return m.uid === state.uid; })[0] || { name: '' };
    state.partner = mem.data.filter(function (m) { return m.uid !== state.uid; })[0] || null;
    try {
      var seen = localStorage.getItem('seen_partner');
      if (state.partner && seen && seen !== state.partner.uid) {
        await sb.from('messages').insert({ room: state.room, sender: state.partner.uid, sender_name: state.partner.name || '', kind: 'note', body: (state.partner.name || 'التاني') + ' دخل من جهاز جديد' });
      }
      if (state.partner) localStorage.setItem('seen_partner', state.partner.uid);
    } catch (e) {}
    try {
      var at = localStorage.getItem('adm_token');
      if (at) { var ac = await sb.rpc('admin_check', { p_token: at }); if (ac.data === true) state.adminToken = at; }
    } catch (e) {}

    $('#boot').hidden = true; $('#gate').hidden = true; $('#app').hidden = false;
    var sp = localStorage.getItem('look_splash');
    if (sp) {
      var spEl = document.createElement('div');
      spEl.className = 'splash';
      spEl.style.backgroundImage = 'url(' + sp + ')';
      document.body.appendChild(spEl);
      setTimeout(function () { spEl.remove(); }, 1400);
    }
    applyLook();
    paintTop();
    var st = await sb.from('story').select('data').eq('room', state.room).maybeSingle();
    state.story = (st.data && st.data.data) || null;
    try { var kvr = await sb.from('room_kv').select('key,value').eq('room', state.room); (kvr.data || []).forEach(function (r) { state.kv[r.key] = r.value; }); } catch (e) {}
    var srvEpoch = (state.kv.epoch && state.kv.epoch.n) || 0;
    var myEpoch = parseInt(localStorage.getItem('my_epoch') || '0', 10);
    if (myEpoch && srvEpoch !== myEpoch) {
      try { await sb.auth.signOut(); } catch (e) {}
      localStorage.removeItem('my_epoch');
      return showGate();
    }
    if (!myEpoch) localStorage.setItem('my_epoch', String(srvEpoch));
    if (!state.story || !hasStory(state.story)) { openBuilder('wizard'); }
    renderStory();
    await loadMsgs();
    subscribe(); joinPresence(); initMusic();
    pingRead();
    setTimeout(showInstall, 1200);
    setInterval(pollChat, 3500);
    pollChat();
    window.addEventListener('online', function () { flushOutbox(); loadMsgs(); });
    if (state.story && state.story.song) warmUrls([state.story.song]);
  }
  function paintTop() {
    var sub = $('#top-sub'); if (!sub) return;
    if (state.partnerTyping && state.partner) { sub.innerHTML = '<span class="dot"></span>بيكتب…'; return; }
    sub.innerHTML = state.partner ? 'بتتكلم مع <b>' + esc(state.partner.name) + '</b>' : 'مستني اللي هيدخل معاك';
  }
  function hasStory(s) {
    if (!s) return false;
    var n = s.names || [];
    return !!(n[0] || n[1] || (s.hero && s.hero.line) || (s.first && s.first.line) || (s.album && s.album.length) || (s.today && s.today.msgs && s.today.msgs.length));
  }

  /* ================= CHAT ================= */
  async function loadMsgs() {
    var r = await sb.from('messages').select('*').eq('room', state.room).order('created_at', { ascending: true }).limit(300);
    if (r.error) state.msgs = cachedMsgs();
    else { state.msgs = r.data || []; cacheMsgs(); }
    renderMsgs();
    try { paintSuggestions(); } catch (e) {}
    try { paintAvatars(); } catch (e) {}
    try { keepPushAlive(); } catch (e) {}
    warmUrls(state.msgs.map(function (m) { return m.media_path; }));
    scrollDown(false);
    paintReads();
    renderStrip();
  }
  function renderMsgs() {
    var box = $('#msgs'); box.innerHTML = '';
    var q = (state.searchQ || '').trim();
    var nowT = Date.now();
    var alive = state.msgs.filter(function (m) { return !m.expires_at || new Date(m.expires_at).getTime() > nowT; });
    var list = q ? alive.filter(function (m) { return (m.body || '').indexOf(q) >= 0; }) : alive;
    if (q && !list.length) { box.innerHTML = '<div class="empty"><b>مفيش رسالة فيها «' + esc(q) + '»</b>جرّب كلمة تانية.</div>'; return; }
    if (!state.msgs.length) { box.innerHTML = '<div class="empty"><b>لسه مفيش كلام</b>ابعت أول كلمة… هي هتيجي هنا على طول.</div>'; return; }
    var last = '';
    list.forEach(function (m) {
      var d = new Date(m.created_at), k = dayKey(d);
      if (!q && k !== last) { last = k; var s = document.createElement('div'); s.className = 'day'; s.textContent = dayLabel(d); box.appendChild(s); }
      box.appendChild(bubble(m));
    });
  }
  function playIcon() { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>'; }
  function bubble(m) {
    if (m.kind === 'sticker') {
      var st = document.createElement('div');
      st.className = 'bst';
      st.dataset.id = m.id;
      if (m.media_path) {
        var si = document.createElement('img');
        si.className = 'bst__img'; si.alt = '';
        mediaUrl(m.media_path).then(function (u) { if (u) si.src = u; });
        si.addEventListener('click', function (ev) { ev.stopPropagation(); if (si.src) lightbox(si.src); });
        st.appendChild(si);
      } else {
        st.textContent = m.body || '💗';
      }
      longPress(st, function () { msgActions(m); });
      return st;
    }
    if (m.kind === 'listen') {
      var lc = document.createElement('div'); lc.className = 'bgift';
      lc.innerHTML = '<div class="bgift__t">🎧 نسمع مع بعض</div><div class="bgift__n"></div>';
      lc.querySelector('.bgift__n').textContent = 'أغنية مشتركة';
      var lb = document.createElement('button');
      lb.className = 'bgift__l'; lb.textContent = 'شغّلها مع بعض';
      lb.onclick = function () { startShared(m.body); };
      lc.appendChild(lb);
      return lc;
    }
    if (m.kind === 'guess') {
      var gq = document.createElement('div'); gq.className = 'bgift'; gq.dataset.id = m.id;
      try { var GG = JSON.parse(m.body || '{}'); } catch (e) { var GG = {}; }
      var gt = document.createElement('div'); gt.className = 'bgift__t'; gt.textContent = '🖼️ خمن الصورة';
      gq.appendChild(gt);
      var gi = document.createElement('img');
      gi.style.cssText = 'width:100%;border-radius:12px;filter:blur(14px);margin:6px 0';
      mediaUrl(GG.p).then(function (u) { if (u) gi.src = u; });
      gq.appendChild(gi);
      var gb2 = document.createElement('button'); gb2.className = 'act__b'; gb2.textContent = 'شوفها';
      gb2.onclick = function () {
        gi.style.filter = 'none';
        if (GG.a) { var an = document.createElement('div'); an.className = 'bgift__n'; an.textContent = 'الجواب: ' + GG.a; gq.appendChild(an); }
        gb2.remove();
      };
      gq.appendChild(gb2);
      return gq;
    }
    if (m.kind === 'q20') {
      var q2e = document.createElement('div'); q2e.className = 'bgift'; q2e.dataset.id = m.id;
      try { var QQ = JSON.parse(m.body || '{}'); } catch (e) { var QQ = {}; }
      var qt2 = document.createElement('div'); qt2.className = 'bgift__t'; qt2.textContent = '❓ ٢٠ سؤال';
      q2e.appendChild(qt2);
      var qb2 = document.createElement('div'); qb2.className = 'bgift__n';
      qb2.textContent = 'فاضل ' + nf.format(QQ.left == null ? 20 : QQ.left) + ' سؤال — اسألوا بعض وأهو/هي يرد بـ«أيوة» أو «لأ»';
      q2e.appendChild(qb2);
      if ((QQ.left == null ? 20 : QQ.left) > 0) {
        var qbtn = document.createElement('button'); qbtn.className = 'act__b'; qbtn.textContent = 'سألت سؤال';
        qbtn.onclick = async function () {
          var nq = { left: (QQ.left == null ? 20 : QQ.left) - 1 };
          var r = await sb.from('messages').update({ body: JSON.stringify(nq) }).eq('id', m.id);
          if (r.error) return toast('مش عارفة أحدّث');
          m.body = JSON.stringify(nq);
          var el3 = document.querySelector('[data-id="' + m.id + '"]'); if (el3) el3.replaceWith(bubble(m));
        };
        q2e.appendChild(qbtn);
      }
      return q2e;
    }
    if (m.kind === 'poll') {
      var pe = document.createElement('div'); pe.className = 'bgift'; pe.dataset.id = m.id;
      try { var P = JSON.parse(m.body || '{}'); } catch (e) { var P = {}; }
      var pt = document.createElement('div'); pt.className = 'bgift__t'; pt.textContent = '🗳️ تصويت';
      pe.appendChild(pt);
      var pq = document.createElement('div'); pq.className = 'bgift__n'; pq.textContent = P.q || '';
      pe.appendChild(pq);
      var votes = P.votes || {};
      var opts = P.opts || [];
      var my = votes[state.uid];
      opts.forEach(function (o, i) {
        var n = Object.keys(votes).filter(function (k) { return votes[k] === i; }).length;
        var b2 = document.createElement('button');
        b2.className = 'act__b'; b2.style.cssText = 'display:block;width:100%;text-align:start;margin-top:6px;' + (my === i ? 'background:#f5e7ea' : '');
        b2.textContent = o + '  (' + nf.format(n) + ')';
        b2.onclick = async function () {
          var nv = Object.assign({}, votes); nv[state.uid] = i;
          var r = await sb.from('messages').update({ body: JSON.stringify({ q: P.q, opts: opts, votes: nv }) }).eq('id', m.id);
          if (r.error) return toast('مش عارفة أسجل');
          m.body = JSON.stringify({ q: P.q, opts: opts, votes: nv });
          var el4 = document.querySelector('[data-id="' + m.id + '"]'); if (el4) el4.replaceWith(bubble(m));
        };
        pe.appendChild(b2);
      });
      return pe;
    }
    if (m.kind === 'quiz') {
      var qe = document.createElement('div'); qe.className = 'bgift'; qe.dataset.id = m.id;
      try { var Q = JSON.parse(m.body || '{}'); } catch (e) { var Q = {}; }
      var qt = document.createElement('div'); qt.className = 'bgift__t';
      qt.textContent = Q.title || '💭 مين أكتر';
      qe.appendChild(qt);
      var qb = document.createElement('div'); qb.className = 'bgift__n'; qb.textContent = Q.q || '';
      qe.appendChild(qb);
      var mineQ = m.sender === state.uid;
      var myK = mineQ ? 'a' : 'b', oK = mineQ ? 'b' : 'a';
      var names = Q.opts || Q.names || [];
      var saveQ = async function (nq) {
        var r = await sb.from('messages').update({ body: JSON.stringify(nq) }).eq('id', m.id);
        if (r.error) return toast('مش عارفة أحفظ');
        m.body = JSON.stringify(nq);
        var elq = document.querySelector('[data-id="' + m.id + '"]'); if (elq) elq.replaceWith(bubble(m));
      };
      if (!Q[myK]) {
        var rowq = document.createElement('div'); rowq.className = 'act'; rowq.style.marginTop = '8px';
        names.forEach(function (nm) {
          var bq = document.createElement('button'); bq.className = 'act__b'; bq.textContent = nm;
          bq.onclick = function () { var nq = Object.assign({}, Q); nq[myK] = nm; saveQ(nq); };
          rowq.appendChild(bq);
        });
        qe.appendChild(rowq);
      } else if (!Q[oK]) {
        qb.textContent = (Q.q || '') + ' — اخترت ' + Q[myK] + '، مستنيين التاني';
      } else {
        var same = Q[myK] === Q[oK];
        qb.textContent = (Q.q || '') + ' — ' + (Q.t === 'tf'
          ? ('انت قلت ' + Q[myK] + ' والتاني ' + Q[oK] + ' · الصح: ' + Q.answer)
          : (Q.t === 'who'
          ? (same ? 'انتو الاتنين صح: ' + Q.answer : 'انت ' + Q[myK] + ' والتاني ' + Q[oK] + ' · الصح: ' + Q.answer)
          : (same ? 'انتو الاتنين اخترتوا ' + Q[myK] : 'انت ' + Q[myK] + ' والتاني ' + Q[oK])));
      }
      return qe;
    }
    if (m.kind === 'game') {
      var ge = document.createElement('div'); ge.className = 'bgift'; ge.dataset.id = m.id;
      try { var G = JSON.parse(m.body || '{}'); } catch (e) { var G = {}; }
      var title = document.createElement('div'); title.className = 'bgift__t';
      title.textContent = G.g === 'num' ? '🎯 خمن الرقم' : '✊✋✌️ حجر ورقة مقص';
      ge.appendChild(title);
      var bodyEl = document.createElement('div'); bodyEl.className = 'bgift__n';
      ge.appendChild(bodyEl);
      var mine2 = m.sender === state.uid;
      var save = async function (ng) {
        var r = await sb.from('messages').update({ body: JSON.stringify(ng) }).eq('id', m.id);
        if (r.error) return toast('مش عارفة أحفظ اللعبة');
        m.body = JSON.stringify(ng);
        var el2 = document.querySelector('[data-id="' + m.id + '"]'); if (el2) el2.replaceWith(bubble(m));
      };
      if (G.g === 'rps') {
        var myKey = mine2 ? 'a' : 'b', oKey = mine2 ? 'b' : 'a';
        var emo = { rock: '✊', paper: '✋', scis: '✌️' };
        if (!G[myKey]) {
          bodyEl.textContent = 'اختار بسرعة — التاني مش هيشوف غير لما تختاروا انتو الاتنين';
          var row = document.createElement('div'); row.className = 'act'; row.style.marginTop = '8px';
          ['rock', 'paper', 'scis'].forEach(function (c) {
            var b = document.createElement('button'); b.className = 'act__b'; b.textContent = emo[c];
            b.onclick = function () { var ng = Object.assign({}, G); ng[myKey] = c; save(ng); };
            row.appendChild(b);
          });
          ge.appendChild(row);
        } else if (!G[oKey]) {
          bodyEl.textContent = 'اخترت ' + emo[G[myKey]] + ' — مستنيين التاني…';
        } else {
          var w = { rock: 'scis', paper: 'rock', scis: 'paper' };
          var res = G[myKey] === G[oKey] ? 'تعادل!' : (w[G[myKey]] === G[oKey] ? 'كسبت 🎉' : 'خسرت 😅');
          bodyEl.textContent = 'انت ' + emo[G[myKey]] + ' · هو/هي ' + emo[G[oKey]] + ' — ' + res;
        }
      } else {
        if (!G.secret) {
          bodyEl.textContent = mine2 ? 'اختار رقم من ١ لـ١٠٠ وسيبه للتاني يخمن' : 'مستنيين صاحب اللعبة يختار رقم';
          if (mine2) {
            var pb = document.createElement('button'); pb.className = 'act__b'; pb.textContent = 'اختار رقم';
            pb.onclick = async function () {
              var v = await askText('الرقم السري (١-١٠٠)', '');
              var n = parseInt(v, 10); if (!(n >= 1 && n <= 100)) return toast('رقم من ١ لـ١٠٠');
              var ng = Object.assign({}, G); ng.secret = n; ng.guesses = []; save(ng);
            };
            ge.appendChild(pb);
          }
        } else {
          var gs = G.guesses || [];
          bodyEl.textContent = gs.length ? gs.map(function (x) { return x.n + (x.h === 0 ? ' ✅' : x.h > 0 ? ' ⬆️' : ' ⬇️'); }).join(' · ') : 'ابدأ تخمن';
          if (!mine2 && !(gs.length && gs[gs.length - 1].h === 0)) {
            var gb = document.createElement('button'); gb.className = 'act__b'; gb.textContent = 'خمن';
            gb.onclick = async function () {
              var v = await askText('تخمينك (١-١٠٠)', '');
              var n = parseInt(v, 10); if (!(n >= 1 && n <= 100)) return toast('رقم من ١ لـ١٠٠');
              var ng = Object.assign({}, G); ng.guesses = (G.guesses || []).concat([{ n: n, h: n === G.secret ? 0 : (n < G.secret ? 1 : -1) }]);
              save(ng);
            };
            ge.appendChild(gb);
          }
        }
      }
      return ge;
    }
    if (m.kind === 'gift') {
      var gf = document.createElement('div'); gf.className = 'bgift';
      gf.innerHTML = '<div class="bgift__t">🎵 هدية</div><div class="bgift__n"></div>';
      gf.querySelector('.bgift__n').textContent = m.body || '';
      var gl = document.createElement('a');
      gl.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(m.body || '');
      gl.target = '_blank'; gl.rel = 'noopener'; gl.className = 'bgift__l'; gl.textContent = 'دوس تسمعها';
      gf.appendChild(gl);
      return gf;
    }
    if (m.kind === 'note') {
      var ne = document.createElement('div');
      ne.className = 'bnote';
      ne.innerHTML = '<div class="bnote__c">' + esc(m.body || '') + '</div>';
      return ne;
    }
    var mine = m.sender === state.uid || (!!state.me && ((state.me.alias && m.sender_name === state.me.alias) || (state.me.name && m.sender_name === state.me.name))), el = document.createElement('div');
    el.className = 'b ' + (mine ? 'b--out' : 'b--in') + (m.kind !== 'text' ? ' b--media' : '');
    el.dataset.id = m.id;
    if (m.reply_id) {
      var q = null;
      for (var qi = 0; qi < state.msgs.length; qi++) { if (state.msgs[qi].id === m.reply_id) { q = state.msgs[qi]; break; } }
      var rq = document.createElement('div'); rq.className = 'b__q';
      var who = q ? (q.sender === state.uid ? 'انت' : (q.sender_name || '')) : '';
      var what = q ? (q.body || (q.kind === 'photo' ? 'صورة' : 'رسالة صوتية')) : 'رسالة';
      rq.textContent = (who ? who + ': ' : '') + String(what).slice(0, 60);
      el.appendChild(rq);
    }
    if (m.expires_at) { var ck = document.createElement('span'); ck.className = 'b__van'; ck.textContent = '⏱'; ck.title = 'بتختفي'; el.appendChild(ck); }
    if (m.kind === 'text') {
      var bd = document.createElement('span'); bd.className = 'b__body'; bd.textContent = m.body || '';
      el.appendChild(bd);
    } else if (m.kind === 'photo') {
      var img = document.createElement('img'); img.alt = ''; img.loading = 'lazy';
      img.style.minHeight = '120px'; img.style.background = 'rgba(0,0,0,.05)';
      el.appendChild(img);
      mediaUrl(m.media_path).then(function (u) { if (u) img.src = u; });
      el.addEventListener('click', function (ev) { if (img.src && !ev.defaultPrevented) lightbox(img.src, m); });
    } else if (m.kind === 'video') {
      var vid = document.createElement('video');
      vid.controls = true; vid.playsInline = true; vid.preload = 'metadata';
      vid.style.cssText = 'max-width:240px;border-radius:16px;display:block';
      el.appendChild(vid);
      mediaUrl(m.media_path).then(function (u) { if (u) vid.src = u; });
    } else {
      var wrap = document.createElement('div'); wrap.className = 'voice';
      var bars = '<div class="voice__bars">';
      for (var i = 0; i < 16; i++) bars += '<i style="height:' + (7 + ((i * 7) % 17)) + 'px"></i>';
      wrap.innerHTML = '<button class="voice__btn" aria-label="تشغيل">' + playIcon() + '</button>' + bars + '</div><span class="voice__time">' + dur(m.media_ms || 0) + '</span>';
      el.appendChild(wrap);
      if (m.body) { var tr = document.createElement('div'); tr.className = 'voice__tr'; tr.textContent = m.body; el.appendChild(tr); }
      var audio = null;
      wrap.querySelector('.voice__btn').addEventListener('click', async function (ev) {
        ev.stopPropagation();
        var btn = this;
        if (!audio) { var u2 = await mediaUrl(m.media_path); if (!u2) return toast('الصوت مش موجود'); audio = new Audio(u2); audio.onended = function () { btn.innerHTML = playIcon(); }; }
        if (audio.paused) { audio.play(); btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'; }
        else { audio.pause(); btn.innerHTML = playIcon(); }
      });
    }
    if (m.reaction) { var rc = document.createElement('span'); rc.className = 'b__rc'; rc.textContent = m.reaction; el.appendChild(rc); }
    if (m.pending) { var pd = document.createElement('span'); pd.className = 'b__pend'; pd.textContent = '⏳'; el.appendChild(pd); }
    var t = document.createElement('span'); t.className = 'b__t'; t.textContent = hhmm(new Date(m.created_at));
    if (mine) { var tk = document.createElement('i'); tk.className = 'tick'; t.appendChild(tk); }
    el.appendChild(t);
    longPress(el, function () { msgActions(m); });
    return el;
  }
  function scrollDown(smooth) { var b = $('#msgs'); requestAnimationFrame(function () { b.scrollTo({ top: b.scrollHeight, behavior: smooth === false ? 'auto' : 'smooth' }); }); }
  function playAlert() {
    var p = localStorage.getItem('alert_sound');
    if (!p) return;
    mediaUrl(p).then(function (u) { if (u) { try { new Audio(u).play().catch(function () {}); } catch (e) {} } });
  }
  function addMsg(m) {
    if (state.msgs.some(function (x) { return x.id === m.id; })) return;
    state.msgs.push(m);
    var box = $('#msgs'); if (box.querySelector('.empty')) box.innerHTML = '';
    var d = new Date(m.created_at), sep = $$('.day', box).pop();
    if (!sep || sep.textContent !== dayLabel(d)) { var s = document.createElement('div'); s.className = 'day'; s.textContent = dayLabel(d); box.appendChild(s); }
    box.appendChild(bubble(m)); scrollDown(true);
    cacheMsgs();
    renderStrip();
    try { paintSuggestions(); } catch (e) {}
    try { paintAvatars(); } catch (e) {}
    if (m.sender !== state.uid) { pingRead(); try { playAlert(); } catch (e) {} }
  }
  function subscribe() {
    sb.channel('r-' + state.room)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'room=eq.' + state.room }, function (p) { if (p.new) addMsg(p.new); })
      .subscribe();
  }
  function joinPresence() {
    try {
      var ch = sb.channel('p-' + state.room, { config: { presence: { key: state.uid } } });
      ch.on('presence', { event: 'sync' }, function () {
        var st = ch.presenceState(), others = Object.keys(st).filter(function (k) { return k !== state.uid; });
        if (others.length && state.partner) $('#top-sub').innerHTML = '<span class="dot"></span>معاك دلوقتي · <b>' + esc(state.partner.name) + '</b>';
        else paintTop();
      }).subscribe(function (s) { if (s === 'SUBSCRIBED') ch.track({ at: Date.now() }); });
    } catch (e) {}
  }
  async function insert(row) {
    var r = await sb.from('messages').insert(row).select().single();
    if (r.error) {
      if (navigator.onLine === false) {
        var q = JSON.parse(localStorage.getItem('outbox') || '[]'); q.push(row); localStorage.setItem('outbox', JSON.stringify(q));
        var fake = Object.assign({}, row, { id: 'p-' + Date.now(), created_at: new Date().toISOString(), pending: true });
        addMsg(fake); toast('مفيش نت — هتتبعت أول ما يرجع'); return fake;
      }
      toast('مبعتتش، جرّب تاني'); console.error(r.error); return null;
    }
    addMsg(r.data); notifyPartner(r.data.id); return r.data;
  }
  async function flushOutbox() {
    var q = JSON.parse(localStorage.getItem('outbox') || '[]');
    if (!q.length) return;
    localStorage.setItem('outbox', '[]');
    var ok = 0;
    for (var i = 0; i < q.length; i++) {
      var r = await sb.from('messages').insert(q[i]).select().single();
      if (r.data) { ok++; addMsg(r.data); }
    }
    if (ok) toast('اتبعت اللي كان مستني');
  }
  function cacheMsgs() { try { localStorage.setItem('msgs_' + state.room, JSON.stringify(state.msgs.filter(function (m) { return !m.pending; }).slice(-200))); } catch (e) {} }
  function cachedMsgs() { try { return JSON.parse(localStorage.getItem('msgs_' + state.room) || '[]'); } catch (e) { return []; } }
  function base(kind, extra) { return Object.assign({ room: state.room, sender: state.uid, sender_name: state.me.name, kind: kind, reply_id: state.replyTo ? state.replyTo.id : null }, extra || {}); }

  $('#input').addEventListener('input', function () { this.style.height = 'auto'; this.style.height = Math.min(this.scrollHeight, 110) + 'px'; $('#btn-send').disabled = !this.value.trim(); });
  $('#btn-send').addEventListener('click', async function () {
    var v = $('#input').value.trim(); if (!v) return;
    $('#input').value = ''; $('#input').style.height = 'auto'; $('#btn-send').disabled = true;
    await insert(base('text', { body: v }));
    if (HARSH.some(function (w) { return v.indexOf(w) >= 0; })) toast('الكلام ده ممكن يزعّل — متأكد؟');
    setReply(null);
  });
  var STICKERS = ['💗','😍','🥰','😘','🤍','💞','🌹','🌙','🫶','😂','🥺','😴','🍫','☕','🐣','💌','✨','🫂','😻','🌷','🎶','🧿'];
  $('#btn-sticker').addEventListener('click', function () {
    var s = document.createElement('div'); s.className = 'sheet';
    s.innerHTML = '<div class="sheet__top"><div class="sheet__t">ستيكرات</div><button class="sheet__x">×</button></div><div class="sheet__body" id="stk-body"></div>';
    document.body.appendChild(s);
    s.querySelector('.sheet__x').onclick = function () { s.remove(); };
    var body = s.querySelector('#stk-body');
    var grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:8px';
    STICKERS.forEach(function (em) {
      var b = document.createElement('button');
      b.textContent = em; b.style.cssText = 'font-size:34px;line-height:1;padding:10px 0;border-radius:16px;background:#fffaf5;border:1px solid var(--line)';
      b.onclick = async function () {
        s.remove();
        await insert(base('sticker', { body: em }));
      };
      grid.appendChild(b);
    });
    body.appendChild(grid);
    var own = document.createElement('button');
    own.className = 'add'; own.style.marginTop = '14px'; own.textContent = 'ستيكر من صورة عندك';
    own.onclick = function () { s.remove(); var f = document.getElementById('file-sticker'); if (f) f.click(); };
    body.appendChild(own);

    var oldv = document.createElement('button');
    oldv.className = 'add'; oldv.style.marginTop = '8px'; oldv.textContent = 'ابعت فويس قديم تاني';
    oldv.onclick = async function () {
      var vs = state.msgs.filter(function (m) { return m.kind === 'voice' && m.media_path; });
      if (!vs.length) return toast('لسه مفيش فويس قديم');
      s.remove();
      var pick = vs[Math.floor(Math.random() * vs.length)];
      await insert(base('voice', { media_path: pick.media_path, media_mime: pick.media_mime, media_ms: pick.media_ms || 0, body: pick.body || '' }));
    };
    body.appendChild(oldv);

    var gift = document.createElement('button');
    gift.className = 'add'; gift.style.marginTop = '8px'; gift.textContent = 'هدية أغنية';
    gift.onclick = async function () {
      s.remove();
      var nm = await askText('اسم الأغنية اللي عايز تبعتها هدية', '');
      if (!nm || !nm.trim()) return;
      await insert(base('gift', { body: nm.trim().slice(0, 80) }));
    };
    body.appendChild(gift);

    var gb2 = document.createElement('button');
    gb2.className = 'add'; gb2.style.marginTop = '8px'; gb2.textContent = 'نلعب لعبة';
    gb2.onclick = async function () {
      s.remove();
      var pick = await askText('اكتب ١ لحجر ورقة مقص، أو ٢ لخمن الرقم', '1');
      if (!pick) return;
      var g = pick.trim() === '2' ? { g: 'num', secret: null, guesses: [] } : { g: 'rps', a: null, b: null };
      await insert(base('game', { body: JSON.stringify(g) }));
    };
    body.appendChild(gb2);
    var q1 = document.createElement('button');
    q1.className = 'add'; q1.style.marginTop = '8px'; q1.textContent = 'مين أكتر؟';
    q1.onclick = async function () {
      s.remove();
      var QS2 = ['مين أكتر واحد بيضحك؟', 'مين بيصبر أكتر؟', 'مين بيصحى بدري؟', 'مين بيحب الأكل أكتر؟', 'مين بيزعل أسرع؟', 'مين بيفتكر التفاصيل؟', 'مين بيقول «بحبك» أكتر؟', 'مين بيغلط في العنوان؟'];
      var nm = (state.partner && state.partner.name) || 'التاني';
      var me = (state.me && state.me.name) || 'أنا';
      var q = { t: 'who', title: '💭 مين أكتر', q: QS2[Math.floor(Math.random() * QS2.length)], names: [me, nm], a: null, b: null };
      await insert(base('quiz', { body: JSON.stringify(q) }));
    };
    body.appendChild(q1);

    var q3 = document.createElement('button');
    q3.className = 'add'; q3.style.marginTop = '8px'; q3.textContent = 'صح ولا غلط';
    q3.onclick = async function () {
      s.remove();
      var texts = state.msgs.filter(function (x) { return x.kind === 'text' && x.body; });
      if (!texts.length) return toast('محتاجين رسايل الأول');
      var me = (state.me && state.me.name) || 'أنا';
      var nm = (state.partner && state.partner.name) || 'التاني';
      var longest = texts.reduce(function (a, b) { return (b.body.length > a.body.length ? b : a); }, texts[0]);
      var owner = (longest.sender === state.uid) ? me : (longest.sender_name || nm);
      var claim = 'أطول رسالة بينكوا كتبها ' + owner;
      var answer = 'صح';
      if (Math.random() < 0.5) { var other = (owner === me) ? nm : me; claim = 'أطول رسالة بينكوا كتبها ' + other; answer = 'غلط'; }
      var q = { t: 'tf', title: '✅ صح ولا غلط', q: claim, opts: ['صح', 'غلط'], answer: answer, a: null, b: null };
      await insert(base('quiz', { body: JSON.stringify(q) }));
    };
    body.appendChild(q3);

    var q2 = document.createElement('button');
    q2.className = 'add'; q2.style.marginTop = '8px'; q2.textContent = 'مين قال الجملة؟';
    q2.onclick = async function () {
      s.remove();
      var txt = state.msgs.filter(function (x) { return x.kind === 'text' && x.body && x.body.length > 6 && x.body.length < 90; });
      if (!txt.length) return toast('محتاجين رسايل الأول');
      var pick = txt[Math.floor(Math.random() * txt.length)];
      var nm = (state.partner && state.partner.name) || 'التاني';
      var me = (state.me && state.me.name) || 'أنا';
      var answer = (pick.sender === state.uid) ? me : (pick.sender_name || nm);
      var q = { t: 'who', title: '🤔 مين قال الجملة', q: '«' + pick.body + '»', names: [me, nm], answer: answer, a: null, b: null };
      await insert(base('quiz', { body: JSON.stringify(q) }));
    };
    body.appendChild(q2);

    var b93 = document.createElement('button');
    b93.className = 'add'; b93.style.marginTop = '8px'; b93.textContent = 'تصويت بينكم';
    b93.onclick = async function () {
      s.remove();
      var q = await askText('سؤال التصويت', '');
      if (!q || !q.trim()) return;
      var o = await askText('الاختيارات، بينهم فاصلة (٢ لـ٤)', '');
      if (!o) return;
      var opts = o.split(',').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4);
      if (opts.length < 2) return toast('اكتب اختيارين على الأقل');
      await insert(base('poll', { body: JSON.stringify({ q: q.trim().slice(0, 120), opts: opts, votes: {} }) }));
    };
    body.appendChild(b93);

    var b38 = document.createElement('button');
    b38.className = 'add'; b38.style.marginTop = '8px'; b38.textContent = 'خمن الصورة';
    b38.onclick = async function () {
      s.remove();
      var photos = state.msgs.filter(function (x) { return x.kind === 'photo' && x.media_path; });
      if (!photos.length) return toast('محتاجين صورة الأول');
      var pick = photos[Math.floor(Math.random() * photos.length)];
      var ans = await askText('اكتب الجواب (أو سيبه فاضي)', '');
      await insert(base('guess', { body: JSON.stringify({ p: pick.media_path, a: (ans || '').trim().slice(0, 60) }) }));
    };
    body.appendChild(b38);

    var b40 = document.createElement('button');
    b40.className = 'add'; b40.style.marginTop = '8px'; b40.textContent = '٢٠ سؤال';
    b40.onclick = async function () {
      s.remove();
      await insert(base('q20', { body: JSON.stringify({ left: 20 }) }));
    };
    body.appendChild(b40);

    var b43 = document.createElement('button');
    b43.className = 'add'; b43.style.marginTop = '8px'; b43.textContent = 'كروت مقلوبة';
    b43.onclick = function () { s.remove(); memoryGame(); };
    body.appendChild(b43);

    var b44 = document.createElement('button');
    b44.className = 'add'; b44.style.marginTop = '8px'; b44.textContent = 'ترتيب أغاني';
    b44.onclick = async function () {
      s.remove();
      var nm = await askText('اسم أغنية تضيفها لقايمتكم', '');
      if (!nm || !nm.trim()) return;
      var cur = (state.kv.songs && state.kv.songs.list) || [];
      var ok = await setKv('songs', { list: cur.concat([nm.trim().slice(0, 60)]) });
      if (ok) { toast('اتضافت'); switchTab('us'); }
    };
    body.appendChild(b44);

    var lis = document.createElement('button');
    lis.className = 'add'; lis.style.marginTop = '8px'; lis.textContent = 'نسمع مع بعض';
    lis.onclick = async function () {
      s.remove();
      var u = await askText('حط لينك أغنية (mp3 أو m4a) — هتشتغل عندكوا انتو الاتنين', '');
      if (!u || !/^https?:\/\//.test(u.trim())) return toast('لازم لينك');
      await insert(base('listen', { body: u.trim() }));
    };
    body.appendChild(lis);
    var alarm = document.createElement('button');
    alarm.className = 'add'; alarm.style.marginTop = '8px'; alarm.textContent = 'منبه بصوتنا';
    alarm.onclick = async function () {
      s.remove();
      var t = await askText('المنبه بكام؟ اكتب زي 07:30 (بيشتغل والتطبيق مفتوح)', '');
      if (!t || !/^\d{1,2}:\d{2}$/.test(t.trim())) return toast('اكتب الوقت زي 07:30');
      localStorage.setItem('alarm', t.trim());
      toast('المنبه متظبط على ' + t.trim());
    };
    body.appendChild(alarm);
    var note = document.createElement('p');
    note.className = 'q__s'; note.style.marginTop = '14px';
    note.textContent = 'دوس على الستيكر وهيبعت على طول.';
    body.appendChild(note);
  });
  $('#file-sticker').addEventListener('change', async function () {
    var f = this.files && this.files[0]; this.value = ''; if (!f) return;
    toast('بنعمله ستيكر…');
    try { var p = await upload(f, true, 640, 0.9); await insert(base('sticker', { media_path: p, media_mime: 'image/jpeg' })); }
    catch (e) { console.error(e); toast('الستيكر مطلعش'); }
  });
  $('#btn-photo').addEventListener('click', function () { $('#file-photo').click(); });
  function uploadBlob(blob, ext, type) {
    var path = state.room + '/' + crypto.randomUUID() + '.' + ext;
    return sb.storage.from('media').upload(path, blob, { contentType: type }).then(function (r) {
      if (r.error) throw r.error;
      state.urls[path] = URL.createObjectURL(blob);
      return path;
    });
  }
  var FILTERS = [
    { n: 'زي ما هي', f: 'none' },
    { n: 'دافي', f: 'saturate(1.15) contrast(1.05) sepia(.12)' },
    { n: 'أبيض وأسود', f: 'grayscale(1) contrast(1.05)' },
    { n: 'ناعم', f: 'saturate(1.05) brightness(1.06) contrast(.96)' },
    { n: 'قديم', f: 'sepia(.45) contrast(1.1) brightness(.98)' },
    { n: 'حالم', f: 'saturate(1.2) hue-rotate(-8deg) brightness(1.05)' }
  ];
  $('#file-photo').addEventListener('change', async function () {
    var f = this.files && this.files[0]; this.value = ''; if (!f) return;
    if ((f.type || '').indexOf('video') === 0) {
      if (f.size > 30 * 1024 * 1024) return toast('الفيديو كبير — خليه أقل من ٣٠ ميجا');
      toast('بنبعته…');
      try { var vp = await upload(f, false); await insert(base('video', { media_path: vp, media_mime: f.type || 'video/mp4' })); }
      catch (e) { console.error(e); toast('الفيديو مابعتش'); }
      return;
    }
    var url = URL.createObjectURL(f);
    var m = modal('<div class="modal__card" style="padding:12px"><div style="position:relative;line-height:0"><img id="flt-img" style="width:100%;max-height:46vh;object-fit:contain;border-radius:14px" />' +
      '<canvas id="flt-cv" style="position:absolute;inset:0;width:100%;height:100%;touch-action:none;border-radius:14px"></canvas></div>' +
      '<div id="flt-row" style="display:flex;gap:6px;overflow-x:auto;padding:10px 0"></div>' +
      '<div class="act"><button class="act__b" id="flt-draw">ارسم</button><button class="act__b" id="flt-ok">ابعت</button><button class="act__b" id="flt-x">لأ</button></div></div>');
    var img = m.querySelector('#flt-img'); img.src = url;
    var cvO = m.querySelector('#flt-cv'), gO = cvO.getContext('2d'), drawing = false;
    var sizing = setInterval(function () {
      if (img.clientWidth && cvO.width !== img.clientWidth) { cvO.width = img.clientWidth; cvO.height = img.clientHeight; }
    }, 300);
    setTimeout(function () { clearInterval(sizing); }, 4000);
    var penOn = false;
    m.querySelector('#flt-draw').onclick = function () { penOn = !penOn; this.style.background = penOn ? '#f5e7ea' : ''; cvO.style.pointerEvents = penOn ? 'auto' : 'none'; };
    cvO.style.pointerEvents = 'none';
    function pt(e) { var r = cvO.getBoundingClientRect(); return { x: (e.clientX - r.left) * (cvO.width / r.width), y: (e.clientY - r.top) * (cvO.height / r.height) }; }
    cvO.addEventListener('pointerdown', function (e) { if (!penOn) return; drawing = true; var p = pt(e); gO.beginPath(); gO.moveTo(p.x, p.y); gO.lineWidth = 5; gO.strokeStyle = '#e0607a'; gO.lineCap = 'round'; });
    cvO.addEventListener('pointermove', function (e) { if (!drawing) return; var p = pt(e); gO.lineTo(p.x, p.y); gO.stroke(); });
    cvO.addEventListener('pointerup', function () { drawing = false; });
    cvO.addEventListener('pointerleave', function () { drawing = false; });
    var cur = 0, row = m.querySelector('#flt-row');
    FILTERS.forEach(function (ff, i) {
      var b = document.createElement('button');
      b.className = 'act__b'; b.textContent = ff.n; b.style.whiteSpace = 'nowrap';
      b.onclick = function () { cur = i; img.style.filter = ff.f === 'none' ? '' : ff.f; Array.prototype.forEach.call(row.children, function (c, j) { c.style.background = j === i ? '#f5e7ea' : ''; }); };
      row.appendChild(b);
    });
    m.querySelector('#flt-x').onclick = function () { m.remove(); URL.revokeObjectURL(url); };
    m.querySelector('#flt-ok').onclick = async function () {
      m.remove();
      try {
        var pic = new Image();
        await new Promise(function (res, rej) { pic.onload = res; pic.onerror = rej; pic.src = url; });
        var sMax = Math.min(1, 1400 / Math.max(pic.width, pic.height));
        var cv = document.createElement('canvas');
        cv.width = Math.round(pic.width * sMax); cv.height = Math.round(pic.height * sMax);
        var g = cv.getContext('2d');
        var ff2 = FILTERS[cur].f; if (ff2 !== 'none') g.filter = ff2;
        g.drawImage(pic, 0, 0, cv.width, cv.height);
        g.filter = 'none';
        if (cvO.width) g.drawImage(cvO, 0, 0, cv.width, cv.height);
        var blob = await new Promise(function (res) { cv.toBlob(res, 'image/jpeg', 0.82); });
        URL.revokeObjectURL(url);
        toast('بنبعتها…');
        var p = await uploadBlob(blob, 'jpg', 'image/jpeg');
        await insert(base('photo', { media_path: p, media_mime: 'image/jpeg' }));
      } catch (e) { console.error(e); toast('الصورة مبعتتش'); }
    };
  });
  var rec = null, chunks = [], startedAt = 0, tick = null, recMime = '', trText = '', trRec = null;
  function startTr() {
    trText = '';
    try {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return;
      trRec = new SR(); trRec.lang = 'ar-EG'; trRec.continuous = true; trRec.interimResults = true;
      trRec.onresult = function (e) {
        var t = '';
        for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + ' ';
        trText = t.trim();
      };
      trRec.onerror = function () {};
      trRec.start();
    } catch (e) { trRec = null; }
  }
  function stopTr() { try { if (trRec) trRec.stop(); } catch (e) {} trRec = null; }
  $('#btn-mic').addEventListener('click', async function () {
    if (rec) return;
    try {
      var stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      var types = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];
      recMime = types.filter(function (t) { return window.MediaRecorder && MediaRecorder.isTypeSupported(t); })[0] || '';
      rec = new MediaRecorder(stream, recMime ? { mimeType: recMime, audioBitsPerSecond: 32000 } : undefined);
      chunks = []; startedAt = Date.now();
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = finishRec; rec.start();
      var ov = modal('<div class="rec__card"><div class="rec__dot"></div><p class="rec__t" id="rec-t">0:00</p><p class="rec__s">بتسجل… دوس خلص</p><button class="rec__stop" id="rec-stop">خلصت</button></div>');
      $('#rec-stop').onclick = function () { if (rec && rec.state !== 'inactive') rec.stop(); ov.remove(); };
      startTr();
      tick = setInterval(function () { var el = $('#rec-t'); if (el) el.textContent = dur(Date.now() - startedAt); if (Date.now() - startedAt > 90000) { if (rec && rec.state !== 'inactive') rec.stop(); ov.remove(); } }, 250);
    } catch (e) { toast('مش قادرة أفتح المايك'); }
  });
  async function finishRec() {
    clearInterval(tick); stopTr();
    var ms = Date.now() - startedAt;
    if (rec && rec.stream) rec.stream.getTracks().forEach(function (t) { t.stop(); });
    var blob = new Blob(chunks, { type: recMime || 'audio/webm' }); rec = null;
    if (ms < 700 || !blob.size) return;
    toast('بنبعتها…');
    try {
      var ext = recMime.indexOf('mp4') >= 0 ? 'm4a' : 'webm';
      var path = state.room + '/' + crypto.randomUUID() + '.' + ext;
      var up = await sb.storage.from('media').upload(path, blob, { contentType: recMime || 'audio/webm' });
      if (up.error) throw up.error;
      await insert(base('voice', { media_path: path, media_mime: recMime, media_ms: ms, body: (trText || '').slice(0, 300) }));
    } catch (e) { console.error(e); toast('الصوت مبعتش'); }
  }

  /* ================= MUSIC ================= */
  var bgm = null;
  function initMusic() {
    if (bgm) bgm.pause();
    var old = document.getElementById('bgm'); if (old) old.remove();
    bgm = document.createElement('audio');
    bgm.id = 'bgm'; bgm.loop = true; bgm.preload = 'auto'; bgm.setAttribute('playsinline', '');
    bgm.volume = 0.6;
    document.body.appendChild(bgm);
    var src = state.story && state.story.song;
    if (src) mediaUrl(src).then(function (u) { if (u) { bgm.src = u; bgm.load(); } });
    $('#btn-snd').onclick = function () {
      if (!bgm || !bgm.src) return toast('مفيش موسيقى في حكايتكم');
      if (bgm.paused) { bgm.play().then(function () { $('#btn-snd').style.color = 'var(--gold)'; }).catch(function (e) { console.error('audio', e); toast('دوس تاني عشان يشتغل'); }); }
      else { bgm.pause(); $('#btn-snd').style.color = ''; }
    };
  }
  function tryMusic() {
    if (!bgm || !bgm.src || !bgm.paused) return;
    if (localStorage.getItem('music_off') === '1') return;
    bgm.play().then(function () { $('#btn-snd').style.color = 'var(--gold)'; }).catch(function () {});
  }

  /* ================= STORY ================= */
  function renderStory() {
    var S = state.story || {}, el = $('#story');
    if (!hasStory(S)) {
      el.innerHTML = '<div id="days-card"></div><div id="daily-card"></div>' +
        '<div class="empty-cta"><h3>حكايتكم لسه فاضية</h3><p>خدنا شوية أسئلة صغيرة، وهنعمل منها صفحة تبقى ليكوا انتو الاتنين.</p><button id="cta-build">يلا نحكي حكايتنا</button></div>';
      $('#cta-build').onclick = function () { openBuilder('wizard'); };
      mountExtras();
      return;
    }
    var n = S.names || ['', ''], p = [];
    p.push('<div id="days-card"></div><div id="daily-card"></div>');
    p.push('<section class="hero"><p class="hero__eyebrow">حكايتنا</p>');
    if (n[0] || n[1]) p.push('<h1 class="hero__names">' + esc(n[0]) + HEART + esc(n[1]) + '</h1>');
    if (S.hero && S.hero.line) p.push('<p class="hero__line">' + esc(S.hero.line) + '</p>');
    if (S.hero && S.hero.photo) p.push('<figure class="hero__photo" data-m="' + esc(S.hero.photo) + '"><img alt=""></figure>');
    if (S.date) p.push('<div class="count" id="count"></div>');
    p.push('</section>');
    if (S.mid && (S.mid.line || S.mid.photo)) {
      p.push('<section class="sec">');
      if (S.mid.line) p.push('<p class="mid__line">' + esc(S.mid.line) + '</p>');
      if (S.mid.photo) p.push('<figure class="mid__photo" data-m="' + esc(S.mid.photo) + '"><img alt="" loading="lazy"></figure>');
      p.push('</section>');
    }
    if (S.boxes && S.boxes.length) {
      p.push('<section class="sec"><h2 class="sec__t">افتح كل صندوق</h2><p class="sec__s">كل صندوق فيه حاجة من قلبك</p><div class="boxes" id="boxes"></div><div class="progress" id="box-progress"></div></section>');
    }
    if (S.album && S.album.length) {
      p.push('<section class="sec"><h2 class="sec__t">صورنا</h2><p class="sec__s">دوس على الصورة… كل واحدة ليها حكايتها</p><div class="album"><div class="album__stage" data-m="' + esc(S.album[0].p) + '"><img alt="" id="alb-img"></div><p class="album__cap" id="alb-cap"></p><div class="thumbs" id="alb-thumbs"></div></div></section>');
    }
    if (S.clips && S.clips.length) {
      p.push('<section class="sec"><h2 class="sec__t">لحظاتنا</h2><p class="sec__s">دوس على أي واحد يشغل</p><div class="clips" id="clips"></div></section>');
    }
    if (S.today && S.today.msgs && S.today.msgs.length) {
      p.push('<section class="sec"><h2 class="sec__t">' + esc(S.today.title || 'النهارده') + '</h2><div class="today"><p class="today__date">' + esc(S.today.label || '') + '</p><p class="today__greet">' + esc(S.today.greet || '') + '</p><div class="today__msg" id="t-msg"></div><button class="today__btn" id="t-btn">افتح اللي بعده</button><div class="today__count" id="t-count"></div></div></section>');
    }
    if (S.first && (S.first.line || S.first.photo)) {
      p.push('<section class="sec"><h2 class="sec__t">' + esc(S.first.title || 'أول مرة اتقابلنا') + '</h2>');
      if (S.first.photo) p.push('<figure class="firstmeet__frame" data-m="' + esc(S.first.photo) + '"><img alt="" loading="lazy"></figure>');
      if (S.first.line) p.push('<p class="firstmeet__line">' + esc(S.first.line) + '</p>');
      p.push('</section>');
    }
    if (S.final && ((S.final.msgs && S.final.msgs.length) || S.final.sign || S.final.photo)) {
      p.push('<section class="sec"><div class="final">');
      if (S.final.video) p.push('<div class="final__clip"><video playsinline controls preload="none" data-v="' + esc(S.final.video) + '"></video></div>');
      if (S.final.photo) p.push('<figure class="final__photo" data-m="' + esc(S.final.photo) + '"><img alt=""></figure>');
      if (S.final.msgs) p.push('<div class="final__msg">' + S.final.msgs.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>');
      if (S.final.sign) p.push('<p class="final__sign">' + HEART + esc(S.final.sign) + '</p>');
      p.push('</div></section>');
    }
    if (S.dateLabel) p.push('<p class="foot">' + esc(S.dateLabel) + (S.date ? ' · ' + esc(new Date(S.date).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })) : '') + '</p>');
    p.push('<div style="text-align:center;padding:6px 20px 26px"><button class="add" id="edit-story">تعديل حكايتنا</button> <button class="add" id="show-code">كودنا</button> <button class="add" id="push-on">فعّل الإشعارات</button>' + (state.adminToken ? ' <button class="add" id="open-admin">لوحة الأكواد</button>' : '') + '</div>');
    el.innerHTML = p.join('');
    mountExtras(el);

    $$('[data-m]', el).forEach(function (node) { mediaUrl(node.dataset.m).then(function (u) { var im = node.querySelector('img'); if (im && u) im.src = u; }); });
    $$('.hero__photo img, .mid__photo img, .firstmeet__frame img, .final__photo img', el).forEach(function (im) { im.addEventListener('click', function () { if (im.src) lightbox(im.src); }); });
    var ed = $('#edit-story'); if (ed) ed.onclick = function () { openBuilder('edit'); };
    var oa = $('#open-admin'); if (oa) oa.onclick = openAdmin;
    var po = $('#push-on'); if (po) po.onclick = enablePush;
    var sc = $('#show-code');
    if (sc) sc.onclick = async function () {
      var r = await sb.rpc('my_code');
      var code = r.data || '';
      var m = modal('<div class="modal__card"><p style="font-size:14px;font-family:var(--text)">الكود ده بتاع مكانكوا. ابعته للي معاك يدخل بيه.</p><div class="code">' + esc(code) + '</div><button class="modal__close">انسخ</button></div>');
      m.querySelector('.modal__close').onclick = function () { navigator.clipboard.writeText(code).then(function () { toast('اتنسخ'); }); m.remove(); };
    };
    var v = $('[data-v]', el); if (v) mediaUrl(v.dataset.v).then(function (u) { if (u) v.src = u; });

    var c = $('#count');
    if (c && S.date) {
      var t = new Date(S.date + 'T00:00:00').getTime() - Date.now();
      if (t <= 0) c.innerHTML = 'اليوم اللي كنا مستنيينه وصل';
      else {
        var d = Math.ceil(t / 86400000);
        c.innerHTML = (d > 2 ? 'فاضل <b>{n}</b> يوم' : 'فاضل <b>{n}</b> ساعة').replace('{n}', nf.format(d > 2 ? d : Math.ceil(t / 3600000))) + (S.dateLabel ? ' على ' + esc(S.dateLabel) : '');
      }
    }
    if (S.boxes && S.boxes.length) {
      var bx = $('#boxes'), opened = JSON.parse(localStorage.getItem('opened_' + state.room) || '{}');
      state.opened = opened;
      S.boxes.forEach(function (msg, i) {
        var b = document.createElement('button');
        b.className = 'box' + (opened[i] ? ' open' : '');
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5h17v11h-17z"/><path d="M2.5 8.5 5 4.5h14l2.5 4"/><path d="M12 8.5v11"/></svg><span class="box__n">' + nf.format(i + 1) + '</span>';
        b.onclick = function () { state.opened[i] = 1; localStorage.setItem('opened_' + state.room, JSON.stringify(state.opened)); b.classList.add('open'); modal('<div class="modal__card"><p>' + esc(msg) + '</p><button class="modal__close">قفل</button></div>'); prog(); };
        bx.appendChild(b);
      });
      prog();
      function prog() { var k = Object.keys(state.opened).filter(function (x) { return state.opened[x]; }).length; var pe = $('#box-progress'); if (pe) pe.textContent = 'فتحت ' + nf.format(k) + ' من ' + nf.format(S.boxes.length); }
    }
    if (S.album && S.album.length) {
      var thumbs = $('#alb-thumbs'), albImg = $('#alb-img'), cap = $('#alb-cap');
      function show(i) {
        albImg.style.opacity = 0;
        mediaUrl(S.album[i].p).then(function (u) { if (u) albImg.src = u; albImg.style.opacity = 1; });
        cap.textContent = S.album[i].c || '';
        $$('img', thumbs).forEach(function (t, k) { t.classList.toggle('on', k === i); });
      }
      S.album.forEach(function (a, i) {
        var im = document.createElement('img'); im.alt = ''; im.loading = 'lazy';
        mediaUrl(a.p).then(function (u) { if (u) im.src = u; });
        im.onclick = function () { show(i); };
        thumbs.appendChild(im);
      });
      show(0);
      $('.album__stage', el).onclick = function () { if (albImg.src) lightbox(albImg.src); };
    }
    if (S.clips && S.clips.length) {
      var cl = $('#clips');
      S.clips.forEach(function (c2) {
        var d = document.createElement('div'); d.className = 'clip';
        d.innerHTML = '<video playsinline preload="none" loop></video><div class="clip__play"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg></div>';
        var vv = d.querySelector('video');
        if (c2.p) mediaUrl(c2.p).then(function (u) { if (u) vv.poster = u; });
        d.onclick = async function () {
          if (!vv.src) { var u = await mediaUrl(c2.v); if (u) vv.src = u; }
          if (vv.paused) { $$('video', cl).forEach(function (o) { if (o !== vv) o.pause(); }); vv.controls = true; vv.play(); d.querySelector('.clip__play').style.display = 'none'; }
          else { vv.pause(); d.querySelector('.clip__play').style.display = ''; }
        };
        cl.appendChild(d);
      });
    }
    if (S.today && S.today.msgs && S.today.msgs.length) {
      var ti = 0, tmsg = $('#t-msg'), tbtn = $('#t-btn'), tcount = $('#t-count');
      function paintToday() {
        tmsg.textContent = ti === 0 ? (S.today.greet || '') : S.today.msgs[ti - 1];
        tbtn.disabled = ti >= S.today.msgs.length;
        tbtn.textContent = tbtn.disabled ? 'خلصوا… بس مش خلص حبي' : 'افتح اللي بعده';
        if (tcount) tcount.textContent = 'فيه ' + nf.format(S.today.msgs.length) + ' رسايل · فتحت ' + nf.format(ti);
      }
      tbtn.onclick = function () { if (ti < S.today.msgs.length) { ti++; paintToday(); } };
      paintToday();
    }
  }

  /* ================= BUILDER (wizard + edit) ================= */
  var SECTIONS = [
    { k: 'names', t: 'انت وهو', s: 'اسمكوا إيه؟ اللي هيتكتب في أول الصفحة.' },
    { k: 'photo', t: 'صورة ليكوا', s: 'صورة واحدة حلوة ليكوا انتو الاتنين. من غيرها الصفحة هتبقى ناقصة.' },
    { k: 'met', t: 'إزاي اتقابلتوا؟', s: 'احكيها بكلامك. جملة أو اتنين كفاية.' },
    { k: 'date', t: 'فيه تاريخ مستنيينه؟', s: 'زي قراية فاتحة أو فرح. لو مفيش، سيبها فاضية.' },
    { k: 'line', t: 'كلمة من قلبك', s: 'الجملة اللي هتكون أول حاجة تشوفها.' },
    { k: 'msgs', t: 'رسايل نفسك تقولها', s: 'اكتب رسايل صغيرة، وهتظهر واحدة واحدة.' },
    { k: 'sign', t: 'كلمة الختام', s: 'آخر حاجة في الصفحة. زي «بحبك يا …».' }
  ];
  var EXTRA = [
    { k: 'album', t: 'صور وحكاياتها', s: 'ضيف صور، واكتب تحت كل واحدة جملة.' },
    { k: 'clips', t: 'فيديوهات', s: 'لحظات مصورة.' },
    { k: 'boxes', t: 'صناديق', s: 'رسايل جوه صناديق، يفتحوها واحدة واحدة.' },
    { k: 'mid', t: 'جملة وصورة في النص', s: 'كلام في نص الصفحة مع صورة.' },
    { k: 'song', t: 'موسيقى', s: 'أغنية تشتغل في صفحة حكايتكم.' }
  ];
  var draft = null;

  function openBuilder(mode) {
    draft = JSON.parse(JSON.stringify(state.story || {}));
    draft.names = draft.names || [state.me.name || '', state.partner ? state.partner.name : ''];
    draft.album = draft.album || []; draft.clips = draft.clips || []; draft.boxes = draft.boxes || [];
    draft.today = draft.today || { msgs: [] }; draft.today.msgs = draft.today.msgs || [];
    draft.hero = draft.hero || {}; draft.mid = draft.mid || {}; draft.first = draft.first || {}; draft.final = draft.final || {};
    draft.final.msgs = draft.final.msgs || [];

    var list = mode === 'wizard' ? SECTIONS : SECTIONS.concat(EXTRA);
    var idx = 0;
    var sheet = document.createElement('div'); sheet.className = 'sheet';
    sheet.innerHTML = '<div class="sheet__top"><div class="sheet__t">' + (mode === 'wizard' ? 'حكايتنا' : 'تعديل حكايتنا') + '</div><button class="sheet__x">×</button></div>' +
      '<div class="sheet__body" id="b-body"></div>' +
      '<div class="bar" id="b-bar"></div>';
    document.body.appendChild(sheet);
    sheet.querySelector('.sheet__x').onclick = function () { if (confirm('تخرج من غير ما تحفظ؟')) sheet.remove(); };
    var body = sheet.querySelector('#b-body'), bar = sheet.querySelector('#b-bar');

    function draw() {
      var sec = list[idx];
      body.innerHTML = '<div class="prog">' + (mode === 'wizard' ? 'سؤال ' + nf.format(idx + 1) + ' من ' + nf.format(list.length) : '') + '</div>' + '<div class="q" id="q"></div>';
      var q = body.querySelector('#q');
      q.innerHTML = '<p class="q__t">' + esc(sec.t) + '</p><p class="q__s">' + esc(sec.s) + '</p>';
      q.appendChild(fieldFor(sec.k));
      bar.innerHTML = '';
      if (idx > 0 || mode === 'edit') { var b = document.createElement('button'); b.className = 'ghost'; b.textContent = 'السابق'; b.onclick = function () { idx--; draw(); body.scrollTop = 0; }; bar.appendChild(b); }
      var nb = document.createElement('button'); nb.className = 'primary';
      nb.textContent = idx === list.length - 1 ? 'خلصنا' : 'التالي';
      nb.onclick = function () { if (idx < list.length - 1) { idx++; draw(); body.scrollTop = 0; } else save(); };
      bar.appendChild(nb);
      body.scrollTop = 0;
    }

    function filePick(cb) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.hidden = true;
      document.body.appendChild(inp);
      inp.onchange = async function () { var f = inp.files[0]; if (f) { toast('بنرفع…'); try { cb(await upload(f, f.type.indexOf('image') === 0 || /\.(jpe?g|png|heic|webp)$/i.test(f.name))); } catch (e) { toast('مرفعتش'); } } inp.remove(); };
      inp.click();
    }
    function photoBox(get, set) {
      var d = document.createElement('div'); d.className = 'shot shot--wide';
      function paint() { d.innerHTML = ''; if (get()) { var im = document.createElement('img'); mediaUrl(get()).then(function (u) { if (u) im.src = u; }); d.appendChild(im); } else d.textContent = 'دوس تختار صورة'; }
      d.onclick = function () { filePick(function (path) { set(path); paint(); }); };
      paint(); return d;
    }
    function input(get, set, ph, ta) {
      var e = document.createElement(ta ? 'textarea' : 'input');
      if (!ta) e.type = 'text';
      e.value = get() || ''; e.placeholder = ph || '';
      e.oninput = function () { set(e.value); };
      return e;
    }
    function fieldFor(k) {
      var w = document.createElement('div');
      if (k === 'names') {
        var a = input(function () { return draft.names[0]; }, function (v) { draft.names[0] = v; }, 'اسمك');
        var b = input(function () { return draft.names[1]; }, function (v) { draft.names[1] = v; }, 'اسمه / اسمها');
        w.appendChild(a); var sp = document.createElement('div'); sp.style.height = '10px'; w.appendChild(sp); w.appendChild(b);
      } else if (k === 'photo') {
        w.appendChild(photoBox(function () { return draft.hero.photo; }, function (v) { draft.hero.photo = v; }));
      } else if (k === 'met') {
        w.appendChild(input(function () { return draft.first.line; }, function (v) { draft.first.line = v; }, 'مثلاً: كنا في نفس الكلية، وأول مرة كلمتها كانت على السلم…', true));
        w.appendChild(document.createElement('div')).style.height = '10px';
        var t = input(function () { return draft.first.title; }, function (v) { draft.first.title = v; }, 'عنوان القسم (اختياري) — أول مرة اتقابلنا');
        w.appendChild(t);
      } else if (k === 'date') {
        var di = document.createElement('input'); di.type = 'date'; di.value = draft.date || '';
        di.onchange = function () { draft.date = di.value; };
        w.appendChild(di);
        w.appendChild(document.createElement('div')).style.height = '10px';
        w.appendChild(input(function () { return draft.dateLabel; }, function (v) { draft.dateLabel = v; }, 'التاريخ ده إيه؟ مثلاً قراية الفاتحة'));
      } else if (k === 'line') {
        w.appendChild(input(function () { return draft.hero.line; }, function (v) { draft.hero.line = v; }, 'كلمة من قلبك…', true));
      } else if (k === 'msgs') {
        var box = document.createElement('div');
        function paintMsgs() {
          box.innerHTML = '';
          draft.today.msgs.forEach(function (m, i) {
            var row = document.createElement('div'); row.className = 'q__row';
            var inp = document.createElement('input'); inp.type = 'text'; inp.value = m; inp.placeholder = 'رسالة ' + nf.format(i + 1);
            inp.oninput = function () { draft.today.msgs[i] = inp.value; };
            var del = document.createElement('button'); del.className = 'q__del'; del.textContent = '×'; del.onclick = function () { draft.today.msgs.splice(i, 1); paintMsgs(); };
            row.appendChild(inp); row.appendChild(del); box.appendChild(row);
          });
          var add = document.createElement('button'); add.className = 'add'; add.textContent = '+ ضيف رسالة';
          add.onclick = function () { if (draft.today.msgs.length < 20) { draft.today.msgs.push(''); paintMsgs(); } };
          box.appendChild(add);
        }
        paintMsgs(); w.appendChild(box);
        var gl = input(function () { return draft.today.greet; }, function (v) { draft.today.greet = v; }, 'جملة تبدأ بيها (اختياري)');
        gl.style.marginTop = '10px'; w.appendChild(gl);
      } else if (k === 'sign') {
        w.appendChild(input(function () { return draft.final.sign; }, function (v) { draft.final.sign = v; }, 'بحبك يا …'));
        w.appendChild(document.createElement('div')).style.height = '10px';
        w.appendChild(input(function () { return (draft.final.msgs || [])[0]; }, function (v) { draft.final.msgs[0] = v; }, 'جملة أخيرة (اختياري)', true));
      } else if (k === 'album') {
        var ab = document.createElement('div');
        function paintAlb() {
          ab.innerHTML = '';
          draft.album.forEach(function (it, i) {
            var row = document.createElement('div'); row.className = 'q__row'; row.style.alignItems = 'flex-start';
            var th = document.createElement('div'); th.className = 'shot'; th.style.width = '72px'; th.style.height = '72px'; th.style.flex = 'none'; th.style.aspectRatio = 'auto';
            mediaUrl(it.p).then(function (u) { if (u) th.innerHTML = '<img src="' + esc(u) + '" alt="">'; });
            var mid = document.createElement('div'); mid.style.flex = '1';
            var cap = document.createElement('input'); cap.type = 'text'; cap.value = it.c || ''; cap.placeholder = 'اكتب تحتها جملة';
            cap.oninput = function () { draft.album[i].c = cap.value; };
            mid.appendChild(cap);
            var del = document.createElement('button'); del.className = 'q__del'; del.textContent = '×'; del.onclick = function () { draft.album.splice(i, 1); paintAlb(); };
            row.appendChild(th); row.appendChild(mid); row.appendChild(del); ab.appendChild(row);
          });
          var add = document.createElement('button'); add.className = 'add'; add.textContent = '+ ضيف صورة';
          add.onclick = function () { filePick(function (path) { draft.album.push({ p: path, c: '' }); paintAlb(); }); };
          ab.appendChild(add);
        }
        paintAlb(); w.appendChild(ab);
      } else if (k === 'clips') {
        var cb2 = document.createElement('div');
        function paintClips() {
          cb2.innerHTML = '';
          draft.clips.forEach(function (it, i) {
            var row = document.createElement('div'); row.className = 'q__row';
            var nm = document.createElement('div'); nm.style.flex = '1'; nm.textContent = 'فيديو ' + nf.format(i + 1); nm.style.fontSize = '13px';
            var del = document.createElement('button'); del.className = 'q__del'; del.textContent = '×'; del.onclick = function () { draft.clips.splice(i, 1); paintClips(); };
            row.appendChild(nm); row.appendChild(del); cb2.appendChild(row);
          });
          var add = document.createElement('button'); add.className = 'add'; add.textContent = '+ ضيف فيديو';
          add.onclick = function () { filePick(function (path) { draft.clips.push({ v: path }); paintClips(); }); };
          cb2.appendChild(add);
        }
        paintClips(); w.appendChild(cb2);
      } else if (k === 'boxes') {
        var bx2 = document.createElement('div');
        function paintBoxes() {
          bx2.innerHTML = '';
          for (var i = 0; i < 6; i++) {
            var ta = document.createElement('textarea'); ta.placeholder = 'صندوق ' + nf.format(i + 1); ta.value = draft.boxes[i] || '';
            ta.style.marginBottom = '8px';
            (function (i) { ta.oninput = function () { draft.boxes[i] = ta.value; }; })(i);
            bx2.appendChild(ta);
          }
        }
        paintBoxes(); w.appendChild(bx2);
      } else if (k === 'mid') {
        w.appendChild(input(function () { return draft.mid.line; }, function (v) { draft.mid.line = v; }, 'كلام في نص الصفحة…', true));
        w.appendChild(document.createElement('div')).style.height = '10px';
        w.appendChild(photoBox(function () { return draft.mid.photo; }, function (v) { draft.mid.photo = v; }));
      } else if (k === 'song') {
        var sd = document.createElement('div');
        function paintSong() {
          sd.innerHTML = draft.song ? '<div class="arow__m">فيه موسيقى متسجلة</div>' : '<div class="arow__m">مفيش موسيقى</div>';
          var add = document.createElement('button'); add.className = 'add'; add.textContent = draft.song ? 'غيّر الملف' : '+ ضيف أغنية';
          add.onclick = function () { filePick(function (path) { draft.song = path; paintSong(); }); };
          sd.appendChild(add);
        }
        paintSong(); w.appendChild(sd);
      }
      return w;
    }

    async function save() {
      draft.boxes = (draft.boxes || []).map(function (x) { return (x || '').trim(); }).filter(Boolean);
      draft.today.msgs = (draft.today.msgs || []).map(function (x) { return (x || '').trim(); }).filter(Boolean);
      draft.final.msgs = (draft.final.msgs || []).map(function (x) { return (x || '').trim(); }).filter(Boolean);
      var r = await sb.from('story').upsert({ room: state.room, data: draft }, { onConflict: 'room' });
      if (r.error) { console.error(r.error); return toast('متحفظتش، جرّب تاني'); }
      state.story = draft;
      sheet.remove();
      renderStory();
      initMusic();
      toast('اتحفظت ♥');
    }
    draw();
  }


  /* ================= V2: chat, daily, memories, offline ================= */
  var QS = [
    'أول حاجة عجبتك فيّا كانت إيه؟',
    'إمتى حسيت إن ده حب مش إعجاب؟',
    'أحلى يوم قضيناه مع بعض كان إمتى وليه؟',
    'لو تسافر بيا بكرة، تختار فين؟',
    'إيه الحاجة اللي بتخاف تقولها وبتفكر فيها كتير؟',
    'إيه أكتر حاجة بعملها بتضحكك؟',
    'إيه أول حاجة هتعملها في بيتنا؟',
    'إيه اللي نفسك نتعلّمه مع بعض؟',
    'إمتى آخر مرة حسّيت إنك محتاج حضن؟',
    'إيه أحلى كلمة قلتهالي؟',
    'لو ترجع بالزمن، تغيّر إيه في أول يوم اتقابلنا؟',
    'إيه الحاجة اللي بتعملها عشاني ومش بقولك شكراً عليها؟',
    'إيه أكتر حاجة بتخليك تحس إنك في أمان؟',
    'إيه الحلم اللي نفسك نحققه سوا؟',
    'إيه الطبق اللي نفسك أعملهولك؟',
    'إيه أغنية بتفكرك بيا؟',
    'إيه أصعب حاجة عدّيناها مع بعض؟',
    'إيه حاجة صغيرة بعملها وبتفرحك؟',
    'لو تهديني حاجة النهارده، هتكون إيه؟',
    'إيه اللي نفسك نقوله لبعض بعد عشر سنين؟'
  ];
  var QS_ANCHOR = Date.UTC(2026, 0, 1);

  function longPress(el, fn) {
    var timer = null, fired = false;
    el.addEventListener('touchstart', function () {
      fired = false;
      timer = setTimeout(function () { timer = null; fired = true; fn(); }, 480);
    }, { passive: true });
    el.addEventListener('touchend', function () { if (timer) { clearTimeout(timer); timer = null; } });
    el.addEventListener('touchmove', function () { if (timer) { clearTimeout(timer); timer = null; } }, { passive: true });
    el.addEventListener('dblclick', function (e) { e.preventDefault(); fn(); });
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); fn(); });
  }

  function msgActions(m) {
    var text = m.body || (m.kind === 'photo' ? 'صورة' : 'رسالة صوتية');
    var mo = modal('<div class="modal__card"><p style="font-size:13.5px;font-family:var(--text);color:var(--ink2)">' + esc(String(text).slice(0, 90)) + '</p>' +
      '<div class="act"><button class="act__b" data-a="reply">رد</button><button class="act__b" data-a="love">' + (m.reaction ? 'شيل القلب' : '♥') + '</button></div>' +
      '<button class="modal__close">قفل</button></div>');
    var mine = m.sender === state.uid;
    var acts = mo.querySelector('.act');
    if (mine && m.kind === 'text') {
      var eb = document.createElement('button'); eb.className = 'act__b'; eb.textContent = 'تعديل';
      eb.onclick = async function () {
        mo.remove();
        var v = await askText('عدّل الرسالة', m.body || '');
        if (v === null) return;
        v = v.trim(); if (!v) return;
        var r = await sb.from('messages').update({ body: v, edited_at: new Date().toISOString() }).eq('id', m.id);
        if (r.error) return toast('مش عارفة أعدّلها');
        m.body = v; m.edited_at = new Date().toISOString();
        var el = document.querySelector('.b[data-id="' + m.id + '"]'); if (el) el.replaceWith(bubble(m));
        toast('اتعدلت');
      };
      acts.appendChild(eb);
      var db = document.createElement('button'); db.className = 'act__b'; db.textContent = 'امسح';
      db.onclick = async function () {
        mo.remove();
        if (!(await askYes('تمسح الرسالة دي عندك وعندها؟', 'امسح'))) return;
        var r = await sb.from('messages').delete().eq('id', m.id);
        if (r.error) return toast('مش عارفة أمسحها');
        state.msgs = state.msgs.filter(function (x) { return x.id !== m.id; });
        var el = document.querySelector('.b[data-id="' + m.id + '"]'); if (el) el.remove();
        toast('اتمسحت');
      };
      acts.appendChild(db);
      var vb = document.createElement('button'); vb.className = 'act__b'; vb.textContent = m.expires_at ? 'تشيل الاختفاء' : 'تختفي بعد ٢٤ ساعة';
      vb.onclick = async function () {
        mo.remove();
        var when = m.expires_at ? null : new Date(Date.now() + 86400000).toISOString();
        var r = await sb.from('messages').update({ expires_at: when }).eq('id', m.id);
        if (r.error) return toast('مش عارفة أظبطها');
        m.expires_at = when;
        var el = document.querySelector('.b[data-id="' + m.id + '"]'); if (el) el.replaceWith(bubble(m));
        toast(when ? 'هتختفي بعد ٢٤ ساعة' : 'شلت الاختفاء');
      };
      acts.appendChild(vb);
    }
    if (mine && (m.kind === 'photo' || m.kind === 'video')) {
      var ab = document.createElement('button'); ab.className = 'act__b'; ab.textContent = m.album ? 'ألبوم: ' + m.album : 'حطها في ألبوم';
      ab.onclick = async function () {
        mo.remove();
        var nm = await askText('اسم الألبوم (مثلاً: رحلتنا، أول مرة)', m.album || '');
        if (nm === null) return;
        nm = nm.trim().slice(0, 24);
        var r = await sb.from('messages').update({ album: nm || null }).eq('id', m.id);
        if (r.error) return toast('مش عارفة أحطها');
        m.album = nm || null; toast(nm ? 'بقت في ألبوم ' + nm : 'شلتها من الألبوم');
      };
      acts.appendChild(ab);
    }
    var trb = document.createElement('a');
    trb.className = 'act__b'; trb.textContent = 'ترجمها';
    trb.href = 'https://translate.google.com/?sl=auto&tl=ar&text=' + encodeURIComponent((m.body || '').slice(0, 400));
    trb.target = '_blank'; trb.rel = 'noopener';
    acts.appendChild(trb);
    mo.querySelector('[data-a="reply"]').onclick = function () { setReply(m); mo.remove(); };
    mo.querySelector('[data-a="love"]').onclick = async function () {
      var em = m.reaction ? '' : '❤️';
      var r = await sb.rpc('react_msg', { p_id: m.id, p_emoji: em });
      if (r.error) return toast('مش عارفة');
      m.reaction = em || null;
      var el = document.querySelector('.b[data-id="' + m.id + '"]');
      if (el) el.replaceWith(bubble(m));
      mo.remove();
    };
  }

  function replyBar() {
    var b = document.getElementById('reply-bar');
    if (!b) {
      b = document.createElement('div'); b.id = 'reply-bar'; b.className = 'rbar';
      var c = document.querySelector('.composer');
      if (c && c.parentNode) c.parentNode.insertBefore(b, c);
    }
    return b;
  }
  function setReply(m) {
    state.replyTo = m;
    var b = replyBar();
    if (!b) return;
    if (!m) { b.style.display = 'none'; b.innerHTML = ''; return; }
    b.style.display = 'flex';
    b.innerHTML = '<div class="rbar__t"><b>رد على ' + esc(m.sender === state.uid ? 'نفسك' : (m.sender_name || 'الطرف التاني')) + '</b><span>' +
      esc(String(m.body || (m.kind === 'photo' ? 'صورة' : 'رسالة صوتية')).slice(0, 60)) + '</span></div><button class="rbar__x" aria-label="إلغاء">×</button>';
    b.querySelector('.rbar__x').onclick = function () { setReply(null); };
    var inp = document.getElementById('input'); if (inp) inp.focus();
  }

  var lastTypingPing = 0, lastReadPing = 0;
  async function pingTyping() {
    if (Date.now() - lastTypingPing < 2500) return;
    lastTypingPing = Date.now();
    try { await sb.rpc('touch_typing'); } catch (e) {}
  }
  async function pingRead() {
    if (!state.room || Date.now() - lastReadPing < 4000) return;
    lastReadPing = Date.now();
    try { await sb.rpc('mark_read'); } catch (e) {}
  }
  function paintReads() {
    var pr = state.partnerReadAt ? new Date(state.partnerReadAt).getTime() : 0;
    $$('.b--out').forEach(function (el) {
      var id = el.dataset.id, m = null;
      for (var i = 0; i < state.msgs.length; i++) { if (state.msgs[i].id === id) { m = state.msgs[i]; break; } }
      var tk = el.querySelector('.tick'); if (!tk || !m) return;
      var read = pr >= new Date(m.created_at).getTime();
      tk.classList.toggle('tick--on', read);
      tk.classList.toggle('tick--one', !read);
    });
  }
  async function pollChat() {
    if (!state.room || document.hidden) return;
    try {
      var r = await sb.from('members').select('uid,typing_at,last_read_at');
      var p = (r.data || []).filter(function (x) { return x.uid !== state.uid; })[0];
      var typing = !!(p && p.typing_at && (Date.now() - new Date(p.typing_at).getTime() < 6000));
      if (typing !== state.partnerTyping) { state.partnerTyping = typing; paintTop(); }
      state.partnerReadAt = p ? p.last_read_at : null;
      paintReads();
    } catch (e) {}
  }
  var inputEl = document.getElementById('input');
  if (inputEl) inputEl.addEventListener('input', function () { if (this.value.trim()) pingTyping(); });

  async function saveStory() {
    var r = await sb.from('story').upsert({ room: state.room, data: state.story }, { onConflict: 'room' });
    if (r.error) toast('مش عارفة أحفظ');
    return !r.error;
  }

  function mountExtras() {
    var d = document.getElementById('days-card'); if (d) renderDays(d);
    var q = document.getElementById('daily-card'); if (q) renderDaily(q);
  }

  function renderDays(box) {
    var S = state.story || {};
    if (!S.since) {
      box.innerHTML = '<div class="card"><p class="card__t">بقالنا كام يوم مع بعض؟</p>' +
        '<p class="card__s">اختار اليوم اللي بدأتوا منه، وهيفضل يعدّ لوحده.</p>' +
        '<input type="date" id="since-in" /><button class="add" id="since-save" style="margin-top:10px">احفظ</button></div>';
      var sv = document.getElementById('since-save');
      if (sv) sv.onclick = async function () {
        var v = document.getElementById('since-in').value;
        if (!v) return toast('اختار التاريخ');
        state.story = state.story || {}; state.story.since = v;
        if (await saveStory()) { renderStory(); toast('اتحفظ ♥'); }
      };
      return;
    }
    var d0 = new Date(S.since + 'T00:00:00');
    var days = Math.floor((Date.now() - d0.getTime()) / 86400000) + 1;
    if (days < 1) days = 0;
    box.innerHTML = '<div class="days"><div class="days__n">' + nf.format(days) + '</div><div class="days__l">يوم مع بعض</div></div>';
  }

  async function renderDaily(box) {
    var r = await sb.rpc('daily_get');
    if (r.error || !r.data || !r.data.day) { box.innerHTML = ''; return; }
    var d = r.data;
    var dayMs = new Date(d.day + 'T00:00:00').getTime();
    var idx = Math.abs(Math.floor((dayMs - QS_ANCHOR) / 86400000)) % QS.length;
    var q = QS[idx];
    var h = '<div class="card"><p class="card__t">سؤال النهارده</p><p class="card__q">' + esc(q) + '</p>';
    if (!d.mine) {
      h += '<textarea id="dq-in" placeholder="اكتب إجابتك…"></textarea><button class="add" id="dq-save" style="margin-top:10px">ابعتها</button>' +
        '<p class="card__s">مش هتشوف إجابته غير لما تجاوب انت.</p>';
    } else {
      h += '<p class="card__mine"><b>انت:</b> ' + esc(d.mine) + '</p>';
      h += d.theirs
        ? '<p class="card__mine"><b>' + esc((state.partner && state.partner.name) || 'هو') + ':</b> ' + esc(d.theirs) + '</p>'
        : '<p class="card__s">مستني ردّه…</p>';
    }
    h += '</div>';
    box.innerHTML = h;
    var sv = document.getElementById('dq-save');
    if (sv) sv.onclick = async function () {
      var v = document.getElementById('dq-in').value.trim();
      if (!v) return;
      var rr = await sb.rpc('daily_answer', { p_text: v });
      if (rr.error) return toast('مش عارفة أحفظها');
      renderDaily(box); toast('وصلت ♥');
    };
  }

  /* ---------- memories ---------- */
  function mediaList() {
    var S = state.story || {}, out = [];
    function add(p, at, k, cap, alb) { if (p) out.push({ p: p, at: at || null, k: k || 'photo', cap: cap || '', alb: alb || '' }); }
    (state.msgs || []).forEach(function (m) {
      if (!m.media_path) return;
      add(m.media_path, m.created_at, m.kind === 'voice' ? 'voice' : (m.kind === 'video' ? 'video' : 'photo'), m.body || '', m.album || '');
    });
    if (S.hero && S.hero.photo) add(S.hero.photo, null, 'photo', S.hero.line || '');
    if (S.mid && S.mid.photo) add(S.mid.photo, null, 'photo', S.mid.line || '');
    if (S.first && S.first.photo) add(S.first.photo, null, 'photo', S.first.line || '');
    if (S.final && S.final.photo) add(S.final.photo, null, 'photo', '');
    if (S.final && S.final.video) add(S.final.video, null, 'video', '');
    (S.album || []).forEach(function (a) { add(a.p, null, 'photo', a.c || ''); });
    (S.clips || []).forEach(function (c) { add(c.v, null, 'video', ''); });
    var seen = {};
    return out.filter(function (x) { if (seen[x.p]) return false; seen[x.p] = 1; return true; });
  }
  function monthLabel(k) {
    var parts = k.split('-'), y = parts[0], m = parseInt(parts[1], 10) - 1;
    var names = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    return (names[m] || '') + ' ' + y;
  }
  function renderMem() {
    var box = $('#mem'); if (!box) return;
    var items = mediaList();
    if (!items.length) {
      box.innerHTML = '<div class="empty-cta"><h3>لسه مفيش صور</h3><p>أول صورة أو فيديو تبعته في الكلام هيظهر هنا لوحده.</p></div>';
      return;
    }
    var now = new Date(), tk = (now.getMonth() + 1) + '-' + now.getDate();
    var onThisDay = items.filter(function (x) {
      if (!x.at) return false;
      var d = new Date(x.at);
      return (d.getMonth() + 1) + '-' + d.getDate() === tk && d.getFullYear() < now.getFullYear();
    });
    var h = '';
    if (onThisDay.length) {
      h += '<p class="mem__t">النهارده من سنة فاتت</p><div class="grid">' + onThisDay.map(function (x) {
        return '<div class="grid__c" data-p="' + esc(x.p) + '" data-k="' + esc(x.k) + '"><img alt="" data-src="' + esc(x.p) + '" /></div>';
      }).join('') + '</div>';
    }
    h += '<div class="mem__head"><p class="mem__t" style="margin:0">كل حاجة عندكوا (' + nf.format(items.length) + ')</p>' +
      '<button class="add" id="dl-all" style="margin:0">نزّل كل حاجة</button></div>';
    var albums = {}, aorder = [];
    items.forEach(function (x) { if (x.alb) { if (!albums[x.alb]) { albums[x.alb] = []; aorder.push(x.alb); } albums[x.alb].push(x); } });
    aorder.forEach(function (an) {
      h += '<p class="mem__t">ألبوم ' + esc(an) + '</p><div class="grid">';
      albums[an].forEach(function (x) {
        h += '<div class="grid__c" data-p="' + esc(x.p) + '" data-k="' + esc(x.k) + '">' +
          (x.k === 'video' ? '<video muted playsinline preload="metadata" data-src="' + esc(x.p) + '"></video><span class="grid__play">▶</span>' : '<img alt="" data-src="' + esc(x.p) + '" />') + '</div>';
      });
      h += '</div>';
    });
    var groups = {}, order = [];
    items.forEach(function (x) {
      var key = x.at ? (function (d) { return d.getFullYear() + '-' + (d.getMonth() + 1); })(new Date(x.at)) : 'story';
      if (!groups[key]) { groups[key] = []; order.push(key); }
      groups[key].push(x);
    });
    order.sort(function (a, b) { if (a === 'story') return 1; if (b === 'story') return -1; return a < b ? 1 : -1; });
    order.forEach(function (k) {
      h += '<p class="mem__t">' + esc(k === 'story' ? 'من الحكاية' : monthLabel(k)) + '</p><div class="grid">';
      groups[k].forEach(function (x) {
        h += '<div class="grid__c" data-p="' + esc(x.p) + '" data-k="' + esc(x.k) + '">' +
          (x.k === 'video' ? '<video muted playsinline preload="metadata" data-src="' + esc(x.p) + '"></video><span class="grid__play">▶</span>'
            : x.k === 'voice' ? '<div class="grid__voice">🎙️</div>'
              : '<img alt="" data-src="' + esc(x.p) + '" />') + '</div>';
      });
      h += '</div>';
    });
    box.innerHTML = h;
    $$('[data-src]', box).forEach(function (n) { mediaUrl(n.dataset.src).then(function (u) { if (u) n.src = u; }); });
    $$('.grid__c', box).forEach(function (c) {
      c.onclick = function () {
        mediaUrl(c.dataset.p).then(function (u) {
          if (!u) return;
          if (c.dataset.k === 'video') {
            modal('<div class="modal__card" style="padding:10px;background:#000;max-width:360px"><video src="' + esc(u) + '" controls autoplay playsinline style="width:100%;border-radius:14px"></video></div>');
          } else if (c.dataset.k === 'voice') {
            var a = new Audio(u); a.play();
          } else lightbox(u);
        });
      };
    });
    var dl = document.getElementById('dl-all');
    if (dl) dl.onclick = function () { downloadAll(items); };
  }

  var CRC_T = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
    return t;
  })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function makeZip(files) {
    var parts = [], central = [], offset = 0, enc = new TextEncoder();
    files.forEach(function (f) {
      var name = enc.encode(f.name), crc = crc32(f.data), size = f.data.length;
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, size, true); lh.setUint32(22, size, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, f.data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, size, true); ch.setUint32(24, size, true);
      ch.setUint16(28, name.length, true); ch.setUint16(30, 0, true); ch.setUint16(32, 0, true);
      ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + size;
    });
    var cdSize = 0; central.forEach(function (c) { cdSize += c.length; });
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/zip' });
  }
  async function downloadAll(items) {
    if (!items.length) return;
    toast('بجهز الملف… استنى شوية');
    var files = [], n = 0;
    for (var i = 0; i < items.length; i++) {
      try {
        var u = await mediaUrl(items[i].p);
        if (!u) continue;
        var blob = await (await fetch(u)).blob();
        n++;
        var ext = blob.type.indexOf('video') >= 0 ? '.mp4' : blob.type.indexOf('audio') >= 0 ? '.m4a' : '.jpg';
        var stamp = items[i].at ? new Date(items[i].at).toISOString().slice(0, 10) + '-' : '';
        files.push({ name: stamp + String(n).padStart(2, '0') + ext, data: new Uint8Array(await blob.arrayBuffer()) });
      } catch (e) { console.error(e); }
    }
    if (!files.length) return toast('مفيش حاجة تتنزّل');
    var zip = makeZip(files);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(zip);
    a.download = 'beina-memories.zip';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 30000);
    toast('اتنزّل');
  }



  function renderStrip() {
    var box = document.getElementById('strip');
    if (!box) return;
    var photos = (state.msgs || []).filter(function (m) { return m.kind === 'photo' && m.media_path; }).slice(-12).reverse();
    if (!photos.length) { box.style.display = 'none'; return; }
    box.style.display = 'flex';
    box.innerHTML = photos.map(function (m) {
      return '<div class="strip__c" data-p="' + esc(m.media_path) + '"><img alt="" data-src="' + esc(m.media_path) + '" /></div>';
    }).join('') + '<button class="strip__all" id="strip-all">كل الصور</button>';
    $$('[data-src]', box).forEach(function (n) { mediaUrl(n.dataset.src).then(function (u) { if (u) n.src = u; }); });
    $$('.strip__c', box).forEach(function (c) {
      c.onclick = function () { mediaUrl(c.dataset.p).then(function (u) { if (u) lightbox(u); }); };
    });
    var a = document.getElementById('strip-all');
    if (a) a.onclick = function () { switchTab('mem'); };
  }



  /* ================= بينا (romance panel) ================= */
  var IDEAS = ['فاجئها بحاجة صغيرة النهارده: رسالة صوتية من غير مناسبة', 'اطلبوا أكل من حتة جديدة وكلوا على الأرض', 'خدها مشي بالليل وسيب الموبايل في البيت', 'اكتبولكم ٣ حاجات بتحبوها في بعض', 'اعملها فطار في السرير', 'بصوا لصور قديمة مع بعض ١٠ دقايق', 'ابعتلها أغنية بتفكرك بيها', 'قولها حاجة واحدة كنت خايف تقولها'];
  var SORRY = ['أنا آسف لو زعّلتك، مكانك في قلبي ما اتغيرش.', 'مش عايز نزعل من بعض، تعال نتكلم بهدوء.', 'انتي أهم من أي خلاف، خلاص؟'];
  async function setKv(key, value) {
    state.kv[key] = value;
    var r = await sb.from('room_kv').upsert({ room: state.room, key: key, value: value, updated_at: new Date().toISOString() }, { onConflict: 'room,key' });
    if (r.error) { console.error('kv', key, r.error); toast('مش عارفة أحفظ: ' + (r.error.message || r.error.code || '')); return false; }
    return true;
  }
  function daysSince(d) { return Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 86400000)); }
  function occasionList() { try { return JSON.parse(localStorage.getItem('occ') || '[]'); } catch (e) { return []; } }


  /* ================= الشكل ================= */
  var THEMES = {
    rose: { '--cream': '#fdf7f1', '--cream2': '#f7ece1', '--card': '#fffdfa', '--rose': '#b3566a', '--rose2': '#8d3d4e', '--rose3': '#d98b9c', '--ink': '#2e2622', '--ink2': '#7d6b63', '--line': '#eadfd6' },
    night: { '--cream': '#191315', '--cream2': '#221a1d', '--card': '#241c1f', '--rose': '#d98b9c', '--rose2': '#f0b6c3', '--rose3': '#b3566a', '--ink': '#f6ece8', '--ink2': '#bda9a2', '--line': '#3a2d31' },
    sea: { '--cream': '#f2f7f8', '--cream2': '#e4eef0', '--card': '#fbfefe', '--rose': '#3d7d86', '--rose2': '#2b5c63', '--rose3': '#7fb0b6', '--ink': '#1e2c2e', '--ink2': '#5f7376', '--line': '#d6e4e6' },
    eid: { '--cream': '#f3f8f2', '--cream2': '#e6f0e3', '--card': '#fbfdfa', '--rose': '#2f7d4f', '--rose2': '#1f5a37', '--rose3': '#8bc39c', '--ink': '#1f2a22', '--ink2': '#5f7263', '--line': '#d8e6da' },
    ramadan: { '--cream': '#f6f2fb', '--cream2': '#ece3f6', '--card': '#fdfbff', '--rose': '#6b4fa0', '--rose2': '#4b3277', '--rose3': '#a68bd0', '--ink': '#241f2e', '--ink2': '#6a6278', '--line': '#e2d9f0' },
    sand: { '--cream': '#fbf5ea', '--cream2': '#f3e8d4', '--card': '#fffdf7', '--rose': '#a9762f', '--rose2': '#7d5520', '--rose3': '#d3a86a', '--ink': '#2e2622', '--ink2': '#7d6b63', '--line': '#e8dcc4' }
  };
  var FONTS = { amiri: '"Amiri","Times New Roman",serif', cairo: '"Cairo","Segoe UI",sans-serif', plex: '"IBM Plex Sans Arabic",system-ui,sans-serif' };
  function applyLook() {
    var t = localStorage.getItem('look_theme') || 'rose';
    var th = THEMES[t] || THEMES.rose;
    Object.keys(th).forEach(function (k) { document.documentElement.style.setProperty(k, th[k]); });
    var f = localStorage.getItem('look_font') || 'amiri';
    document.documentElement.style.setProperty('--disp', FONTS[f] || FONTS.amiri);
    var bg = localStorage.getItem('look_bg');
    var msgsEl = document.getElementById('msgs');
    if (msgsEl) {
      msgsEl.style.backgroundImage = bg ? 'url(' + bg + ')' : '';
      msgsEl.style.backgroundSize = 'cover';
      msgsEl.style.backgroundPosition = 'center';
    }
    var sz = localStorage.getItem('look_size') || '1';
    document.documentElement.style.setProperty('--scale', sz);
    document.body.style.zoom = sz === '1' ? '' : sz;
  }
  function openLook() {
    var sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = '<div class="sheet__top"><div class="sheet__t">الشكل</div><button class="sheet__x">×</button></div><div class="sheet__body" id="lk"></div>';
    document.body.appendChild(sh);
    sh.querySelector('.sheet__x').onclick = function () { sh.remove(); };
    var b = sh.querySelector('#lk');
    function paint() {
      var t = localStorage.getItem('look_theme') || 'rose';
      var f = localStorage.getItem('look_font') || 'amiri';
      var sz = localStorage.getItem('look_size') || '1';
      b.innerHTML =
        '<div class="card"><p class="card__t">الألوان</p><div class="act" style="flex-wrap:wrap;gap:8px">' +
        [['rose', 'وردي'], ['night', 'ليلي'], ['sea', 'بحر'], ['sand', 'رملي'], ['eid', 'العيد'], ['ramadan', 'رمضان']].map(function (x) {
          return '<button class="act__b" data-th="' + x[0] + '" style="' + (t === x[0] ? 'background:#f5e7ea;' : '') + '">' + x[1] + '</button>';
        }).join('') + '</div></div>' +
        '<div class="card"><p class="card__t">الخط</p><div class="act" style="flex-wrap:wrap;gap:8px">' +
        [['amiri', 'أميري'], ['cairo', 'القاهرة'], ['plex', 'بلكس']].map(function (x) {
          return '<button class="act__b" data-fn="' + x[0] + '" style="' + (f === x[0] ? 'background:#f5e7ea;' : '') + '">' + x[1] + '</button>';
        }).join('') + '</div></div>' +
        '<div class="card"><p class="card__t">خلفية الشات</p><p class="q__s">صورة من عندك تبقى ورا الرسايل.</p>' +
        '<div class="act" style="gap:8px;margin-top:8px"><button class="act__b" id="lk-bg">اختار صورة</button><button class="act__b" id="lk-bgx">شيلها</button></div></div>' +
        '<div class="card"><p class="card__t">شاشة الفتح</p><p class="q__s">صورة تظهر لحظة لما تفتح الأبليكيشن.</p>' +
        '<div class="act" style="gap:8px;margin-top:8px"><button class="act__b" id="lk-sp">اختار صورة</button><button class="act__b" id="lk-spx">شيلها</button></div></div>' +
        '<div class="card"><p class="card__t">صوت التنبيه</p><p class="q__s">يشتغل والتطبيق مفتوح، ويبقى فويس من فويساتكم.</p>' +
        '<div class="act" style="gap:8px;margin-top:8px"><button class="act__b" id="lk-snd">اختار فويس</button><button class="act__b" id="lk-sndx">صوت عادي</button></div></div>' +
        '<div class="card"><p class="card__t">حجم الخط</p><div class="act" style="gap:8px">' +
        [['0.92', 'أصغر'], ['1', 'عادي'], ['1.12', 'أكبر']].map(function (x) {
          return '<button class="act__b" data-sz="' + x[0] + '" style="' + (sz === x[0] ? 'background:#f5e7ea;' : '') + '">' + x[1] + '</button>';
        }).join('') + '</div></div>';
      Array.prototype.forEach.call(b.querySelectorAll('[data-th]'), function (x) { x.onclick = function () { localStorage.setItem('look_theme', x.dataset.th); applyLook(); paint(); }; });
      Array.prototype.forEach.call(b.querySelectorAll('[data-fn]'), function (x) { x.onclick = function () { localStorage.setItem('look_font', x.dataset.fn); applyLook(); paint(); }; });
      Array.prototype.forEach.call(b.querySelectorAll('[data-sz]'), function (x) { x.onclick = function () { localStorage.setItem('look_size', x.dataset.sz); applyLook(); paint(); }; });
      var bgIn = document.getElementById('lk-bg'), spIn = document.getElementById('lk-sp');
      function pickImg(cb) {
        var f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*';
        f.onchange = function () {
          var file = f.files && f.files[0]; if (!file) return;
          var img = new Image(), u = URL.createObjectURL(file);
          img.onload = function () {
            var sc = Math.min(1, 900 / Math.max(img.width, img.height));
            var cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
            cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
            URL.revokeObjectURL(u);
            cb(cv.toDataURL('image/jpeg', 0.75));
          };
          img.src = u;
        };
        f.click();
      }
      bgIn.onclick = function () { pickImg(function (d) { localStorage.setItem('look_bg', d); applyLook(); toast('اتظبطت'); }); };
      document.getElementById('lk-bgx').onclick = function () { localStorage.removeItem('look_bg'); applyLook(); toast('اتشالت'); };
      spIn.onclick = function () { pickImg(function (d) { localStorage.setItem('look_splash', d); toast('اتظبطت'); }); };
      document.getElementById('lk-spx').onclick = function () { localStorage.removeItem('look_splash'); toast('اتشالت'); };
      document.getElementById('lk-snd').onclick = async function () {
        var vs = state.msgs.filter(function (m) { return m.kind === 'voice' && m.media_path; });
        if (!vs.length) return toast('لسه مفيش فويس');
        var pick = vs[Math.floor(Math.random() * vs.length)];
        localStorage.setItem('alert_sound', pick.media_path);
        toast('صوت التنبيه بقى فويس من فويساتكم');
      };
      document.getElementById('lk-sndx').onclick = function () { localStorage.removeItem('alert_sound'); toast('رجع الصوت العادي'); };
    }
    paint();
  }
  applyLook();
  /* ================= الخصوصية ================= */
  function b64(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))); }
  function unb64(str) { var bin = atob(str); var u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  async function deriveKey(pass, salt) {
    var enc = new TextEncoder();
    var base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function encryptedBackup() {
    var pass = await askText('كلمة سر الملف (مش هتتخزن في أي مكان — من غيرها الملف مش هيتفتح)', '');
    if (!pass || pass.length < 6) return toast('كلمة السر ٦ حروف على الأقل');
    toast('بجهز النسخة…');
    var msgs = state.msgs.map(function (m) { return { kind: m.kind, body: m.body, sender_name: m.sender_name, created_at: m.created_at, media_path: m.media_path, album: m.album, expires_at: m.expires_at }; });
    var payload = JSON.stringify({ v: 1, room: state.room, exported_at: new Date().toISOString(), story: state.story || null, messages: msgs });
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var key = await deriveKey(pass, salt);
    var ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(payload));
    var out = JSON.stringify({ f: 'beina-backup', v: 1, salt: b64(salt), iv: b64(iv), data: b64(ct) });
    var blob = new Blob([out], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'beina-backup-' + new Date().toISOString().slice(0, 10) + '.beina';
    document.body.appendChild(a); a.click(); a.remove();
    toast('اتنزلت — من غير كلمة السر مش هتتفتح');
  }
  function lockEnabled() { return localStorage.getItem('app_lock') === '1'; }
  async function enableLock() {
    if (!window.PublicKeyCredential) return toast('الجهاز ده مش بيدعم البصمة في المتصفح');
    try {
      var cred = await navigator.credentials.create({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rp: { name: 'بينا' },
        user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'beina-user', displayName: 'بينا' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
        timeout: 60000
      } });
      localStorage.setItem('app_lock', '1');
      localStorage.setItem('app_lock_id', b64(cred.rawId));
      toast('القفل اتفعّل على الجهاز ده');
      return true;
    } catch (e) { toast('مش عارفة أفعّل البصمة'); return false; }
  }
  async function requireUnlock() {
    if (!lockEnabled()) return true;
    try {
      var id = unb64(localStorage.getItem('app_lock_id') || '');
      await navigator.credentials.get({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        allowCredentials: id.length ? [{ type: 'public-key', id: id }] : [],
        userVerification: 'required', timeout: 60000
      } });
      return true;
    } catch (e) { return false; }
  }
  function lockScreen() {
    var l = document.createElement('div');
    l.className = 'lockscr';
    l.innerHTML = '<div style="text-align:center"><div style="font-size:44px">🔒</div><p style="font-family:var(--disp);font-size:20px;color:var(--rose2);margin:8px 0 14px">بينا مقفول</p><button class="add" id="lk-open">افتح بالبصمة</button></div>';
    document.body.appendChild(l);
    document.getElementById('lk-open').onclick = async function () {
      if (await requireUnlock()) { l.remove(); start(); }
    };
  }
  async function openPrivacy() {
    var sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = '<div class="sheet__top"><div class="sheet__t">الخصوصية</div><button class="sheet__x">×</button></div><div class="sheet__body" id="pv"></div>';
    document.body.appendChild(sh);
    sh.querySelector('.sheet__x').onclick = function () { sh.remove(); };
    var b = sh.querySelector('#pv');
    var on = lockEnabled();
    b.innerHTML =
      '<div class="card"><p class="card__t">قفل ببصمة أو وش</p><p class="q__s">يقفل التطبيق على الجهاز ده لوحده. لو حد مسك الموبايل مش هيفتح غير ببصمتك.</p>' +
      '<button class="add" id="pv-lock" style="margin-top:8px">' + (on ? 'شيل القفل' : 'فعّل القفل') + '</button></div>' +
      '<div class="card"><p class="card__t">قفل سريع</p><p class="q__s">لما تسيب التطبيق دقيقة، يتقفل لوحده (محتاج القفل فوق متفعل).</p></div>' +
      '<div class="card"><p class="card__t">تصدير مشفر</p><p class="q__s">ملف فيه رسايلكم متقفل بكلمة سر انت بتكتبها. لسه مفيش استرجاع جوه الأبليكيشن — ده تصدير مش نسخة احتياطية، ولو نسيت كلمة السر الملف مش هيتفتح.</p>' +
      '<button class="add" id="pv-backup" style="margin-top:8px">نزّل التصدير</button></div>' +
      '<div class="card"><p class="card__t">مين يقدر يدخل</p><p class="q__s">الغرفة دي مقفولة على مقعدين بالظبط، ومحدش يدخل غير بالكود اللي انت بتبعته. بس خد بالك: الكود + الاسم مش تأكيد هوية — أي حد معاه الكود ويختار اسم يقدر ياخد المقعد. قفل الـ٤ أرقام بيمنع حد ياخد مقعدك من جهاز تاني، لكنه مش بيثبت مين انت.</p></div>' +
      '<div class="card"><p class="card__t">الإشعارات</p><p class="q__s">بتوصل من غير صوت ولا اهتزاز، وبتفضل شغالة لحد ما تدوس «إلغاء الإشعارات» بنفسك. مفيش حاجة تانية بتلغيها.</p>' +
      '<div class="act" style="gap:8px;margin-top:8px"><button class="act__b" id="pv-push-on">فعّل الإشعارات</button><button class="act__b" id="pv-push-off">إلغاء الإشعارات</button></div></div>' +
      '<div class="card"><p class="card__t">إخفاء نص الإشعارات</p><p class="q__s">الإشعار يبقى «رسالة جديدة» من غير اسم ولا كلام، لو حد شاف شاشتك.</p>' +
      '<button class="add" id="pv-hide" style="margin-top:8px">' + ((state.kv.hidepush && state.kv.hidepush.on) ? 'شيل الإخفاء' : 'فعّل الإخفاء') + '</button></div>' +
      '<div class="card"><p class="card__t">اخرج من كل الأجهزة</p><p class="q__s">أي جهاز تاني فاتح الغرفة هيطلع بره، وهتحتاج الكود تاني.</p>' +
      '<button class="add" id="pv-out" style="margin-top:8px">اطلع من الباقي</button></div>' +
      '<div class="card"><p class="card__t">الشكل</p><p class="q__s">ألوان، خط، وحجم الخط.</p><button class="add" id="pv-look" style="margin-top:8px">افتح الشكل</button></div>' +
      '<div class="card"><p class="card__t">امسح الرسايل والذكريات</p><p class="q__s">بيمسح الرسايل والصور المرفوعة والحكاية من الغرفة نهائي — للاتنين. مش بيتمسح حاجة من على جهازك.</p>' +
      '<button class="add" id="pv-wipe" style="margin-top:8px;background:#fbe3e6">امسح كل حاجة</button></div>';
    b.querySelector('#pv-lock').onclick = async function () {
      if (on) { localStorage.removeItem('app_lock'); localStorage.removeItem('app_lock_id'); toast('اتشال القفل'); sh.remove(); }
      else if (await enableLock()) sh.remove();
    };
    b.querySelector('#pv-push-on').onclick = async function () { await enablePush(); };
    b.querySelector('#pv-push-off').onclick = async function () { await disablePush(); sh.remove(); };
    b.querySelector('#pv-hide').onclick = async function () {
      var on2 = !(state.kv.hidepush && state.kv.hidepush.on);
      if (await setKv('hidepush', { on: on2 })) { toast(on2 ? 'الإشعارات بقت مخفية' : 'الإشعارات رجعت زي الأول'); sh.remove(); openPrivacy(); }
    };
    b.querySelector('#pv-out').onclick = async function () {
      var cur = (state.kv.epoch && state.kv.epoch.n) || 0;
      var ok = await setKv('epoch', { n: cur + 1 });
      if (ok) { localStorage.setItem('my_epoch', String(cur + 1)); toast('الأجهزة التانية هتطلع'); sh.remove(); }
    };
    b.querySelector('#pv-look').onclick = function () { sh.remove(); openLook(); };
    b.querySelector('#pv-backup').onclick = function () { encryptedBackup(); };
    b.querySelector('#pv-wipe').onclick = async function () {
      var t = await askText('اكتب «امسح» عشان تتأكد', '');
      if ((t || '').trim() !== 'امسح') return toast('ممسحتش حاجة');
      sh.remove();
      toast('بمسح…');
      try {
        var lst = await sb.storage.from('media').list(state.room, { limit: 1000 });
        var names = (lst.data || []).map(function (f) { return state.room + '/' + f.name; });
        if (names.length) await sb.storage.from('media').remove(names);
      } catch (e) { console.error(e); }
      var r = await sb.rpc('wipe_room');
      if (r.error) return toast('مش عارفة أمسح');
      state.msgs = []; state.urls = {}; renderMsgs(); toast('اتمسح كله');
    };
  }
  function memoryGame() {
    var icons = ['💗', '🌹', '🌙', '☕', '🎶', '🍫', '🐣', '✨'];
    var deck = icons.concat(icons).sort(function () { return Math.random() - 0.5; });
    var open = [], done = 0, lock = false;
    var m = modal('<div class="modal__card" style="padding:12px"><p style="font-family:var(--disp);font-size:18px;color:var(--rose2);text-align:center">كروت مقلوبة</p>' +
      '<div id="mg" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0"></div>' +
      '<button class="act__b" id="mg-x">قفل</button></div>');
    var grid = m.querySelector('#mg');
    deck.forEach(function (ic, i) {
      var c = document.createElement('button');
      c.textContent = '•'; c.style.cssText = 'aspect-ratio:1;font-size:26px;border-radius:14px;background:#fffaf5;border:1px solid var(--line)';
      c.onclick = function () {
        if (lock || c.dataset.open === '1' || c.dataset.done === '1') return;
        c.textContent = ic; c.dataset.open = '1'; open.push({ c: c, ic: ic });
        if (open.length === 2) {
          lock = true;
          var a = open[0], b = open[1];
          setTimeout(function () {
            if (a.ic === b.ic) { a.c.dataset.done = '1'; b.c.dataset.done = '1'; a.c.style.background = '#f7e3e8'; b.c.style.background = '#f7e3e8'; done++; if (done === icons.length) toast('خلصتوها كلها ♥'); }
            else { a.c.textContent = '•'; b.c.textContent = '•'; a.c.dataset.open = '0'; b.c.dataset.open = '0'; }
            open = []; lock = false;
          }, 650);
        }
      };
      grid.appendChild(c);
    });
    m.querySelector('#mg-x').onclick = function () { m.remove(); };
  }

  /* ================= ذكي ================= */
  var SWEET = ['بحبك','حبيبي','حبيبتي','وحشتيني','وحشتني','قلبي','روحي','يا عمري','حياتي','أحبك','احبك','عسولة','قمر','يا قمر','تسلم','ربنا يخليك','كلامك حلو','مشتاق','مشتاقة'];
  var HARSH = ['غبي','غبية','بضان','قرف','مش طايق','سيبيني','خلص','كرهتك','زفت','تعبان منك'];
  var GIFTS = [
    { n: 'بوكيه ورد صغير', p: 300 }, { n: 'شوكولاتة بلجيكي', p: 450 }, { n: 'سلسلة فضة بسيطة', p: 900 },
    { n: 'عطر رجالي/حريمي', p: 1200 }, { n: 'ساعة بسيطة', p: 1500 }, { n: 'شنطة صغيرة', p: 2000 }, { n: 'تليفون/سماعة', p: 4000 }
  ];
  var OUTINGS = [
    'قعدة على النيل بالليل', 'فطار بره بدري', 'سينما + أكل بعدها', 'مشي في مكان هادي',
    'زيارة مكان جديد في البلد', 'قعدة في كافيه بعيد عن الزحمة', 'أكل بيتي معمول مع بعض', 'طلعة بحر لو قريبين'
  ];
  var NIGHT = ['إيه أحلى حاجة حصلت النهارده؟', 'مين فينا اللي كان محتاج حضن النهارده؟', 'إيه الحاجة الصغيرة اللي عملتها عشاني؟', 'لو الدنيا كانت هدية، هي هتكون إيه؟', 'إيه أول حاجة عجبتك فيّ؟'];
  function countSweet(msgs) { var a = 0, b = 0; msgs.forEach(function (m) { if (!m.body || m.kind !== 'text') return; var t = m.body; var hit = SWEET.some(function (w) { return t.indexOf(w) >= 0; }); if (!hit) return; if (m.sender === state.uid) a++; else b++; }); return { a: a, b: b }; }
  function firstLove() {
    for (var i = 0; i < state.msgs.length; i++) {
      var m = state.msgs[i];
      if (m.kind === 'text' && m.body && (m.body.indexOf('بحبك') >= 0 || m.body.indexOf('احبك') >= 0 || m.body.indexOf('أحبك') >= 0)) return m;
    }
    return null;
  }
  function suggestReplies() {
    var last = null;
    for (var i = state.msgs.length - 1; i >= 0; i--) { if (state.msgs[i].sender !== state.uid) { last = state.msgs[i]; break; } }
    if (!last) return [];
    var t = last.body || '';
    if (/[?؟]/.test(t)) return ['أيوة', 'لأ', 'هقولك حالاً'];
    if (last.kind === 'photo') return ['حلوة أوي ♥', 'شوفتها وحبيتها', 'وريني تاني'];
    if (last.kind === 'voice') return ['سمعتها ♥', 'صوتك حلو', 'هرد عليك بصوت'];
    if (SWEET.some(function (w) { return t.indexOf(w) >= 0; })) return ['وأنا أكتر ♥', 'قلبي', 'وحشتيني'];
    return ['حاضر', 'بحبك ♥', 'كلامك صح'];
  }
  function paintAvatars() {
    var host = document.getElementById('hdr-av');
    if (!host) return;
    var av = (state.kv.avatars && state.kv.avatars.map) || {};
    var ids = [state.partner && state.partner.uid, state.uid].filter(Boolean);
    if (!ids.some(function (i) { return av[i]; })) { host.innerHTML = ''; return; }
    host.innerHTML = ids.map(function (i) {
      return av[i] ? '<span class="hdr-av__i" data-av="' + esc(av[i]) + '"></span>' : '';
    }).join('');
    Array.prototype.forEach.call(host.querySelectorAll('[data-av]'), function (sp) {
      mediaUrl(sp.dataset.av).then(function (u) { if (u) sp.style.backgroundImage = 'url(' + u + ')'; });
    });
  }
  function paintSuggestions() {
    var host = document.getElementById('sugg');
    if (!host) return;
    var list = suggestReplies();
    host.innerHTML = list.map(function (t) { return '<button class="sugg__b">' + esc(t) + '</button>'; }).join('');
    Array.prototype.forEach.call(host.querySelectorAll('.sugg__b'), function (b) {
      b.onclick = async function () { host.innerHTML = ''; await insert(base('text', { body: b.textContent })); };
    });
  }
  function digest() {
    var now = Date.now(), day = state.msgs.filter(function (m) { return m.created_at && now - new Date(m.created_at).getTime() < 86400000; });
    var t = day.filter(function (m) { return m.kind === 'text'; }).length;
    var p = day.filter(function (m) { return m.kind === 'photo' || m.kind === 'video'; }).length;
    var v = day.filter(function (m) { return m.kind === 'voice'; }).length;
    return 'آخر ٢٤ ساعة: ' + nf.format(t) + ' رسالة · ' + nf.format(p) + ' صورة · ' + nf.format(v) + ' فويس';
  }
  function printMemory() {
    var w = window.open('', '_blank');
    if (!w) return toast('المتصفح منع النافذة');
    var rows = state.msgs.filter(function (m) { return m.kind === 'text' || m.kind === 'note'; }).slice(-300).map(function (m) {
      var who = m.sender === state.uid ? ((state.me && state.me.name) || 'أنا') : ((state.partner && state.partner.name) || 'التاني');
      var d = m.created_at ? new Date(m.created_at).toLocaleString('ar-EG') : '';
      return '<div class="row"><b>' + (m.kind === 'note' ? '♥' : who) + '</b> <span>' + esc(m.body || '') + '</span><i>' + esc(d) + '</i></div>';
    }).join('');
    w.document.write('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>ذكرياتنا</title><style>body{font-family:system-ui;padding:24px;line-height:1.7}h1{font-size:20px}.row{border-bottom:1px solid #eee;padding:6px 0}.row i{color:#999;font-size:11px;margin-inline-start:8px}</style></head><body><h1>ذكرياتنا</h1>' + rows + '<script>window.print()</script></body></html>');
    w.document.close();
  }
  async function openSmart() {
    var sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = '<div class="sheet__top"><div class="sheet__t">حاجات ذكية</div><button class="sheet__x">×</button></div><div class="sheet__body" id="sm"></div>';
    document.body.appendChild(sh);
    sh.querySelector('.sheet__x').onclick = function () { sh.remove(); };
    var b = sh.querySelector('#sm');
    var g = GIFTS.filter(function (x) { return x.p <= (parseInt(localStorage.getItem('gift_budget') || '1500', 10)); });
    var o = OUTINGS[Math.floor(Math.random() * OUTINGS.length)];
    b.innerHTML =
      '<div class="card"><p class="card__t">هدية على ميزانية</p><p class="q__s">ميزانيتك: ' + nf.format(parseInt(localStorage.getItem('gift_budget') || '1500', 10)) + ' ج</p>' +
      '<div class="act" style="gap:6px;flex-wrap:wrap;margin:8px 0">' + [500, 1000, 1500, 3000].map(function (v) { return '<button class="act__b" data-bud="' + v + '">' + nf.format(v) + '</button>'; }).join('') + '</div>' +
      (g.length ? g.map(function (x) { return '<div class="lbx__cm">' + esc(x.n) + ' — حوالي ' + nf.format(x.p) + ' ج</div>'; }).join('') : '<p class="q__s">مفيش اقتراح في الحد ده</p>') + '</div>' +
      '<div class="card"><p class="card__t">خروجة قريبة</p><p class="q__s" id="sm-out">' + esc(o) + '</p><div class="act" style="margin-top:8px"><button class="act__b" id="sm-out2">واحدة تانية</button><button class="act__b" id="sm-outs">ابعتها</button></div></div>' +
      '<div class="card"><p class="card__t">ترجمة رسالة</p><p class="q__s">افتح أي رسالة، ومن القائمة اختار «ترجمها» — بتفتح في جوجل ترانسليت. مفيش ترجمة جوه الأبليكيشن من غير خدمة مدفوعة.</p></div>' +
      '<div class="card"><p class="card__t">تصدير ذكريات PDF</p><p class="q__s">يفتح صفحة فيها كلامكم، وتطبعها PDF من المتصفح.</p><button class="add" id="sm-pdf" style="margin-top:8px">افتح التصدير</button></div>' +
      '<div class="card"><p class="card__t">سؤال قبل النوم</p><p class="q__s" id="sm-nq">' + esc(NIGHT[Math.floor(Math.random() * NIGHT.length)]) + '</p><div class="act" style="margin-top:8px"><button class="act__b" id="sm-nq2">سؤال تاني</button><button class="act__b" id="sm-nqs">ابعته</button></div></div>';
    Array.prototype.forEach.call(b.querySelectorAll('[data-bud]'), function (x) {
      x.onclick = function () { localStorage.setItem('gift_budget', x.dataset.bud); sh.remove(); openSmart(); };
    });
    b.querySelector('#sm-out2').onclick = function () { b.querySelector('#sm-out').textContent = OUTINGS[Math.floor(Math.random() * OUTINGS.length)]; };
    b.querySelector('#sm-outs').onclick = async function () { await insert(base('text', { body: 'تعالي نعمل حاجة: ' + b.querySelector('#sm-out').textContent })); toast('بعتت'); };
    b.querySelector('#sm-nq2').onclick = function () { b.querySelector('#sm-nq').textContent = NIGHT[Math.floor(Math.random() * NIGHT.length)]; };
    b.querySelector('#sm-nqs').onclick = async function () { await insert(base('text', { body: b.querySelector('#sm-nq').textContent })); toast('بعتت'); };
    b.querySelector('#sm-pdf').onclick = function () { printMemory(); };
  }
  function renderUs() {
    var box = $('#us'); if (!box) return;
    var first = state.msgs.length ? state.msgs[0].created_at : null;
    var together = first ? daysSince(first) : 0;
    var lastAt = state.msgs.length ? state.msgs[state.msgs.length - 1].created_at : null;
    var quiet = lastAt ? daysSince(lastAt) : 0;
    var cd = state.kv.cd || null;
    var week = state.msgs.filter(function (m) { return m.created_at && (Date.now() - new Date(m.created_at).getTime()) < 7 * 86400000; });
    var wkMsgs = week.filter(function (m) { return m.kind === 'text'; }).length;
    var wkMedia = week.filter(function (m) { return m.kind === 'photo' || m.kind === 'video' || m.kind === 'voice'; }).length;
    var occ = (state.kv.occ && state.kv.occ.list) || [];

    var h = '';
    h += '<div class="card"><p class="card__t">بقالنا مع بعض</p><p class="card__q">' + nf.format(together) + ' يوم</p>' +
      '<p class="q__s">' + (quiet === 0 ? 'واتكلمتوا النهارده ♥' : 'بقالكوا ' + nf.format(quiet) + ' يوم من غير كلام — ابعتلها حاجة') + '</p></div>';

    h += '<div class="card"><p class="card__t">عدّاد الفرح</p>' +
      (cd ? '<p class="card__q">فاضل ' + nf.format(Math.max(0, Math.ceil((new Date(cd.date).getTime() - Date.now()) / 86400000))) + ' يوم</p><p class="q__s">' + esc(cd.name) + '</p>' : '<p class="q__s">حدد يوم فرحكم وأنا أعدّلك</p>') +
      '<button class="add" id="us-cd" style="margin-top:8px">' + (cd ? 'غيّر العدّاد' : 'ظبط العدّاد') + '</button></div>';

    h += '<div class="card"><p class="card__t">قولها بحبك</p><p class="q__s">بضغطة واحدة توصلها</p>' +
      '<button class="add" id="us-love" style="margin-top:8px">♥ بحبك</button></div>';

    h += '<div class="card"><p class="card__t">مفاجأة النهارده</p><p class="q__s" id="us-idea">' + esc(IDEAS[Math.floor(Math.random() * IDEAS.length)]) + '</p>' +
      '<div class="act" style="margin-top:8px"><button class="act__b" id="us-idea-send">ابعتها</button><button class="act__b" id="us-idea-new">واحدة تانية</button></div></div>';

    h += '<div class="card"><p class="card__t">خد قرار</p><p class="q__s">اكتب حاجتين وأنا أختار بالقرعة</p>' +
      '<input id="us-a" placeholder="الأولى" style="width:100%;margin:8px 0;padding:10px;border-radius:12px;border:1px solid var(--line)" />' +
      '<input id="us-b" placeholder="التانية" style="width:100%;margin-bottom:8px;padding:10px;border-radius:12px;border:1px solid var(--line)" />' +
      '<button class="add" id="us-pick">اختار</button><p class="q__s" id="us-picked" style="margin-top:8px"></p></div>';

    h += '<div class="card"><p class="card__t">انتي زعلانة؟</p><p class="q__s" id="us-sorry">' + esc(SORRY[Math.floor(Math.random() * SORRY.length)]) + '</p>' +
      '<div class="act" style="margin-top:8px"><button class="act__b" id="us-sorry-send">ابعتها</button><button class="act__b" id="us-sorry-new">كلام تاني</button></div></div>';

    h += '<div class="card"><p class="card__t">مناسباتكم</p>' +
      (occ.length ? occ.map(function (o, i) {
        var dd = Math.ceil((new Date(o.date + 'T00:00:00').getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
        if (dd < 0) dd += 365;
        return '<div class="lbx__cm">' + esc(o.name) + ' — ' + (dd === 0 ? 'النهارده!' : 'فاضل ' + nf.format(dd) + ' يوم') + '</div>';
      }).join('') : '<p class="q__s">لسه مفيش مناسبة مسجلة</p>') +
      '<button class="add" id="us-occ" style="margin-top:8px">ضيف مناسبة</button></div>';

    var soon = occ.map(function (o) {
      var dd = Math.ceil((new Date(o.date + 'T00:00:00').getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
      if (dd < 0) dd += 365;
      return { n: o.name, d: dd };
    }).filter(function (o) { return o.d === 0 || o.d === 1 || o.d === 7; });
    if (soon.length) h += '<div class="card"><p class="card__t">فاضل شوية</p>' + soon.map(function (o) {
      return '<p class="q__s">' + esc(o.n) + ' — ' + (o.d === 0 ? 'النهارده!' : 'فاضل ' + nf.format(o.d) + ' يوم') + '</p>';
    }).join('') + '</div>';

    var pts = { a: 0, b: 0 };
    state.msgs.forEach(function (mm) { if ((mm.kind === 'game' || mm.kind === 'quiz') && mm.sender) { pts[mm.sender === state.uid ? 'a' : 'b']++; } });
    h += '<div class="card"><p class="card__t">نقاط اللعب</p><p class="q__s">انت ' + nf.format(pts.a) + ' · ' + esc((state.partner && state.partner.name) || 'التاني') + ' ' + nf.format(pts.b) + '</p></div>';

    var plan = (state.kv.plan && state.kv.plan.text) || '';
    h += '<div class="card"><p class="card__t">خطتنا الأسبوع</p><p class="q__s" id="us-plan-t">' + (plan ? esc(plan) : 'لسه مفيش خطة') + '</p>' +
      '<button class="add" id="us-plan" style="margin-top:8px">' + (plan ? 'غيّر الخطة' : 'اكتب الخطة') + '</button></div>';

    var songs = (state.kv.songs && state.kv.songs.list) || [];
    h += '<div class="card"><p class="card__t">أغانينا</p>' +
      (songs.length ? songs.map(function (sg, si) {
        return '<div class="lbx__cm" style="display:flex;justify-content:space-between;align-items:center;gap:6px"><span>' + nf.format(si + 1) + '. ' + esc(sg) + '</span>' +
          '<span><button data-up="' + si + '" class="act__b" style="padding:2px 8px">▲</button> <button data-del="' + si + '" class="act__b" style="padding:2px 8px">×</button></span></div>';
      }).join('') : '<p class="q__s">لسه مفيش أغاني</p>') +
      '<button class="add" id="us-song" style="margin-top:8px">ضيف أغنية</button></div>';

    h += '<div class="card"><p class="card__t">فيديو من صوركم</p><p class="q__s">عرض سريع لكل صوركم مع بعض</p>' +
      '<button class="add" id="us-slides" style="margin-top:8px">شغّل العرض</button></div>';

    var sw = countSweet(state.msgs);
    h += '<div class="card"><p class="card__t">عدّاد الكلام الحلو</p><p class="q__s">انت ' + nf.format(sw.a) + ' · ' + esc((state.partner && state.partner.name) || 'التاني') + ' ' + nf.format(sw.b) + '</p></div>';
    var fl = firstLove();
    if (fl) h += '<div class="card"><p class="card__t">أول مرة قلنا بحبك</p><p class="q__s">«' + esc((fl.body || '').slice(0, 60)) + '»</p><p class="q__s">' + esc(new Date(fl.created_at).toLocaleDateString('ar-EG')) + '</p></div>';
    var wish = (state.kv.wish && state.kv.wish.list) || [];
    h += '<div class="card"><p class="card__t">قايمة أمنيات</p>' + (wish.length ? wish.map(function (w, i) { return '<div class="lbx__cm">• ' + esc(w) + '</div>'; }).join('') : '<p class="q__s">لسه فاضية</p>') + '<button class="add" id="us-wish" style="margin-top:8px">ضيف أمنية</button></div>';
    var todo = (state.kv.todo && state.kv.todo.list) || [];
    h += '<div class="card"><p class="card__t">حاجات نعملها مع بعض</p>' + (todo.length ? todo.map(function (w) { return '<div class="lbx__cm">• ' + esc(w) + '</div>'; }).join('') : '<p class="q__s">لسه فاضية</p>') + '<button class="add" id="us-todo" style="margin-top:8px">ضيف حاجة</button></div>';
    var places = (state.kv.places && state.kv.places.list) || [];
    h += '<div class="card"><p class="card__t">أماكن روحناها</p>' + (places.length ? places.map(function (w) { return '<div class="lbx__cm"><a href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(w) + '" target="_blank" rel="noopener" style="color:var(--rose2)">' + esc(w) + '</a></div>'; }).join('') : '<p class="q__s">لسه مفيش أماكن</p>') + '<button class="add" id="us-place" style="margin-top:8px">ضيف مكان</button></div>';
    var moments = (state.kv.moments && state.kv.moments.list) || [];
    h += '<div class="card"><p class="card__t">لحظات محفوظة</p>' + (moments.length ? moments.slice(-5).map(function (w) { return '<div class="lbx__cm">' + esc(w.t) + ' — ' + esc(w.d) + '</div>'; }).join('') : '<p class="q__s">لسه مفيش لحظات</p>') + '<button class="add" id="us-mom" style="margin-top:8px">احفظ لحظة</button></div>';
    h += '<div class="card"><p class="card__t">صورة عشوائية</p><p class="q__s">من ذكرياتكم</p><button class="add" id="us-rand" style="margin-top:8px">هات صورة</button></div>';
    h += '<div class="card"><p class="card__t">حاجات ذكية</p><p class="q__s">هدية، خروجة، سؤال قبل النوم، تصدير.</p><button class="add" id="us-smart" style="margin-top:8px">افتح</button></div>';
    var av = (state.kv.avatars && state.kv.avatars.map) || {};
    h += '<div class="card"><p class="card__t">صورتكم</p><div style="display:flex;gap:14px;align-items:center;margin-top:8px">' +
      '<div style="text-align:center"><div id="av-me" style="width:64px;height:64px;border-radius:50%;background:#f2e4e7;overflow:hidden;display:grid;place-items:center">' + (av[state.uid] ? '<img id="av-me-i" style="width:100%;height:100%;object-fit:cover" />' : '<span style="font-size:22px">🙂</span>') + '</div><p class="q__s" style="margin-top:6px">' + esc((state.me && state.me.name) || 'أنا') + '</p></div>' +
      '<div style="text-align:center"><div id="av-p" style="width:64px;height:64px;border-radius:50%;background:#f2e4e7;overflow:hidden;display:grid;place-items:center">' + ((state.partner && av[state.partner.uid]) ? '<img id="av-p-i" style="width:100%;height:100%;object-fit:cover" />' : '<span style="font-size:22px">🙂</span>') + '</div><p class="q__s" style="margin-top:6px">' + esc((state.partner && state.partner.name) || 'التاني') + '</p></div>' +
      '</div><button class="add" id="us-avatar" style="margin-top:10px">غيّر صورتي</button></div>';
    h += '<div class="card"><p class="card__t">تلخيص المحادثة</p><p class="q__s">' + esc(digest()) + '</p></div>';
    var remind = (state.kv.remind && state.kv.remind.list) || [];
    h += '<div class="card"><p class="card__t">فكرني أقولها</p>' + (remind.length ? remind.map(function (w) { return '<div class="lbx__cm">• ' + esc(w) + '</div>'; }).join('') : '<p class="q__s">مفيش حاجة مستنية</p>') + '<button class="add" id="us-remind" style="margin-top:8px">ضيف حاجة</button></div>';
    var songsM = (state.kv.songs && state.kv.songs.list) || [];
    var songOfMonth = songsM.length ? songsM[new Date().getMonth() % songsM.length] : null;
    h += '<div class="card"><p class="card__t">أغنية الشهر</p><p class="q__s">' + (songOfMonth ? esc(songOfMonth) : 'ضيف أغاني في «أغانينا» وهختار واحدة كل شهر') + '</p>' +
      (songOfMonth ? '<a class="add" style="margin-top:8px;display:inline-block;text-decoration:none" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(songOfMonth) + '" target="_blank" rel="noopener">اسمعها</a>' : '') + '</div>';
    h += '<div class="card"><p class="card__t">تقرير الأسبوع</p><p class="q__s">' +
      nf.format(wkMsgs) + ' رسالة و ' + nf.format(wkMedia) + ' صورة وصوت الأسبوع ده</p></div>';
    box.innerHTML = h;

    $('#us-cd').onclick = async function () {
      var nm = await askText('اسم المناسبة (فرحنا، عيد جوازنا…)', cd ? cd.name : '');
      if (nm === null || !nm.trim()) return;
      var dt = await askText('التاريخ زي 2027-02-14', cd ? cd.date : '');
      if (!dt || !/^\d{4}-\d{2}-\d{2}$/.test(dt.trim())) return toast('التاريخ مش صح');
      if (await setKv('cd', { name: nm.trim(), date: dt.trim() })) renderUs();
    };
    $('#us-love').onclick = async function () { await insert(base('text', { body: 'بحبك ♥' })); toast('وصلتلها'); };
    $('#us-idea-send').onclick = async function () { await insert(base('text', { body: $('#us-idea').textContent })); toast('بعتت الفكرة'); };
    $('#us-idea-new').onclick = function () { $('#us-idea').textContent = IDEAS[Math.floor(Math.random() * IDEAS.length)]; };
    $('#us-pick').onclick = function () {
      var a = ($('#us-a').value || '').trim(), b = ($('#us-b').value || '').trim();
      if (!a || !b) return toast('اكتب الاتنين');
      var pick = Math.random() < 0.5 ? a : b;
      $('#us-picked').textContent = 'القرعة وقعت على: ' + pick;
    };
    $('#us-sorry-send').onclick = async function () { await insert(base('text', { body: $('#us-sorry').textContent })); toast('بعتتها'); };
    $('#us-sorry-new').onclick = function () { $('#us-sorry').textContent = SORRY[Math.floor(Math.random() * SORRY.length)]; };
    $('#us-occ').onclick = async function () {
      var nm = await askText('اسم المناسبة (عيد ميلادها، ذكرى أول كلام)', '');
      if (!nm || !nm.trim()) return;
      var dt = await askText('التاريخ زي 2027-05-11', '');
      if (!dt || !/^\d{4}-\d{2}-\d{2}$/.test(dt.trim())) return toast('التاريخ مش صح');
      var arr = ((state.kv.occ && state.kv.occ.list) || []).slice(); arr.push({ name: nm.trim(), date: dt.trim() });
      if (await setKv('occ', { list: arr })) renderUs();
    };
    $('#us-plan').onclick = async function () {
      var v = await askText('خطتنا الأسبوع (مثلاً: جمعة سينما، سبت عند مامتها)', (state.kv.plan && state.kv.plan.text) || '');
      if (v === null) return;
      if (await setKv('plan', { text: v.trim().slice(0, 300) })) renderUs();
    };
    $('#us-song').onclick = async function () {
      var nm2 = await askText('اسم أغنية', '');
      if (!nm2 || !nm2.trim()) return;
      var cur2 = (state.kv.songs && state.kv.songs.list) || [];
      if (await setKv('songs', { list: cur2.concat([nm2.trim().slice(0, 60)]) })) renderUs();
    };
    $$('[data-up]', box).forEach(function (b) {
      b.onclick = async function () {
        var i2 = parseInt(b.dataset.up, 10), arr2 = ((state.kv.songs && state.kv.songs.list) || []).slice();
        if (i2 <= 0) return;
        var t3 = arr2[i2 - 1]; arr2[i2 - 1] = arr2[i2]; arr2[i2] = t3;
        if (await setKv('songs', { list: arr2 })) renderUs();
      };
    });
    $$('[data-del]', box).forEach(function (b) {
      b.onclick = async function () {
        var i3 = parseInt(b.dataset.del, 10), arr3 = ((state.kv.songs && state.kv.songs.list) || []).slice();
        arr3.splice(i3, 1);
        if (await setKv('songs', { list: arr3 })) renderUs();
      };
    });
    $('#us-avatar').onclick = function () { var fi = document.getElementById('file-avatar'); if (fi) fi.click(); };
    (function () {
      var f = document.getElementById('file-avatar');
      if (!f || f.dataset.wired === '1') return;
      f.dataset.wired = '1';
      f.onchange = async function () {
        var file = f.files && f.files[0]; if (!file) return;
        toast('بنرفع…');
        try {
          var img = new Image(), u = URL.createObjectURL(file);
          await new Promise(function (res, rej) { img.onload = res; img.onerror = rej; img.src = u; });
          var sc = Math.min(1, 256 / Math.max(img.width, img.height));
          var cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          URL.revokeObjectURL(u);
          var blob = await new Promise(function (res) { cv.toBlob(res, 'image/jpeg', 0.8); });
          var pth = await uploadBlob(blob, 'jpg', 'image/jpeg');
          var map = Object.assign({}, (state.kv.avatars && state.kv.avatars.map) || {});
          map[state.uid] = pth;
          if (await setKv('avatars', { map: map })) { renderUs(); paintAvatars(); toast('اتغيرت'); }
        } catch (e) { console.error(e); toast('مش عارفة أرفعها'); }
      };
    })();
    $('#us-smart').onclick = function () { openSmart(); };
    $('#us-remind').onclick = async function () { var v = await askText('حاجة عايز تقولها', ''); if (!v || !v.trim()) return; var l = ((state.kv.remind && state.kv.remind.list) || []).concat([v.trim().slice(0, 90)]); if (await setKv('remind', { list: l })) renderUs(); };
    $('#us-wish').onclick = async function () { var v = await askText('أمنية', ''); if (!v || !v.trim()) return; var l = ((state.kv.wish && state.kv.wish.list) || []).concat([v.trim().slice(0, 80)]); if (await setKv('wish', { list: l })) renderUs(); };
    $('#us-todo').onclick = async function () { var v = await askText('حاجة نعملها مع بعض', ''); if (!v || !v.trim()) return; var l = ((state.kv.todo && state.kv.todo.list) || []).concat([v.trim().slice(0, 80)]); if (await setKv('todo', { list: l })) renderUs(); };
    $('#us-place').onclick = async function () { var v = await askText('اسم المكان', ''); if (!v || !v.trim()) return; var l = ((state.kv.places && state.kv.places.list) || []).concat([v.trim().slice(0, 80)]); if (await setKv('places', { list: l })) renderUs(); };
    $('#us-mom').onclick = async function () { var v = await askText('اللحظة اللي عايز تحفظها', ''); if (!v || !v.trim()) return; var l = ((state.kv.moments && state.kv.moments.list) || []).concat([{ t: v.trim().slice(0, 120), d: new Date().toISOString().slice(0, 10) }]); if (await setKv('moments', { list: l })) renderUs(); };
    $('#us-rand').onclick = function () {
      var items = mediaList().filter(function (x) { return x.k === 'photo'; });
      if (!items.length) return toast('لسه مفيش صور');
      var pick = items[Math.floor(Math.random() * items.length)];
      mediaUrl(pick.p).then(function (u) { if (u) lightbox(u); });
    };
    $('#us-slides').onclick = function () {
      var items = mediaList().filter(function (x) { return x.k === 'photo'; });
      if (!items.length) return toast('لسه مفيش صور');
      var i = 0;
      var m2 = modal('<div class="modal__card" style="padding:10px;background:#000;max-width:420px"><img id="ss-img" style="width:100%;max-height:70vh;object-fit:contain;border-radius:12px" /><div class="act" style="margin-top:8px"><button class="act__b" id="ss-next">اللي بعده</button><button class="act__b" id="ss-x">قفل</button></div></div>');
      var im = m2.querySelector('#ss-img');
      function show() { mediaUrl(items[i].p).then(function (u) { if (u) im.src = u; }); }
      show();
      m2.querySelector('#ss-next').onclick = function () { i = (i + 1) % items.length; show(); };
      m2.querySelector('#ss-x').onclick = function () { m2.remove(); };
    };
  }
  function mountSearch() {
    if (document.getElementById('searchbar')) return;
    var top = document.querySelector('#scr-chat .top');
    if (!top || !top.parentNode) return;
    var bar = document.createElement('div');
    bar.id = 'searchbar'; bar.className = 'searchbar'; bar.style.display = 'none';
    bar.innerHTML = '<input id="search-in" type="text" placeholder="دوّر في الكلام…" /><button id="search-x">×</button>';
    top.parentNode.insertBefore(bar, top.nextSibling);
    document.getElementById('search-in').oninput = function () {
      state.searchQ = this.value;
      renderMsgs();
    };
    document.getElementById('search-x').onclick = function () {
      state.searchQ = ''; bar.style.display = 'none';
      document.getElementById('search-in').value = '';
      renderMsgs();
    };
  }
  /* ================= PUSH ================= */
  var VPUB = 'BJlTF1qGGOGT0xxL4xbD8JXbXC33zBXtJcruuOJ68e79HqGCJ0KiqXskNkNd-PP6sANP7-wiN9KXDuKn89lLWmw';
  function urlB64ToU8(base64) {
    var pad = '='.repeat((4 - base64.length % 4) % 4);
    var b = (base64 + pad).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(b), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  async function keepPushAlive() {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
      if (Notification.permission !== 'granted') return;
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) return;
      var j = sub.toJSON();
      await sb.from('push_subs').upsert({ endpoint: j.endpoint, room: state.room, uid: state.uid, p256dh: j.keys.p256dh, auth: j.keys.auth });
      localStorage.setItem('push_on', '1');
    } catch (e) {}
  }
  async function disablePush() {
    try {
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (sub) {
        var ep = sub.endpoint;
        await sub.unsubscribe();
        await sb.from('push_subs').delete().eq('endpoint', ep);
      }
      localStorage.removeItem('push_on');
      toast('الإشعارات اتلغت — مش هتوصلك لحد ما تفعلها تاني');
    } catch (e) { toast('مش عارفة ألغيها'); }
  }
  async function enablePush() {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return toast('المتصفح ده مش بيدعم الإشعارات');
      var perm = Notification.permission;
      if (perm !== 'granted') perm = await Notification.requestPermission();
      if (perm !== 'granted') return toast('الإشعارات مرفوضة من إعدادات المتصفح');
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToU8(VPUB) });
      var j = sub.toJSON();
      var r = await sb.from('push_subs').upsert({ endpoint: j.endpoint, room: state.room, uid: state.uid, p256dh: j.keys.p256dh, auth: j.keys.auth });
      if (r.error) { console.error(r.error); return toast('مش عارفة أحفظ الإشعارات'); }
      localStorage.setItem('push_on', '1');
      toast('الإشعارات اتفعلت ♥');
    } catch (e) { console.error(e); toast('مش قادرة أفعّل الإشعارات'); }
  }
  var titleEl = document.querySelector('#scr-chat .top__title');
  if (titleEl) { titleEl.style.cursor = 'pointer'; titleEl.onclick = function () { openPrivacy(); }; }
  var lockBtn = document.getElementById('btn-lock');
  if (lockBtn) lockBtn.onclick = async function () {
    var st = await sb.rpc('my_pin_state');
    var on = st.data === true;
    var m = modal('<div class="modal__card"><p>' + (on ? 'مقعدك مقفول بـ٤ أرقام. لو حد معاه الكود حاول ياخده من جهاز تاني، مش هيعرف من غير الرقم.' : 'تقفل مقعدك بـ٤ أرقام؟ لو حد معاه الكود حاول ياخده من جهاز تاني، هيحتاج الرقم. من غير الرقم الكود لوحده كفاية.') + '</p>' +
      '<input type="tel" id="lk-in" inputmode="numeric" maxlength="4" placeholder="٤ أرقام" style="width:100%;text-align:center;letter-spacing:8px;font-size:20px;padding:12px;border-radius:14px;border:1px solid #eadfe0;margin:6px 0 12px" />' +
      '<div class="act"><button class="act__b" id="lk-save">' + (on ? 'غيّر الرقم' : 'فعّل القفل') + '</button>' + (on ? '<button class="act__b" id="lk-off">شيل القفل</button>' : '') + '<button class="act__b" id="lk-x">بعدين</button></div></div>');
    var inp = m.querySelector('#lk-in');
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 120);
    m.querySelector('#lk-x').onclick = function () { m.remove(); };
    if (on) m.querySelector('#lk-off').onclick = async function () {
      m.remove(); var r = await sb.rpc('set_my_pin', { p_pin: '' }); toast(r.data === 'off' ? 'اتشال القفل' : 'حصلت مشكلة');
    };
    m.querySelector('#lk-save').onclick = async function () {
      var v = (inp.value || '').trim();
      if (!/^[0-9]{4}$/.test(v)) return toast('اكتب ٤ أرقام');
      m.remove();
      var r = await sb.rpc('set_my_pin', { p_pin: v });
      toast(r.data === 'ok' ? 'مقعدك اتقفل' : 'حصلت مشكلة');
    };
  };
  var shCh = null, shAudio = null;
  function shChan() {
    if (shCh) return shCh;
    shCh = sb.channel('l-' + state.room, { config: { broadcast: { self: false } } });
    shCh.on('broadcast', { event: 'play' }, function (p) {
      var d = (p && p.payload) || {};
      if (!d.url) return;
      if (!shAudio) { shAudio = new Audio(); shAudio.preload = 'auto'; }
      if (shAudio.src !== d.url) shAudio.src = d.url;
      shAudio.currentTime = Math.max(0, (Date.now() - (d.at || Date.now())) / 1000);
      shAudio.play().catch(function () {});
      toast('بنتسمع مع بعض');
    });
    shCh.subscribe();
    return shCh;
  }
  function startShared(url) {
    if (!shAudio) { shAudio = new Audio(); shAudio.preload = 'auto'; }
    shAudio.src = url; shAudio.currentTime = 0; shAudio.play().catch(function () {});
    var ch = shChan();
    setTimeout(function () { ch.send({ type: 'broadcast', event: 'play', payload: { url: url, at: Date.now() } }); }, 300);
    toast('شغلتها — لو التاني فتحها هيمشي معاك');
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') localStorage.setItem('hidden_at', String(Date.now()));
    else if (lockEnabled()) {
      var h = parseInt(localStorage.getItem('hidden_at') || '0', 10);
      if (h && Date.now() - h > 60000) lockScreen();
    }
  });
  setInterval(function () {
    var a = localStorage.getItem('alarm'); if (!a) return;
    var now = new Date();
    var hh = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    if (a === hh && localStorage.getItem('alarm_done') !== hh + now.toDateString()) {
      localStorage.setItem('alarm_done', hh + now.toDateString());
      toast('المنبه!');
      try { if (navigator.vibrate) navigator.vibrate([400, 200, 400]); } catch (e) {}
      var vs = (state.msgs || []).filter(function (m) { return m.kind === 'voice' && m.media_path; });
      if (vs.length) {
        var pick = vs[Math.floor(Math.random() * vs.length)];
        mediaUrl(pick.media_path).then(function (u) { if (u) new Audio(u).play().catch(function () {}); });
      }
    }
  }, 20000);
  var searchBtn = document.getElementById('btn-search');
  if (searchBtn) searchBtn.onclick = function () {
    mountSearch();
    var b = document.getElementById('searchbar');
    b.style.display = b.style.display === 'none' ? 'flex' : 'none';
    if (b.style.display === 'flex') document.getElementById('search-in').focus();
  };
  var bellEl = document.getElementById('btn-bell');
  if (bellEl) bellEl.onclick = function () { if (state.room) enablePush(); else toast('ادخل الأول'); };
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (ev) {
      if (ev.data && ev.data.type === 'beina-push') {
        window.__pushes = (window.__pushes || 0) + 1;
        window.__lastPush = ev.data.data;
      }
    });
  }
  function notifyPartner(messageId) {
    if (!messageId) return;
    try {
      fetch(URL_ + '/functions/v1/push-send', {
        method: 'POST',
        headers: { 'content-type': 'application/json', apikey: KEY_ },
        body: JSON.stringify({ message_id: messageId })
      }).catch(function () {});
    } catch (e) {}
  }
  /* ================= INSTALL (PWA) ================= */
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    showInstall();
  });
  window.addEventListener('appinstalled', function () {
    localStorage.setItem('inst_off', '1');
    var b = document.getElementById('instbar'); if (b) b.remove();
  });
  function isStandalone() {
    try { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; }
  }
  function showInstall() {
    if (isStandalone() || document.getElementById('instbar')) return;
    var appEl = document.getElementById('app');
    if (!appEl || appEl.hidden) return;
    var bar = document.createElement('div');
    bar.id = 'instbar'; bar.className = 'instbar';
    bar.innerHTML = '<button class="instbar__b">ثبّت الأبليكيشن على الشاشة الرئيسية</button>';
    document.body.appendChild(bar);
    bar.querySelector('.instbar__b').onclick = async function () {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        try { await deferredPrompt.userChoice; } catch (e) {}
        deferredPrompt = null;
        return;
      }
      var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
      var line = isIOS
        ? 'من زر المشاركة تحت (المربع اللي فيه سهم) ← اختار «إضافة إلى الشاشة الرئيسية» ← إضافة.'
        : 'من قايمة المتصفح (⋮) فوق ← اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».';
      modal('<div class="modal__card"><p style="font-size:14px;font-family:var(--text);line-height:2">' + esc(line) + '</p><button class="modal__close">تمام</button></div>');
    };
  }
  /* ================= TABS ================= */
  $('#tab-us').onclick = function () { switchTab('us'); };
  $('#tab-chat').onclick = function () { switchTab('chat'); };
  $('#tab-story').onclick = function () { switchTab('story'); };
  $('#tab-mem').onclick = function () { switchTab('mem'); };
  function switchTab(which) {
    $('#scr-us').hidden = which !== 'us';
    $('#tab-us').classList.toggle('on', which === 'us');
    if (which === 'us') renderUs();
    $('#scr-chat').hidden = which !== 'chat';
    $('#scr-story').hidden = which !== 'story';
    $('#scr-mem').hidden = which !== 'mem';
    $('#tab-chat').classList.toggle('on', which === 'chat');
    $('#tab-story').classList.toggle('on', which === 'story');
    $('#tab-mem').classList.toggle('on', which === 'mem');
    if (which === 'chat') { scrollDown(false); pingRead(); }
    else if (which === 'mem') { renderMem(); tryMusic(); }
    else tryMusic();
  }

  /* ================= BOOT ================= */
  function tokenFromUrl() {
    var h = location.hash || '', q = location.search || '';
    var m = h.match(/[#?&]adm=([A-Za-z0-9_-]+)/) || q.match(/[#?&]adm=([A-Za-z0-9_-]+)/);
    return m ? m[1] : '';
  }
  (async function boot() {
    try {
      var tk = tokenFromUrl();
      if (tk) {
        var ck = await sb.rpc('admin_check', { p_token: tk });
        if (ck.data === true) {
          state.adminToken = tk; localStorage.setItem('adm_token', tk);
          $('#boot').hidden = true; $('#gate').hidden = false; $('#app').hidden = true;
          showGate();
          openAdmin();
          return;
        }
      }
      var s = await sb.auth.getSession();
      state.session = s.data.session || null;
      if (state.session) { var rm = await sb.rpc('my_room'); if (rm.data) { await start(); return; } }
      showGate();
    } catch (e) { console.error(e); showGate('مش قادرة أوصل دلوقتي، اتأكد من النت'); }
  })();

  /* ===================================================================
     المية التانية (101–200) — كلها هنا. كل فيتشر رقمه في F2 وبيتفتح من تاب «أكتر».
     =================================================================== */
  var F2 = [], F2BY = {};
  function f2reg(id, t, g, open) { var f = { id: id, t: t, g: g, open: open }; F2.push(f); F2BY[id] = f; }
  var F2G = ['الرسايل', 'الذكريات والصور', 'ألعاب', 'بينا وعلاقتنا', 'أدوات الصور', 'الصوت', 'الخصوصية والأمان', 'الشكل', 'إدارة الأبلكيشن', 'ذكاء'];

  function f2ls(k, d) { try { var v = localStorage.getItem('b2_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function f2lss(k, v) { try { localStorage.setItem('b2_' + k, JSON.stringify(v)); } catch (e) {} }
  function f2who(m) { return m.sender === state.uid ? 'أنا' : ((state.partner && state.partner.name) || 'التاني'); }
  function f2txt(m) {
    var t = (m.body || '').trim();
    if (!t) t = m.kind === 'voice' ? '🎙️ فويس' : m.kind === 'photo' ? '📷 صورة' : m.kind === 'video' ? '🎬 فيديو' : m.kind === 'sticker' ? '🙂 ستيكر' : m.kind === 'listen' ? '🎵 أغنية' : (m.kind || 'رسالة');
    return t.replace(/\s+/g, ' ').slice(0, 70);
  }
  function f2ago(iso) {
    if (!iso) return '';
    var d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    if (d <= 0) return 'النهارده';
    if (d === 1) return 'امبارح';
    return 'من ' + nf.format(d) + ' يوم';
  }
  function f2sheet(title, sub) {
    var sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = '<div class="sheet__top"><div><div class="sheet__t">' + esc(title) + '</div>' + (sub ? '<div style="font-size:11.5px;color:var(--ink2);margin-top:2px">' + esc(sub) + '</div>' : '') + '</div><button class="sheet__x" aria-label="قفل">×</button></div><div class="sheet__body"></div>';
    document.body.appendChild(sh);
    sh.querySelector('.sheet__x').onclick = function () { sh.remove(); };
    return { el: sh, body: sh.querySelector('.sheet__body') };
  }
  function f2rows(list, labelFn, tapFn) {
    return list.map(function (m, i) {
      return '<div class="q__row"><button class="add" data-f2row="' + i + '" style="flex:1;text-align:right;display:block">' + esc(labelFn(m)) + '</button></div>';
    }).join('');
  }
  function f2wire(box, list, tapFn) {
    Array.prototype.forEach.call(box.querySelectorAll('[data-f2row]'), function (b) {
      b.onclick = function () { var m = list[parseInt(b.dataset.f2row, 10)]; if (m) tapFn(m); };
    });
  }

  /* ---------- CSS للمية التانية ---------- */
  var css2 = document.createElement('style');
  css2.textContent = '.pinbar{display:flex;align-items:center;gap:8px;padding:8px 14px;background:#fbf0f2;border-bottom:1px solid var(--line);font-size:12.5px;color:var(--rose2)}' +
    '.pinbar__t{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.pinbar__x{width:24px;height:24px;border-radius:50%;background:#f2dfe4;color:var(--rose2);flex:none}' +
    '.qrbar{display:flex;gap:8px;overflow-x:auto;padding:8px 12px 2px;-webkit-overflow-scrolling:touch}' +
    '.qrchip{flex:none;background:#f7e9ee;color:var(--rose2);border-radius:14px;padding:8px 14px;font-size:13px;white-space:nowrap}' +
    '.f2grp{font-size:12px;color:var(--gold);letter-spacing:.06em;margin:18px 2px 8px;font-weight:600}' +
    '.f2grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
    '.f2tile{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 12px;text-align:right;box-shadow:var(--shadow);display:flex;flex-direction:column;gap:4px;min-height:64px}' +
    '.f2tile:active{transform:scale(.98)}' +
    '.f2num{font-size:10px;color:var(--gold);letter-spacing:.06em}' +
    '.f2t{font-size:13.5px;color:var(--ink);font-weight:600;line-height:1.5}' +
    '.f2hint{font-size:11px;color:var(--ink2);line-height:1.7;margin:6px 2px 0}' +
    '.vp{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px;margin-bottom:10px}' +
    '.vp__p{width:40px;height:40px;border-radius:50%;background:#f7e9ee;color:var(--rose2);display:grid;place-items:center;flex:none}' +
    '.vp__i{flex:1;min-width:0}' +
    '.vp__t{font-size:12.5px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.vp__m{font-size:10.5px;color:var(--ink2);margin-top:2px}' +
    '.vprate{display:flex;gap:6px;margin:0 0 12px}' +
    '.vprate button{flex:1;border-radius:12px;padding:9px 0;font-size:12.5px;font-weight:600;background:#f7e9ee;color:var(--rose2)}' +
    '.vprate button.on{background:linear-gradient(135deg,var(--rose),var(--rose2));color:#fff}' +
    '.nrow{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin-bottom:10px}' +
    '.nrow__t{font-size:13px;color:var(--ink);line-height:1.8}' +
    '.nrow__m{font-size:10.5px;color:var(--ink2);margin-top:4px;display:flex;justify-content:space-between;gap:8px}' +
    '.nrow__b{display:flex;gap:8px;margin-top:8px}' +
    '.nrow__b button{border-radius:10px;padding:6px 12px;font-size:11.5px;font-weight:600;background:#f7e9ee;color:var(--rose2)}' +
    '.nrow__b .d{background:#fdeaea;color:#b34242}';
  document.head.appendChild(css2);

  /* ---------- تاب «أكتر» ---------- */
  (function f2tab() {
    var nav = document.querySelector('.tabs');
    if (!nav || document.getElementById('tab-more')) return;
    var b = document.createElement('button'); b.id = 'tab-more';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="6" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18" cy="12" r="1.3" fill="currentColor"/></svg><span>أكتر</span>';
    nav.appendChild(b);
    var app = document.getElementById('app');
    var sc = document.createElement('main');
    sc.className = 'screen'; sc.id = 'scr-more'; sc.hidden = true;
    sc.innerHTML = '<header class="top"><div><div class="top__title">أكتر</div><div class="top__sub" id="more-count"></div></div></header><div class="mem" id="more"></div>';
    app.insertBefore(sc, nav);
    b.onclick = function () { switchTab('more'); };
  })();

  function f2open(id) {
    var f = F2BY[id];
    if (!f) return;
    try { f.open(); } catch (e) { console.error('f2', id, e); toast('مش عارفة أفتحها'); }
  }

  function renderMore() {
    var box = document.getElementById('more');
    if (!box) return;
    var cnt = document.getElementById('more-count');
    if (cnt) cnt.textContent = nf.format(F2.length) + ' حاجة جديدة';
    var h = '<div style="margin:0 0 6px"><input id="more-q" type="text" placeholder="دوّر على حاجة… (ألبوم، فويس، ثيم)" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px 14px;font-size:15px;background:var(--card);outline:none" /></div>';
    F2G.forEach(function (g) {
      var items = F2.filter(function (f) { return f.g === g; });
      if (!items.length) return;
      h += '<div class="f2grp f2g" data-g="' + esc(g) + '">' + esc(g) + '</div><div class="f2grid">' + items.map(function (f) {
        return '<button class="f2tile" data-f="' + f.id + '" data-t="' + esc(f.t) + '"><span class="f2num">' + f.id + '</span><span class="f2t">' + esc(f.t) + '</span></button>';
      }).join('') + '</div>';
    });
    if (!F2.length) h = '<p class="f2hint">لسه بتتبني…</p>';
    box.innerHTML = h;
    var q = document.getElementById('more-q');
    if (q) q.oninput = function () {
      var v = (this.value || '').trim();
      var shown = 0;
      Array.prototype.forEach.call(box.querySelectorAll('.f2tile'), function (t) {
        var ok = !v || t.dataset.t.indexOf(v) >= 0 || t.textContent.indexOf(v) >= 0;
        t.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });
      Array.prototype.forEach.call(box.querySelectorAll('.f2g'), function (g) {
        var nx = g.nextElementSibling, any = false;
        while (nx && nx.classList.contains('f2grid')) { if (Array.prototype.some.call(nx.children, function (c) { return c.style.display !== 'none'; })) any = true; nx = nx.nextElementSibling; }
        g.style.display = any ? '' : 'none';
        if (g.nextElementSibling && g.nextElementSibling.classList.contains('f2grid')) g.nextElementSibling.style.display = any ? '' : 'none';
      });
    };
    Array.prototype.forEach.call(box.querySelectorAll('[data-f]'), function (t) {
      t.onclick = function () { f2open(parseInt(t.dataset.f, 10)); };
    });
  }

  /* ---------- 101 تثبيت رسالة ---------- */
  function paintPin() {
    var bar = document.getElementById('pinbar');
    var pin = state.kv && state.kv.pin;
    if (!pin) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'pinbar'; bar.className = 'pinbar';
      var msgs = document.getElementById('msgs');
      if (msgs && msgs.parentNode) msgs.parentNode.insertBefore(bar, msgs);
    }
    bar.innerHTML = '<span class="pinbar__t">📌 ' + esc(pin.body || '') + '</span><button class="pinbar__x" aria-label="شيل التثبيت">×</button>';
    bar.querySelector('.pinbar__x').onclick = async function (ev) {
      ev.stopPropagation();
      if (await setKv('pin', null)) { paintPin(); toast('اتشال التثبيت'); }
    };
    bar.onclick = function () {
      var el = pin.id ? document.querySelector('#msgs [data-id="' + pin.id + '"]') : null;
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
  }
  f2reg(101, 'تثبيت رسالة', 'الرسايل', function () {
    var s = f2sheet('تثبيت رسالة', 'بتظهر في شريط فوق الكلام للاتنين');
    function paint() {
      var pin = state.kv.pin || null;
      var h = '';
      if (pin) h += '<div class="card"><p class="card__t">المثبتة دلوقتي</p><p class="q__s">' + esc(pin.body || '') + '</p><button class="add" id="pn-off">شيل التثبيت</button></div>';
      h += '<div class="card"><p class="card__t">اختار رسالة</p><p class="q__s">آخر ٣٠ رسالة</p>' +
        (state.msgs.length ? f2rows(state.msgs.slice(-30).reverse(), function (m) { return f2who(m) + ': ' + f2txt(m); }) : '<p class="q__s">لسه مفيش رسايل</p>') + '</div>';
      s.body.innerHTML = h;
      var off = s.body.querySelector('#pn-off');
      if (off) off.onclick = async function () { if (await setKv('pin', null)) { paintPin(); paint(); toast('اتشال'); } };
      f2wire(s.body, state.msgs.slice(-30).reverse(), async function (m) {
        if (await setKv('pin', { id: m.id, body: f2txt(m).slice(0, 120), at: m.created_at })) { paintPin(); paint(); toast('اتثبتت'); }
      });
    }
    paint();
  });

  /* ---------- 102 أرشفة ---------- */
  function f2archIds() { return (state.kv && state.kv.arch && state.kv.arch.ids) || []; }
  function f2applyArchive() {
    var ids = f2archIds();
    if (!ids.length) return;
    var box = document.getElementById('msgs');
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('[data-id]'), function (el) {
      el.style.display = ids.indexOf(el.dataset.id) >= 0 ? 'none' : '';
    });
  }
  f2reg(102, 'أرشفة رسائل', 'الرسايل', function () {
    var s = f2sheet('أرشفة', 'المؤرشف بيتشال من الكلام عند الاتنين، وبيرجع من نفس الشاشة');
    function paint() {
      var ids = f2archIds();
      var arch = state.msgs.filter(function (m) { return ids.indexOf(m.id) >= 0; });
      var live = state.msgs.filter(function (m) { return ids.indexOf(m.id) < 0; });
      var h = '<div class="card"><p class="card__t">أرشف من آخر ٤٠</p>' +
        (live.length ? f2rows(live.slice(-40).reverse(), function (m) { return f2who(m) + ': ' + f2txt(m); }) : '<p class="q__s">مفيش رسايل</p>') + '</div>';
      h += '<div class="card"><p class="card__t">المؤرشف (' + nf.format(arch.length) + ')</p>' +
        (arch.length ? f2rows(arch.slice().reverse(), function (m) { return f2who(m) + ': ' + f2txt(m); }) : '<p class="q__s">مفيش حاجة مؤرشفة</p>') + '</div>';
      s.body.innerHTML = h;
      var liveList = live.slice(-40).reverse();
      f2wire(s.body, liveList, async function (m) {
        var cur = f2archIds().slice(); cur.push(m.id);
        if (await setKv('arch', { ids: cur })) { f2applyArchive(); paint(); toast('اتأرشفت'); }
      });
      var archBoxes = s.body.querySelectorAll('.card')[1];
      if (archBoxes) {
        Array.prototype.forEach.call(archBoxes.querySelectorAll('[data-f2row]'), function (b) {
          b.onclick = async function () {
            var m = arch.slice().reverse()[parseInt(b.dataset.f2row, 10)]; if (!m) return;
            var cur = f2archIds().filter(function (x) { return x !== m.id; });
            if (await setKv('arch', { ids: cur })) { f2applyArchive(); paint(); toast('رجعت'); }
          };
        });
      }
    }
    paint();
  });

  /* ---------- 103 ردود سريعة ---------- */
  function paintQR() {
    var old = document.getElementById('qrbar');
    if (old) old.remove();
    var on = f2ls('qron', 0);
    var list = (state.kv && state.kv.qr && state.kv.qr.list) || [];
    if (!on || !list.length) return;
    var comp = document.querySelector('#scr-chat .composer');
    if (!comp || !comp.parentNode) return;
    var bar = document.createElement('div'); bar.id = 'qrbar'; bar.className = 'qrbar';
    bar.innerHTML = list.slice(0, 10).map(function (t, i) { return '<button class="qrchip" data-qr="' + i + '">' + esc(t) + '</button>'; }).join('');
    comp.parentNode.insertBefore(bar, comp);
    Array.prototype.forEach.call(bar.querySelectorAll('[data-qr]'), function (b) {
      b.onclick = async function () {
        var t = list[parseInt(b.dataset.qr, 10)];
        if (!t) return;
        var ok = await askYes('أبعت «' + t + '»؟', 'ابعت');
        if (!ok) return;
        await insert(base('text', { body: t }));
        toast('اتبعتت');
      };
    });
  }
  f2reg(103, 'ردود سريعة', 'الرسايل', function () {
    var s = f2sheet('ردود سريعة', 'شريط جاهز فوق خانة الكتابة');
    function paint() {
      var on = f2ls('qron', 0);
      var list = (state.kv.qr && state.kv.qr.list) || [];
      s.body.innerHTML = '<div class="card"><p class="card__t">الشريط</p><p class="q__s">' + (on ? 'شغال — بيتفتح فوق خانة الكتابة' : 'مقفول') + '</p>' +
        '<button class="add" id="qr-on">' + (on ? 'اقفله' : 'شغّله') + '</button></div>' +
        '<div class="card"><p class="card__t">ردودك</p>' +
        (list.length ? list.map(function (t, i) { return '<div class="q__row"><span style="flex:1;font-size:13px">' + esc(t) + '</span><button class="q__del" data-qrd="' + i + '">×</button></div>'; }).join('') : '<p class="q__s">لسه مفيش ردود</p>') +
        '<button class="add" id="qr-add">ضيف رد</button></div>';
      s.body.querySelector('#qr-on').onclick = function () { f2lss('qron', on ? 0 : 1); paintQR(); paint(); };
      s.body.querySelector('#qr-add').onclick = async function () {
        var v = await askText('الرد', '');
        if (!v || !v.trim()) return;
        var cur = list.slice(); cur.push(v.trim().slice(0, 120));
        if (await setKv('qr', { list: cur })) { paintQR(); paint(); toast('اتضاف'); }
      };
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-qrd]'), function (b) {
        b.onclick = async function () {
          var cur = list.slice(); cur.splice(parseInt(b.dataset.qrd, 10), 1);
          if (await setKv('qr', { list: cur })) { paintQR(); paint(); }
        };
      });
    }
    paint();
  });

  /* ---------- 104 مسودة تتحفظ ---------- */
  function f2draftKey() { return 'b2_draft_' + (state.room || 'x'); }
  var f2draftT = null;
  document.addEventListener('input', function (e) {
    if (!e.target || e.target.id !== 'input') return;
    clearTimeout(f2draftT);
    var v = e.target.value;
    f2draftT = setTimeout(function () {
      try { if (v && v.trim()) localStorage.setItem(f2draftKey(), v); else localStorage.removeItem(f2draftKey()); } catch (er) {}
    }, 500);
  }, true);
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#btn-send') : null;
    if (!t) return;
    setTimeout(function () { try { localStorage.removeItem(f2draftKey()); } catch (er) {} }, 900);
  }, true);
  function f2restoreDraft() {
    try {
      var v = localStorage.getItem(f2draftKey());
      var inp = document.getElementById('input');
      if (v && inp && !inp.value) { inp.value = v; inp.dispatchEvent(new Event('input')); toast('رجعتلك المسودة اللي كنت كاتبها'); }
    } catch (e) {}
  }
  f2reg(104, 'مسودة تتحفظ', 'الرسايل', function () {
    var s = f2sheet('مسودة تتحفظ', 'الكلام اللي بتكتبه وبتقفل، بيرجع لوحده');
    function paint() {
      var v = '';
      try { v = localStorage.getItem(f2draftKey()) || ''; } catch (e) {}
      s.body.innerHTML = '<div class="card"><p class="card__t">المسودة المحفوظة</p><p class="q__s">' + (v ? esc(v) : 'مفيش مسودة دلوقتي') + '</p>' +
        (v ? '<div class="act"><button class="act__b" id="dr-in">حطها في الخانة</button><button class="act__b" id="dr-del">امسحها</button></div>' : '') +
        '<p class="f2hint">بتتحفظ على الجهاز ده بس، وبتتمسح لما تبعت.</p></div>';
      var a = s.body.querySelector('#dr-in'), d = s.body.querySelector('#dr-del');
      if (a) a.onclick = function () { var inp = document.getElementById('input'); if (inp) { inp.value = v; inp.focus(); } s.el.remove(); };
      if (d) d.onclick = function () { try { localStorage.removeItem(f2draftKey()); } catch (e) {} paint(); toast('اتمسحت'); };
    }
    paint();
  });

  /* ---------- 105 إرسال مجدول ---------- */
  function f2schedList() { return (state.kv && state.kv.sched && state.kv.sched.list) || []; }
  setInterval(async function () {
    if (!state.room || !state.kv) return;
    var list = f2schedList();
    if (!list.length) return;
    var now = Date.now(), changed = false;
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (s.sent || s.by !== state.uid) continue;
      if (new Date(s.at).getTime() <= now) {
        s.sent = true; changed = true;
        await insert(base('text', { body: s.body }));
        toast('اتبعتت الرسالة المجدولة');
      }
    }
    if (changed) await setKv('sched', { list: list });
  }, 20000);
  f2reg(105, 'إرسال مجدول', 'الرسايل', function () {
    var s = f2sheet('إرسال مجدول', 'بيتبعت لوحده في الوقت اللي تختاره');
    function paint() {
      var list = f2schedList();
      s.body.innerHTML = '<div class="card"><p class="card__t">رسالة جديدة</p>' +
        '<textarea id="sc-b" rows="3" placeholder="اكتب الرسالة"></textarea>' +
        '<input id="sc-at" type="datetime-local" style="margin-top:8px" />' +
        '<button class="add" id="sc-add" style="margin-top:10px">جدولها</button></div>' +
        '<div class="card"><p class="card__t">المجدول</p>' +
        (list.length ? list.map(function (x, i) {
          return '<div class="q__row"><span style="flex:1;font-size:12.5px">' + esc((x.body || '').slice(0, 50)) + '<br><span style="color:var(--ink2);font-size:10.5px">' + esc(new Date(x.at).toLocaleString('ar-EG')) + (x.sent ? ' · اتبعتت' : '') + '</span></span>' +
            (x.sent ? '' : '<button class="q__del" data-scd="' + i + '">×</button>') + '</div>';
        }).join('') : '<p class="q__s">مفيش حاجة مجدولة</p>') +
        '<p class="f2hint">بيتبعت لما الأبلكيشن يبقى مفتوح عند اللي جدولها. مفيش سيرفر بيبعت بدالك.</p></div>';
      s.body.querySelector('#sc-add').onclick = async function () {
        var b = (s.body.querySelector('#sc-b').value || '').trim();
        var at = s.body.querySelector('#sc-at').value;
        if (!b) return toast('اكتب الرسالة');
        if (!at) return toast('اختار الوقت');
        var cur = list.slice(); cur.push({ id: 's' + Date.now(), at: new Date(at).toISOString(), body: b.slice(0, 500), by: state.uid, sent: false });
        if (await setKv('sched', { list: cur })) { paint(); toast('اتجدولت'); }
      };
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-scd]'), function (x) {
        x.onclick = async function () {
          var cur = list.slice(); cur.splice(parseInt(x.dataset.scd, 10), 1);
          if (await setKv('sched', { list: cur })) paint();
        };
      });
    }
    paint();
  });

  /* ---------- 106 كتم الغرفة ---------- */
  var f2_playAlert = playAlert;
  playAlert = function () { if (f2ls('mute', 0)) return; return f2_playAlert.apply(null, arguments); };
  f2reg(106, 'كتم الغرفة', 'الرسايل', function () {
    var s = f2sheet('كتم الغرفة', 'بيمنع نغمة وصوت التنبيه جوّه الأبلكيشن');
    function paint() {
      var on = f2ls('mute', 0);
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (on ? 'مكتوم' : 'مش مكتوم') + '</p>' +
        '<p class="q__s">' + (on ? 'الأبلكيشن مش هيصوّت على الرسايل الجديدة.' : 'بتسمع التنبيه عادي.') + '</p>' +
        '<button class="add" id="mt">' + (on ? 'شيل الكتم' : 'اكتم') + '</button>' +
        '<p class="f2hint">ده بيمنع النغمة جوّه الأبلكيشن. الإشعار اللي جاي من برّه (على شاشة الموبايل) لسه بيوصل، لأنه بيتبعت من السيرفر.</p></div>';
      s.body.querySelector('#mt').onclick = function () { f2lss('mute', on ? 0 : 1); paint(); toast(on ? 'رجع الصوت' : 'اتكتم'); };
    }
    paint();
  });

  /* ---------- مشغل الفويس (107 · 108 · 159 · 160) ---------- */
  var f2vAudio = null, f2vRate = 1;
  function f2voiceMsgs() { return (state.msgs || []).filter(function (m) { return m.kind === 'voice' && m.media_path; }); }
  function f2stopVoice() { try { if (f2vAudio) { f2vAudio.pause(); f2vAudio = null; } } catch (e) {} }
  async function f2playVoice(m, onEnd) {
    f2stopVoice();
    var u = await mediaUrl(m.media_path);
    if (!u) return toast('الصوت مش موجود');
    var a = new Audio(u);
    a.playbackRate = f2vRate;
    f2vAudio = a;
    a.onended = function () { if (onEnd) onEnd(); };
    a.play().catch(function () { toast('مش عارفة أشغل الصوت'); });
    return a;
  }
  function f2voicePlayer(opt) {
    opt = opt || {};
    var s = f2sheet(opt.title || 'مشغل الفويس', opt.sub || '');
    var list = f2voiceMsgs().slice().reverse();
    var idx = 0;
    if (opt.speed) f2vRate = opt.speed;
    function paintRate() {
      return '<div class="vprate">' + [1, 1.25, 1.5, 2].map(function (r) {
        return '<button data-vr="' + r + '" class="' + (Math.abs(f2vRate - r) < 0.01 ? 'on' : '') + '">' + (r === 1 ? 'عادي' : r + '×') + '</button>';
      }).join('') + '</div>';
    }
    function paint() {
      if (!list.length) { s.body.innerHTML = '<p class="f2hint">لسه مفيش فويس في الغرفة.</p>'; return; }
      s.body.innerHTML = paintRate() +
        '<div class="act" style="margin-bottom:12px"><button class="act__b" id="vp-next">اللي بعده</button><button class="act__b" id="vp-stop">وقف</button></div>' +
        list.map(function (m, i) {
          return '<div class="vp"><button class="vp__p" data-vp="' + i + '">▶</button><div class="vp__i"><div class="vp__t">' + esc(m.body || 'فويس من غير كلام') + '</div>' +
            '<div class="vp__m">' + esc(f2who(m)) + ' · ' + f2ago(m.created_at) + ' · ' + dur(m.media_ms || 0) + '</div></div></div>';
        }).join('');
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-vr]'), function (b) {
        b.onclick = function () {
          f2vRate = parseFloat(b.dataset.vr);
          f2lss('vrate', f2vRate);
          if (f2vAudio) { try { f2vAudio.playbackRate = f2vRate; } catch (e) {} }
          paint();
        };
      });
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-vp]'), function (b) {
        b.onclick = function () { idx = parseInt(b.dataset.vp, 10); playCur(); };
      });
      s.body.querySelector('#vp-stop').onclick = function () { f2stopVoice(); toast('اتوقف'); };
      s.body.querySelector('#vp-next').onclick = function () { next(); };
    }
    function playCur() {
      var m = list[idx];
      if (!m) return;
      f2playVoice(m, function () { next(true); });
      toast('شغال ' + (f2vRate === 1 ? 'عادي' : f2vRate + '×'));
    }
    function next(auto) {
      if (idx + 1 >= list.length) { if (!auto) toast('دي آخر واحدة'); return; }
      idx++;
      var m = list[idx];
      f2playVoice(m, function () { next(true); });
    }
    paint();
  }
  f2reg(107, 'تشغيل الفويس ١.٥', 'الصوت', function () { f2vRate = 1.5; f2voicePlayer({ title: 'الفويس بسرعة ١.٥', sub: 'بيبدأ على ١.٥× وتقدر تغيّرها' }); });
  f2reg(108, 'تخطي للرسالة التالية', 'الصوت', function () { f2voicePlayer({ title: 'تخطي', sub: '«اللي بعده» بينقلك للفويس اللي بعده ويشغله' }); });

  /* ---------- 109 رسالة لملاحظة ---------- */
  function f2notes() { return (state.kv && state.kv.notes && state.kv.notes.list) || []; }
  f2reg(109, 'رسالة لملاحظة', 'الرسايل', function () {
    var s = f2sheet('رسالة لملاحظة', 'احفظ أي رسالة في قايمة ملاحظات');
    function paint() {
      var notes = f2notes();
      s.body.innerHTML = '<div class="card"><p class="card__t">اختار رسالة تحفظها</p>' +
        (state.msgs.length ? f2rows(state.msgs.slice(-30).reverse(), function (m) { return f2who(m) + ': ' + f2txt(m); }) : '<p class="q__s">مفيش رسايل</p>') + '</div>' +
        '<div class="card"><p class="card__t">ملاحظاتكم (' + nf.format(notes.length) + ')</p>' +
        (notes.length ? notes.slice().reverse().map(function (n) {
          return '<div class="nrow"><div class="nrow__t">' + esc(n.t) + '</div><div class="nrow__m"><span>' + esc(n.from || '') + ' · ' + f2ago(n.at) + '</span></div>' +
            '<div class="nrow__b"><button data-ns="' + n.id + '">ابعتها في الكلام</button><button class="d" data-nd="' + n.id + '">امسحها</button></div></div>';
        }).join('') : '<p class="q__s">لسه مفيش ملاحظات</p>') + '</div>';
      f2wire(s.body, state.msgs.slice(-30).reverse(), async function (m) {
        var cur = f2notes().slice();
        cur.push({ id: 'n' + Date.now(), t: f2txt(m).slice(0, 200), at: m.created_at || new Date().toISOString(), from: f2who(m) });
        if (await setKv('notes', { list: cur })) { paint(); toast('اتحفظت'); }
      });
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-nd]'), function (b) {
        b.onclick = async function () {
          var cur = f2notes().filter(function (x) { return x.id !== b.dataset.nd; });
          if (await setKv('notes', { list: cur })) paint();
        };
      });
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-ns]'), function (b) {
        b.onclick = async function () {
          var n = f2notes().filter(function (x) { return x.id === b.dataset.ns; })[0];
          if (!n) return;
          await insert(base('text', { body: n.t }));
          toast('اتبعتت');
        };
      });
    }
    paint();
  });

  /* ---------- 110 تنبيه القراءة ---------- */
  var f2prSeen = null;
  setInterval(function () {
    if (!state.room || !f2ls('readalert', 0)) return;
    var pr = state.partnerReadAt || null;
    if (pr && f2prSeen && pr !== f2prSeen) {
      var nm = (state.partner && state.partner.name) || 'التاني';
      toast('«' + nm + '» قريت الكلام');
      try { if (navigator.vibrate) navigator.vibrate(40); } catch (e) {}
    }
(function () {
  'use strict';
  var URL_ = 'https://ghfxifprjciospkulysa.supabase.co';
  var KEY_ = 'sb_publishable_4qtPKTTASQxtNNyoH-Ai3g_DK7oWo2W';
  var sb = window.supabase.createClient(URL_, KEY_, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var nf = new Intl.NumberFormat('ar-EG', { useGrouping: false });
  var HEART = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.7-9.4-9A5.3 5.3 0 0 1 12 6.3 5.3 5.3 0 0 1 21.4 12c-1.9 4.3-9.4 9-9.4 9z"/></svg>';

  var state = { uid: null, room: null, me: null, partner: null, story: null, msgs: [], urls: {}, opened: {}, isAdmin: false, session: null, kv: {} };

  /* ---------- tiny ui ---------- */
  function toast(t) { var h = document.createElement('div'); h.className = 'toast'; h.innerHTML = '<span></span>'; h.firstChild.textContent = t; document.body.appendChild(h); setTimeout(function () { h.remove(); }, 2200); }
  function modal(html) { var m = document.createElement('div'); m.className = 'modal'; m.innerHTML = html; m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.modal__close')) m.remove(); }); $('#modal-host').appendChild(m); return m; }
  function lightbox(src, m) {
    var l = document.createElement('div'); l.className = 'lightbox';
    var im = document.createElement('img'); im.src = src; l.appendChild(im);
    if (m && m.id) {
      var p = document.createElement('div'); p.className = 'lbx__panel';
      p.innerHTML = '<div class="lbx__c" id="lbx-c">بحمّل الكومنتات…</div>' +
        '<div class="lbx__row"><input id="lbx-in" placeholder="اكتب كومنت…" maxlength="200" /><button id="lbx-send">ابعته</button></div>';
      l.appendChild(p);
      var box = p.querySelector('#lbx-c');
      function paint(list) {
        if (!list.length) { box.innerHTML = '<div class="lbx__empty">لسه مفيش كومنت — اكتب أول واحد</div>'; return; }
        box.innerHTML = list.map(function (c) {
          return '<div class="lbx__cm"><b>' + esc(c.name || '') + '</b> ' + esc(c.body) + '</div>';
        }).join('');
        box.scrollTop = box.scrollHeight;
      }
      sb.from('photo_comments').select('name,body,created_at').eq('msg', m.id).order('created_at', { ascending: true }).then(function (r) { paint(r.data || []); });
      p.querySelector('#lbx-send').onclick = async function () {
        var inp = p.querySelector('#lbx-in'); var v = (inp.value || '').trim(); if (!v) return;
        inp.value = '';
        var r = await sb.from('photo_comments').insert({ room: state.room, msg: m.id, uid: state.uid, name: (state.me && state.me.name) || '', body: v });
        if (r.error) return toast('الكومنت مابعتش');
        var q = await sb.from('photo_comments').select('name,body,created_at').eq('msg', m.id).order('created_at', { ascending: true });
        paint(q.data || []);
      };
    }
    l.addEventListener('click', function (e) { if (e.target === l) l.remove(); });
    document.body.appendChild(l);
  }
  function hhmm(d) { try { return new Intl.DateTimeFormat('ar-EG', { hour: '2-digit', minute: '2-digit' }).format(d); } catch (e) { return d.toTimeString().slice(0, 5); } }
  function dayKey(d) { return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
  function dayLabel(d) { var t = new Date(), y = new Date(); y.setDate(y.getDate() - 1); if (dayKey(d) === dayKey(t)) return 'النهارده'; if (dayKey(d) === dayKey(y)) return 'امبارح'; try { return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' }).format(d); } catch (e) { return d.toLocaleDateString(); } }
  function dur(ms) { var s = Math.max(1, Math.round(ms / 1000)); var m = Math.floor(s / 60); return (m ? m + ':' : '') + String(s % 60).padStart(m ? 2 : 1, '0'); }

  /* ---------- media ---------- */
  function mediaUrl(path) {
    if (!path) return Promise.resolve('');
    if (state.urls[path]) return Promise.resolve(state.urls[path]);
    return sb.storage.from('media').createSignedUrl(path, 60 * 60 * 24).then(function (r) {
      if (r.data && r.data.signedUrl) { state.urls[path] = r.data.signedUrl; return r.data.signedUrl; }
      return '';
    });
  }
  function warmUrls(paths) {
    paths = paths.filter(function (p, i) { return p && !state.urls[p] && paths.indexOf(p) === i; });
    if (!paths.length) return Promise.resolve();
    return sb.storage.from('media').createSignedUrls(paths, 60 * 60 * 24).then(function (r) {
      (r.data || []).forEach(function (x) { if (x && x.signedUrl) state.urls[x.path] = x.signedUrl; });
    });
  }
  function shrink(file, max, q) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('blob')); }, 'image/jpeg', q);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('img')); };
      img.src = url;
    });
  }
  function upload(file, isImg, max, q) {
    return (isImg ? shrink(file, max || 1400, q || 0.76) : Promise.resolve(file)).then(function (blob) {
      var ext = isImg ? 'jpg' : (file.name && file.name.indexOf('.') > 0 ? file.name.split('.').pop().toLowerCase().slice(0, 5) : 'bin');
      var path = state.room + '/' + crypto.randomUUID() + '.' + ext;
      return sb.storage.from('media').upload(path, blob, { contentType: isImg ? 'image/jpeg' : (file.type || 'application/octet-stream') }).then(function (r) {
        if (r.error) throw r.error;
        state.urls[path] = URL.createObjectURL(blob);
        return path;
      });
    });
  }

  /* ---------- styles for injected ui ---------- */
  var css = document.createElement('style');
  css.textContent = `
  .sheet{position:fixed;inset:0;z-index:55;background:var(--cream);display:flex;flex-direction:column}
  .sheet__top{display:flex;align-items:center;justify-content:space-between;padding:calc(12px + env(safe-area-inset-top)) 16px 12px;border-bottom:1px solid var(--line);background:rgba(253,247,241,.95)}
  .sheet__t{font-family:var(--disp);font-size:22px;color:var(--rose2)}
  .sheet__x{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:#f5e7ea;color:var(--rose2);font-size:18px}
  .sheet__body{flex:1;overflow-y:auto;padding:18px 16px calc(20px + env(safe-area-inset-bottom))}
  .q{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:20px 18px;margin-bottom:14px;box-shadow:var(--shadow)}
  .q__t{font-family:var(--disp);font-size:21px;color:var(--rose2);margin:0 0 6px}
  .q__s{font-size:12.5px;color:var(--ink2);line-height:1.9;margin:0 0 14px}
  .q input[type=text],.q input[type=date],.q textarea{width:100%;border:1px solid var(--line);border-radius:14px;padding:12px 14px;font-size:16px;background:#fffdfa;outline:none}
  .q textarea{min-height:88px;resize:vertical;line-height:1.8}
  .q input:focus,.q textarea:focus{border-color:var(--rose3)}
  .q__row{display:flex;gap:8px;align-items:center;margin-bottom:8px}
  .q__row input{flex:1}
  .q__del{width:34px;height:34px;border-radius:50%;background:#f7e9ee;color:var(--rose2);display:grid;place-items:center;flex:none;font-size:16px}
  .add{display:inline-flex;align-items:center;gap:6px;background:#f7e9ee;color:var(--rose2);border-radius:12px;padding:9px 14px;font-size:13px;font-weight:600;margin-top:6px}
  .shot{width:100%;border-radius:16px;overflow:hidden;background:#f2e4da;aspect-ratio:4/3;display:grid;place-items:center;color:var(--ink2);font-size:13px;position:relative}
  .shot img{width:100%;height:100%;object-fit:cover;display:block}
  .shot--wide{aspect-ratio:4/5}
  .bar{display:flex;gap:10px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--line);background:rgba(253,247,241,.97)}
  .bar button{flex:1;border-radius:15px;padding:14px;font-size:15px;font-weight:600}
  .bar .primary{background:linear-gradient(135deg,var(--rose),var(--rose2));color:#fff;box-shadow:0 8px 20px rgba(141,61,78,.25)}
  .bar .ghost{background:#f4e7ea;color:var(--rose2);flex:0 0 96px}
  .prog{font-size:11.5px;color:var(--gold);letter-spacing:.14em;margin-bottom:10px}
  .code{font-family:ui-monospace,Menlo,monospace;font-size:24px;letter-spacing:.12em;color:var(--rose2);direction:ltr;text-align:center;background:#fbf0f2;border-radius:14px;padding:14px;margin:10px 0}
  .arow{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px 16px;margin-bottom:10px;box-shadow:var(--shadow)}
  .arow__l{font-size:14px;color:var(--ink);font-weight:600}
  .arow__m{font-size:11.5px;color:var(--ink2);margin-top:3px}
  .arow__b{display:flex;gap:8px;margin-top:10px}
  .arow__b button{border-radius:11px;padding:8px 14px;font-size:12.5px;font-weight:600;background:#f7e9ee;color:var(--rose2)}
  .arow__b .danger{background:#fdeaea;color:#b34242}
  .arow--off{opacity:.55}
  .gate__link{display:block;margin:18px auto 0;font-size:12.5px;color:var(--ink2);text-decoration:underline;background:none}
  .empty-cta{text-align:center;padding:30px 20px}
  .empty-cta h3{font-family:var(--disp);font-size:24px;color:var(--rose2);margin:0 0 8px;font-weight:400}
  .empty-cta p{font-size:13px;color:var(--ink2);line-height:2;margin:0 0 18px}
  .empty-cta button{background:linear-gradient(135deg,var(--rose),var(--rose2));color:#fff;border-radius:16px;padding:14px 26px;font-weight:600}
  `;
  document.head.appendChild(css);

  /* ================= GATE ================= */
  var gateCode = '';
  function gateHost() {
    var h = document.getElementById('gate-extra');
    if (!h) { h = document.createElement('div'); h.id = 'gate-extra'; $('#gate').appendChild(h); }
    return h;
  }
  function showGate(msg) {
    $('#boot').hidden = true; $('#gate').hidden = false; $('#app').hidden = true;
    $('#gate-form').hidden = true;
    var h = gateHost();
    h.innerHTML =
      '<form id="g1" class="gate__form" autocomplete="off">' +
      '<div class="field"><label>الكود اللي جالك</label><input id="g-code" type="text" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX" /></div>' +
      '<button class="gate__btn" type="submit">التالي</button><div class="gate__msg" id="g-msg"></div></form>' +
      '<p class="gate__note">الكود بيجي من صاحب الأبلكيشن، ومحدش يقدر يعمل كود لوحده.</p>' +
      '<a class="gate__link" id="g-nocode" target="_blank" rel="noopener" href="https://wa.me/201212332353?text=' + encodeURIComponent('السلام عليكم 👋\nعايز كود أبلكيشن بينا — أنا (اكتب اسمك هنا).\nاللينك: https://mostafahesham135.github.io/beina/') + '">مش معاك كود؟ اطلبه من هنا</a>' +
      '<button class="gate__link" id="g-owner">لوحة الأكواد</button>';
    if (msg) $('#g-msg').textContent = msg;
    $('#g1').onsubmit = async function (e) {
      e.preventDefault();
      var c = $('#g-code').value.trim().toUpperCase();
      if (!c) return;
      var r = await sb.rpc('check_code', { p_code: c });
      if (r.data !== 'ok') { $('#g-msg').textContent = r.data === 'revoked' ? 'الكود ده اتقفل' : r.data === 'full' ? 'المكان ده كامل' : 'الكود مش صح'; return; }
      gateCode = c;
      chooseRole();
    };
    $('#g-owner').onclick = async function () {
      var v = prompt('الصق لينك اللوحة بتاعك');
      if (!v) return;
      var m = v.match(/[#?&]adm=([A-Za-z0-9_-]+)/);
      var t = m ? m[1] : v.trim();
      var ok = await sb.rpc('admin_check', { p_token: t });
      if (ok.data !== true) { $('#g-msg').textContent = 'اللينك ده مش صح'; return; }
      state.adminToken = t; localStorage.setItem('adm_token', t); openAdmin();
    };
  }
  async function chooseRole() {
    var h = gateHost();
    h.innerHTML = '<p class="gate__note" style="margin:0 0 12px">لحظة…</p>';
    var names = [];
    try { var nr = await sb.rpc('code_names', { p_code: gateCode }); names = (nr.data || []).filter(Boolean); } catch (e) {}
    var two = names.length >= 2 ? names : ['الراجل', 'الست'];
    h.innerHTML =
      '<p class="gate__note" style="margin:0 0 12px">انت ' + esc(two[0]) + ' ولا ' + esc(two[1]) + '؟</p>' +
      '<div class="role"><button class="role__b" data-n="' + esc(two[0]) + '">' + esc(two[0]) + '</button>' +
      '<button class="role__b" data-n="' + esc(two[1]) + '">' + esc(two[1]) + '</button></div>' +
      '<div class="gate__msg" id="g-msg"></div>' +
      '<button class="gate__link" id="g-back">رجوع</button>';
    document.getElementById('g-back').onclick = function () { showGate(); };
    $$('.role__b', h).forEach(function (btn) {
      btn.onclick = async function () {
        var pick = btn.dataset.n;
        $$('.role__b', h).forEach(function (x) { x.disabled = true; });
        var msg = document.getElementById('g-msg');
        msg.textContent = 'بندخّلك…';
        try {
          var s = await sb.auth.getSession();
          if (!s.data.session) {
            var an = await sb.auth.signInAnonymously();
            if (an.error) { msg.textContent = 'مش قادرة أدخّلك، جرّب تاني'; $$('.role__b', h).forEach(function (x) { x.disabled = false; }); return; }
          }
          var r = await sb.rpc('join_room', { p_code: gateCode, p_pick: pick });
          if (r.data === 'taken') {
            var take = await askSeat(pick);
            if (!take) { msg.textContent = ''; $$('.role__b', h).forEach(function (x) { x.disabled = false; }); return; }
            r = await sb.rpc('join_room', { p_code: gateCode, p_pick: pick, p_force: true });
          }
          if (r.data === 'pin') {
            var pin = await askPin(pick);
            if (!pin) { msg.textContent = ''; $$('.role__b', h).forEach(function (x) { x.disabled = false; }); return; }
            r = await sb.rpc('join_room', { p_code: gateCode, p_pick: pick, p_force: true, p_pin: pin });
            if (r.data === 'pin') { msg.textContent = 'الرقم مش صح'; $$('.role__b', h).forEach(function (x) { x.disabled = false; }); return; }
          }
          var map = { bad: 'الكود مش صح', revoked: 'الكود ده اتقفل', full: 'المكان ده كامل', bad_pick: 'اختار من الاسمين', taken: 'الاسم ده اتاخد — انت التاني', no_auth: 'جرّب تاني' };
          if (r.data !== 'ok' && r.data !== 'already') {
            msg.textContent = map[r.data] || 'حصلت مشكلة';
            $$('.role__b', h).forEach(function (x) { x.disabled = false; });
            return;
          }
          localStorage.setItem('my_name', pick);
          await start();
        } catch (e) {
          console.error(e);
          msg.textContent = 'مش قادرة أوصل، اتأكد من النت';
          $$('.role__b', h).forEach(function (x) { x.disabled = false; });
        }
      };
    });
  }

  function askSeat(name) {
    return new Promise(function (resolve) {
      var m = modal('<div class="modal__card"><p>المقعد ده مشغول من جهاز تاني.<br>تاخده وتدخل انت؟</p>' +
        '<div class="act"><button class="act__b" id="seat-yes">خده</button><button class="act__b" id="seat-no">لأ</button></div></div>');
      m.querySelector('#seat-yes').onclick = function () { m.remove(); resolve(true); };
      m.querySelector('#seat-no').onclick = function () { m.remove(); resolve(false); };
    });
  }
  function askPin(name) {
    return new Promise(function (resolve) {
      var m = modal('<div class="modal__card"><p>المقعد ده مقفول بـ٤ أرقام.<br>اكتب رقم ' + esc(name) + ' اللي حطّته لما قفلت مقعدها.</p>' +
        '<input type="tel" id="pin-in" inputmode="numeric" maxlength="4" placeholder="٤ أرقام" style="width:100%;text-align:center;letter-spacing:8px;font-size:20px;padding:12px;border-radius:14px;border:1px solid #eadfe0;margin:6px 0 12px" />' +
        '<div class="act"><button class="act__b" id="pin-ok">تمام</button><button class="act__b" id="pin-no">لأ</button></div></div>');
      var inp = m.querySelector('#pin-in');
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 120);
      m.querySelector('#pin-ok').onclick = function () { var v = (inp.value || '').trim(); m.remove(); resolve(/^[0-9]{4}$/.test(v) ? v : null); };
      m.querySelector('#pin-no').onclick = function () { m.remove(); resolve(null); };
    });
  }
  function askText(title, val) {
    return new Promise(function (resolve) {
      var m = modal('<div class="modal__card"><p>' + esc(title) + '</p>' +
        '<textarea id="at-in" rows="3" style="width:100%;border:1px solid #eadfe0;border-radius:14px;padding:12px;font-size:15px;font-family:var(--text);margin:6px 0 12px;resize:none"></textarea>' +
        '<div class="act"><button class="act__b" id="at-ok">تمام</button><button class="act__b" id="at-no">لأ</button></div></div>');
      var inp = m.querySelector('#at-in'); inp.value = val || '';
      setTimeout(function () { try { inp.focus(); } catch (e) {} }, 120);
      m.querySelector('#at-ok').onclick = function () { var v = inp.value; m.remove(); resolve(v); };
      m.querySelector('#at-no').onclick = function () { m.remove(); resolve(null); };
    });
  }
  function askYes(title, yes) {
    return new Promise(function (resolve) {
      var m = modal('<div class="modal__card"><p>' + esc(title) + '</p>' +
        '<div class="act"><button class="act__b" id="ay-y">' + esc(yes || 'تمام') + '</button><button class="act__b" id="ay-n">لأ</button></div></div>');
      m.querySelector('#ay-y').onclick = function () { m.remove(); resolve(true); };
      m.querySelector('#ay-n').onclick = function () { m.remove(); resolve(false); };
    });
  }
  function gateMsg(t) { var m = document.getElementById('g-msg'); if (m) m.textContent = t || ''; }

  /* ================= ADMIN ================= */
  async function openAdmin() {
    var s = document.createElement('div'); s.className = 'sheet';
    s.innerHTML = '<div class="sheet__top"><div class="sheet__t">الأكواد</div><button class="sheet__x">×</button></div><div class="sheet__body" id="adm-body"></div>';
    document.body.appendChild(s);
    s.querySelector('.sheet__x').onclick = function () { s.remove(); };
    var body = s.querySelector('#adm-body');
    body.innerHTML = '<div style="text-align:center;padding:6px 0 14px"><button class="add" id="adm-link">انسخ لينك اللوحة</button><p class="q__s" style="margin-top:8px">اللينك ده هو مفتاحك. احفظه في المفضلة أو على الشاشة الرئيسية، وبلاش تبعته لحد.</p></div>' +
      '<div style="text-align:center;padding:0 0 12px"><button class="add" id="adm-pitch">شرح للعميل</button></div>' +
      '<div class="q"><p class="q__t">كود جديد</p><p class="q__s">اكتب اسمه واسمها زي ما هيبانوا في شاشة الدخول، وبعدين اعمل الكود.</p>' +
      '<input type="text" id="adm-na" placeholder="اسمه" maxlength="24" style="margin-bottom:8px" />' +
      '<input type="text" id="adm-nb" placeholder="اسمها" maxlength="24" />' +
      '<input type="text" id="adm-label" placeholder="اسم للكود عندك انت (مثلاً: أحمد وسارة)" maxlength="40" style="margin-top:8px" />' +
      '<div class="act" style="gap:8px;margin-top:8px"><button class="act__b" data-days="7">٧ أيام تجربة</button><button class="act__b" data-days="30">٣٠ يوم</button><button class="act__b" data-days="">بدون مدة</button></div>' +
      '<button class="add" id="adm-new" style="margin-top:12px">اعمل كود جديد</button><div id="adm-out"></div></div><div id="adm-list"></div>';
    body.querySelector('#adm-pitch').onclick = function () {
      var txt = 'بينا — أبليكيشن خاص ليكو انتو الاتنين 🤍\n\n• مكان مقفول عليكو انتو بس، مش على السوشيال ميديا.\n• رسايل وصور وفويس، وكل حاجة بتوصل في نفس اللحظة.\n• بيتثبت على الشاشة الرئيسية زي أي أبليكيشن.\n• رسايل حلوة بتوصلكو لوحدها، وألعاب وذكريات وعدّاد للأيام.\n• محدش يدخل غير بالكود اللي انت بتبعته، والغرفة مقفولة على مقعدين.\n\nالكود: ';
      var m = modal('<div class="modal__card"><p style="font-size:14px;line-height:1.7;white-space:pre-wrap" id="pitch-t"></p>' +
        '<div class="act"><a class="act__b" href="sell-page.html" target="_blank" rel="noopener" style="text-align:center;text-decoration:none">افتح صفحة الشرح</a><button class="act__b" id="pitch-copy">انسخ الشرح</button><a class="act__b" id="pitch-wa" target="_blank" rel="noopener" style="text-align:center;text-decoration:none">واتساب</a></div></div>');
      m.querySelector('#pitch-t').textContent = txt;
      m.querySelector('#pitch-copy').onclick = function () { navigator.clipboard.writeText(txt).then(function () { toast('اتنسخ'); }); };
      m.querySelector('#pitch-wa').href = 'https://wa.me/?text=' + encodeURIComponent(txt);
    };
    body.querySelector('#adm-link').onclick = function () {
      var u = 'https://mostafahesham135.github.io/beina/#adm=' + encodeURIComponent(state.adminToken);
      navigator.clipboard.writeText(u).then(function () { toast('اتنسخ — احفظه في مكان أمين'); }).catch(function () { prompt('انسخ اللينك ده', u); });
    };
    var pickDays = null;
    $$('[data-days]', body).forEach(function (b) {
      b.onclick = function () {
        pickDays = b.dataset.days ? parseInt(b.dataset.days, 10) : null;
        $$('[data-days]', body).forEach(function (x) { x.style.background = x === b ? '#f5e7ea' : ''; });
      };
    });
    body.querySelector('#adm-new').onclick = async function () {
      var label = body.querySelector('#adm-label').value.trim();
      var na = body.querySelector('#adm-na').value.trim();
      var nb = body.querySelector('#adm-nb').value.trim();
      if (!na || !nb) return toast('اكتب اسمه واسمها الأول');
      var r = await sb.rpc('admin_new_room', { p_token: state.adminToken, p_label: label, p_name_a: na, p_name_b: nb, p_days: pickDays });
      if (r.error) return toast('مش عارفة أعمل كود');
      var d = r.data;
      body.querySelector('#adm-out').innerHTML = '<div class="code">' + esc(d.code) + '</div><button class="add" id="adm-copy">انسخ الكود</button>';
      body.querySelector('#adm-copy').onclick = function () { navigator.clipboard.writeText(d.code).then(function () { toast('اتنسخ'); }); };
      body.querySelector('#adm-label').value = ''; body.querySelector('#adm-na').value = ''; body.querySelector('#adm-nb').value = '';
      loadAdminList(body);
    };
    loadAdminList(body);
  }
  async function loadAdminList(body) {
    var r = await sb.rpc('admin_list', { p_token: state.adminToken });
    var list = body.querySelector('#adm-list'); if (!list) return;
    var rows = r.data || [];
    if (!rows.length) { list.innerHTML = '<p class="q__s" style="text-align:center">لسه مفيش أكواد.</p>'; return; }
    list.innerHTML = rows.map(function (x) {
      var when = new Date(x.created_at);
      return '<div class="arow ' + (x.revoked_at ? 'arow--off' : '') + '">' +
        '<div class="arow__l">' + esc(x.label || 'بدون اسم') + '</div>' +
        '<div class="code" style="font-size:18px;padding:10px">' + esc(x.code) + '</div>' +
        '<div class="arow__m">' + nf.format(x.members) + ' داخل · ' + nf.format(x.msgs) + ' رسالة (' + nf.format(x.msgs7 || 0) + ' الأسبوع ده) · ' + esc(when.toLocaleDateString('ar-EG')) + (x.revoked_at ? ' · مقفول' : '') + '</div>' +
        (x.trial_until ? '<div class="arow__m" style="color:' + (new Date(x.trial_until) < new Date() ? '#b3261e' : '#1f7a4d') + '">' + (new Date(x.trial_until) < new Date() ? 'التجربة خلصت' : 'تجربة — فاضل ' + nf.format(Math.max(0, Math.ceil((new Date(x.trial_until) - new Date()) / 86400000))) + ' يوم') + '</div>' : '') +
        ((x.people || []).length ? '<div class="arow__m">' + (x.people || []).map(function (p) { return esc(p.name || '') + (p.email ? ' · ' + esc(p.email) : ''); }).join('<br>') + '</div>' : '') +
        '<div class="arow__b"><button data-copy="' + esc(x.code) + '">انسخ</button>' +
        '<a href="https://wa.me/?text=' + encodeURIComponent('دي دعوة أبلكيشن بينا 🤍\nكودكوا: ' + x.code + '\nhttps://mostafahesham135.github.io/beina/') + '" target="_blank" rel="noopener" style="border-radius:11px;padding:8px 14px;font-size:12.5px;font-weight:600;background:#e7f5ec;color:#1f7a4d;text-decoration:none">واتساب</a>' +

        '<button data-free="' + esc(x.id) + '">فاضي المقاعد</button>' +
        '<button class="' + (x.revoked_at ? '' : 'danger') + '" data-rev="' + esc(x.id) + '" data-on="' + (x.revoked_at ? '0' : '1') + '">' + (x.revoked_at ? 'رجّعه' : 'اقفله') + '</button></div></div>';
    }).join('');
    $$('[data-copy]', list).forEach(function (b) { b.onclick = function () { navigator.clipboard.writeText(b.dataset.copy).then(function () { toast('اتنسخ'); }); }; });
    $$('[data-reset]', list).forEach(function (b) {
      b.onclick = async function () {
        var pw = prompt('اكتب كلمة سر مؤقتة لـ ' + b.dataset.reset + ' (٦ حروف على الأقل)');
        if (!pw) return;
        var r = await sb.rpc('admin_reset_password', { p_token: state.adminToken, p_email: b.dataset.reset, p_new: pw });
        if (r.error) return toast('مش عارفة');
        toast(r.data === 'ok' ? 'اتغيرت — ابعتهاله' : r.data === 'short' ? 'قصيرة' : 'مفيش حساب بالإيميل ده');
      };
    });
    $$('[data-free]', list).forEach(function (b) {
      b.onclick = async function () {
        if (!confirm('أفاضي المقاعد التانية في المكان ده؟ الرسايل والصور هتفضل زي ما هي.')) return;
        var r = await sb.rpc('admin_free_seats', { p_token: state.adminToken, p_room: b.dataset.free });
        toast(r.error ? 'مش عارفة' : 'المقاعد فضيت');
        loadAdminList(body);
      };
    });
    $$('[data-rev]', list).forEach(function (b) {
      b.onclick = async function () {
        if (b.dataset.on === '1' && !confirm('تقفل الكود ده؟ اللي جواه مش هيقدروا يدخلوا تاني.')) return;
        await sb.rpc('admin_revoke', { p_token: state.adminToken, p_room: b.dataset.rev, p_on: b.dataset.on === '1' });
        loadAdminList(body);
      };
    });
  }

  /* ================= START ================= */
  async function start() {
    var u = await sb.auth.getUser();
    if (!u.data || !u.data.user) return showGate();
    state.uid = u.data.user.id;
    var rm = await sb.rpc('my_room');
    if (!rm.data) return showGate();
    state.room = rm.data;
    var mem = await sb.from('members').select('uid,name,alias');
    if (!mem.data || !mem.data.length) return showGate();
    state.me = mem.data.filter(function (m) { return m.uid === state.uid; })[0] || { name: '' };
    state.partner = mem.data.filter(function (m) { return m.uid !== state.uid; })[0] || null;
    try {
      var seen = localStorage.getItem('seen_partner');
      if (state.partner && seen && seen !== state.partner.uid) {
        await sb.from('messages').insert({ room: state.room, sender: state.partner.uid, sender_name: state.partner.name || '', kind: 'note', body: (state.partner.name || 'التاني') + ' دخل من جهاز جديد' });
      }
      if (state.partner) localStorage.setItem('seen_partner', state.partner.uid);
    } catch (e) {}
    try {
      var at = localStorage.getItem('adm_token');
      if (at) { var ac = await sb.rpc('admin_check', { p_token: at }); if (ac.data === true) state.adminToken = at; }
    } catch (e) {}

    $('#boot').hidden = true; $('#gate').hidden = true; $('#app').hidden = false;
    var sp = localStorage.getItem('look_splash');
    if (sp) {
      var spEl = document.createElement('div');
      spEl.className = 'splash';
      spEl.style.backgroundImage = 'url(' + sp + ')';
      document.body.appendChild(spEl);
      setTimeout(function () { spEl.remove(); }, 1400);
    }
    applyLook();
    paintTop();
    var st = await sb.from('story').select('data').eq('room', state.room).maybeSingle();
    state.story = (st.data && st.data.data) || null;
    try { var kvr = await sb.from('room_kv').select('key,value').eq('room', state.room); (kvr.data || []).forEach(function (r) { state.kv[r.key] = r.value; }); } catch (e) {}
    var srvEpoch = (state.kv.epoch && state.kv.epoch.n) || 0;
    var myEpoch = parseInt(localStorage.getItem('my_epoch') || '0', 10);
    if (myEpoch && srvEpoch !== myEpoch) {
      try { await sb.auth.signOut(); } catch (e) {}
      localStorage.removeItem('my_epoch');
      return showGate();
    }
    if (!myEpoch) localStorage.setItem('my_epoch', String(srvEpoch));
    if (!state.story || !hasStory(state.story)) { openBuilder('wizard'); }
    renderStory();
    await loadMsgs();
    subscribe(); joinPresence(); initMusic();
    pingRead();
    setTimeout(showInstall, 1200);
    setInterval(pollChat, 3500);
    pollChat();
    window.addEventListener('online', function () { flushOutbox(); loadMsgs(); });
    if (state.story && state.story.song) warmUrls([state.story.song]);
  }
  function paintTop() {
    var sub = $('#top-sub'); if (!sub) return;
    if (state.partnerTyping && state.partner) { sub.innerHTML = '<span class="dot"></span>بيكتب…'; return; }
    sub.innerHTML = state.partner ? 'بتتكلم مع <b>' + esc(state.partner.name) + '</b>' : 'مستني اللي هيدخل معاك';
  }
  function hasStory(s) {
    if (!s) return false;
    var n = s.names || [];
    return !!(n[0] || n[1] || (s.hero && s.hero.line) || (s.first && s.first.line) || (s.album && s.album.length) || (s.today && s.today.msgs && s.today.msgs.length));
  }

  /* ================= CHAT ================= */
  async function loadMsgs() {
    var r = await sb.from('messages').select('*').eq('room', state.room).order('created_at', { ascending: true }).limit(300);
    if (r.error) state.msgs = cachedMsgs();
    else { state.msgs = r.data || []; cacheMsgs(); }
    renderMsgs();
    try { paintSuggestions(); } catch (e) {}
    try { paintAvatars(); } catch (e) {}
    try { keepPushAlive(); } catch (e) {}
    warmUrls(state.msgs.map(function (m) { return m.media_path; }));
    scrollDown(false);
    paintReads();
    renderStrip();
  }
  function renderMsgs() {
    var box = $('#msgs'); box.innerHTML = '';
    var q = (state.searchQ || '').trim();
    var nowT = Date.now();
    var alive = state.msgs.filter(function (m) { return !m.expires_at || new Date(m.expires_at).getTime() > nowT; });
    var list = q ? alive.filter(function (m) { return (m.body || '').indexOf(q) >= 0; }) : alive;
    if (q && !list.length) { box.innerHTML = '<div class="empty"><b>مفيش رسالة فيها «' + esc(q) + '»</b>جرّب كلمة تانية.</div>'; return; }
    if (!state.msgs.length) { box.innerHTML = '<div class="empty"><b>لسه مفيش كلام</b>ابعت أول كلمة… هي هتيجي هنا على طول.</div>'; return; }
    var last = '';
    list.forEach(function (m) {
      var d = new Date(m.created_at), k = dayKey(d);
      if (!q && k !== last) { last = k; var s = document.createElement('div'); s.className = 'day'; s.textContent = dayLabel(d); box.appendChild(s); }
      box.appendChild(bubble(m));
    });
  }
  function playIcon() { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>'; }
  function bubble(m) {
    if (m.kind === 'sticker') {
      var st = document.createElement('div');
      st.className = 'bst';
      st.dataset.id = m.id;
      if (m.media_path) {
        var si = document.createElement('img');
        si.className = 'bst__img'; si.alt = '';
        mediaUrl(m.media_path).then(function (u) { if (u) si.src = u; });
        si.addEventListener('click', function (ev) { ev.stopPropagation(); if (si.src) lightbox(si.src); });
        st.appendChild(si);
      } else {
        st.textContent = m.body || '💗';
      }
      longPress(st, function () { msgActions(m); });
      return st;
    }
    if (m.kind === 'listen') {
      var lc = document.createElement('div'); lc.className = 'bgift';
      lc.innerHTML = '<div class="bgift__t">🎧 نسمع مع بعض</div><div class="bgift__n"></div>';
      lc.querySelector('.bgift__n').textContent = 'أغنية مشتركة';
      var lb = document.createElement('button');
      lb.className = 'bgift__l'; lb.textContent = 'شغّلها مع بعض';
      lb.onclick = function () { startShared(m.body); };
      lc.appendChild(lb);
      return lc;
    }
    if (m.kind === 'guess') {
      var gq = document.createElement('div'); gq.className = 'bgift'; gq.dataset.id = m.id;
      try { var GG = JSON.parse(m.body || '{}'); } catch (e) { var GG = {}; }
      var gt = document.createElement('div'); gt.className = 'bgift__t'; gt.textContent = '🖼️ خمن الصورة';
      gq.appendChild(gt);
      var gi = document.createElement('img');
      gi.style.cssText = 'width:100%;border-radius:12px;filter:blur(14px);margin:6px 0';
      mediaUrl(GG.p).then(function (u) { if (u) gi.src = u; });
      gq.appendChild(gi);
      var gb2 = document.createElement('button'); gb2.className = 'act__b'; gb2.textContent = 'شوفها';
      gb2.onclick = function () {
        gi.style.filter = 'none';
        if (GG.a) { var an = document.createElement('div'); an.className = 'bgift__n'; an.textContent = 'الجواب: ' + GG.a; gq.appendChild(an); }
        gb2.remove();
      };
      gq.appendChild(gb2);
      return gq;
    }
    if (m.kind === 'q20') {
      var q2e = document.createElement('div'); q2e.className = 'bgift'; q2e.dataset.id = m.id;
      try { var QQ = JSON.parse(m.body || '{}'); } catch (e) { var QQ = {}; }
      var qt2 = document.createElement('div'); qt2.className = 'bgift__t'; qt2.textContent = '❓ ٢٠ سؤال';
      q2e.appendChild(qt2);
      var qb2 = document.createElement('div'); qb2.className = 'bgift__n';
      qb2.textContent = 'فاضل ' + nf.format(QQ.left == null ? 20 : QQ.left) + ' سؤال — اسألوا بعض وأهو/هي يرد بـ«أيوة» أو «لأ»';
      q2e.appendChild(qb2);
      if ((QQ.left == null ? 20 : QQ.left) > 0) {
        var qbtn = document.createElement('button'); qbtn.className = 'act__b'; qbtn.textContent = 'سألت سؤال';
        qbtn.onclick = async function () {
          var nq = { left: (QQ.left == null ? 20 : QQ.left) - 1 };
          var r = await sb.from('messages').update({ body: JSON.stringify(nq) }).eq('id', m.id);
          if (r.error) return toast('مش عارفة أحدّث');
          m.body = JSON.stringify(nq);
          var el3 = document.querySelector('[data-id="' + m.id + '"]'); if (el3) el3.replaceWith(bubble(m));
        };
        q2e.appendChild(qbtn);
      }
      return q2e;
    }
    if (m.kind === 'poll') {
      var pe = document.createElement('div'); pe.className = 'bgift'; pe.dataset.id = m.id;
      try { var P = JSON.parse(m.body || '{}'); } catch (e) { var P = {}; }
      var pt = document.createElement('div'); pt.className = 'bgift__t'; pt.textContent = '🗳️ تصويت';
      pe.appendChild(pt);
      var pq = document.createElement('div'); pq.className = 'bgift__n'; pq.textContent = P.q || '';
      pe.appendChild(pq);
      var votes = P.votes || {};
      var opts = P.opts || [];
      var my = votes[state.uid];
      opts.forEach(function (o, i) {
        var n = Object.keys(votes).filter(function (k) { return votes[k] === i; }).length;
        var b2 = document.createElement('button');
        b2.className = 'act__b'; b2.style.cssText = 'display:block;width:100%;text-align:start;margin-top:6px;' + (my === i ? 'background:#f5e7ea' : '');
        b2.textContent = o + '  (' + nf.format(n) + ')';
        b2.onclick = async function () {
          var nv = Object.assign({}, votes); nv[state.uid] = i;
          var r = await sb.from('messages').update({ body: JSON.stringify({ q: P.q, opts: opts, votes: nv }) }).eq('id', m.id);
          if (r.error) return toast('مش عارفة أسجل');
          m.body = JSON.stringify({ q: P.q, opts: opts, votes: nv });
          var el4 = document.querySelector('[data-id="' + m.id + '"]'); if (el4) el4.replaceWith(bubble(m));
        };
        pe.appendChild(b2);
      });
      return pe;
    }
    if (m.kind === 'quiz') {
      var qe = document.createElement('div'); qe.className = 'bgift'; qe.dataset.id = m.id;
      try { var Q = JSON.parse(m.body || '{}'); } catch (e) { var Q = {}; }
      var qt = document.createElement('div'); qt.className = 'bgift__t';
      qt.textContent = Q.title || '💭 مين أكتر';
      qe.appendChild(qt);
      var qb = document.createElement('div'); qb.className = 'bgift__n'; qb.textContent = Q.q || '';
      qe.appendChild(qb);
      var mineQ = m.sender === state.uid;
      var myK = mineQ ? 'a' : 'b', oK = mineQ ? 'b' : 'a';
      var names = Q.opts || Q.names || [];
      var saveQ = async function (nq) {
        var r = await sb.from('messages').update({ body: JSON.stringify(nq) }).eq('id', m.id);
        if (r.error) return toast('مش عارفة أحفظ');
        m.body = JSON.stringify(nq);
        var elq = document.querySelector('[data-id="' + m.id + '"]'); if (elq) elq.replaceWith(bubble(m));
      };
      if (!Q[myK]) {
        var rowq = document.createElement('div'); rowq.className = 'act'; rowq.style.marginTop = '8px';
        names.forEach(function (nm) {
          var bq = document.createElement('button'); bq.className = 'act__b'; bq.textContent = nm;
          bq.onclick = function () { var nq = Object.assign({}, Q); nq[myK] = nm; saveQ(nq); };
          rowq.appendChild(bq);
        });
        qe.appendChild(rowq);
      } else if (!Q[oK]) {
        qb.textContent = (Q.q || '') + ' — اخترت ' + Q[myK] + '، مستنيين التاني';
      } else {
        var same = Q[myK] === Q[oK];
        qb.textContent = (Q.q || '') + ' — ' + (Q.t === 'tf'
          ? ('انت قلت ' + Q[myK] + ' والتاني ' + Q[oK] + ' · الصح: ' + Q.answer)
          : (Q.t === 'who'
          ? (same ? 'انتو الاتنين صح: ' + Q.answer : 'انت ' + Q[myK] + ' والتاني ' + Q[oK] + ' · الصح: ' + Q.answer)
          : (same ? 'انتو الاتنين اخترتوا ' + Q[myK] : 'انت ' + Q[myK] + ' والتاني ' + Q[oK])));
      }
      return qe;
    }
    if (m.kind === 'game') {
      var ge = document.createElement('div'); ge.className = 'bgift'; ge.dataset.id = m.id;
      try { var G = JSON.parse(m.body || '{}'); } catch (e) { var G = {}; }
      var title = document.createElement('div'); title.className = 'bgift__t';
      title.textContent = G.g === 'num' ? '🎯 خمن الرقم' : '✊✋✌️ حجر ورقة مقص';
      ge.appendChild(title);
      var bodyEl = document.createElement('div'); bodyEl.className = 'bgift__n';
      ge.appendChild(bodyEl);
      var mine2 = m.sender === state.uid;
      var save = async function (ng) {
        var r = await sb.from('messages').update({ body: JSON.stringify(ng) }).eq('id', m.id);
        if (r.error) return toast('مش عارفة أحفظ اللعبة');
        m.body = JSON.stringify(ng);
        var el2 = document.querySelector('[data-id="' + m.id + '"]'); if (el2) el2.replaceWith(bubble(m));
      };
      if (G.g === 'rps') {
        var myKey = mine2 ? 'a' : 'b', oKey = mine2 ? 'b' : 'a';
        var emo = { rock: '✊', paper: '✋', scis: '✌️' };
        if (!G[myKey]) {
          bodyEl.textContent = 'اختار بسرعة — التاني مش هيشوف غير لما تختاروا انتو الاتنين';
          var row = document.createElement('div'); row.className = 'act'; row.style.marginTop = '8px';
          ['rock', 'paper', 'scis'].forEach(function (c) {
            var b = document.createElement('button'); b.className = 'act__b'; b.textContent = emo[c];
            b.onclick = function () { var ng = Object.assign({}, G); ng[myKey] = c; save(ng); };
            row.appendChild(b);
          });
          ge.appendChild(row);
        } else if (!G[oKey]) {
          bodyEl.textContent = 'اخترت ' + emo[G[myKey]] + ' — مستنيين التاني…';
        } else {
          var w = { rock: 'scis', paper: 'rock', scis: 'paper' };
          var res = G[myKey] === G[oKey] ? 'تعادل!' : (w[G[myKey]] === G[oKey] ? 'كسبت 🎉' : 'خسرت 😅');
          bodyEl.textContent = 'انت ' + emo[G[myKey]] + ' · هو/هي ' + emo[G[oKey]] + ' — ' + res;
        }
      } else {
        if (!G.secret) {
          bodyEl.textContent = mine2 ? 'اختار رقم من ١ لـ١٠٠ وسيبه للتاني يخمن' : 'مستنيين صاحب اللعبة يختار رقم';
          if (mine2) {
            var pb = document.createElement('button'); pb.className = 'act__b'; pb.textContent = 'اختار رقم';
            pb.onclick = async function () {
              var v = await askText('الرقم السري (١-١٠٠)', '');
              var n = parseInt(v, 10); if (!(n >= 1 && n <= 100)) return toast('رقم من ١ لـ١٠٠');
              var ng = Object.assign({}, G); ng.secret = n; ng.guesses = []; save(ng);
            };
            ge.appendChild(pb);
          }
        } else {
          var gs = G.guesses || [];
          bodyEl.textContent = gs.length ? gs.map(function (x) { return x.n + (x.h === 0 ? ' ✅' : x.h > 0 ? ' ⬆️' : ' ⬇️'); }).join(' · ') : 'ابدأ تخمن';
          if (!mine2 && !(gs.length && gs[gs.length - 1].h === 0)) {
            var gb = document.createElement('button'); gb.className = 'act__b'; gb.textContent = 'خمن';
            gb.onclick = async function () {
              var v = await askText('تخمينك (١-١٠٠)', '');
              var n = parseInt(v, 10); if (!(n >= 1 && n <= 100)) return toast('رقم من ١ لـ١٠٠');
              var ng = Object.assign({}, G); ng.guesses = (G.guesses || []).concat([{ n: n, h: n === G.secret ? 0 : (n < G.secret ? 1 : -1) }]);
              save(ng);
            };
            ge.appendChild(gb);
          }
        }
      }
      return ge;
    }
    if (m.kind === 'gift') {
      var gf = document.createElement('div'); gf.className = 'bgift';
      gf.innerHTML = '<div class="bgift__t">🎵 هدية</div><div class="bgift__n"></div>';
      gf.querySelector('.bgift__n').textContent = m.body || '';
      var gl = document.createElement('a');
      gl.href = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(m.body || '');
      gl.target = '_blank'; gl.rel = 'noopener'; gl.className = 'bgift__l'; gl.textContent = 'دوس تسمعها';
      gf.appendChild(gl);
      return gf;
    }
    if (m.kind === 'note') {
      var ne = document.createElement('div');
      ne.className = 'bnote';
      ne.innerHTML = '<div class="bnote__c">' + esc(m.body || '') + '</div>';
      return ne;
    }
    var mine = m.sender === state.uid || (!!state.me && ((state.me.alias && m.sender_name === state.me.alias) || (state.me.name && m.sender_name === state.me.name))), el = document.createElement('div');
    el.className = 'b ' + (mine ? 'b--out' : 'b--in') + (m.kind !== 'text' ? ' b--media' : '');
    el.dataset.id = m.id;
    if (m.reply_id) {
      var q = null;
      for (var qi = 0; qi < state.msgs.length; qi++) { if (state.msgs[qi].id === m.reply_id) { q = state.msgs[qi]; break; } }
      var rq = document.createElement('div'); rq.className = 'b__q';
      var who = q ? (q.sender === state.uid ? 'انت' : (q.sender_name || '')) : '';
      var what = q ? (q.body || (q.kind === 'photo' ? 'صورة' : 'رسالة صوتية')) : 'رسالة';
      rq.textContent = (who ? who + ': ' : '') + String(what).slice(0, 60);
      el.appendChild(rq);
    }
    if (m.expires_at) { var ck = document.createElement('span'); ck.className = 'b__van'; ck.textContent = '⏱'; ck.title = 'بتختفي'; el.appendChild(ck); }
    if (m.kind === 'text') {
      var bd = document.createElement('span'); bd.className = 'b__body'; bd.textContent = m.body || '';
      el.appendChild(bd);
    } else if (m.kind === 'photo') {
      var img = document.createElement('img'); img.alt = ''; img.loading = 'lazy';
      img.style.minHeight = '120px'; img.style.background = 'rgba(0,0,0,.05)';
      el.appendChild(img);
      mediaUrl(m.media_path).then(function (u) { if (u) img.src = u; });
      el.addEventListener('click', function (ev) { if (img.src && !ev.defaultPrevented) lightbox(img.src, m); });
    } else if (m.kind === 'video') {
      var vid = document.createElement('video');
      vid.controls = true; vid.playsInline = true; vid.preload = 'metadata';
      vid.style.cssText = 'max-width:240px;border-radius:16px;display:block';
      el.appendChild(vid);
      mediaUrl(m.media_path).then(function (u) { if (u) vid.src = u; });
    } else {
      var wrap = document.createElement('div'); wrap.className = 'voice';
      var bars = '<div class="voice__bars">';
      for (var i = 0; i < 16; i++) bars += '<i style="height:' + (7 + ((i * 7) % 17)) + 'px"></i>';
      wrap.innerHTML = '<button class="voice__btn" aria-label="تشغيل">' + playIcon() + '</button>' + bars + '</div><span class="voice__time">' + dur(m.media_ms || 0) + '</span>';
      el.appendChild(wrap);
      if (m.body) { var tr = document.createElement('div'); tr.className = 'voice__tr'; tr.textContent = m.body; el.appendChild(tr); }
      var audio = null;
      wrap.querySelector('.voice__btn').addEventListener('click', async function (ev) {
        ev.stopPropagation();
        var btn = this;
        if (!audio) { var u2 = await mediaUrl(m.media_path); if (!u2) return toast('الصوت مش موجود'); audio = new Audio(u2); audio.onended = function () { btn.innerHTML = playIcon(); }; }
        if (audio.paused) { audio.play(); btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'; }
        else { audio.pause(); btn.innerHTML = playIcon(); }
      });
    }
    if (m.reaction) { var rc = document.createElement('span'); rc.className = 'b__rc'; rc.textContent = m.reaction; el.appendChild(rc); }
    if (m.pending) { var pd = document.createElement('span'); pd.className = 'b__pend'; pd.textContent = '⏳'; el.appendChild(pd); }
    var t = document.createElement('span'); t.className = 'b__t'; t.textContent = hhmm(new Date(m.created_at));
    if (mine) { var tk = document.createElement('i'); tk.className = 'tick'; t.appendChild(tk); }
    el.appendChild(t);
    longPress(el, function () { msgActions(m); });
    return el;
  }
  function scrollDown(smooth) { var b = $('#msgs'); requestAnimationFrame(function () { b.scrollTo({ top: b.scrollHeight, behavior: smooth === false ? 'auto' : 'smooth' }); }); }
  function playAlert() {
    var p = localStorage.getItem('alert_sound');
    if (!p) return;
    mediaUrl(p).then(function (u) { if (u) { try { new Audio(u).play().catch(function () {}); } catch (e) {} } });
  }
  function addMsg(m) {
    if (state.msgs.some(function (x) { return x.id === m.id; })) return;
    state.msgs.push(m);
    var box = $('#msgs'); if (box.querySelector('.empty')) box.innerHTML = '';
    var d = new Date(m.created_at), sep = $$('.day', box).pop();
    if (!sep || sep.textContent !== dayLabel(d)) { var s = document.createElement('div'); s.className = 'day'; s.textContent = dayLabel(d); box.appendChild(s); }
    box.appendChild(bubble(m)); scrollDown(true);
    cacheMsgs();
    renderStrip();
    try { paintSuggestions(); } catch (e) {}
    try { paintAvatars(); } catch (e) {}
    if (m.sender !== state.uid) { pingRead(); try { playAlert(); } catch (e) {} }
  }
  function subscribe() {
    sb.channel('r-' + state.room)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'room=eq.' + state.room }, function (p) { if (p.new) addMsg(p.new); })
      .subscribe();
  }
  function joinPresence() {
    try {
      var ch = sb.channel('p-' + state.room, { config: { presence: { key: state.uid } } });
      ch.on('presence', { event: 'sync' }, function () {
        var st = ch.presenceState(), others = Object.keys(st).filter(function (k) { return k !== state.uid; });
        if (others.length && state.partner) $('#top-sub').innerHTML = '<span class="dot"></span>معاك دلوقتي · <b>' + esc(state.partner.name) + '</b>';
        else paintTop();
      }).subscribe(function (s) { if (s === 'SUBSCRIBED') ch.track({ at: Date.now() }); });
    } catch (e) {}
  }
  async function insert(row) {
    var r = await sb.from('messages').insert(row).select().single();
    if (r.error) {
      if (navigator.onLine === false) {
        var q = JSON.parse(localStorage.getItem('outbox') || '[]'); q.push(row); localStorage.setItem('outbox', JSON.stringify(q));
        var fake = Object.assign({}, row, { id: 'p-' + Date.now(), created_at: new Date().toISOString(), pending: true });
        addMsg(fake); toast('مفيش نت — هتتبعت أول ما يرجع'); return fake;
      }
      toast('مبعتتش، جرّب تاني'); console.error(r.error); return null;
    }
    addMsg(r.data); notifyPartner(r.data.id); return r.data;
  }
  async function flushOutbox() {
    var q = JSON.parse(localStorage.getItem('outbox') || '[]');
    if (!q.length) return;
    localStorage.setItem('outbox', '[]');
    var ok = 0;
    for (var i = 0; i < q.length; i++) {
      var r = await sb.from('messages').insert(q[i]).select().single();
      if (r.data) { ok++; addMsg(r.data); }
    }
    if (ok) toast('اتبعت اللي كان مستني');
  }
  function cacheMsgs() { try { localStorage.setItem('msgs_' + state.room, JSON.stringify(state.msgs.filter(function (m) { return !m.pending; }).slice(-200))); } catch (e) {} }
  function cachedMsgs() { try { return JSON.parse(localStorage.getItem('msgs_' + state.room) || '[]'); } catch (e) { return []; } }
  function base(kind, extra) { return Object.assign({ room: state.room, sender: state.uid, sender_name: state.me.name, kind: kind, reply_id: state.replyTo ? state.replyTo.id : null }, extra || {}); }

  $('#input').addEventListener('input', function () { this.style.height = 'auto'; this.style.height = Math.min(this.scrollHeight, 110) + 'px'; $('#btn-send').disabled = !this.value.trim(); });
  $('#btn-send').addEventListener('click', async function () {
    var v = $('#input').value.trim(); if (!v) return;
    $('#input').value = ''; $('#input').style.height = 'auto'; $('#btn-send').disabled = true;
    await insert(base('text', { body: v }));
    if (HARSH.some(function (w) { return v.indexOf(w) >= 0; })) toast('الكلام ده ممكن يزعّل — متأكد؟');
    setReply(null);
  });
  var STICKERS = ['💗','😍','🥰','😘','🤍','💞','🌹','🌙','🫶','😂','🥺','😴','🍫','☕','🐣','💌','✨','🫂','😻','🌷','🎶','🧿'];
  $('#btn-sticker').addEventListener('click', function () {
    var s = document.createElement('div'); s.className = 'sheet';
    s.innerHTML = '<div class="sheet__top"><div class="sheet__t">ستيكرات</div><button class="sheet__x">×</button></div><div class="sheet__body" id="stk-body"></div>';
    document.body.appendChild(s);
    s.querySelector('.sheet__x').onclick = function () { s.remove(); };
    var body = s.querySelector('#stk-body');
    var grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(5,1fr);gap:8px';
    STICKERS.forEach(function (em) {
      var b = document.createElement('button');
      b.textContent = em; b.style.cssText = 'font-size:34px;line-height:1;padding:10px 0;border-radius:16px;background:#fffaf5;border:1px solid var(--line)';
      b.onclick = async function () {
        s.remove();
        await insert(base('sticker', { body: em }));
      };
      grid.appendChild(b);
    });
    body.appendChild(grid);
    var own = document.createElement('button');
    own.className = 'add'; own.style.marginTop = '14px'; own.textContent = 'ستيكر من صورة عندك';
    own.onclick = function () { s.remove(); var f = document.getElementById('file-sticker'); if (f) f.click(); };
    body.appendChild(own);

    var oldv = document.createElement('button');
    oldv.className = 'add'; oldv.style.marginTop = '8px'; oldv.textContent = 'ابعت فويس قديم تاني';
    oldv.onclick = async function () {
      var vs = state.msgs.filter(function (m) { return m.kind === 'voice' && m.media_path; });
      if (!vs.length) return toast('لسه مفيش فويس قديم');
      s.remove();
      var pick = vs[Math.floor(Math.random() * vs.length)];
      await insert(base('voice', { media_path: pick.media_path, media_mime: pick.media_mime, media_ms: pick.media_ms || 0, body: pick.body || '' }));
    };
    body.appendChild(oldv);

    var gift = document.createElement('button');
    gift.className = 'add'; gift.style.marginTop = '8px'; gift.textContent = 'هدية أغنية';
    gift.onclick = async function () {
      s.remove();
      var nm = await askText('اسم الأغنية اللي عايز تبعتها هدية', '');
      if (!nm || !nm.trim()) return;
      await insert(base('gift', { body: nm.trim().slice(0, 80) }));
    };
    body.appendChild(gift);

    var gb2 = document.createElement('button');
    gb2.className = 'add'; gb2.style.marginTop = '8px'; gb2.textContent = 'نلعب لعبة';
    gb2.onclick = async function () {
      s.remove();
      var pick = await askText('اكتب ١ لحجر ورقة مقص، أو ٢ لخمن الرقم', '1');
      if (!pick) return;
      var g = pick.trim() === '2' ? { g: 'num', secret: null, guesses: [] } : { g: 'rps', a: null, b: null };
      await insert(base('game', { body: JSON.stringify(g) }));
    };
    body.appendChild(gb2);
    var q1 = document.createElement('button');
    q1.className = 'add'; q1.style.marginTop = '8px'; q1.textContent = 'مين أكتر؟';
    q1.onclick = async function () {
      s.remove();
      var QS2 = ['مين أكتر واحد بيضحك؟', 'مين بيصبر أكتر؟', 'مين بيصحى بدري؟', 'مين بيحب الأكل أكتر؟', 'مين بيزعل أسرع؟', 'مين بيفتكر التفاصيل؟', 'مين بيقول «بحبك» أكتر؟', 'مين بيغلط في العنوان؟'];
      var nm = (state.partner && state.partner.name) || 'التاني';
      var me = (state.me && state.me.name) || 'أنا';
      var q = { t: 'who', title: '💭 مين أكتر', q: QS2[Math.floor(Math.random() * QS2.length)], names: [me, nm], a: null, b: null };
      await insert(base('quiz', { body: JSON.stringify(q) }));
    };
    body.appendChild(q1);

    var q3 = document.createElement('button');
    q3.className = 'add'; q3.style.marginTop = '8px'; q3.textContent = 'صح ولا غلط';
    q3.onclick = async function () {
      s.remove();
      var texts = state.msgs.filter(function (x) { return x.kind === 'text' && x.body; });
      if (!texts.length) return toast('محتاجين رسايل الأول');
      var me = (state.me && state.me.name) || 'أنا';
      var nm = (state.partner && state.partner.name) || 'التاني';
      var longest = texts.reduce(function (a, b) { return (b.body.length > a.body.length ? b : a); }, texts[0]);
      var owner = (longest.sender === state.uid) ? me : (longest.sender_name || nm);
      var claim = 'أطول رسالة بينكوا كتبها ' + owner;
      var answer = 'صح';
      if (Math.random() < 0.5) { var other = (owner === me) ? nm : me; claim = 'أطول رسالة بينكوا كتبها ' + other; answer = 'غلط'; }
      var q = { t: 'tf', title: '✅ صح ولا غلط', q: claim, opts: ['صح', 'غلط'], answer: answer, a: null, b: null };
      await insert(base('quiz', { body: JSON.stringify(q) }));
    };
    body.appendChild(q3);

    var q2 = document.createElement('button');
    q2.className = 'add'; q2.style.marginTop = '8px'; q2.textContent = 'مين قال الجملة؟';
    q2.onclick = async function () {
      s.remove();
      var txt = state.msgs.filter(function (x) { return x.kind === 'text' && x.body && x.body.length > 6 && x.body.length < 90; });
      if (!txt.length) return toast('محتاجين رسايل الأول');
      var pick = txt[Math.floor(Math.random() * txt.length)];
      var nm = (state.partner && state.partner.name) || 'التاني';
      var me = (state.me && state.me.name) || 'أنا';
      var answer = (pick.sender === state.uid) ? me : (pick.sender_name || nm);
      var q = { t: 'who', title: '🤔 مين قال الجملة', q: '«' + pick.body + '»', names: [me, nm], answer: answer, a: null, b: null };
      await insert(base('quiz', { body: JSON.stringify(q) }));
    };
    body.appendChild(q2);

    var b93 = document.createElement('button');
    b93.className = 'add'; b93.style.marginTop = '8px'; b93.textContent = 'تصويت بينكم';
    b93.onclick = async function () {
      s.remove();
      var q = await askText('سؤال التصويت', '');
      if (!q || !q.trim()) return;
      var o = await askText('الاختيارات، بينهم فاصلة (٢ لـ٤)', '');
      if (!o) return;
      var opts = o.split(',').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 4);
      if (opts.length < 2) return toast('اكتب اختيارين على الأقل');
      await insert(base('poll', { body: JSON.stringify({ q: q.trim().slice(0, 120), opts: opts, votes: {} }) }));
    };
    body.appendChild(b93);

    var b38 = document.createElement('button');
    b38.className = 'add'; b38.style.marginTop = '8px'; b38.textContent = 'خمن الصورة';
    b38.onclick = async function () {
      s.remove();
      var photos = state.msgs.filter(function (x) { return x.kind === 'photo' && x.media_path; });
      if (!photos.length) return toast('محتاجين صورة الأول');
      var pick = photos[Math.floor(Math.random() * photos.length)];
      var ans = await askText('اكتب الجواب (أو سيبه فاضي)', '');
      await insert(base('guess', { body: JSON.stringify({ p: pick.media_path, a: (ans || '').trim().slice(0, 60) }) }));
    };
    body.appendChild(b38);

    var b40 = document.createElement('button');
    b40.className = 'add'; b40.style.marginTop = '8px'; b40.textContent = '٢٠ سؤال';
    b40.onclick = async function () {
      s.remove();
      await insert(base('q20', { body: JSON.stringify({ left: 20 }) }));
    };
    body.appendChild(b40);

    var b43 = document.createElement('button');
    b43.className = 'add'; b43.style.marginTop = '8px'; b43.textContent = 'كروت مقلوبة';
    b43.onclick = function () { s.remove(); memoryGame(); };
    body.appendChild(b43);

    var b44 = document.createElement('button');
    b44.className = 'add'; b44.style.marginTop = '8px'; b44.textContent = 'ترتيب أغاني';
    b44.onclick = async function () {
      s.remove();
      var nm = await askText('اسم أغنية تضيفها لقايمتكم', '');
      if (!nm || !nm.trim()) return;
      var cur = (state.kv.songs && state.kv.songs.list) || [];
      var ok = await setKv('songs', { list: cur.concat([nm.trim().slice(0, 60)]) });
      if (ok) { toast('اتضافت'); switchTab('us'); }
    };
    body.appendChild(b44);

    var lis = document.createElement('button');
    lis.className = 'add'; lis.style.marginTop = '8px'; lis.textContent = 'نسمع مع بعض';
    lis.onclick = async function () {
      s.remove();
      var u = await askText('حط لينك أغنية (mp3 أو m4a) — هتشتغل عندكوا انتو الاتنين', '');
      if (!u || !/^https?:\/\//.test(u.trim())) return toast('لازم لينك');
      await insert(base('listen', { body: u.trim() }));
    };
    body.appendChild(lis);
    var alarm = document.createElement('button');
    alarm.className = 'add'; alarm.style.marginTop = '8px'; alarm.textContent = 'منبه بصوتنا';
    alarm.onclick = async function () {
      s.remove();
      var t = await askText('المنبه بكام؟ اكتب زي 07:30 (بيشتغل والتطبيق مفتوح)', '');
      if (!t || !/^\d{1,2}:\d{2}$/.test(t.trim())) return toast('اكتب الوقت زي 07:30');
      localStorage.setItem('alarm', t.trim());
      toast('المنبه متظبط على ' + t.trim());
    };
    body.appendChild(alarm);
    var note = document.createElement('p');
    note.className = 'q__s'; note.style.marginTop = '14px';
    note.textContent = 'دوس على الستيكر وهيبعت على طول.';
    body.appendChild(note);
  });
  $('#file-sticker').addEventListener('change', async function () {
    var f = this.files && this.files[0]; this.value = ''; if (!f) return;
    toast('بنعمله ستيكر…');
    try { var p = await upload(f, true, 640, 0.9); await insert(base('sticker', { media_path: p, media_mime: 'image/jpeg' })); }
    catch (e) { console.error(e); toast('الستيكر مطلعش'); }
  });
  $('#btn-photo').addEventListener('click', function () { $('#file-photo').click(); });
  function uploadBlob(blob, ext, type) {
    var path = state.room + '/' + crypto.randomUUID() + '.' + ext;
    return sb.storage.from('media').upload(path, blob, { contentType: type }).then(function (r) {
      if (r.error) throw r.error;
      state.urls[path] = URL.createObjectURL(blob);
      return path;
    });
  }
  var FILTERS = [
    { n: 'زي ما هي', f: 'none' },
    { n: 'دافي', f: 'saturate(1.15) contrast(1.05) sepia(.12)' },
    { n: 'أبيض وأسود', f: 'grayscale(1) contrast(1.05)' },
    { n: 'ناعم', f: 'saturate(1.05) brightness(1.06) contrast(.96)' },
    { n: 'قديم', f: 'sepia(.45) contrast(1.1) brightness(.98)' },
    { n: 'حالم', f: 'saturate(1.2) hue-rotate(-8deg) brightness(1.05)' }
  ];
  $('#file-photo').addEventListener('change', async function () {
    var f = this.files && this.files[0]; this.value = ''; if (!f) return;
    if ((f.type || '').indexOf('video') === 0) {
      if (f.size > 30 * 1024 * 1024) return toast('الفيديو كبير — خليه أقل من ٣٠ ميجا');
      toast('بنبعته…');
      try { var vp = await upload(f, false); await insert(base('video', { media_path: vp, media_mime: f.type || 'video/mp4' })); }
      catch (e) { console.error(e); toast('الفيديو مابعتش'); }
      return;
    }
    var url = URL.createObjectURL(f);
    var m = modal('<div class="modal__card" style="padding:12px"><div style="position:relative;line-height:0"><img id="flt-img" style="width:100%;max-height:46vh;object-fit:contain;border-radius:14px" />' +
      '<canvas id="flt-cv" style="position:absolute;inset:0;width:100%;height:100%;touch-action:none;border-radius:14px"></canvas></div>' +
      '<div id="flt-row" style="display:flex;gap:6px;overflow-x:auto;padding:10px 0"></div>' +
      '<div class="act"><button class="act__b" id="flt-draw">ارسم</button><button class="act__b" id="flt-ok">ابعت</button><button class="act__b" id="flt-x">لأ</button></div></div>');
    var img = m.querySelector('#flt-img'); img.src = url;
    var cvO = m.querySelector('#flt-cv'), gO = cvO.getContext('2d'), drawing = false;
    var sizing = setInterval(function () {
      if (img.clientWidth && cvO.width !== img.clientWidth) { cvO.width = img.clientWidth; cvO.height = img.clientHeight; }
    }, 300);
    setTimeout(function () { clearInterval(sizing); }, 4000);
    var penOn = false;
    m.querySelector('#flt-draw').onclick = function () { penOn = !penOn; this.style.background = penOn ? '#f5e7ea' : ''; cvO.style.pointerEvents = penOn ? 'auto' : 'none'; };
    cvO.style.pointerEvents = 'none';
    function pt(e) { var r = cvO.getBoundingClientRect(); return { x: (e.clientX - r.left) * (cvO.width / r.width), y: (e.clientY - r.top) * (cvO.height / r.height) }; }
    cvO.addEventListener('pointerdown', function (e) { if (!penOn) return; drawing = true; var p = pt(e); gO.beginPath(); gO.moveTo(p.x, p.y); gO.lineWidth = 5; gO.strokeStyle = '#e0607a'; gO.lineCap = 'round'; });
    cvO.addEventListener('pointermove', function (e) { if (!drawing) return; var p = pt(e); gO.lineTo(p.x, p.y); gO.stroke(); });
    cvO.addEventListener('pointerup', function () { drawing = false; });
    cvO.addEventListener('pointerleave', function () { drawing = false; });
    var cur = 0, row = m.querySelector('#flt-row');
    FILTERS.forEach(function (ff, i) {
      var b = document.createElement('button');
      b.className = 'act__b'; b.textContent = ff.n; b.style.whiteSpace = 'nowrap';
      b.onclick = function () { cur = i; img.style.filter = ff.f === 'none' ? '' : ff.f; Array.prototype.forEach.call(row.children, function (c, j) { c.style.background = j === i ? '#f5e7ea' : ''; }); };
      row.appendChild(b);
    });
    m.querySelector('#flt-x').onclick = function () { m.remove(); URL.revokeObjectURL(url); };
    m.querySelector('#flt-ok').onclick = async function () {
      m.remove();
      try {
        var pic = new Image();
        await new Promise(function (res, rej) { pic.onload = res; pic.onerror = rej; pic.src = url; });
        var sMax = Math.min(1, 1400 / Math.max(pic.width, pic.height));
        var cv = document.createElement('canvas');
        cv.width = Math.round(pic.width * sMax); cv.height = Math.round(pic.height * sMax);
        var g = cv.getContext('2d');
        var ff2 = FILTERS[cur].f; if (ff2 !== 'none') g.filter = ff2;
        g.drawImage(pic, 0, 0, cv.width, cv.height);
        g.filter = 'none';
        if (cvO.width) g.drawImage(cvO, 0, 0, cv.width, cv.height);
        var blob = await new Promise(function (res) { cv.toBlob(res, 'image/jpeg', 0.82); });
        URL.revokeObjectURL(url);
        toast('بنبعتها…');
        var p = await uploadBlob(blob, 'jpg', 'image/jpeg');
        await insert(base('photo', { media_path: p, media_mime: 'image/jpeg' }));
      } catch (e) { console.error(e); toast('الصورة مبعتتش'); }
    };
  });
  var rec = null, chunks = [], startedAt = 0, tick = null, recMime = '', trText = '', trRec = null;
  function startTr() {
    trText = '';
    try {
      var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return;
      trRec = new SR(); trRec.lang = 'ar-EG'; trRec.continuous = true; trRec.interimResults = true;
      trRec.onresult = function (e) {
        var t = '';
        for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript + ' ';
        trText = t.trim();
      };
      trRec.onerror = function () {};
      trRec.start();
    } catch (e) { trRec = null; }
  }
  function stopTr() { try { if (trRec) trRec.stop(); } catch (e) {} trRec = null; }
  $('#btn-mic').addEventListener('click', async function () {
    if (rec) return;
    try {
      var stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      var types = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'];
      recMime = types.filter(function (t) { return window.MediaRecorder && MediaRecorder.isTypeSupported(t); })[0] || '';
      rec = new MediaRecorder(stream, recMime ? { mimeType: recMime, audioBitsPerSecond: 32000 } : undefined);
      chunks = []; startedAt = Date.now();
      rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = finishRec; rec.start();
      var ov = modal('<div class="rec__card"><div class="rec__dot"></div><p class="rec__t" id="rec-t">0:00</p><p class="rec__s">بتسجل… دوس خلص</p><button class="rec__stop" id="rec-stop">خلصت</button></div>');
      $('#rec-stop').onclick = function () { if (rec && rec.state !== 'inactive') rec.stop(); ov.remove(); };
      startTr();
      tick = setInterval(function () { var el = $('#rec-t'); if (el) el.textContent = dur(Date.now() - startedAt); if (Date.now() - startedAt > 90000) { if (rec && rec.state !== 'inactive') rec.stop(); ov.remove(); } }, 250);
    } catch (e) { toast('مش قادرة أفتح المايك'); }
  });
  async function finishRec() {
    clearInterval(tick); stopTr();
    var ms = Date.now() - startedAt;
    if (rec && rec.stream) rec.stream.getTracks().forEach(function (t) { t.stop(); });
    var blob = new Blob(chunks, { type: recMime || 'audio/webm' }); rec = null;
    if (ms < 700 || !blob.size) return;
    toast('بنبعتها…');
    try {
      var ext = recMime.indexOf('mp4') >= 0 ? 'm4a' : 'webm';
      var path = state.room + '/' + crypto.randomUUID() + '.' + ext;
      var up = await sb.storage.from('media').upload(path, blob, { contentType: recMime || 'audio/webm' });
      if (up.error) throw up.error;
      await insert(base('voice', { media_path: path, media_mime: recMime, media_ms: ms, body: (trText || '').slice(0, 300) }));
    } catch (e) { console.error(e); toast('الصوت مبعتش'); }
  }

  /* ================= MUSIC ================= */
  var bgm = null;
  function initMusic() {
    if (bgm) bgm.pause();
    var old = document.getElementById('bgm'); if (old) old.remove();
    bgm = document.createElement('audio');
    bgm.id = 'bgm'; bgm.loop = true; bgm.preload = 'auto'; bgm.setAttribute('playsinline', '');
    bgm.volume = 0.6;
    document.body.appendChild(bgm);
    var src = state.story && state.story.song;
    if (src) mediaUrl(src).then(function (u) { if (u) { bgm.src = u; bgm.load(); } });
    $('#btn-snd').onclick = function () {
      if (!bgm || !bgm.src) return toast('مفيش موسيقى في حكايتكم');
      if (bgm.paused) { bgm.play().then(function () { $('#btn-snd').style.color = 'var(--gold)'; }).catch(function (e) { console.error('audio', e); toast('دوس تاني عشان يشتغل'); }); }
      else { bgm.pause(); $('#btn-snd').style.color = ''; }
    };
  }
  function tryMusic() {
    if (!bgm || !bgm.src || !bgm.paused) return;
    if (localStorage.getItem('music_off') === '1') return;
    bgm.play().then(function () { $('#btn-snd').style.color = 'var(--gold)'; }).catch(function () {});
  }

  /* ================= STORY ================= */
  function renderStory() {
    var S = state.story || {}, el = $('#story');
    if (!hasStory(S)) {
      el.innerHTML = '<div id="days-card"></div><div id="daily-card"></div>' +
        '<div class="empty-cta"><h3>حكايتكم لسه فاضية</h3><p>خدنا شوية أسئلة صغيرة، وهنعمل منها صفحة تبقى ليكوا انتو الاتنين.</p><button id="cta-build">يلا نحكي حكايتنا</button></div>';
      $('#cta-build').onclick = function () { openBuilder('wizard'); };
      mountExtras();
      return;
    }
    var n = S.names || ['', ''], p = [];
    p.push('<div id="days-card"></div><div id="daily-card"></div>');
    p.push('<section class="hero"><p class="hero__eyebrow">حكايتنا</p>');
    if (n[0] || n[1]) p.push('<h1 class="hero__names">' + esc(n[0]) + HEART + esc(n[1]) + '</h1>');
    if (S.hero && S.hero.line) p.push('<p class="hero__line">' + esc(S.hero.line) + '</p>');
    if (S.hero && S.hero.photo) p.push('<figure class="hero__photo" data-m="' + esc(S.hero.photo) + '"><img alt=""></figure>');
    if (S.date) p.push('<div class="count" id="count"></div>');
    p.push('</section>');
    if (S.mid && (S.mid.line || S.mid.photo)) {
      p.push('<section class="sec">');
      if (S.mid.line) p.push('<p class="mid__line">' + esc(S.mid.line) + '</p>');
      if (S.mid.photo) p.push('<figure class="mid__photo" data-m="' + esc(S.mid.photo) + '"><img alt="" loading="lazy"></figure>');
      p.push('</section>');
    }
    if (S.boxes && S.boxes.length) {
      p.push('<section class="sec"><h2 class="sec__t">افتح كل صندوق</h2><p class="sec__s">كل صندوق فيه حاجة من قلبك</p><div class="boxes" id="boxes"></div><div class="progress" id="box-progress"></div></section>');
    }
    if (S.album && S.album.length) {
      p.push('<section class="sec"><h2 class="sec__t">صورنا</h2><p class="sec__s">دوس على الصورة… كل واحدة ليها حكايتها</p><div class="album"><div class="album__stage" data-m="' + esc(S.album[0].p) + '"><img alt="" id="alb-img"></div><p class="album__cap" id="alb-cap"></p><div class="thumbs" id="alb-thumbs"></div></div></section>');
    }
    if (S.clips && S.clips.length) {
      p.push('<section class="sec"><h2 class="sec__t">لحظاتنا</h2><p class="sec__s">دوس على أي واحد يشغل</p><div class="clips" id="clips"></div></section>');
    }
    if (S.today && S.today.msgs && S.today.msgs.length) {
      p.push('<section class="sec"><h2 class="sec__t">' + esc(S.today.title || 'النهارده') + '</h2><div class="today"><p class="today__date">' + esc(S.today.label || '') + '</p><p class="today__greet">' + esc(S.today.greet || '') + '</p><div class="today__msg" id="t-msg"></div><button class="today__btn" id="t-btn">افتح اللي بعده</button><div class="today__count" id="t-count"></div></div></section>');
    }
    if (S.first && (S.first.line || S.first.photo)) {
      p.push('<section class="sec"><h2 class="sec__t">' + esc(S.first.title || 'أول مرة اتقابلنا') + '</h2>');
      if (S.first.photo) p.push('<figure class="firstmeet__frame" data-m="' + esc(S.first.photo) + '"><img alt="" loading="lazy"></figure>');
      if (S.first.line) p.push('<p class="firstmeet__line">' + esc(S.first.line) + '</p>');
      p.push('</section>');
    }
    if (S.final && ((S.final.msgs && S.final.msgs.length) || S.final.sign || S.final.photo)) {
      p.push('<section class="sec"><div class="final">');
      if (S.final.video) p.push('<div class="final__clip"><video playsinline controls preload="none" data-v="' + esc(S.final.video) + '"></video></div>');
      if (S.final.photo) p.push('<figure class="final__photo" data-m="' + esc(S.final.photo) + '"><img alt=""></figure>');
      if (S.final.msgs) p.push('<div class="final__msg">' + S.final.msgs.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>');
      if (S.final.sign) p.push('<p class="final__sign">' + HEART + esc(S.final.sign) + '</p>');
      p.push('</div></section>');
    }
    if (S.dateLabel) p.push('<p class="foot">' + esc(S.dateLabel) + (S.date ? ' · ' + esc(new Date(S.date).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' })) : '') + '</p>');
    p.push('<div style="text-align:center;padding:6px 20px 26px"><button class="add" id="edit-story">تعديل حكايتنا</button> <button class="add" id="show-code">كودنا</button> <button class="add" id="push-on">فعّل الإشعارات</button>' + (state.adminToken ? ' <button class="add" id="open-admin">لوحة الأكواد</button>' : '') + '</div>');
    el.innerHTML = p.join('');
    mountExtras(el);

    $$('[data-m]', el).forEach(function (node) { mediaUrl(node.dataset.m).then(function (u) { var im = node.querySelector('img'); if (im && u) im.src = u; }); });
    $$('.hero__photo img, .mid__photo img, .firstmeet__frame img, .final__photo img', el).forEach(function (im) { im.addEventListener('click', function () { if (im.src) lightbox(im.src); }); });
    var ed = $('#edit-story'); if (ed) ed.onclick = function () { openBuilder('edit'); };
    var oa = $('#open-admin'); if (oa) oa.onclick = openAdmin;
    var po = $('#push-on'); if (po) po.onclick = enablePush;
    var sc = $('#show-code');
    if (sc) sc.onclick = async function () {
      var r = await sb.rpc('my_code');
      var code = r.data || '';
      var m = modal('<div class="modal__card"><p style="font-size:14px;font-family:var(--text)">الكود ده بتاع مكانكوا. ابعته للي معاك يدخل بيه.</p><div class="code">' + esc(code) + '</div><button class="modal__close">انسخ</button></div>');
      m.querySelector('.modal__close').onclick = function () { navigator.clipboard.writeText(code).then(function () { toast('اتنسخ'); }); m.remove(); };
    };
    var v = $('[data-v]', el); if (v) mediaUrl(v.dataset.v).then(function (u) { if (u) v.src = u; });

    var c = $('#count');
    if (c && S.date) {
      var t = new Date(S.date + 'T00:00:00').getTime() - Date.now();
      if (t <= 0) c.innerHTML = 'اليوم اللي كنا مستنيينه وصل';
      else {
        var d = Math.ceil(t / 86400000);
        c.innerHTML = (d > 2 ? 'فاضل <b>{n}</b> يوم' : 'فاضل <b>{n}</b> ساعة').replace('{n}', nf.format(d > 2 ? d : Math.ceil(t / 3600000))) + (S.dateLabel ? ' على ' + esc(S.dateLabel) : '');
      }
    }
    if (S.boxes && S.boxes.length) {
      var bx = $('#boxes'), opened = JSON.parse(localStorage.getItem('opened_' + state.room) || '{}');
      state.opened = opened;
      S.boxes.forEach(function (msg, i) {
        var b = document.createElement('button');
        b.className = 'box' + (opened[i] ? ' open' : '');
        b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5h17v11h-17z"/><path d="M2.5 8.5 5 4.5h14l2.5 4"/><path d="M12 8.5v11"/></svg><span class="box__n">' + nf.format(i + 1) + '</span>';
        b.onclick = function () { state.opened[i] = 1; localStorage.setItem('opened_' + state.room, JSON.stringify(state.opened)); b.classList.add('open'); modal('<div class="modal__card"><p>' + esc(msg) + '</p><button class="modal__close">قفل</button></div>'); prog(); };
        bx.appendChild(b);
      });
      prog();
      function prog() { var k = Object.keys(state.opened).filter(function (x) { return state.opened[x]; }).length; var pe = $('#box-progress'); if (pe) pe.textContent = 'فتحت ' + nf.format(k) + ' من ' + nf.format(S.boxes.length); }
    }
    if (S.album && S.album.length) {
      var thumbs = $('#alb-thumbs'), albImg = $('#alb-img'), cap = $('#alb-cap');
      function show(i) {
        albImg.style.opacity = 0;
        mediaUrl(S.album[i].p).then(function (u) { if (u) albImg.src = u; albImg.style.opacity = 1; });
        cap.textContent = S.album[i].c || '';
        $$('img', thumbs).forEach(function (t, k) { t.classList.toggle('on', k === i); });
      }
      S.album.forEach(function (a, i) {
        var im = document.createElement('img'); im.alt = ''; im.loading = 'lazy';
        mediaUrl(a.p).then(function (u) { if (u) im.src = u; });
        im.onclick = function () { show(i); };
        thumbs.appendChild(im);
      });
      show(0);
      $('.album__stage', el).onclick = function () { if (albImg.src) lightbox(albImg.src); };
    }
    if (S.clips && S.clips.length) {
      var cl = $('#clips');
      S.clips.forEach(function (c2) {
        var d = document.createElement('div'); d.className = 'clip';
        d.innerHTML = '<video playsinline preload="none" loop></video><div class="clip__play"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg></div>';
        var vv = d.querySelector('video');
        if (c2.p) mediaUrl(c2.p).then(function (u) { if (u) vv.poster = u; });
        d.onclick = async function () {
          if (!vv.src) { var u = await mediaUrl(c2.v); if (u) vv.src = u; }
          if (vv.paused) { $$('video', cl).forEach(function (o) { if (o !== vv) o.pause(); }); vv.controls = true; vv.play(); d.querySelector('.clip__play').style.display = 'none'; }
          else { vv.pause(); d.querySelector('.clip__play').style.display = ''; }
        };
        cl.appendChild(d);
      });
    }
    if (S.today && S.today.msgs && S.today.msgs.length) {
      var ti = 0, tmsg = $('#t-msg'), tbtn = $('#t-btn'), tcount = $('#t-count');
      function paintToday() {
        tmsg.textContent = ti === 0 ? (S.today.greet || '') : S.today.msgs[ti - 1];
        tbtn.disabled = ti >= S.today.msgs.length;
        tbtn.textContent = tbtn.disabled ? 'خلصوا… بس مش خلص حبي' : 'افتح اللي بعده';
        if (tcount) tcount.textContent = 'فيه ' + nf.format(S.today.msgs.length) + ' رسايل · فتحت ' + nf.format(ti);
      }
      tbtn.onclick = function () { if (ti < S.today.msgs.length) { ti++; paintToday(); } };
      paintToday();
    }
  }

  /* ================= BUILDER (wizard + edit) ================= */
  var SECTIONS = [
    { k: 'names', t: 'انت وهو', s: 'اسمكوا إيه؟ اللي هيتكتب في أول الصفحة.' },
    { k: 'photo', t: 'صورة ليكوا', s: 'صورة واحدة حلوة ليكوا انتو الاتنين. من غيرها الصفحة هتبقى ناقصة.' },
    { k: 'met', t: 'إزاي اتقابلتوا؟', s: 'احكيها بكلامك. جملة أو اتنين كفاية.' },
    { k: 'date', t: 'فيه تاريخ مستنيينه؟', s: 'زي قراية فاتحة أو فرح. لو مفيش، سيبها فاضية.' },
    { k: 'line', t: 'كلمة من قلبك', s: 'الجملة اللي هتكون أول حاجة تشوفها.' },
    { k: 'msgs', t: 'رسايل نفسك تقولها', s: 'اكتب رسايل صغيرة، وهتظهر واحدة واحدة.' },
    { k: 'sign', t: 'كلمة الختام', s: 'آخر حاجة في الصفحة. زي «بحبك يا …».' }
  ];
  var EXTRA = [
    { k: 'album', t: 'صور وحكاياتها', s: 'ضيف صور، واكتب تحت كل واحدة جملة.' },
    { k: 'clips', t: 'فيديوهات', s: 'لحظات مصورة.' },
    { k: 'boxes', t: 'صناديق', s: 'رسايل جوه صناديق، يفتحوها واحدة واحدة.' },
    { k: 'mid', t: 'جملة وصورة في النص', s: 'كلام في نص الصفحة مع صورة.' },
    { k: 'song', t: 'موسيقى', s: 'أغنية تشتغل في صفحة حكايتكم.' }
  ];
  var draft = null;

  function openBuilder(mode) {
    draft = JSON.parse(JSON.stringify(state.story || {}));
    draft.names = draft.names || [state.me.name || '', state.partner ? state.partner.name : ''];
    draft.album = draft.album || []; draft.clips = draft.clips || []; draft.boxes = draft.boxes || [];
    draft.today = draft.today || { msgs: [] }; draft.today.msgs = draft.today.msgs || [];
    draft.hero = draft.hero || {}; draft.mid = draft.mid || {}; draft.first = draft.first || {}; draft.final = draft.final || {};
    draft.final.msgs = draft.final.msgs || [];

    var list = mode === 'wizard' ? SECTIONS : SECTIONS.concat(EXTRA);
    var idx = 0;
    var sheet = document.createElement('div'); sheet.className = 'sheet';
    sheet.innerHTML = '<div class="sheet__top"><div class="sheet__t">' + (mode === 'wizard' ? 'حكايتنا' : 'تعديل حكايتنا') + '</div><button class="sheet__x">×</button></div>' +
      '<div class="sheet__body" id="b-body"></div>' +
      '<div class="bar" id="b-bar"></div>';
    document.body.appendChild(sheet);
    sheet.querySelector('.sheet__x').onclick = function () { if (confirm('تخرج من غير ما تحفظ؟')) sheet.remove(); };
    var body = sheet.querySelector('#b-body'), bar = sheet.querySelector('#b-bar');

    function draw() {
      var sec = list[idx];
      body.innerHTML = '<div class="prog">' + (mode === 'wizard' ? 'سؤال ' + nf.format(idx + 1) + ' من ' + nf.format(list.length) : '') + '</div>' + '<div class="q" id="q"></div>';
      var q = body.querySelector('#q');
      q.innerHTML = '<p class="q__t">' + esc(sec.t) + '</p><p class="q__s">' + esc(sec.s) + '</p>';
      q.appendChild(fieldFor(sec.k));
      bar.innerHTML = '';
      if (idx > 0 || mode === 'edit') { var b = document.createElement('button'); b.className = 'ghost'; b.textContent = 'السابق'; b.onclick = function () { idx--; draw(); body.scrollTop = 0; }; bar.appendChild(b); }
      var nb = document.createElement('button'); nb.className = 'primary';
      nb.textContent = idx === list.length - 1 ? 'خلصنا' : 'التالي';
      nb.onclick = function () { if (idx < list.length - 1) { idx++; draw(); body.scrollTop = 0; } else save(); };
      bar.appendChild(nb);
      body.scrollTop = 0;
    }

    function filePick(cb) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.hidden = true;
      document.body.appendChild(inp);
      inp.onchange = async function () { var f = inp.files[0]; if (f) { toast('بنرفع…'); try { cb(await upload(f, f.type.indexOf('image') === 0 || /\.(jpe?g|png|heic|webp)$/i.test(f.name))); } catch (e) { toast('مرفعتش'); } } inp.remove(); };
      inp.click();
    }
    function photoBox(get, set) {
      var d = document.createElement('div'); d.className = 'shot shot--wide';
      function paint() { d.innerHTML = ''; if (get()) { var im = document.createElement('img'); mediaUrl(get()).then(function (u) { if (u) im.src = u; }); d.appendChild(im); } else d.textContent = 'دوس تختار صورة'; }
      d.onclick = function () { filePick(function (path) { set(path); paint(); }); };
      paint(); return d;
    }
    function input(get, set, ph, ta) {
      var e = document.createElement(ta ? 'textarea' : 'input');
      if (!ta) e.type = 'text';
      e.value = get() || ''; e.placeholder = ph || '';
      e.oninput = function () { set(e.value); };
      return e;
    }
    function fieldFor(k) {
      var w = document.createElement('div');
      if (k === 'names') {
        var a = input(function () { return draft.names[0]; }, function (v) { draft.names[0] = v; }, 'اسمك');
        var b = input(function () { return draft.names[1]; }, function (v) { draft.names[1] = v; }, 'اسمه / اسمها');
        w.appendChild(a); var sp = document.createElement('div'); sp.style.height = '10px'; w.appendChild(sp); w.appendChild(b);
      } else if (k === 'photo') {
        w.appendChild(photoBox(function () { return draft.hero.photo; }, function (v) { draft.hero.photo = v; }));
      } else if (k === 'met') {
        w.appendChild(input(function () { return draft.first.line; }, function (v) { draft.first.line = v; }, 'مثلاً: كنا في نفس الكلية، وأول مرة كلمتها كانت على السلم…', true));
        w.appendChild(document.createElement('div')).style.height = '10px';
        var t = input(function () { return draft.first.title; }, function (v) { draft.first.title = v; }, 'عنوان القسم (اختياري) — أول مرة اتقابلنا');
        w.appendChild(t);
      } else if (k === 'date') {
        var di = document.createElement('input'); di.type = 'date'; di.value = draft.date || '';
        di.onchange = function () { draft.date = di.value; };
        w.appendChild(di);
        w.appendChild(document.createElement('div')).style.height = '10px';
        w.appendChild(input(function () { return draft.dateLabel; }, function (v) { draft.dateLabel = v; }, 'التاريخ ده إيه؟ مثلاً قراية الفاتحة'));
      } else if (k === 'line') {
        w.appendChild(input(function () { return draft.hero.line; }, function (v) { draft.hero.line = v; }, 'كلمة من قلبك…', true));
      } else if (k === 'msgs') {
        var box = document.createElement('div');
        function paintMsgs() {
          box.innerHTML = '';
          draft.today.msgs.forEach(function (m, i) {
            var row = document.createElement('div'); row.className = 'q__row';
            var inp = document.createElement('input'); inp.type = 'text'; inp.value = m; inp.placeholder = 'رسالة ' + nf.format(i + 1);
            inp.oninput = function () { draft.today.msgs[i] = inp.value; };
            var del = document.createElement('button'); del.className = 'q__del'; del.textContent = '×'; del.onclick = function () { draft.today.msgs.splice(i, 1); paintMsgs(); };
            row.appendChild(inp); row.appendChild(del); box.appendChild(row);
          });
          var add = document.createElement('button'); add.className = 'add'; add.textContent = '+ ضيف رسالة';
          add.onclick = function () { if (draft.today.msgs.length < 20) { draft.today.msgs.push(''); paintMsgs(); } };
          box.appendChild(add);
        }
        paintMsgs(); w.appendChild(box);
        var gl = input(function () { return draft.today.greet; }, function (v) { draft.today.greet = v; }, 'جملة تبدأ بيها (اختياري)');
        gl.style.marginTop = '10px'; w.appendChild(gl);
      } else if (k === 'sign') {
        w.appendChild(input(function () { return draft.final.sign; }, function (v) { draft.final.sign = v; }, 'بحبك يا …'));
        w.appendChild(document.createElement('div')).style.height = '10px';
        w.appendChild(input(function () { return (draft.final.msgs || [])[0]; }, function (v) { draft.final.msgs[0] = v; }, 'جملة أخيرة (اختياري)', true));
      } else if (k === 'album') {
        var ab = document.createElement('div');
        function paintAlb() {
          ab.innerHTML = '';
          draft.album.forEach(function (it, i) {
            var row = document.createElement('div'); row.className = 'q__row'; row.style.alignItems = 'flex-start';
            var th = document.createElement('div'); th.className = 'shot'; th.style.width = '72px'; th.style.height = '72px'; th.style.flex = 'none'; th.style.aspectRatio = 'auto';
            mediaUrl(it.p).then(function (u) { if (u) th.innerHTML = '<img src="' + esc(u) + '" alt="">'; });
            var mid = document.createElement('div'); mid.style.flex = '1';
            var cap = document.createElement('input'); cap.type = 'text'; cap.value = it.c || ''; cap.placeholder = 'اكتب تحتها جملة';
            cap.oninput = function () { draft.album[i].c = cap.value; };
            mid.appendChild(cap);
            var del = document.createElement('button'); del.className = 'q__del'; del.textContent = '×'; del.onclick = function () { draft.album.splice(i, 1); paintAlb(); };
            row.appendChild(th); row.appendChild(mid); row.appendChild(del); ab.appendChild(row);
          });
          var add = document.createElement('button'); add.className = 'add'; add.textContent = '+ ضيف صورة';
          add.onclick = function () { filePick(function (path) { draft.album.push({ p: path, c: '' }); paintAlb(); }); };
          ab.appendChild(add);
        }
        paintAlb(); w.appendChild(ab);
      } else if (k === 'clips') {
        var cb2 = document.createElement('div');
        function paintClips() {
          cb2.innerHTML = '';
          draft.clips.forEach(function (it, i) {
            var row = document.createElement('div'); row.className = 'q__row';
            var nm = document.createElement('div'); nm.style.flex = '1'; nm.textContent = 'فيديو ' + nf.format(i + 1); nm.style.fontSize = '13px';
            var del = document.createElement('button'); del.className = 'q__del'; del.textContent = '×'; del.onclick = function () { draft.clips.splice(i, 1); paintClips(); };
            row.appendChild(nm); row.appendChild(del); cb2.appendChild(row);
          });
          var add = document.createElement('button'); add.className = 'add'; add.textContent = '+ ضيف فيديو';
          add.onclick = function () { filePick(function (path) { draft.clips.push({ v: path }); paintClips(); }); };
          cb2.appendChild(add);
        }
        paintClips(); w.appendChild(cb2);
      } else if (k === 'boxes') {
        var bx2 = document.createElement('div');
        function paintBoxes() {
          bx2.innerHTML = '';
          for (var i = 0; i < 6; i++) {
            var ta = document.createElement('textarea'); ta.placeholder = 'صندوق ' + nf.format(i + 1); ta.value = draft.boxes[i] || '';
            ta.style.marginBottom = '8px';
            (function (i) { ta.oninput = function () { draft.boxes[i] = ta.value; }; })(i);
            bx2.appendChild(ta);
          }
        }
        paintBoxes(); w.appendChild(bx2);
      } else if (k === 'mid') {
        w.appendChild(input(function () { return draft.mid.line; }, function (v) { draft.mid.line = v; }, 'كلام في نص الصفحة…', true));
        w.appendChild(document.createElement('div')).style.height = '10px';
        w.appendChild(photoBox(function () { return draft.mid.photo; }, function (v) { draft.mid.photo = v; }));
      } else if (k === 'song') {
        var sd = document.createElement('div');
        function paintSong() {
          sd.innerHTML = draft.song ? '<div class="arow__m">فيه موسيقى متسجلة</div>' : '<div class="arow__m">مفيش موسيقى</div>';
          var add = document.createElement('button'); add.className = 'add'; add.textContent = draft.song ? 'غيّر الملف' : '+ ضيف أغنية';
          add.onclick = function () { filePick(function (path) { draft.song = path; paintSong(); }); };
          sd.appendChild(add);
        }
        paintSong(); w.appendChild(sd);
      }
      return w;
    }

    async function save() {
      draft.boxes = (draft.boxes || []).map(function (x) { return (x || '').trim(); }).filter(Boolean);
      draft.today.msgs = (draft.today.msgs || []).map(function (x) { return (x || '').trim(); }).filter(Boolean);
      draft.final.msgs = (draft.final.msgs || []).map(function (x) { return (x || '').trim(); }).filter(Boolean);
      var r = await sb.from('story').upsert({ room: state.room, data: draft }, { onConflict: 'room' });
      if (r.error) { console.error(r.error); return toast('متحفظتش، جرّب تاني'); }
      state.story = draft;
      sheet.remove();
      renderStory();
      initMusic();
      toast('اتحفظت ♥');
    }
    draw();
  }


  /* ================= V2: chat, daily, memories, offline ================= */
  var QS = [
    'أول حاجة عجبتك فيّا كانت إيه؟',
    'إمتى حسيت إن ده حب مش إعجاب؟',
    'أحلى يوم قضيناه مع بعض كان إمتى وليه؟',
    'لو تسافر بيا بكرة، تختار فين؟',
    'إيه الحاجة اللي بتخاف تقولها وبتفكر فيها كتير؟',
    'إيه أكتر حاجة بعملها بتضحكك؟',
    'إيه أول حاجة هتعملها في بيتنا؟',
    'إيه اللي نفسك نتعلّمه مع بعض؟',
    'إمتى آخر مرة حسّيت إنك محتاج حضن؟',
    'إيه أحلى كلمة قلتهالي؟',
    'لو ترجع بالزمن، تغيّر إيه في أول يوم اتقابلنا؟',
    'إيه الحاجة اللي بتعملها عشاني ومش بقولك شكراً عليها؟',
    'إيه أكتر حاجة بتخليك تحس إنك في أمان؟',
    'إيه الحلم اللي نفسك نحققه سوا؟',
    'إيه الطبق اللي نفسك أعملهولك؟',
    'إيه أغنية بتفكرك بيا؟',
    'إيه أصعب حاجة عدّيناها مع بعض؟',
    'إيه حاجة صغيرة بعملها وبتفرحك؟',
    'لو تهديني حاجة النهارده، هتكون إيه؟',
    'إيه اللي نفسك نقوله لبعض بعد عشر سنين؟'
  ];
  var QS_ANCHOR = Date.UTC(2026, 0, 1);

  function longPress(el, fn) {
    var timer = null, fired = false;
    el.addEventListener('touchstart', function () {
      fired = false;
      timer = setTimeout(function () { timer = null; fired = true; fn(); }, 480);
    }, { passive: true });
    el.addEventListener('touchend', function () { if (timer) { clearTimeout(timer); timer = null; } });
    el.addEventListener('touchmove', function () { if (timer) { clearTimeout(timer); timer = null; } }, { passive: true });
    el.addEventListener('dblclick', function (e) { e.preventDefault(); fn(); });
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); fn(); });
  }

  function msgActions(m) {
    var text = m.body || (m.kind === 'photo' ? 'صورة' : 'رسالة صوتية');
    var mo = modal('<div class="modal__card"><p style="font-size:13.5px;font-family:var(--text);color:var(--ink2)">' + esc(String(text).slice(0, 90)) + '</p>' +
      '<div class="act"><button class="act__b" data-a="reply">رد</button><button class="act__b" data-a="love">' + (m.reaction ? 'شيل القلب' : '♥') + '</button></div>' +
      '<button class="modal__close">قفل</button></div>');
    var mine = m.sender === state.uid;
    var acts = mo.querySelector('.act');
    if (mine && m.kind === 'text') {
      var eb = document.createElement('button'); eb.className = 'act__b'; eb.textContent = 'تعديل';
      eb.onclick = async function () {
        mo.remove();
        var v = await askText('عدّل الرسالة', m.body || '');
        if (v === null) return;
        v = v.trim(); if (!v) return;
        var r = await sb.from('messages').update({ body: v, edited_at: new Date().toISOString() }).eq('id', m.id);
        if (r.error) return toast('مش عارفة أعدّلها');
        m.body = v; m.edited_at = new Date().toISOString();
        var el = document.querySelector('.b[data-id="' + m.id + '"]'); if (el) el.replaceWith(bubble(m));
        toast('اتعدلت');
      };
      acts.appendChild(eb);
      var db = document.createElement('button'); db.className = 'act__b'; db.textContent = 'امسح';
      db.onclick = async function () {
        mo.remove();
        if (!(await askYes('تمسح الرسالة دي عندك وعندها؟', 'امسح'))) return;
        var r = await sb.from('messages').delete().eq('id', m.id);
        if (r.error) return toast('مش عارفة أمسحها');
        state.msgs = state.msgs.filter(function (x) { return x.id !== m.id; });
        var el = document.querySelector('.b[data-id="' + m.id + '"]'); if (el) el.remove();
        toast('اتمسحت');
      };
      acts.appendChild(db);
      var vb = document.createElement('button'); vb.className = 'act__b'; vb.textContent = m.expires_at ? 'تشيل الاختفاء' : 'تختفي بعد ٢٤ ساعة';
      vb.onclick = async function () {
        mo.remove();
        var when = m.expires_at ? null : new Date(Date.now() + 86400000).toISOString();
        var r = await sb.from('messages').update({ expires_at: when }).eq('id', m.id);
        if (r.error) return toast('مش عارفة أظبطها');
        m.expires_at = when;
        var el = document.querySelector('.b[data-id="' + m.id + '"]'); if (el) el.replaceWith(bubble(m));
        toast(when ? 'هتختفي بعد ٢٤ ساعة' : 'شلت الاختفاء');
      };
      acts.appendChild(vb);
    }
    if (mine && (m.kind === 'photo' || m.kind === 'video')) {
      var ab = document.createElement('button'); ab.className = 'act__b'; ab.textContent = m.album ? 'ألبوم: ' + m.album : 'حطها في ألبوم';
      ab.onclick = async function () {
        mo.remove();
        var nm = await askText('اسم الألبوم (مثلاً: رحلتنا، أول مرة)', m.album || '');
        if (nm === null) return;
        nm = nm.trim().slice(0, 24);
        var r = await sb.from('messages').update({ album: nm || null }).eq('id', m.id);
        if (r.error) return toast('مش عارفة أحطها');
        m.album = nm || null; toast(nm ? 'بقت في ألبوم ' + nm : 'شلتها من الألبوم');
      };
      acts.appendChild(ab);
    }
    var trb = document.createElement('a');
    trb.className = 'act__b'; trb.textContent = 'ترجمها';
    trb.href = 'https://translate.google.com/?sl=auto&tl=ar&text=' + encodeURIComponent((m.body || '').slice(0, 400));
    trb.target = '_blank'; trb.rel = 'noopener';
    acts.appendChild(trb);
    mo.querySelector('[data-a="reply"]').onclick = function () { setReply(m); mo.remove(); };
    mo.querySelector('[data-a="love"]').onclick = async function () {
      var em = m.reaction ? '' : '❤️';
      var r = await sb.rpc('react_msg', { p_id: m.id, p_emoji: em });
      if (r.error) return toast('مش عارفة');
      m.reaction = em || null;
      var el = document.querySelector('.b[data-id="' + m.id + '"]');
      if (el) el.replaceWith(bubble(m));
      mo.remove();
    };
  }

  function replyBar() {
    var b = document.getElementById('reply-bar');
    if (!b) {
      b = document.createElement('div'); b.id = 'reply-bar'; b.className = 'rbar';
      var c = document.querySelector('.composer');
      if (c && c.parentNode) c.parentNode.insertBefore(b, c);
    }
    return b;
  }
  function setReply(m) {
    state.replyTo = m;
    var b = replyBar();
    if (!b) return;
    if (!m) { b.style.display = 'none'; b.innerHTML = ''; return; }
    b.style.display = 'flex';
    b.innerHTML = '<div class="rbar__t"><b>رد على ' + esc(m.sender === state.uid ? 'نفسك' : (m.sender_name || 'الطرف التاني')) + '</b><span>' +
      esc(String(m.body || (m.kind === 'photo' ? 'صورة' : 'رسالة صوتية')).slice(0, 60)) + '</span></div><button class="rbar__x" aria-label="إلغاء">×</button>';
    b.querySelector('.rbar__x').onclick = function () { setReply(null); };
    var inp = document.getElementById('input'); if (inp) inp.focus();
  }

  var lastTypingPing = 0, lastReadPing = 0;
  async function pingTyping() {
    if (Date.now() - lastTypingPing < 2500) return;
    lastTypingPing = Date.now();
    try { await sb.rpc('touch_typing'); } catch (e) {}
  }
  async function pingRead() {
    if (!state.room || Date.now() - lastReadPing < 4000) return;
    lastReadPing = Date.now();
    try { await sb.rpc('mark_read'); } catch (e) {}
  }
  function paintReads() {
    var pr = state.partnerReadAt ? new Date(state.partnerReadAt).getTime() : 0;
    $$('.b--out').forEach(function (el) {
      var id = el.dataset.id, m = null;
      for (var i = 0; i < state.msgs.length; i++) { if (state.msgs[i].id === id) { m = state.msgs[i]; break; } }
      var tk = el.querySelector('.tick'); if (!tk || !m) return;
      var read = pr >= new Date(m.created_at).getTime();
      tk.classList.toggle('tick--on', read);
      tk.classList.toggle('tick--one', !read);
    });
  }
  async function pollChat() {
    if (!state.room || document.hidden) return;
    try {
      var r = await sb.from('members').select('uid,typing_at,last_read_at');
      var p = (r.data || []).filter(function (x) { return x.uid !== state.uid; })[0];
      var typing = !!(p && p.typing_at && (Date.now() - new Date(p.typing_at).getTime() < 6000));
      if (typing !== state.partnerTyping) { state.partnerTyping = typing; paintTop(); }
      state.partnerReadAt = p ? p.last_read_at : null;
      paintReads();
    } catch (e) {}
  }
  var inputEl = document.getElementById('input');
  if (inputEl) inputEl.addEventListener('input', function () { if (this.value.trim()) pingTyping(); });

  async function saveStory() {
    var r = await sb.from('story').upsert({ room: state.room, data: state.story }, { onConflict: 'room' });
    if (r.error) toast('مش عارفة أحفظ');
    return !r.error;
  }

  function mountExtras() {
    var d = document.getElementById('days-card'); if (d) renderDays(d);
    var q = document.getElementById('daily-card'); if (q) renderDaily(q);
  }

  function renderDays(box) {
    var S = state.story || {};
    if (!S.since) {
      box.innerHTML = '<div class="card"><p class="card__t">بقالنا كام يوم مع بعض؟</p>' +
        '<p class="card__s">اختار اليوم اللي بدأتوا منه، وهيفضل يعدّ لوحده.</p>' +
        '<input type="date" id="since-in" /><button class="add" id="since-save" style="margin-top:10px">احفظ</button></div>';
      var sv = document.getElementById('since-save');
      if (sv) sv.onclick = async function () {
        var v = document.getElementById('since-in').value;
        if (!v) return toast('اختار التاريخ');
        state.story = state.story || {}; state.story.since = v;
        if (await saveStory()) { renderStory(); toast('اتحفظ ♥'); }
      };
      return;
    }
    var d0 = new Date(S.since + 'T00:00:00');
    var days = Math.floor((Date.now() - d0.getTime()) / 86400000) + 1;
    if (days < 1) days = 0;
    box.innerHTML = '<div class="days"><div class="days__n">' + nf.format(days) + '</div><div class="days__l">يوم مع بعض</div></div>';
  }

  async function renderDaily(box) {
    var r = await sb.rpc('daily_get');
    if (r.error || !r.data || !r.data.day) { box.innerHTML = ''; return; }
    var d = r.data;
    var dayMs = new Date(d.day + 'T00:00:00').getTime();
    var idx = Math.abs(Math.floor((dayMs - QS_ANCHOR) / 86400000)) % QS.length;
    var q = QS[idx];
    var h = '<div class="card"><p class="card__t">سؤال النهارده</p><p class="card__q">' + esc(q) + '</p>';
    if (!d.mine) {
      h += '<textarea id="dq-in" placeholder="اكتب إجابتك…"></textarea><button class="add" id="dq-save" style="margin-top:10px">ابعتها</button>' +
        '<p class="card__s">مش هتشوف إجابته غير لما تجاوب انت.</p>';
    } else {
      h += '<p class="card__mine"><b>انت:</b> ' + esc(d.mine) + '</p>';
      h += d.theirs
        ? '<p class="card__mine"><b>' + esc((state.partner && state.partner.name) || 'هو') + ':</b> ' + esc(d.theirs) + '</p>'
        : '<p class="card__s">مستني ردّه…</p>';
    }
    h += '</div>';
    box.innerHTML = h;
    var sv = document.getElementById('dq-save');
    if (sv) sv.onclick = async function () {
      var v = document.getElementById('dq-in').value.trim();
      if (!v) return;
      var rr = await sb.rpc('daily_answer', { p_text: v });
      if (rr.error) return toast('مش عارفة أحفظها');
      renderDaily(box); toast('وصلت ♥');
    };
  }

  /* ---------- memories ---------- */
  function mediaList() {
    var S = state.story || {}, out = [];
    function add(p, at, k, cap, alb) { if (p) out.push({ p: p, at: at || null, k: k || 'photo', cap: cap || '', alb: alb || '' }); }
    (state.msgs || []).forEach(function (m) {
      if (!m.media_path) return;
      add(m.media_path, m.created_at, m.kind === 'voice' ? 'voice' : (m.kind === 'video' ? 'video' : 'photo'), m.body || '', m.album || '');
    });
    if (S.hero && S.hero.photo) add(S.hero.photo, null, 'photo', S.hero.line || '');
    if (S.mid && S.mid.photo) add(S.mid.photo, null, 'photo', S.mid.line || '');
    if (S.first && S.first.photo) add(S.first.photo, null, 'photo', S.first.line || '');
    if (S.final && S.final.photo) add(S.final.photo, null, 'photo', '');
    if (S.final && S.final.video) add(S.final.video, null, 'video', '');
    (S.album || []).forEach(function (a) { add(a.p, null, 'photo', a.c || ''); });
    (S.clips || []).forEach(function (c) { add(c.v, null, 'video', ''); });
    var seen = {};
    return out.filter(function (x) { if (seen[x.p]) return false; seen[x.p] = 1; return true; });
  }
  function monthLabel(k) {
    var parts = k.split('-'), y = parts[0], m = parseInt(parts[1], 10) - 1;
    var names = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    return (names[m] || '') + ' ' + y;
  }
  function renderMem() {
    var box = $('#mem'); if (!box) return;
    var items = mediaList();
    if (!items.length) {
      box.innerHTML = '<div class="empty-cta"><h3>لسه مفيش صور</h3><p>أول صورة أو فيديو تبعته في الكلام هيظهر هنا لوحده.</p></div>';
      return;
    }
    var now = new Date(), tk = (now.getMonth() + 1) + '-' + now.getDate();
    var onThisDay = items.filter(function (x) {
      if (!x.at) return false;
      var d = new Date(x.at);
      return (d.getMonth() + 1) + '-' + d.getDate() === tk && d.getFullYear() < now.getFullYear();
    });
    var h = '';
    if (onThisDay.length) {
      h += '<p class="mem__t">النهارده من سنة فاتت</p><div class="grid">' + onThisDay.map(function (x) {
        return '<div class="grid__c" data-p="' + esc(x.p) + '" data-k="' + esc(x.k) + '"><img alt="" data-src="' + esc(x.p) + '" /></div>';
      }).join('') + '</div>';
    }
    h += '<div class="mem__head"><p class="mem__t" style="margin:0">كل حاجة عندكوا (' + nf.format(items.length) + ')</p>' +
      '<button class="add" id="dl-all" style="margin:0">نزّل كل حاجة</button></div>';
    var albums = {}, aorder = [];
    items.forEach(function (x) { if (x.alb) { if (!albums[x.alb]) { albums[x.alb] = []; aorder.push(x.alb); } albums[x.alb].push(x); } });
    aorder.forEach(function (an) {
      h += '<p class="mem__t">ألبوم ' + esc(an) + '</p><div class="grid">';
      albums[an].forEach(function (x) {
        h += '<div class="grid__c" data-p="' + esc(x.p) + '" data-k="' + esc(x.k) + '">' +
          (x.k === 'video' ? '<video muted playsinline preload="metadata" data-src="' + esc(x.p) + '"></video><span class="grid__play">▶</span>' : '<img alt="" data-src="' + esc(x.p) + '" />') + '</div>';
      });
      h += '</div>';
    });
    var groups = {}, order = [];
    items.forEach(function (x) {
      var key = x.at ? (function (d) { return d.getFullYear() + '-' + (d.getMonth() + 1); })(new Date(x.at)) : 'story';
      if (!groups[key]) { groups[key] = []; order.push(key); }
      groups[key].push(x);
    });
    order.sort(function (a, b) { if (a === 'story') return 1; if (b === 'story') return -1; return a < b ? 1 : -1; });
    order.forEach(function (k) {
      h += '<p class="mem__t">' + esc(k === 'story' ? 'من الحكاية' : monthLabel(k)) + '</p><div class="grid">';
      groups[k].forEach(function (x) {
        h += '<div class="grid__c" data-p="' + esc(x.p) + '" data-k="' + esc(x.k) + '">' +
          (x.k === 'video' ? '<video muted playsinline preload="metadata" data-src="' + esc(x.p) + '"></video><span class="grid__play">▶</span>'
            : x.k === 'voice' ? '<div class="grid__voice">🎙️</div>'
              : '<img alt="" data-src="' + esc(x.p) + '" />') + '</div>';
      });
      h += '</div>';
    });
    box.innerHTML = h;
    $$('[data-src]', box).forEach(function (n) { mediaUrl(n.dataset.src).then(function (u) { if (u) n.src = u; }); });
    $$('.grid__c', box).forEach(function (c) {
      c.onclick = function () {
        mediaUrl(c.dataset.p).then(function (u) {
          if (!u) return;
          if (c.dataset.k === 'video') {
            modal('<div class="modal__card" style="padding:10px;background:#000;max-width:360px"><video src="' + esc(u) + '" controls autoplay playsinline style="width:100%;border-radius:14px"></video></div>');
          } else if (c.dataset.k === 'voice') {
            var a = new Audio(u); a.play();
          } else lightbox(u);
        });
      };
    });
    var dl = document.getElementById('dl-all');
    if (dl) dl.onclick = function () { downloadAll(items); };
  }

  var CRC_T = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; }
    return t;
  })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC_T[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function makeZip(files) {
    var parts = [], central = [], offset = 0, enc = new TextEncoder();
    files.forEach(function (f) {
      var name = enc.encode(f.name), crc = crc32(f.data), size = f.data.length;
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint16(8, 0, true); lh.setUint16(10, 0, true); lh.setUint16(12, 0x21, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, size, true); lh.setUint32(22, size, true);
      lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, f.data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true);
      ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true); ch.setUint16(12, 0, true); ch.setUint16(14, 0x21, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, size, true); ch.setUint32(24, size, true);
      ch.setUint16(28, name.length, true); ch.setUint16(30, 0, true); ch.setUint16(32, 0, true);
      ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + size;
    });
    var cdSize = 0; central.forEach(function (c) { cdSize += c.length; });
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
    return new Blob(parts.concat(central, [new Uint8Array(end.buffer)]), { type: 'application/zip' });
  }
  async function downloadAll(items) {
    if (!items.length) return;
    toast('بجهز الملف… استنى شوية');
    var files = [], n = 0;
    for (var i = 0; i < items.length; i++) {
      try {
        var u = await mediaUrl(items[i].p);
        if (!u) continue;
        var blob = await (await fetch(u)).blob();
        n++;
        var ext = blob.type.indexOf('video') >= 0 ? '.mp4' : blob.type.indexOf('audio') >= 0 ? '.m4a' : '.jpg';
        var stamp = items[i].at ? new Date(items[i].at).toISOString().slice(0, 10) + '-' : '';
        files.push({ name: stamp + String(n).padStart(2, '0') + ext, data: new Uint8Array(await blob.arrayBuffer()) });
      } catch (e) { console.error(e); }
    }
    if (!files.length) return toast('مفيش حاجة تتنزّل');
    var zip = makeZip(files);
    var a = document.createElement('a');
    a.href = URL.createObjectURL(zip);
    a.download = 'beina-memories.zip';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 30000);
    toast('اتنزّل');
  }



  function renderStrip() {
    var box = document.getElementById('strip');
    if (!box) return;
    var photos = (state.msgs || []).filter(function (m) { return m.kind === 'photo' && m.media_path; }).slice(-12).reverse();
    if (!photos.length) { box.style.display = 'none'; return; }
    box.style.display = 'flex';
    box.innerHTML = photos.map(function (m) {
      return '<div class="strip__c" data-p="' + esc(m.media_path) + '"><img alt="" data-src="' + esc(m.media_path) + '" /></div>';
    }).join('') + '<button class="strip__all" id="strip-all">كل الصور</button>';
    $$('[data-src]', box).forEach(function (n) { mediaUrl(n.dataset.src).then(function (u) { if (u) n.src = u; }); });
    $$('.strip__c', box).forEach(function (c) {
      c.onclick = function () { mediaUrl(c.dataset.p).then(function (u) { if (u) lightbox(u); }); };
    });
    var a = document.getElementById('strip-all');
    if (a) a.onclick = function () { switchTab('mem'); };
  }



  /* ================= بينا (romance panel) ================= */
  var IDEAS = ['فاجئها بحاجة صغيرة النهارده: رسالة صوتية من غير مناسبة', 'اطلبوا أكل من حتة جديدة وكلوا على الأرض', 'خدها مشي بالليل وسيب الموبايل في البيت', 'اكتبولكم ٣ حاجات بتحبوها في بعض', 'اعملها فطار في السرير', 'بصوا لصور قديمة مع بعض ١٠ دقايق', 'ابعتلها أغنية بتفكرك بيها', 'قولها حاجة واحدة كنت خايف تقولها'];
  var SORRY = ['أنا آسف لو زعّلتك، مكانك في قلبي ما اتغيرش.', 'مش عايز نزعل من بعض، تعال نتكلم بهدوء.', 'انتي أهم من أي خلاف، خلاص؟'];
  async function setKv(key, value) {
    state.kv[key] = value;
    var r = await sb.from('room_kv').upsert({ room: state.room, key: key, value: value, updated_at: new Date().toISOString() }, { onConflict: 'room,key' });
    if (r.error) { console.error('kv', key, r.error); toast('مش عارفة أحفظ: ' + (r.error.message || r.error.code || '')); return false; }
    return true;
  }
  function daysSince(d) { return Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 86400000)); }
  function occasionList() { try { return JSON.parse(localStorage.getItem('occ') || '[]'); } catch (e) { return []; } }


  /* ================= الشكل ================= */
  var THEMES = {
    rose: { '--cream': '#fdf7f1', '--cream2': '#f7ece1', '--card': '#fffdfa', '--rose': '#b3566a', '--rose2': '#8d3d4e', '--rose3': '#d98b9c', '--ink': '#2e2622', '--ink2': '#7d6b63', '--line': '#eadfd6' },
    night: { '--cream': '#191315', '--cream2': '#221a1d', '--card': '#241c1f', '--rose': '#d98b9c', '--rose2': '#f0b6c3', '--rose3': '#b3566a', '--ink': '#f6ece8', '--ink2': '#bda9a2', '--line': '#3a2d31' },
    sea: { '--cream': '#f2f7f8', '--cream2': '#e4eef0', '--card': '#fbfefe', '--rose': '#3d7d86', '--rose2': '#2b5c63', '--rose3': '#7fb0b6', '--ink': '#1e2c2e', '--ink2': '#5f7376', '--line': '#d6e4e6' },
    eid: { '--cream': '#f3f8f2', '--cream2': '#e6f0e3', '--card': '#fbfdfa', '--rose': '#2f7d4f', '--rose2': '#1f5a37', '--rose3': '#8bc39c', '--ink': '#1f2a22', '--ink2': '#5f7263', '--line': '#d8e6da' },
    ramadan: { '--cream': '#f6f2fb', '--cream2': '#ece3f6', '--card': '#fdfbff', '--rose': '#6b4fa0', '--rose2': '#4b3277', '--rose3': '#a68bd0', '--ink': '#241f2e', '--ink2': '#6a6278', '--line': '#e2d9f0' },
    sand: { '--cream': '#fbf5ea', '--cream2': '#f3e8d4', '--card': '#fffdf7', '--rose': '#a9762f', '--rose2': '#7d5520', '--rose3': '#d3a86a', '--ink': '#2e2622', '--ink2': '#7d6b63', '--line': '#e8dcc4' }
  };
  var FONTS = { amiri: '"Amiri","Times New Roman",serif', cairo: '"Cairo","Segoe UI",sans-serif', plex: '"IBM Plex Sans Arabic",system-ui,sans-serif' };
  function applyLook() {
    var t = localStorage.getItem('look_theme') || 'rose';
    var th = THEMES[t] || THEMES.rose;
    Object.keys(th).forEach(function (k) { document.documentElement.style.setProperty(k, th[k]); });
    var f = localStorage.getItem('look_font') || 'amiri';
    document.documentElement.style.setProperty('--disp', FONTS[f] || FONTS.amiri);
    var bg = localStorage.getItem('look_bg');
    var msgsEl = document.getElementById('msgs');
    if (msgsEl) {
      msgsEl.style.backgroundImage = bg ? 'url(' + bg + ')' : '';
      msgsEl.style.backgroundSize = 'cover';
      msgsEl.style.backgroundPosition = 'center';
    }
    var sz = localStorage.getItem('look_size') || '1';
    document.documentElement.style.setProperty('--scale', sz);
    document.body.style.zoom = sz === '1' ? '' : sz;
  }
  function openLook() {
    var sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = '<div class="sheet__top"><div class="sheet__t">الشكل</div><button class="sheet__x">×</button></div><div class="sheet__body" id="lk"></div>';
    document.body.appendChild(sh);
    sh.querySelector('.sheet__x').onclick = function () { sh.remove(); };
    var b = sh.querySelector('#lk');
    function paint() {
      var t = localStorage.getItem('look_theme') || 'rose';
      var f = localStorage.getItem('look_font') || 'amiri';
      var sz = localStorage.getItem('look_size') || '1';
      b.innerHTML =
        '<div class="card"><p class="card__t">الألوان</p><div class="act" style="flex-wrap:wrap;gap:8px">' +
        [['rose', 'وردي'], ['night', 'ليلي'], ['sea', 'بحر'], ['sand', 'رملي'], ['eid', 'العيد'], ['ramadan', 'رمضان']].map(function (x) {
          return '<button class="act__b" data-th="' + x[0] + '" style="' + (t === x[0] ? 'background:#f5e7ea;' : '') + '">' + x[1] + '</button>';
        }).join('') + '</div></div>' +
        '<div class="card"><p class="card__t">الخط</p><div class="act" style="flex-wrap:wrap;gap:8px">' +
        [['amiri', 'أميري'], ['cairo', 'القاهرة'], ['plex', 'بلكس']].map(function (x) {
          return '<button class="act__b" data-fn="' + x[0] + '" style="' + (f === x[0] ? 'background:#f5e7ea;' : '') + '">' + x[1] + '</button>';
        }).join('') + '</div></div>' +
        '<div class="card"><p class="card__t">خلفية الشات</p><p class="q__s">صورة من عندك تبقى ورا الرسايل.</p>' +
        '<div class="act" style="gap:8px;margin-top:8px"><button class="act__b" id="lk-bg">اختار صورة</button><button class="act__b" id="lk-bgx">شيلها</button></div></div>' +
        '<div class="card"><p class="card__t">شاشة الفتح</p><p class="q__s">صورة تظهر لحظة لما تفتح الأبليكيشن.</p>' +
        '<div class="act" style="gap:8px;margin-top:8px"><button class="act__b" id="lk-sp">اختار صورة</button><button class="act__b" id="lk-spx">شيلها</button></div></div>' +
        '<div class="card"><p class="card__t">صوت التنبيه</p><p class="q__s">يشتغل والتطبيق مفتوح، ويبقى فويس من فويساتكم.</p>' +
        '<div class="act" style="gap:8px;margin-top:8px"><button class="act__b" id="lk-snd">اختار فويس</button><button class="act__b" id="lk-sndx">صوت عادي</button></div></div>' +
        '<div class="card"><p class="card__t">حجم الخط</p><div class="act" style="gap:8px">' +
        [['0.92', 'أصغر'], ['1', 'عادي'], ['1.12', 'أكبر']].map(function (x) {
          return '<button class="act__b" data-sz="' + x[0] + '" style="' + (sz === x[0] ? 'background:#f5e7ea;' : '') + '">' + x[1] + '</button>';
        }).join('') + '</div></div>';
      Array.prototype.forEach.call(b.querySelectorAll('[data-th]'), function (x) { x.onclick = function () { localStorage.setItem('look_theme', x.dataset.th); applyLook(); paint(); }; });
      Array.prototype.forEach.call(b.querySelectorAll('[data-fn]'), function (x) { x.onclick = function () { localStorage.setItem('look_font', x.dataset.fn); applyLook(); paint(); }; });
      Array.prototype.forEach.call(b.querySelectorAll('[data-sz]'), function (x) { x.onclick = function () { localStorage.setItem('look_size', x.dataset.sz); applyLook(); paint(); }; });
      var bgIn = document.getElementById('lk-bg'), spIn = document.getElementById('lk-sp');
      function pickImg(cb) {
        var f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*';
        f.onchange = function () {
          var file = f.files && f.files[0]; if (!file) return;
          var img = new Image(), u = URL.createObjectURL(file);
          img.onload = function () {
            var sc = Math.min(1, 900 / Math.max(img.width, img.height));
            var cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
            cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
            URL.revokeObjectURL(u);
            cb(cv.toDataURL('image/jpeg', 0.75));
          };
          img.src = u;
        };
        f.click();
      }
      bgIn.onclick = function () { pickImg(function (d) { localStorage.setItem('look_bg', d); applyLook(); toast('اتظبطت'); }); };
      document.getElementById('lk-bgx').onclick = function () { localStorage.removeItem('look_bg'); applyLook(); toast('اتشالت'); };
      spIn.onclick = function () { pickImg(function (d) { localStorage.setItem('look_splash', d); toast('اتظبطت'); }); };
      document.getElementById('lk-spx').onclick = function () { localStorage.removeItem('look_splash'); toast('اتشالت'); };
      document.getElementById('lk-snd').onclick = async function () {
        var vs = state.msgs.filter(function (m) { return m.kind === 'voice' && m.media_path; });
        if (!vs.length) return toast('لسه مفيش فويس');
        var pick = vs[Math.floor(Math.random() * vs.length)];
        localStorage.setItem('alert_sound', pick.media_path);
        toast('صوت التنبيه بقى فويس من فويساتكم');
      };
      document.getElementById('lk-sndx').onclick = function () { localStorage.removeItem('alert_sound'); toast('رجع الصوت العادي'); };
    }
    paint();
  }
  applyLook();
  /* ================= الخصوصية ================= */
  function b64(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))); }
  function unb64(str) { var bin = atob(str); var u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
  async function deriveKey(pass, salt) {
    var enc = new TextEncoder();
    var base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: 150000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function encryptedBackup() {
    var pass = await askText('كلمة سر الملف (مش هتتخزن في أي مكان — من غيرها الملف مش هيتفتح)', '');
    if (!pass || pass.length < 6) return toast('كلمة السر ٦ حروف على الأقل');
    toast('بجهز النسخة…');
    var msgs = state.msgs.map(function (m) { return { kind: m.kind, body: m.body, sender_name: m.sender_name, created_at: m.created_at, media_path: m.media_path, album: m.album, expires_at: m.expires_at }; });
    var payload = JSON.stringify({ v: 1, room: state.room, exported_at: new Date().toISOString(), story: state.story || null, messages: msgs });
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var key = await deriveKey(pass, salt);
    var ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(payload));
    var out = JSON.stringify({ f: 'beina-backup', v: 1, salt: b64(salt), iv: b64(iv), data: b64(ct) });
    var blob = new Blob([out], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'beina-backup-' + new Date().toISOString().slice(0, 10) + '.beina';
    document.body.appendChild(a); a.click(); a.remove();
    toast('اتنزلت — من غير كلمة السر مش هتتفتح');
  }
  function lockEnabled() { return localStorage.getItem('app_lock') === '1'; }
  async function enableLock() {
    if (!window.PublicKeyCredential) return toast('الجهاز ده مش بيدعم البصمة في المتصفح');
    try {
      var cred = await navigator.credentials.create({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        rp: { name: 'بينا' },
        user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'beina-user', displayName: 'بينا' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
        timeout: 60000
      } });
      localStorage.setItem('app_lock', '1');
      localStorage.setItem('app_lock_id', b64(cred.rawId));
      toast('القفل اتفعّل على الجهاز ده');
      return true;
    } catch (e) { toast('مش عارفة أفعّل البصمة'); return false; }
  }
  async function requireUnlock() {
    if (!lockEnabled()) return true;
    try {
      var id = unb64(localStorage.getItem('app_lock_id') || '');
      await navigator.credentials.get({ publicKey: {
        challenge: crypto.getRandomValues(new Uint8Array(32)),
        allowCredentials: id.length ? [{ type: 'public-key', id: id }] : [],
        userVerification: 'required', timeout: 60000
      } });
      return true;
    } catch (e) { return false; }
  }
  function lockScreen() {
    var l = document.createElement('div');
    l.className = 'lockscr';
    l.innerHTML = '<div style="text-align:center"><div style="font-size:44px">🔒</div><p style="font-family:var(--disp);font-size:20px;color:var(--rose2);margin:8px 0 14px">بينا مقفول</p><button class="add" id="lk-open">افتح بالبصمة</button></div>';
    document.body.appendChild(l);
    document.getElementById('lk-open').onclick = async function () {
      if (await requireUnlock()) { l.remove(); start(); }
    };
  }
  async function openPrivacy() {
    var sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = '<div class="sheet__top"><div class="sheet__t">الخصوصية</div><button class="sheet__x">×</button></div><div class="sheet__body" id="pv"></div>';
    document.body.appendChild(sh);
    sh.querySelector('.sheet__x').onclick = function () { sh.remove(); };
    var b = sh.querySelector('#pv');
    var on = lockEnabled();
    b.innerHTML =
      '<div class="card"><p class="card__t">قفل ببصمة أو وش</p><p class="q__s">يقفل التطبيق على الجهاز ده لوحده. لو حد مسك الموبايل مش هيفتح غير ببصمتك.</p>' +
      '<button class="add" id="pv-lock" style="margin-top:8px">' + (on ? 'شيل القفل' : 'فعّل القفل') + '</button></div>' +
      '<div class="card"><p class="card__t">قفل سريع</p><p class="q__s">لما تسيب التطبيق دقيقة، يتقفل لوحده (محتاج القفل فوق متفعل).</p></div>' +
      '<div class="card"><p class="card__t">تصدير مشفر</p><p class="q__s">ملف فيه رسايلكم متقفل بكلمة سر انت بتكتبها. لسه مفيش استرجاع جوه الأبليكيشن — ده تصدير مش نسخة احتياطية، ولو نسيت كلمة السر الملف مش هيتفتح.</p>' +
      '<button class="add" id="pv-backup" style="margin-top:8px">نزّل التصدير</button></div>' +
      '<div class="card"><p class="card__t">مين يقدر يدخل</p><p class="q__s">الغرفة دي مقفولة على مقعدين بالظبط، ومحدش يدخل غير بالكود اللي انت بتبعته. بس خد بالك: الكود + الاسم مش تأكيد هوية — أي حد معاه الكود ويختار اسم يقدر ياخد المقعد. قفل الـ٤ أرقام بيمنع حد ياخد مقعدك من جهاز تاني، لكنه مش بيثبت مين انت.</p></div>' +
      '<div class="card"><p class="card__t">الإشعارات</p><p class="q__s">بتوصل من غير صوت ولا اهتزاز، وبتفضل شغالة لحد ما تدوس «إلغاء الإشعارات» بنفسك. مفيش حاجة تانية بتلغيها.</p>' +
      '<div class="act" style="gap:8px;margin-top:8px"><button class="act__b" id="pv-push-on">فعّل الإشعارات</button><button class="act__b" id="pv-push-off">إلغاء الإشعارات</button></div></div>' +
      '<div class="card"><p class="card__t">إخفاء نص الإشعارات</p><p class="q__s">الإشعار يبقى «رسالة جديدة» من غير اسم ولا كلام، لو حد شاف شاشتك.</p>' +
      '<button class="add" id="pv-hide" style="margin-top:8px">' + ((state.kv.hidepush && state.kv.hidepush.on) ? 'شيل الإخفاء' : 'فعّل الإخفاء') + '</button></div>' +
      '<div class="card"><p class="card__t">اخرج من كل الأجهزة</p><p class="q__s">أي جهاز تاني فاتح الغرفة هيطلع بره، وهتحتاج الكود تاني.</p>' +
      '<button class="add" id="pv-out" style="margin-top:8px">اطلع من الباقي</button></div>' +
      '<div class="card"><p class="card__t">الشكل</p><p class="q__s">ألوان، خط، وحجم الخط.</p><button class="add" id="pv-look" style="margin-top:8px">افتح الشكل</button></div>' +
      '<div class="card"><p class="card__t">امسح الرسايل والذكريات</p><p class="q__s">بيمسح الرسايل والصور المرفوعة والحكاية من الغرفة نهائي — للاتنين. مش بيتمسح حاجة من على جهازك.</p>' +
      '<button class="add" id="pv-wipe" style="margin-top:8px;background:#fbe3e6">امسح كل حاجة</button></div>';
    b.querySelector('#pv-lock').onclick = async function () {
      if (on) { localStorage.removeItem('app_lock'); localStorage.removeItem('app_lock_id'); toast('اتشال القفل'); sh.remove(); }
      else if (await enableLock()) sh.remove();
    };
    b.querySelector('#pv-push-on').onclick = async function () { await enablePush(); };
    b.querySelector('#pv-push-off').onclick = async function () { await disablePush(); sh.remove(); };
    b.querySelector('#pv-hide').onclick = async function () {
      var on2 = !(state.kv.hidepush && state.kv.hidepush.on);
      if (await setKv('hidepush', { on: on2 })) { toast(on2 ? 'الإشعارات بقت مخفية' : 'الإشعارات رجعت زي الأول'); sh.remove(); openPrivacy(); }
    };
    b.querySelector('#pv-out').onclick = async function () {
      var cur = (state.kv.epoch && state.kv.epoch.n) || 0;
      var ok = await setKv('epoch', { n: cur + 1 });
      if (ok) { localStorage.setItem('my_epoch', String(cur + 1)); toast('الأجهزة التانية هتطلع'); sh.remove(); }
    };
    b.querySelector('#pv-look').onclick = function () { sh.remove(); openLook(); };
    b.querySelector('#pv-backup').onclick = function () { encryptedBackup(); };
    b.querySelector('#pv-wipe').onclick = async function () {
      var t = await askText('اكتب «امسح» عشان تتأكد', '');
      if ((t || '').trim() !== 'امسح') return toast('ممسحتش حاجة');
      sh.remove();
      toast('بمسح…');
      try {
        var lst = await sb.storage.from('media').list(state.room, { limit: 1000 });
        var names = (lst.data || []).map(function (f) { return state.room + '/' + f.name; });
        if (names.length) await sb.storage.from('media').remove(names);
      } catch (e) { console.error(e); }
      var r = await sb.rpc('wipe_room');
      if (r.error) return toast('مش عارفة أمسح');
      state.msgs = []; state.urls = {}; renderMsgs(); toast('اتمسح كله');
    };
  }
  function memoryGame() {
    var icons = ['💗', '🌹', '🌙', '☕', '🎶', '🍫', '🐣', '✨'];
    var deck = icons.concat(icons).sort(function () { return Math.random() - 0.5; });
    var open = [], done = 0, lock = false;
    var m = modal('<div class="modal__card" style="padding:12px"><p style="font-family:var(--disp);font-size:18px;color:var(--rose2);text-align:center">كروت مقلوبة</p>' +
      '<div id="mg" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0"></div>' +
      '<button class="act__b" id="mg-x">قفل</button></div>');
    var grid = m.querySelector('#mg');
    deck.forEach(function (ic, i) {
      var c = document.createElement('button');
      c.textContent = '•'; c.style.cssText = 'aspect-ratio:1;font-size:26px;border-radius:14px;background:#fffaf5;border:1px solid var(--line)';
      c.onclick = function () {
        if (lock || c.dataset.open === '1' || c.dataset.done === '1') return;
        c.textContent = ic; c.dataset.open = '1'; open.push({ c: c, ic: ic });
        if (open.length === 2) {
          lock = true;
          var a = open[0], b = open[1];
          setTimeout(function () {
            if (a.ic === b.ic) { a.c.dataset.done = '1'; b.c.dataset.done = '1'; a.c.style.background = '#f7e3e8'; b.c.style.background = '#f7e3e8'; done++; if (done === icons.length) toast('خلصتوها كلها ♥'); }
            else { a.c.textContent = '•'; b.c.textContent = '•'; a.c.dataset.open = '0'; b.c.dataset.open = '0'; }
            open = []; lock = false;
          }, 650);
        }
      };
      grid.appendChild(c);
    });
    m.querySelector('#mg-x').onclick = function () { m.remove(); };
  }

  /* ================= ذكي ================= */
  var SWEET = ['بحبك','حبيبي','حبيبتي','وحشتيني','وحشتني','قلبي','روحي','يا عمري','حياتي','أحبك','احبك','عسولة','قمر','يا قمر','تسلم','ربنا يخليك','كلامك حلو','مشتاق','مشتاقة'];
  var HARSH = ['غبي','غبية','بضان','قرف','مش طايق','سيبيني','خلص','كرهتك','زفت','تعبان منك'];
  var GIFTS = [
    { n: 'بوكيه ورد صغير', p: 300 }, { n: 'شوكولاتة بلجيكي', p: 450 }, { n: 'سلسلة فضة بسيطة', p: 900 },
    { n: 'عطر رجالي/حريمي', p: 1200 }, { n: 'ساعة بسيطة', p: 1500 }, { n: 'شنطة صغيرة', p: 2000 }, { n: 'تليفون/سماعة', p: 4000 }
  ];
  var OUTINGS = [
    'قعدة على النيل بالليل', 'فطار بره بدري', 'سينما + أكل بعدها', 'مشي في مكان هادي',
    'زيارة مكان جديد في البلد', 'قعدة في كافيه بعيد عن الزحمة', 'أكل بيتي معمول مع بعض', 'طلعة بحر لو قريبين'
  ];
  var NIGHT = ['إيه أحلى حاجة حصلت النهارده؟', 'مين فينا اللي كان محتاج حضن النهارده؟', 'إيه الحاجة الصغيرة اللي عملتها عشاني؟', 'لو الدنيا كانت هدية، هي هتكون إيه؟', 'إيه أول حاجة عجبتك فيّ؟'];
  function countSweet(msgs) { var a = 0, b = 0; msgs.forEach(function (m) { if (!m.body || m.kind !== 'text') return; var t = m.body; var hit = SWEET.some(function (w) { return t.indexOf(w) >= 0; }); if (!hit) return; if (m.sender === state.uid) a++; else b++; }); return { a: a, b: b }; }
  function firstLove() {
    for (var i = 0; i < state.msgs.length; i++) {
      var m = state.msgs[i];
      if (m.kind === 'text' && m.body && (m.body.indexOf('بحبك') >= 0 || m.body.indexOf('احبك') >= 0 || m.body.indexOf('أحبك') >= 0)) return m;
    }
    return null;
  }
  function suggestReplies() {
    var last = null;
    for (var i = state.msgs.length - 1; i >= 0; i--) { if (state.msgs[i].sender !== state.uid) { last = state.msgs[i]; break; } }
    if (!last) return [];
    var t = last.body || '';
    if (/[?؟]/.test(t)) return ['أيوة', 'لأ', 'هقولك حالاً'];
    if (last.kind === 'photo') return ['حلوة أوي ♥', 'شوفتها وحبيتها', 'وريني تاني'];
    if (last.kind === 'voice') return ['سمعتها ♥', 'صوتك حلو', 'هرد عليك بصوت'];
    if (SWEET.some(function (w) { return t.indexOf(w) >= 0; })) return ['وأنا أكتر ♥', 'قلبي', 'وحشتيني'];
    return ['حاضر', 'بحبك ♥', 'كلامك صح'];
  }
  function paintAvatars() {
    var host = document.getElementById('hdr-av');
    if (!host) return;
    var av = (state.kv.avatars && state.kv.avatars.map) || {};
    var ids = [state.partner && state.partner.uid, state.uid].filter(Boolean);
    if (!ids.some(function (i) { return av[i]; })) { host.innerHTML = ''; return; }
    host.innerHTML = ids.map(function (i) {
      return av[i] ? '<span class="hdr-av__i" data-av="' + esc(av[i]) + '"></span>' : '';
    }).join('');
    Array.prototype.forEach.call(host.querySelectorAll('[data-av]'), function (sp) {
      mediaUrl(sp.dataset.av).then(function (u) { if (u) sp.style.backgroundImage = 'url(' + u + ')'; });
    });
  }
  function paintSuggestions() {
    var host = document.getElementById('sugg');
    if (!host) return;
    var list = suggestReplies();
    host.innerHTML = list.map(function (t) { return '<button class="sugg__b">' + esc(t) + '</button>'; }).join('');
    Array.prototype.forEach.call(host.querySelectorAll('.sugg__b'), function (b) {
      b.onclick = async function () { host.innerHTML = ''; await insert(base('text', { body: b.textContent })); };
    });
  }
  function digest() {
    var now = Date.now(), day = state.msgs.filter(function (m) { return m.created_at && now - new Date(m.created_at).getTime() < 86400000; });
    var t = day.filter(function (m) { return m.kind === 'text'; }).length;
    var p = day.filter(function (m) { return m.kind === 'photo' || m.kind === 'video'; }).length;
    var v = day.filter(function (m) { return m.kind === 'voice'; }).length;
    return 'آخر ٢٤ ساعة: ' + nf.format(t) + ' رسالة · ' + nf.format(p) + ' صورة · ' + nf.format(v) + ' فويس';
  }
  function printMemory() {
    var w = window.open('', '_blank');
    if (!w) return toast('المتصفح منع النافذة');
    var rows = state.msgs.filter(function (m) { return m.kind === 'text' || m.kind === 'note'; }).slice(-300).map(function (m) {
      var who = m.sender === state.uid ? ((state.me && state.me.name) || 'أنا') : ((state.partner && state.partner.name) || 'التاني');
      var d = m.created_at ? new Date(m.created_at).toLocaleString('ar-EG') : '';
      return '<div class="row"><b>' + (m.kind === 'note' ? '♥' : who) + '</b> <span>' + esc(m.body || '') + '</span><i>' + esc(d) + '</i></div>';
    }).join('');
    w.document.write('<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>ذكرياتنا</title><style>body{font-family:system-ui;padding:24px;line-height:1.7}h1{font-size:20px}.row{border-bottom:1px solid #eee;padding:6px 0}.row i{color:#999;font-size:11px;margin-inline-start:8px}</style></head><body><h1>ذكرياتنا</h1>' + rows + '<script>window.print()</script></body></html>');
    w.document.close();
  }
  async function openSmart() {
    var sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = '<div class="sheet__top"><div class="sheet__t">حاجات ذكية</div><button class="sheet__x">×</button></div><div class="sheet__body" id="sm"></div>';
    document.body.appendChild(sh);
    sh.querySelector('.sheet__x').onclick = function () { sh.remove(); };
    var b = sh.querySelector('#sm');
    var g = GIFTS.filter(function (x) { return x.p <= (parseInt(localStorage.getItem('gift_budget') || '1500', 10)); });
    var o = OUTINGS[Math.floor(Math.random() * OUTINGS.length)];
    b.innerHTML =
      '<div class="card"><p class="card__t">هدية على ميزانية</p><p class="q__s">ميزانيتك: ' + nf.format(parseInt(localStorage.getItem('gift_budget') || '1500', 10)) + ' ج</p>' +
      '<div class="act" style="gap:6px;flex-wrap:wrap;margin:8px 0">' + [500, 1000, 1500, 3000].map(function (v) { return '<button class="act__b" data-bud="' + v + '">' + nf.format(v) + '</button>'; }).join('') + '</div>' +
      (g.length ? g.map(function (x) { return '<div class="lbx__cm">' + esc(x.n) + ' — حوالي ' + nf.format(x.p) + ' ج</div>'; }).join('') : '<p class="q__s">مفيش اقتراح في الحد ده</p>') + '</div>' +
      '<div class="card"><p class="card__t">خروجة قريبة</p><p class="q__s" id="sm-out">' + esc(o) + '</p><div class="act" style="margin-top:8px"><button class="act__b" id="sm-out2">واحدة تانية</button><button class="act__b" id="sm-outs">ابعتها</button></div></div>' +
      '<div class="card"><p class="card__t">ترجمة رسالة</p><p class="q__s">افتح أي رسالة، ومن القائمة اختار «ترجمها» — بتفتح في جوجل ترانسليت. مفيش ترجمة جوه الأبليكيشن من غير خدمة مدفوعة.</p></div>' +
      '<div class="card"><p class="card__t">تصدير ذكريات PDF</p><p class="q__s">يفتح صفحة فيها كلامكم، وتطبعها PDF من المتصفح.</p><button class="add" id="sm-pdf" style="margin-top:8px">افتح التصدير</button></div>' +
      '<div class="card"><p class="card__t">سؤال قبل النوم</p><p class="q__s" id="sm-nq">' + esc(NIGHT[Math.floor(Math.random() * NIGHT.length)]) + '</p><div class="act" style="margin-top:8px"><button class="act__b" id="sm-nq2">سؤال تاني</button><button class="act__b" id="sm-nqs">ابعته</button></div></div>';
    Array.prototype.forEach.call(b.querySelectorAll('[data-bud]'), function (x) {
      x.onclick = function () { localStorage.setItem('gift_budget', x.dataset.bud); sh.remove(); openSmart(); };
    });
    b.querySelector('#sm-out2').onclick = function () { b.querySelector('#sm-out').textContent = OUTINGS[Math.floor(Math.random() * OUTINGS.length)]; };
    b.querySelector('#sm-outs').onclick = async function () { await insert(base('text', { body: 'تعالي نعمل حاجة: ' + b.querySelector('#sm-out').textContent })); toast('بعتت'); };
    b.querySelector('#sm-nq2').onclick = function () { b.querySelector('#sm-nq').textContent = NIGHT[Math.floor(Math.random() * NIGHT.length)]; };
    b.querySelector('#sm-nqs').onclick = async function () { await insert(base('text', { body: b.querySelector('#sm-nq').textContent })); toast('بعتت'); };
    b.querySelector('#sm-pdf').onclick = function () { printMemory(); };
  }
  function renderUs() {
    var box = $('#us'); if (!box) return;
    var first = state.msgs.length ? state.msgs[0].created_at : null;
    var together = first ? daysSince(first) : 0;
    var lastAt = state.msgs.length ? state.msgs[state.msgs.length - 1].created_at : null;
    var quiet = lastAt ? daysSince(lastAt) : 0;
    var cd = state.kv.cd || null;
    var week = state.msgs.filter(function (m) { return m.created_at && (Date.now() - new Date(m.created_at).getTime()) < 7 * 86400000; });
    var wkMsgs = week.filter(function (m) { return m.kind === 'text'; }).length;
    var wkMedia = week.filter(function (m) { return m.kind === 'photo' || m.kind === 'video' || m.kind === 'voice'; }).length;
    var occ = (state.kv.occ && state.kv.occ.list) || [];

    var h = '';
    h += '<div class="card"><p class="card__t">بقالنا مع بعض</p><p class="card__q">' + nf.format(together) + ' يوم</p>' +
      '<p class="q__s">' + (quiet === 0 ? 'واتكلمتوا النهارده ♥' : 'بقالكوا ' + nf.format(quiet) + ' يوم من غير كلام — ابعتلها حاجة') + '</p></div>';

    h += '<div class="card"><p class="card__t">عدّاد الفرح</p>' +
      (cd ? '<p class="card__q">فاضل ' + nf.format(Math.max(0, Math.ceil((new Date(cd.date).getTime() - Date.now()) / 86400000))) + ' يوم</p><p class="q__s">' + esc(cd.name) + '</p>' : '<p class="q__s">حدد يوم فرحكم وأنا أعدّلك</p>') +
      '<button class="add" id="us-cd" style="margin-top:8px">' + (cd ? 'غيّر العدّاد' : 'ظبط العدّاد') + '</button></div>';

    h += '<div class="card"><p class="card__t">قولها بحبك</p><p class="q__s">بضغطة واحدة توصلها</p>' +
      '<button class="add" id="us-love" style="margin-top:8px">♥ بحبك</button></div>';

    h += '<div class="card"><p class="card__t">مفاجأة النهارده</p><p class="q__s" id="us-idea">' + esc(IDEAS[Math.floor(Math.random() * IDEAS.length)]) + '</p>' +
      '<div class="act" style="margin-top:8px"><button class="act__b" id="us-idea-send">ابعتها</button><button class="act__b" id="us-idea-new">واحدة تانية</button></div></div>';

    h += '<div class="card"><p class="card__t">خد قرار</p><p class="q__s">اكتب حاجتين وأنا أختار بالقرعة</p>' +
      '<input id="us-a" placeholder="الأولى" style="width:100%;margin:8px 0;padding:10px;border-radius:12px;border:1px solid var(--line)" />' +
      '<input id="us-b" placeholder="التانية" style="width:100%;margin-bottom:8px;padding:10px;border-radius:12px;border:1px solid var(--line)" />' +
      '<button class="add" id="us-pick">اختار</button><p class="q__s" id="us-picked" style="margin-top:8px"></p></div>';

    h += '<div class="card"><p class="card__t">انتي زعلانة؟</p><p class="q__s" id="us-sorry">' + esc(SORRY[Math.floor(Math.random() * SORRY.length)]) + '</p>' +
      '<div class="act" style="margin-top:8px"><button class="act__b" id="us-sorry-send">ابعتها</button><button class="act__b" id="us-sorry-new">كلام تاني</button></div></div>';

    h += '<div class="card"><p class="card__t">مناسباتكم</p>' +
      (occ.length ? occ.map(function (o, i) {
        var dd = Math.ceil((new Date(o.date + 'T00:00:00').getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
        if (dd < 0) dd += 365;
        return '<div class="lbx__cm">' + esc(o.name) + ' — ' + (dd === 0 ? 'النهارده!' : 'فاضل ' + nf.format(dd) + ' يوم') + '</div>';
      }).join('') : '<p class="q__s">لسه مفيش مناسبة مسجلة</p>') +
      '<button class="add" id="us-occ" style="margin-top:8px">ضيف مناسبة</button></div>';

    var soon = occ.map(function (o) {
      var dd = Math.ceil((new Date(o.date + 'T00:00:00').getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
      if (dd < 0) dd += 365;
      return { n: o.name, d: dd };
    }).filter(function (o) { return o.d === 0 || o.d === 1 || o.d === 7; });
    if (soon.length) h += '<div class="card"><p class="card__t">فاضل شوية</p>' + soon.map(function (o) {
      return '<p class="q__s">' + esc(o.n) + ' — ' + (o.d === 0 ? 'النهارده!' : 'فاضل ' + nf.format(o.d) + ' يوم') + '</p>';
    }).join('') + '</div>';

    var pts = { a: 0, b: 0 };
    state.msgs.forEach(function (mm) { if ((mm.kind === 'game' || mm.kind === 'quiz') && mm.sender) { pts[mm.sender === state.uid ? 'a' : 'b']++; } });
    h += '<div class="card"><p class="card__t">نقاط اللعب</p><p class="q__s">انت ' + nf.format(pts.a) + ' · ' + esc((state.partner && state.partner.name) || 'التاني') + ' ' + nf.format(pts.b) + '</p></div>';

    var plan = (state.kv.plan && state.kv.plan.text) || '';
    h += '<div class="card"><p class="card__t">خطتنا الأسبوع</p><p class="q__s" id="us-plan-t">' + (plan ? esc(plan) : 'لسه مفيش خطة') + '</p>' +
      '<button class="add" id="us-plan" style="margin-top:8px">' + (plan ? 'غيّر الخطة' : 'اكتب الخطة') + '</button></div>';

    var songs = (state.kv.songs && state.kv.songs.list) || [];
    h += '<div class="card"><p class="card__t">أغانينا</p>' +
      (songs.length ? songs.map(function (sg, si) {
        return '<div class="lbx__cm" style="display:flex;justify-content:space-between;align-items:center;gap:6px"><span>' + nf.format(si + 1) + '. ' + esc(sg) + '</span>' +
          '<span><button data-up="' + si + '" class="act__b" style="padding:2px 8px">▲</button> <button data-del="' + si + '" class="act__b" style="padding:2px 8px">×</button></span></div>';
      }).join('') : '<p class="q__s">لسه مفيش أغاني</p>') +
      '<button class="add" id="us-song" style="margin-top:8px">ضيف أغنية</button></div>';

    h += '<div class="card"><p class="card__t">فيديو من صوركم</p><p class="q__s">عرض سريع لكل صوركم مع بعض</p>' +
      '<button class="add" id="us-slides" style="margin-top:8px">شغّل العرض</button></div>';

    var sw = countSweet(state.msgs);
    h += '<div class="card"><p class="card__t">عدّاد الكلام الحلو</p><p class="q__s">انت ' + nf.format(sw.a) + ' · ' + esc((state.partner && state.partner.name) || 'التاني') + ' ' + nf.format(sw.b) + '</p></div>';
    var fl = firstLove();
    if (fl) h += '<div class="card"><p class="card__t">أول مرة قلنا بحبك</p><p class="q__s">«' + esc((fl.body || '').slice(0, 60)) + '»</p><p class="q__s">' + esc(new Date(fl.created_at).toLocaleDateString('ar-EG')) + '</p></div>';
    var wish = (state.kv.wish && state.kv.wish.list) || [];
    h += '<div class="card"><p class="card__t">قايمة أمنيات</p>' + (wish.length ? wish.map(function (w, i) { return '<div class="lbx__cm">• ' + esc(w) + '</div>'; }).join('') : '<p class="q__s">لسه فاضية</p>') + '<button class="add" id="us-wish" style="margin-top:8px">ضيف أمنية</button></div>';
    var todo = (state.kv.todo && state.kv.todo.list) || [];
    h += '<div class="card"><p class="card__t">حاجات نعملها مع بعض</p>' + (todo.length ? todo.map(function (w) { return '<div class="lbx__cm">• ' + esc(w) + '</div>'; }).join('') : '<p class="q__s">لسه فاضية</p>') + '<button class="add" id="us-todo" style="margin-top:8px">ضيف حاجة</button></div>';
    var places = (state.kv.places && state.kv.places.list) || [];
    h += '<div class="card"><p class="card__t">أماكن روحناها</p>' + (places.length ? places.map(function (w) { return '<div class="lbx__cm"><a href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(w) + '" target="_blank" rel="noopener" style="color:var(--rose2)">' + esc(w) + '</a></div>'; }).join('') : '<p class="q__s">لسه مفيش أماكن</p>') + '<button class="add" id="us-place" style="margin-top:8px">ضيف مكان</button></div>';
    var moments = (state.kv.moments && state.kv.moments.list) || [];
    h += '<div class="card"><p class="card__t">لحظات محفوظة</p>' + (moments.length ? moments.slice(-5).map(function (w) { return '<div class="lbx__cm">' + esc(w.t) + ' — ' + esc(w.d) + '</div>'; }).join('') : '<p class="q__s">لسه مفيش لحظات</p>') + '<button class="add" id="us-mom" style="margin-top:8px">احفظ لحظة</button></div>';
    h += '<div class="card"><p class="card__t">صورة عشوائية</p><p class="q__s">من ذكرياتكم</p><button class="add" id="us-rand" style="margin-top:8px">هات صورة</button></div>';
    h += '<div class="card"><p class="card__t">حاجات ذكية</p><p class="q__s">هدية، خروجة، سؤال قبل النوم، تصدير.</p><button class="add" id="us-smart" style="margin-top:8px">افتح</button></div>';
    var av = (state.kv.avatars && state.kv.avatars.map) || {};
    h += '<div class="card"><p class="card__t">صورتكم</p><div style="display:flex;gap:14px;align-items:center;margin-top:8px">' +
      '<div style="text-align:center"><div id="av-me" style="width:64px;height:64px;border-radius:50%;background:#f2e4e7;overflow:hidden;display:grid;place-items:center">' + (av[state.uid] ? '<img id="av-me-i" style="width:100%;height:100%;object-fit:cover" />' : '<span style="font-size:22px">🙂</span>') + '</div><p class="q__s" style="margin-top:6px">' + esc((state.me && state.me.name) || 'أنا') + '</p></div>' +
      '<div style="text-align:center"><div id="av-p" style="width:64px;height:64px;border-radius:50%;background:#f2e4e7;overflow:hidden;display:grid;place-items:center">' + ((state.partner && av[state.partner.uid]) ? '<img id="av-p-i" style="width:100%;height:100%;object-fit:cover" />' : '<span style="font-size:22px">🙂</span>') + '</div><p class="q__s" style="margin-top:6px">' + esc((state.partner && state.partner.name) || 'التاني') + '</p></div>' +
      '</div><button class="add" id="us-avatar" style="margin-top:10px">غيّر صورتي</button></div>';
    h += '<div class="card"><p class="card__t">تلخيص المحادثة</p><p class="q__s">' + esc(digest()) + '</p></div>';
    var remind = (state.kv.remind && state.kv.remind.list) || [];
    h += '<div class="card"><p class="card__t">فكرني أقولها</p>' + (remind.length ? remind.map(function (w) { return '<div class="lbx__cm">• ' + esc(w) + '</div>'; }).join('') : '<p class="q__s">مفيش حاجة مستنية</p>') + '<button class="add" id="us-remind" style="margin-top:8px">ضيف حاجة</button></div>';
    var songsM = (state.kv.songs && state.kv.songs.list) || [];
    var songOfMonth = songsM.length ? songsM[new Date().getMonth() % songsM.length] : null;
    h += '<div class="card"><p class="card__t">أغنية الشهر</p><p class="q__s">' + (songOfMonth ? esc(songOfMonth) : 'ضيف أغاني في «أغانينا» وهختار واحدة كل شهر') + '</p>' +
      (songOfMonth ? '<a class="add" style="margin-top:8px;display:inline-block;text-decoration:none" href="https://www.youtube.com/results?search_query=' + encodeURIComponent(songOfMonth) + '" target="_blank" rel="noopener">اسمعها</a>' : '') + '</div>';
    h += '<div class="card"><p class="card__t">تقرير الأسبوع</p><p class="q__s">' +
      nf.format(wkMsgs) + ' رسالة و ' + nf.format(wkMedia) + ' صورة وصوت الأسبوع ده</p></div>';
    box.innerHTML = h;

    $('#us-cd').onclick = async function () {
      var nm = await askText('اسم المناسبة (فرحنا، عيد جوازنا…)', cd ? cd.name : '');
      if (nm === null || !nm.trim()) return;
      var dt = await askText('التاريخ زي 2027-02-14', cd ? cd.date : '');
      if (!dt || !/^\d{4}-\d{2}-\d{2}$/.test(dt.trim())) return toast('التاريخ مش صح');
      if (await setKv('cd', { name: nm.trim(), date: dt.trim() })) renderUs();
    };
    $('#us-love').onclick = async function () { await insert(base('text', { body: 'بحبك ♥' })); toast('وصلتلها'); };
    $('#us-idea-send').onclick = async function () { await insert(base('text', { body: $('#us-idea').textContent })); toast('بعتت الفكرة'); };
    $('#us-idea-new').onclick = function () { $('#us-idea').textContent = IDEAS[Math.floor(Math.random() * IDEAS.length)]; };
    $('#us-pick').onclick = function () {
      var a = ($('#us-a').value || '').trim(), b = ($('#us-b').value || '').trim();
      if (!a || !b) return toast('اكتب الاتنين');
      var pick = Math.random() < 0.5 ? a : b;
      $('#us-picked').textContent = 'القرعة وقعت على: ' + pick;
    };
    $('#us-sorry-send').onclick = async function () { await insert(base('text', { body: $('#us-sorry').textContent })); toast('بعتتها'); };
    $('#us-sorry-new').onclick = function () { $('#us-sorry').textContent = SORRY[Math.floor(Math.random() * SORRY.length)]; };
    $('#us-occ').onclick = async function () {
      var nm = await askText('اسم المناسبة (عيد ميلادها، ذكرى أول كلام)', '');
      if (!nm || !nm.trim()) return;
      var dt = await askText('التاريخ زي 2027-05-11', '');
      if (!dt || !/^\d{4}-\d{2}-\d{2}$/.test(dt.trim())) return toast('التاريخ مش صح');
      var arr = ((state.kv.occ && state.kv.occ.list) || []).slice(); arr.push({ name: nm.trim(), date: dt.trim() });
      if (await setKv('occ', { list: arr })) renderUs();
    };
    $('#us-plan').onclick = async function () {
      var v = await askText('خطتنا الأسبوع (مثلاً: جمعة سينما، سبت عند مامتها)', (state.kv.plan && state.kv.plan.text) || '');
      if (v === null) return;
      if (await setKv('plan', { text: v.trim().slice(0, 300) })) renderUs();
    };
    $('#us-song').onclick = async function () {
      var nm2 = await askText('اسم أغنية', '');
      if (!nm2 || !nm2.trim()) return;
      var cur2 = (state.kv.songs && state.kv.songs.list) || [];
      if (await setKv('songs', { list: cur2.concat([nm2.trim().slice(0, 60)]) })) renderUs();
    };
    $$('[data-up]', box).forEach(function (b) {
      b.onclick = async function () {
        var i2 = parseInt(b.dataset.up, 10), arr2 = ((state.kv.songs && state.kv.songs.list) || []).slice();
        if (i2 <= 0) return;
        var t3 = arr2[i2 - 1]; arr2[i2 - 1] = arr2[i2]; arr2[i2] = t3;
        if (await setKv('songs', { list: arr2 })) renderUs();
      };
    });
    $$('[data-del]', box).forEach(function (b) {
      b.onclick = async function () {
        var i3 = parseInt(b.dataset.del, 10), arr3 = ((state.kv.songs && state.kv.songs.list) || []).slice();
        arr3.splice(i3, 1);
        if (await setKv('songs', { list: arr3 })) renderUs();
      };
    });
    $('#us-avatar').onclick = function () { var fi = document.getElementById('file-avatar'); if (fi) fi.click(); };
    (function () {
      var f = document.getElementById('file-avatar');
      if (!f || f.dataset.wired === '1') return;
      f.dataset.wired = '1';
      f.onchange = async function () {
        var file = f.files && f.files[0]; if (!file) return;
        toast('بنرفع…');
        try {
          var img = new Image(), u = URL.createObjectURL(file);
          await new Promise(function (res, rej) { img.onload = res; img.onerror = rej; img.src = u; });
          var sc = Math.min(1, 256 / Math.max(img.width, img.height));
          var cv = document.createElement('canvas'); cv.width = Math.round(img.width * sc); cv.height = Math.round(img.height * sc);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          URL.revokeObjectURL(u);
          var blob = await new Promise(function (res) { cv.toBlob(res, 'image/jpeg', 0.8); });
          var pth = await uploadBlob(blob, 'jpg', 'image/jpeg');
          var map = Object.assign({}, (state.kv.avatars && state.kv.avatars.map) || {});
          map[state.uid] = pth;
          if (await setKv('avatars', { map: map })) { renderUs(); paintAvatars(); toast('اتغيرت'); }
        } catch (e) { console.error(e); toast('مش عارفة أرفعها'); }
      };
    })();
    $('#us-smart').onclick = function () { openSmart(); };
    $('#us-remind').onclick = async function () { var v = await askText('حاجة عايز تقولها', ''); if (!v || !v.trim()) return; var l = ((state.kv.remind && state.kv.remind.list) || []).concat([v.trim().slice(0, 90)]); if (await setKv('remind', { list: l })) renderUs(); };
    $('#us-wish').onclick = async function () { var v = await askText('أمنية', ''); if (!v || !v.trim()) return; var l = ((state.kv.wish && state.kv.wish.list) || []).concat([v.trim().slice(0, 80)]); if (await setKv('wish', { list: l })) renderUs(); };
    $('#us-todo').onclick = async function () { var v = await askText('حاجة نعملها مع بعض', ''); if (!v || !v.trim()) return; var l = ((state.kv.todo && state.kv.todo.list) || []).concat([v.trim().slice(0, 80)]); if (await setKv('todo', { list: l })) renderUs(); };
    $('#us-place').onclick = async function () { var v = await askText('اسم المكان', ''); if (!v || !v.trim()) return; var l = ((state.kv.places && state.kv.places.list) || []).concat([v.trim().slice(0, 80)]); if (await setKv('places', { list: l })) renderUs(); };
    $('#us-mom').onclick = async function () { var v = await askText('اللحظة اللي عايز تحفظها', ''); if (!v || !v.trim()) return; var l = ((state.kv.moments && state.kv.moments.list) || []).concat([{ t: v.trim().slice(0, 120), d: new Date().toISOString().slice(0, 10) }]); if (await setKv('moments', { list: l })) renderUs(); };
    $('#us-rand').onclick = function () {
      var items = mediaList().filter(function (x) { return x.k === 'photo'; });
      if (!items.length) return toast('لسه مفيش صور');
      var pick = items[Math.floor(Math.random() * items.length)];
      mediaUrl(pick.p).then(function (u) { if (u) lightbox(u); });
    };
    $('#us-slides').onclick = function () {
      var items = mediaList().filter(function (x) { return x.k === 'photo'; });
      if (!items.length) return toast('لسه مفيش صور');
      var i = 0;
      var m2 = modal('<div class="modal__card" style="padding:10px;background:#000;max-width:420px"><img id="ss-img" style="width:100%;max-height:70vh;object-fit:contain;border-radius:12px" /><div class="act" style="margin-top:8px"><button class="act__b" id="ss-next">اللي بعده</button><button class="act__b" id="ss-x">قفل</button></div></div>');
      var im = m2.querySelector('#ss-img');
      function show() { mediaUrl(items[i].p).then(function (u) { if (u) im.src = u; }); }
      show();
      m2.querySelector('#ss-next').onclick = function () { i = (i + 1) % items.length; show(); };
      m2.querySelector('#ss-x').onclick = function () { m2.remove(); };
    };
  }
  function mountSearch() {
    if (document.getElementById('searchbar')) return;
    var top = document.querySelector('#scr-chat .top');
    if (!top || !top.parentNode) return;
    var bar = document.createElement('div');
    bar.id = 'searchbar'; bar.className = 'searchbar'; bar.style.display = 'none';
    bar.innerHTML = '<input id="search-in" type="text" placeholder="دوّر في الكلام…" /><button id="search-x">×</button>';
    top.parentNode.insertBefore(bar, top.nextSibling);
    document.getElementById('search-in').oninput = function () {
      state.searchQ = this.value;
      renderMsgs();
    };
    document.getElementById('search-x').onclick = function () {
      state.searchQ = ''; bar.style.display = 'none';
      document.getElementById('search-in').value = '';
      renderMsgs();
    };
  }
  /* ================= PUSH ================= */
  var VPUB = 'BJlTF1qGGOGT0xxL4xbD8JXbXC33zBXtJcruuOJ68e79HqGCJ0KiqXskNkNd-PP6sANP7-wiN9KXDuKn89lLWmw';
  function urlB64ToU8(base64) {
    var pad = '='.repeat((4 - base64.length % 4) % 4);
    var b = (base64 + pad).replace(/-/g, '+').replace(/_/g, '/');
    var raw = atob(b), out = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out;
  }
  async function keepPushAlive() {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
      if (Notification.permission !== 'granted') return;
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) return;
      var j = sub.toJSON();
      await sb.from('push_subs').upsert({ endpoint: j.endpoint, room: state.room, uid: state.uid, p256dh: j.keys.p256dh, auth: j.keys.auth });
      localStorage.setItem('push_on', '1');
    } catch (e) {}
  }
  async function disablePush() {
    try {
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (sub) {
        var ep = sub.endpoint;
        await sub.unsubscribe();
        await sb.from('push_subs').delete().eq('endpoint', ep);
      }
      localStorage.removeItem('push_on');
      toast('الإشعارات اتلغت — مش هتوصلك لحد ما تفعلها تاني');
    } catch (e) { toast('مش عارفة ألغيها'); }
  }
  async function enablePush() {
    try {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return toast('المتصفح ده مش بيدعم الإشعارات');
      var perm = Notification.permission;
      if (perm !== 'granted') perm = await Notification.requestPermission();
      if (perm !== 'granted') return toast('الإشعارات مرفوضة من إعدادات المتصفح');
      var reg = await navigator.serviceWorker.ready;
      var sub = await reg.pushManager.getSubscription();
      if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlB64ToU8(VPUB) });
      var j = sub.toJSON();
      var r = await sb.from('push_subs').upsert({ endpoint: j.endpoint, room: state.room, uid: state.uid, p256dh: j.keys.p256dh, auth: j.keys.auth });
      if (r.error) { console.error(r.error); return toast('مش عارفة أحفظ الإشعارات'); }
      localStorage.setItem('push_on', '1');
      toast('الإشعارات اتفعلت ♥');
    } catch (e) { console.error(e); toast('مش قادرة أفعّل الإشعارات'); }
  }
  var titleEl = document.querySelector('#scr-chat .top__title');
  if (titleEl) { titleEl.style.cursor = 'pointer'; titleEl.onclick = function () { openPrivacy(); }; }
  var lockBtn = document.getElementById('btn-lock');
  if (lockBtn) lockBtn.onclick = async function () {
    var st = await sb.rpc('my_pin_state');
    var on = st.data === true;
    var m = modal('<div class="modal__card"><p>' + (on ? 'مقعدك مقفول بـ٤ أرقام. لو حد معاه الكود حاول ياخده من جهاز تاني، مش هيعرف من غير الرقم.' : 'تقفل مقعدك بـ٤ أرقام؟ لو حد معاه الكود حاول ياخده من جهاز تاني، هيحتاج الرقم. من غير الرقم الكود لوحده كفاية.') + '</p>' +
      '<input type="tel" id="lk-in" inputmode="numeric" maxlength="4" placeholder="٤ أرقام" style="width:100%;text-align:center;letter-spacing:8px;font-size:20px;padding:12px;border-radius:14px;border:1px solid #eadfe0;margin:6px 0 12px" />' +
      '<div class="act"><button class="act__b" id="lk-save">' + (on ? 'غيّر الرقم' : 'فعّل القفل') + '</button>' + (on ? '<button class="act__b" id="lk-off">شيل القفل</button>' : '') + '<button class="act__b" id="lk-x">بعدين</button></div></div>');
    var inp = m.querySelector('#lk-in');
    setTimeout(function () { try { inp.focus(); } catch (e) {} }, 120);
    m.querySelector('#lk-x').onclick = function () { m.remove(); };
    if (on) m.querySelector('#lk-off').onclick = async function () {
      m.remove(); var r = await sb.rpc('set_my_pin', { p_pin: '' }); toast(r.data === 'off' ? 'اتشال القفل' : 'حصلت مشكلة');
    };
    m.querySelector('#lk-save').onclick = async function () {
      var v = (inp.value || '').trim();
      if (!/^[0-9]{4}$/.test(v)) return toast('اكتب ٤ أرقام');
      m.remove();
      var r = await sb.rpc('set_my_pin', { p_pin: v });
      toast(r.data === 'ok' ? 'مقعدك اتقفل' : 'حصلت مشكلة');
    };
  };
  var shCh = null, shAudio = null;
  function shChan() {
    if (shCh) return shCh;
    shCh = sb.channel('l-' + state.room, { config: { broadcast: { self: false } } });
    shCh.on('broadcast', { event: 'play' }, function (p) {
      var d = (p && p.payload) || {};
      if (!d.url) return;
      if (!shAudio) { shAudio = new Audio(); shAudio.preload = 'auto'; }
      if (shAudio.src !== d.url) shAudio.src = d.url;
      shAudio.currentTime = Math.max(0, (Date.now() - (d.at || Date.now())) / 1000);
      shAudio.play().catch(function () {});
      toast('بنتسمع مع بعض');
    });
    shCh.subscribe();
    return shCh;
  }
  function startShared(url) {
    if (!shAudio) { shAudio = new Audio(); shAudio.preload = 'auto'; }
    shAudio.src = url; shAudio.currentTime = 0; shAudio.play().catch(function () {});
    var ch = shChan();
    setTimeout(function () { ch.send({ type: 'broadcast', event: 'play', payload: { url: url, at: Date.now() } }); }, 300);
    toast('شغلتها — لو التاني فتحها هيمشي معاك');
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') localStorage.setItem('hidden_at', String(Date.now()));
    else if (lockEnabled()) {
      var h = parseInt(localStorage.getItem('hidden_at') || '0', 10);
      if (h && Date.now() - h > 60000) lockScreen();
    }
  });
  setInterval(function () {
    var a = localStorage.getItem('alarm'); if (!a) return;
    var now = new Date();
    var hh = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    if (a === hh && localStorage.getItem('alarm_done') !== hh + now.toDateString()) {
      localStorage.setItem('alarm_done', hh + now.toDateString());
      toast('المنبه!');
      try { if (navigator.vibrate) navigator.vibrate([400, 200, 400]); } catch (e) {}
      var vs = (state.msgs || []).filter(function (m) { return m.kind === 'voice' && m.media_path; });
      if (vs.length) {
        var pick = vs[Math.floor(Math.random() * vs.length)];
        mediaUrl(pick.media_path).then(function (u) { if (u) new Audio(u).play().catch(function () {}); });
      }
    }
  }, 20000);
  var searchBtn = document.getElementById('btn-search');
  if (searchBtn) searchBtn.onclick = function () {
    mountSearch();
    var b = document.getElementById('searchbar');
    b.style.display = b.style.display === 'none' ? 'flex' : 'none';
    if (b.style.display === 'flex') document.getElementById('search-in').focus();
  };
  var bellEl = document.getElementById('btn-bell');
  if (bellEl) bellEl.onclick = function () { if (state.room) enablePush(); else toast('ادخل الأول'); };
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', function (ev) {
      if (ev.data && ev.data.type === 'beina-push') {
        window.__pushes = (window.__pushes || 0) + 1;
        window.__lastPush = ev.data.data;
      }
    });
  }
  function notifyPartner(messageId) {
    if (!messageId) return;
    try {
      fetch(URL_ + '/functions/v1/push-send', {
        method: 'POST',
        headers: { 'content-type': 'application/json', apikey: KEY_ },
        body: JSON.stringify({ message_id: messageId })
      }).catch(function () {});
    } catch (e) {}
  }
  /* ================= INSTALL (PWA) ================= */
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    showInstall();
  });
  window.addEventListener('appinstalled', function () {
    localStorage.setItem('inst_off', '1');
    var b = document.getElementById('instbar'); if (b) b.remove();
  });
  function isStandalone() {
    try { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; }
  }
  function showInstall() {
    if (isStandalone() || document.getElementById('instbar')) return;
    var appEl = document.getElementById('app');
    if (!appEl || appEl.hidden) return;
    var bar = document.createElement('div');
    bar.id = 'instbar'; bar.className = 'instbar';
    bar.innerHTML = '<button class="instbar__b">ثبّت الأبليكيشن على الشاشة الرئيسية</button>';
    document.body.appendChild(bar);
    bar.querySelector('.instbar__b').onclick = async function () {
      if (deferredPrompt) {
        deferredPrompt.prompt();
        try { await deferredPrompt.userChoice; } catch (e) {}
        deferredPrompt = null;
        return;
      }
      var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
      var line = isIOS
        ? 'من زر المشاركة تحت (المربع اللي فيه سهم) ← اختار «إضافة إلى الشاشة الرئيسية» ← إضافة.'
        : 'من قايمة المتصفح (⋮) فوق ← اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».';
      modal('<div class="modal__card"><p style="font-size:14px;font-family:var(--text);line-height:2">' + esc(line) + '</p><button class="modal__close">تمام</button></div>');
    };
  }
  /* ================= TABS ================= */
  $('#tab-us').onclick = function () { switchTab('us'); };
  $('#tab-chat').onclick = function () { switchTab('chat'); };
  $('#tab-story').onclick = function () { switchTab('story'); };
  $('#tab-mem').onclick = function () { switchTab('mem'); };
  function switchTab(which) {
    $('#scr-us').hidden = which !== 'us';
    $('#tab-us').classList.toggle('on', which === 'us');
    if (which === 'us') renderUs();
    $('#scr-chat').hidden = which !== 'chat';
    $('#scr-story').hidden = which !== 'story';
    $('#scr-mem').hidden = which !== 'mem';
    $('#tab-chat').classList.toggle('on', which === 'chat');
    $('#tab-story').classList.toggle('on', which === 'story');
    $('#tab-mem').classList.toggle('on', which === 'mem');
    if (which === 'chat') { scrollDown(false); pingRead(); }
    else if (which === 'mem') { renderMem(); tryMusic(); }
    else tryMusic();
  }

  /* ================= BOOT ================= */
  function tokenFromUrl() {
    var h = location.hash || '', q = location.search || '';
    var m = h.match(/[#?&]adm=([A-Za-z0-9_-]+)/) || q.match(/[#?&]adm=([A-Za-z0-9_-]+)/);
    return m ? m[1] : '';
  }
  (async function boot() {
    try {
      var tk = tokenFromUrl();
      if (tk) {
        var ck = await sb.rpc('admin_check', { p_token: tk });
        if (ck.data === true) {
          state.adminToken = tk; localStorage.setItem('adm_token', tk);
          $('#boot').hidden = true; $('#gate').hidden = false; $('#app').hidden = true;
          showGate();
          openAdmin();
          return;
        }
      }
      var s = await sb.auth.getSession();
      state.session = s.data.session || null;
      if (state.session) { var rm = await sb.rpc('my_room'); if (rm.data) { await start(); return; } }
      showGate();
    } catch (e) { console.error(e); showGate('مش قادرة أوصل دلوقتي، اتأكد من النت'); }
  })();

  /* ===================================================================
     المية التانية (101–200) — كلها هنا. كل فيتشر رقمه في F2 وبيتفتح من تاب «أكتر».
     =================================================================== */
  var F2 = [], F2BY = {};
  function f2reg(id, t, g, open) { var f = { id: id, t: t, g: g, open: open }; F2.push(f); F2BY[id] = f; }
  var F2G = ['الرسايل', 'الذكريات والصور', 'ألعاب', 'بينا وعلاقتنا', 'أدوات الصور', 'الصوت', 'الخصوصية والأمان', 'الشكل', 'إدارة الأبلكيشن', 'ذكاء'];

  function f2ls(k, d) { try { var v = localStorage.getItem('b2_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function f2lss(k, v) { try { localStorage.setItem('b2_' + k, JSON.stringify(v)); } catch (e) {} }
  function f2who(m) { return m.sender === state.uid ? 'أنا' : ((state.partner && state.partner.name) || 'التاني'); }
  function f2txt(m) {
    var t = (m.body || '').trim();
    if (!t) t = m.kind === 'voice' ? '🎙️ فويس' : m.kind === 'photo' ? '📷 صورة' : m.kind === 'video' ? '🎬 فيديو' : m.kind === 'sticker' ? '🙂 ستيكر' : m.kind === 'listen' ? '🎵 أغنية' : (m.kind || 'رسالة');
    return t.replace(/\s+/g, ' ').slice(0, 70);
  }
  function f2ago(iso) {
    if (!iso) return '';
    var d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    if (d <= 0) return 'النهارده';
    if (d === 1) return 'امبارح';
    return 'من ' + nf.format(d) + ' يوم';
  }
  function f2sheet(title, sub) {
    var sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = '<div class="sheet__top"><div><div class="sheet__t">' + esc(title) + '</div>' + (sub ? '<div style="font-size:11.5px;color:var(--ink2);margin-top:2px">' + esc(sub) + '</div>' : '') + '</div><button class="sheet__x" aria-label="قفل">×</button></div><div class="sheet__body"></div>';
    document.body.appendChild(sh);
    sh.querySelector('.sheet__x').onclick = function () { sh.remove(); };
    return { el: sh, body: sh.querySelector('.sheet__body') };
  }
  function f2rows(list, labelFn, tapFn) {
    return list.map(function (m, i) {
      return '<div class="q__row"><button class="add" data-f2row="' + i + '" style="flex:1;text-align:right;display:block">' + esc(labelFn(m)) + '</button></div>';
    }).join('');
  }
  function f2wire(box, list, tapFn) {
    Array.prototype.forEach.call(box.querySelectorAll('[data-f2row]'), function (b) {
      b.onclick = function () { var m = list[parseInt(b.dataset.f2row, 10)]; if (m) tapFn(m); };
    });
  }

  /* ---------- CSS للمية التانية ---------- */
  var css2 = document.createElement('style');
  css2.textContent = '.pinbar{display:flex;align-items:center;gap:8px;padding:8px 14px;background:#fbf0f2;border-bottom:1px solid var(--line);font-size:12.5px;color:var(--rose2)}' +
    '.pinbar__t{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.pinbar__x{width:24px;height:24px;border-radius:50%;background:#f2dfe4;color:var(--rose2);flex:none}' +
    '.qrbar{display:flex;gap:8px;overflow-x:auto;padding:8px 12px 2px;-webkit-overflow-scrolling:touch}' +
    '.qrchip{flex:none;background:#f7e9ee;color:var(--rose2);border-radius:14px;padding:8px 14px;font-size:13px;white-space:nowrap}' +
    '.f2grp{font-size:12px;color:var(--gold);letter-spacing:.06em;margin:18px 2px 8px;font-weight:600}' +
    '.f2grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
    '.f2tile{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 12px;text-align:right;box-shadow:var(--shadow);display:flex;flex-direction:column;gap:4px;min-height:64px}' +
    '.f2tile:active{transform:scale(.98)}' +
    '.f2num{font-size:10px;color:var(--gold);letter-spacing:.06em}' +
    '.f2t{font-size:13.5px;color:var(--ink);font-weight:600;line-height:1.5}' +
    '.f2hint{font-size:11px;color:var(--ink2);line-height:1.7;margin:6px 2px 0}' +
    '.vp{display:flex;align-items:center;gap:10px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px;margin-bottom:10px}' +
    '.vp__p{width:40px;height:40px;border-radius:50%;background:#f7e9ee;color:var(--rose2);display:grid;place-items:center;flex:none}' +
    '.vp__i{flex:1;min-width:0}' +
    '.vp__t{font-size:12.5px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.vp__m{font-size:10.5px;color:var(--ink2);margin-top:2px}' +
    '.vprate{display:flex;gap:6px;margin:0 0 12px}' +
    '.vprate button{flex:1;border-radius:12px;padding:9px 0;font-size:12.5px;font-weight:600;background:#f7e9ee;color:var(--rose2)}' +
    '.vprate button.on{background:linear-gradient(135deg,var(--rose),var(--rose2));color:#fff}' +
    '.nrow{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin-bottom:10px}' +
    '.nrow__t{font-size:13px;color:var(--ink);line-height:1.8}' +
    '.nrow__m{font-size:10.5px;color:var(--ink2);margin-top:4px;display:flex;justify-content:space-between;gap:8px}' +
    '.nrow__b{display:flex;gap:8px;margin-top:8px}' +
    '.nrow__b button{border-radius:10px;padding:6px 12px;font-size:11.5px;font-weight:600;background:#f7e9ee;color:var(--rose2)}' +
    '.nrow__b .d{background:#fdeaea;color:#b34242}';
  document.head.appendChild(css2);

  /* ---------- تاب «أكتر» ---------- */
  (function f2tab() {
    var nav = document.querySelector('.tabs');
    if (!nav || document.getElementById('tab-more')) return;
    var b = document.createElement('button'); b.id = 'tab-more';
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="6" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18" cy="12" r="1.3" fill="currentColor"/></svg><span>أكتر</span>';
    nav.appendChild(b);
    var app = document.getElementById('app');
    var sc = document.createElement('main');
    sc.className = 'screen'; sc.id = 'scr-more'; sc.hidden = true;
    sc.innerHTML = '<header class="top"><div><div class="top__title">أكتر</div><div class="top__sub" id="more-count"></div></div></header><div class="mem" id="more"></div>';
    app.insertBefore(sc, nav);
    b.onclick = function () { switchTab('more'); };
  })();

  function f2open(id) {
    var f = F2BY[id];
    if (!f) return;
    try { f.open(); } catch (e) { console.error('f2', id, e); toast('مش عارفة أفتحها'); }
  }

  function renderMore() {
    var box = document.getElementById('more');
    if (!box) return;
    var cnt = document.getElementById('more-count');
    if (cnt) cnt.textContent = nf.format(F2.length) + ' حاجة جديدة';
    var h = '<div style="margin:0 0 6px"><input id="more-q" type="text" placeholder="دوّر على حاجة… (ألبوم، فويس، ثيم)" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px 14px;font-size:15px;background:var(--card);outline:none" /></div>';
    F2G.forEach(function (g) {
      var items = F2.filter(function (f) { return f.g === g; });
      if (!items.length) return;
      h += '<div class="f2grp f2g" data-g="' + esc(g) + '">' + esc(g) + '</div><div class="f2grid">' + items.map(function (f) {
        return '<button class="f2tile" data-f="' + f.id + '" data-t="' + esc(f.t) + '"><span class="f2num">' + f.id + '</span><span class="f2t">' + esc(f.t) + '</span></button>';
      }).join('') + '</div>';
    });
    if (!F2.length) h = '<p class="f2hint">لسه بتتبني…</p>';
    box.innerHTML = h;
    var q = document.getElementById('more-q');
    if (q) q.oninput = function () {
      var v = (this.value || '').trim();
      var shown = 0;
      Array.prototype.forEach.call(box.querySelectorAll('.f2tile'), function (t) {
        var ok = !v || t.dataset.t.indexOf(v) >= 0 || t.textContent.indexOf(v) >= 0;
        t.style.display = ok ? '' : 'none';
        if (ok) shown++;
      });
      Array.prototype.forEach.call(box.querySelectorAll('.f2g'), function (g) {
        var nx = g.nextElementSibling, any = false;
        while (nx && nx.classList.contains('f2grid')) { if (Array.prototype.some.call(nx.children, function (c) { return c.style.display !== 'none'; })) any = true; nx = nx.nextElementSibling; }
        g.style.display = any ? '' : 'none';
        if (g.nextElementSibling && g.nextElementSibling.classList.contains('f2grid')) g.nextElementSibling.style.display = any ? '' : 'none';
      });
    };
    Array.prototype.forEach.call(box.querySelectorAll('[data-f]'), function (t) {
      t.onclick = function () { f2open(parseInt(t.dataset.f, 10)); };
    });
  }

  /* ---------- 101 تثبيت رسالة ---------- */
  function paintPin() {
    var bar = document.getElementById('pinbar');
    var pin = state.kv && state.kv.pin;
    if (!pin) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'pinbar'; bar.className = 'pinbar';
      var msgs = document.getElementById('msgs');
      if (msgs && msgs.parentNode) msgs.parentNode.insertBefore(bar, msgs);
    }
    bar.innerHTML = '<span class="pinbar__t">📌 ' + esc(pin.body || '') + '</span><button class="pinbar__x" aria-label="شيل التثبيت">×</button>';
    bar.querySelector('.pinbar__x').onclick = async function (ev) {
      ev.stopPropagation();
      if (await setKv('pin', null)) { paintPin(); toast('اتشال التثبيت'); }
    };
    bar.onclick = function () {
      var el = pin.id ? document.querySelector('#msgs [data-id="' + pin.id + '"]') : null;
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    };
  }
  f2reg(101, 'تثبيت رسالة', 'الرسايل', function () {
    var s = f2sheet('تثبيت رسالة', 'بتظهر في شريط فوق الكلام للاتنين');
    function paint() {
      var pin = state.kv.pin || null;
      var h = '';
      if (pin) h += '<div class="card"><p class="card__t">المثبتة دلوقتي</p><p class="q__s">' + esc(pin.body || '') + '</p><button class="add" id="pn-off">شيل التثبيت</button></div>';
      h += '<div class="card"><p class="card__t">اختار رسالة</p><p class="q__s">آخر ٣٠ رسالة</p>' +
        (state.msgs.length ? f2rows(state.msgs.slice(-30).reverse(), function (m) { return f2who(m) + ': ' + f2txt(m); }) : '<p class="q__s">لسه مفيش رسايل</p>') + '</div>';
      s.body.innerHTML = h;
      var off = s.body.querySelector('#pn-off');
      if (off) off.onclick = async function () { if (await setKv('pin', null)) { paintPin(); paint(); toast('اتشال'); } };
      f2wire(s.body, state.msgs.slice(-30).reverse(), async function (m) {
        if (await setKv('pin', { id: m.id, body: f2txt(m).slice(0, 120), at: m.created_at })) { paintPin(); paint(); toast('اتثبتت'); }
      });
    }
    paint();
  });

  /* ---------- 102 أرشفة ---------- */
  function f2archIds() { return (state.kv && state.kv.arch && state.kv.arch.ids) || []; }
  function f2applyArchive() {
    var ids = f2archIds();
    if (!ids.length) return;
    var box = document.getElementById('msgs');
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll('[data-id]'), function (el) {
      el.style.display = ids.indexOf(el.dataset.id) >= 0 ? 'none' : '';
    });
  }
  f2reg(102, 'أرشفة رسائل', 'الرسايل', function () {
    var s = f2sheet('أرشفة', 'المؤرشف بيتشال من الكلام عند الاتنين، وبيرجع من نفس الشاشة');
    function paint() {
      var ids = f2archIds();
      var arch = state.msgs.filter(function (m) { return ids.indexOf(m.id) >= 0; });
      var live = state.msgs.filter(function (m) { return ids.indexOf(m.id) < 0; });
      var h = '<div class="card"><p class="card__t">أرشف من آخر ٤٠</p>' +
        (live.length ? f2rows(live.slice(-40).reverse(), function (m) { return f2who(m) + ': ' + f2txt(m); }) : '<p class="q__s">مفيش رسايل</p>') + '</div>';
      h += '<div class="card"><p class="card__t">المؤرشف (' + nf.format(arch.length) + ')</p>' +
        (arch.length ? f2rows(arch.slice().reverse(), function (m) { return f2who(m) + ': ' + f2txt(m); }) : '<p class="q__s">مفيش حاجة مؤرشفة</p>') + '</div>';
      s.body.innerHTML = h;
      var liveList = live.slice(-40).reverse();
      f2wire(s.body, liveList, async function (m) {
        var cur = f2archIds().slice(); cur.push(m.id);
        if (await setKv('arch', { ids: cur })) { f2applyArchive(); paint(); toast('اتأرشفت'); }
      });
      var archBoxes = s.body.querySelectorAll('.card')[1];
      if (archBoxes) {
        Array.prototype.forEach.call(archBoxes.querySelectorAll('[data-f2row]'), function (b) {
          b.onclick = async function () {
            var m = arch.slice().reverse()[parseInt(b.dataset.f2row, 10)]; if (!m) return;
            var cur = f2archIds().filter(function (x) { return x !== m.id; });
            if (await setKv('arch', { ids: cur })) { f2applyArchive(); paint(); toast('رجعت'); }
          };
        });
      }
    }
    paint();
  });

  /* ---------- 103 ردود سريعة ---------- */
  function paintQR() {
    var old = document.getElementById('qrbar');
    if (old) old.remove();
    var on = f2ls('qron', 0);
    var list = (state.kv && state.kv.qr && state.kv.qr.list) || [];
    if (!on || !list.length) return;
    var comp = document.querySelector('#scr-chat .composer');
    if (!comp || !comp.parentNode) return;
    var bar = document.createElement('div'); bar.id = 'qrbar'; bar.className = 'qrbar';
    bar.innerHTML = list.slice(0, 10).map(function (t, i) { return '<button class="qrchip" data-qr="' + i + '">' + esc(t) + '</button>'; }).join('');
    comp.parentNode.insertBefore(bar, comp);
    Array.prototype.forEach.call(bar.querySelectorAll('[data-qr]'), function (b) {
      b.onclick = async function () {
        var t = list[parseInt(b.dataset.qr, 10)];
        if (!t) return;
        var ok = await askYes('أبعت «' + t + '»؟', 'ابعت');
        if (!ok) return;
        await insert(base('text', { body: t }));
        toast('اتبعتت');
      };
    });
  }
  f2reg(103, 'ردود سريعة', 'الرسايل', function () {
    var s = f2sheet('ردود سريعة', 'شريط جاهز فوق خانة الكتابة');
    function paint() {
      var on = f2ls('qron', 0);
      var list = (state.kv.qr && state.kv.qr.list) || [];
      s.body.innerHTML = '<div class="card"><p class="card__t">الشريط</p><p class="q__s">' + (on ? 'شغال — بيتفتح فوق خانة الكتابة' : 'مقفول') + '</p>' +
        '<button class="add" id="qr-on">' + (on ? 'اقفله' : 'شغّله') + '</button></div>' +
        '<div class="card"><p class="card__t">ردودك</p>' +
        (list.length ? list.map(function (t, i) { return '<div class="q__row"><span style="flex:1;font-size:13px">' + esc(t) + '</span><button class="q__del" data-qrd="' + i + '">×</button></div>'; }).join('') : '<p class="q__s">لسه مفيش ردود</p>') +
        '<button class="add" id="qr-add">ضيف رد</button></div>';
      s.body.querySelector('#qr-on').onclick = function () { f2lss('qron', on ? 0 : 1); paintQR(); paint(); };
      s.body.querySelector('#qr-add').onclick = async function () {
        var v = await askText('الرد', '');
        if (!v || !v.trim()) return;
        var cur = list.slice(); cur.push(v.trim().slice(0, 120));
        if (await setKv('qr', { list: cur })) { paintQR(); paint(); toast('اتضاف'); }
      };
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-qrd]'), function (b) {
        b.onclick = async function () {
          var cur = list.slice(); cur.splice(parseInt(b.dataset.qrd, 10), 1);
          if (await setKv('qr', { list: cur })) { paintQR(); paint(); }
        };
      });
    }
    paint();
  });

  /* ---------- 104 مسودة تتحفظ ---------- */
  function f2draftKey() { return 'b2_draft_' + (state.room || 'x'); }
  var f2draftT = null;
  document.addEventListener('input', function (e) {
    if (!e.target || e.target.id !== 'input') return;
    clearTimeout(f2draftT);
    var v = e.target.value;
    f2draftT = setTimeout(function () {
      try { if (v && v.trim()) localStorage.setItem(f2draftKey(), v); else localStorage.removeItem(f2draftKey()); } catch (er) {}
    }, 500);
  }, true);
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#btn-send') : null;
    if (!t) return;
    setTimeout(function () { try { localStorage.removeItem(f2draftKey()); } catch (er) {} }, 900);
  }, true);
  function f2restoreDraft() {
    try {
      var v = localStorage.getItem(f2draftKey());
      var inp = document.getElementById('input');
      if (v && inp && !inp.value) { inp.value = v; inp.dispatchEvent(new Event('input')); toast('رجعتلك المسودة اللي كنت كاتبها'); }
    } catch (e) {}
  }
  f2reg(104, 'مسودة تتحفظ', 'الرسايل', function () {
    var s = f2sheet('مسودة تتحفظ', 'الكلام اللي بتكتبه وبتقفل، بيرجع لوحده');
    function paint() {
      var v = '';
      try { v = localStorage.getItem(f2draftKey()) || ''; } catch (e) {}
      s.body.innerHTML = '<div class="card"><p class="card__t">المسودة المحفوظة</p><p class="q__s">' + (v ? esc(v) : 'مفيش مسودة دلوقتي') + '</p>' +
        (v ? '<div class="act"><button class="act__b" id="dr-in">حطها في الخانة</button><button class="act__b" id="dr-del">امسحها</button></div>' : '') +
        '<p class="f2hint">بتتحفظ على الجهاز ده بس، وبتتمسح لما تبعت.</p></div>';
      var a = s.body.querySelector('#dr-in'), d = s.body.querySelector('#dr-del');
      if (a) a.onclick = function () { var inp = document.getElementById('input'); if (inp) { inp.value = v; inp.focus(); } s.el.remove(); };
      if (d) d.onclick = function () { try { localStorage.removeItem(f2draftKey()); } catch (e) {} paint(); toast('اتمسحت'); };
    }
    paint();
  });

  /* ---------- 105 إرسال مجدول ---------- */
  function f2schedList() { return (state.kv && state.kv.sched && state.kv.sched.list) || []; }
  setInterval(async function () {
    if (!state.room || !state.kv) return;
    var list = f2schedList();
    if (!list.length) return;
    var now = Date.now(), changed = false;
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (s.sent || s.by !== state.uid) continue;
      if (new Date(s.at).getTime() <= now) {
        s.sent = true; changed = true;
        await insert(base('text', { body: s.body }));
        toast('اتبعتت الرسالة المجدولة');
      }
    }
    if (changed) await setKv('sched', { list: list });
  }, 20000);
  f2reg(105, 'إرسال مجدول', 'الرسايل', function () {
    var s = f2sheet('إرسال مجدول', 'بيتبعت لوحده في الوقت اللي تختاره');
    function paint() {
      var list = f2schedList();
      s.body.innerHTML = '<div class="card"><p class="card__t">رسالة جديدة</p>' +
        '<textarea id="sc-b" rows="3" placeholder="اكتب الرسالة"></textarea>' +
        '<input id="sc-at" type="datetime-local" style="margin-top:8px" />' +
        '<button class="add" id="sc-add" style="margin-top:10px">جدولها</button></div>' +
        '<div class="card"><p class="card__t">المجدول</p>' +
        (list.length ? list.map(function (x, i) {
          return '<div class="q__row"><span style="flex:1;font-size:12.5px">' + esc((x.body || '').slice(0, 50)) + '<br><span style="color:var(--ink2);font-size:10.5px">' + esc(new Date(x.at).toLocaleString('ar-EG')) + (x.sent ? ' · اتبعتت' : '') + '</span></span>' +
            (x.sent ? '' : '<button class="q__del" data-scd="' + i + '">×</button>') + '</div>';
        }).join('') : '<p class="q__s">مفيش حاجة مجدولة</p>') +
        '<p class="f2hint">بيتبعت لما الأبلكيشن يبقى مفتوح عند اللي جدولها. مفيش سيرفر بيبعت بدالك.</p></div>';
      s.body.querySelector('#sc-add').onclick = async function () {
        var b = (s.body.querySelector('#sc-b').value || '').trim();
        var at = s.body.querySelector('#sc-at').value;
        if (!b) return toast('اكتب الرسالة');
        if (!at) return toast('اختار الوقت');
        var cur = list.slice(); cur.push({ id: 's' + Date.now(), at: new Date(at).toISOString(), body: b.slice(0, 500), by: state.uid, sent: false });
        if (await setKv('sched', { list: cur })) { paint(); toast('اتجدولت'); }
      };
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-scd]'), function (x) {
        x.onclick = async function () {
          var cur = list.slice(); cur.splice(parseInt(x.dataset.scd, 10), 1);
          if (await setKv('sched', { list: cur })) paint();
        };
      });
    }
    paint();
  });

  /* ---------- 106 كتم الغرفة ---------- */
  var f2_playAlert = playAlert;
  playAlert = function () { if (f2ls('mute', 0)) return; return f2_playAlert.apply(null, arguments); };
  f2reg(106, 'كتم الغرفة', 'الرسايل', function () {
    var s = f2sheet('كتم الغرفة', 'بيمنع نغمة وصوت التنبيه جوّه الأبلكيشن');
    function paint() {
      var on = f2ls('mute', 0);
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (on ? 'مكتوم' : 'مش مكتوم') + '</p>' +
        '<p class="q__s">' + (on ? 'الأبلكيشن مش هيصوّت على الرسايل الجديدة.' : 'بتسمع التنبيه عادي.') + '</p>' +
        '<button class="add" id="mt">' + (on ? 'شيل الكتم' : 'اكتم') + '</button>' +
        '<p class="f2hint">ده بيمنع النغمة جوّه الأبلكيشن. الإشعار اللي جاي من برّه (على شاشة الموبايل) لسه بيوصل، لأنه بيتبعت من السيرفر.</p></div>';
      s.body.querySelector('#mt').onclick = function () { f2lss('mute', on ? 0 : 1); paint(); toast(on ? 'رجع الصوت' : 'اتكتم'); };
    }
    paint();
  });

  /* ---------- مشغل الفويس (107 · 108 · 159 · 160) ---------- */
  var f2vAudio = null, f2vRate = 1;
  function f2voiceMsgs() { return (state.msgs || []).filter(function (m) { return m.kind === 'voice' && m.media_path; }); }
  function f2stopVoice() { try { if (f2vAudio) { f2vAudio.pause(); f2vAudio = null; } } catch (e) {} }
  async function f2playVoice(m, onEnd) {
    f2stopVoice();
    var u = await mediaUrl(m.media_path);
    if (!u) return toast('الصوت مش موجود');
    var a = new Audio(u);
    a.playbackRate = f2vRate;
    f2vAudio = a;
    a.onended = function () { if (onEnd) onEnd(); };
    a.play().catch(function () { toast('مش عارفة أشغل الصوت'); });
    return a;
  }
  function f2voicePlayer(opt) {
    opt = opt || {};
    var s = f2sheet(opt.title || 'مشغل الفويس', opt.sub || '');
    var list = f2voiceMsgs().slice().reverse();
    var idx = 0;
    if (opt.speed) f2vRate = opt.speed;
    function paintRate() {
      return '<div class="vprate">' + [1, 1.25, 1.5, 2].map(function (r) {
        return '<button data-vr="' + r + '" class="' + (Math.abs(f2vRate - r) < 0.01 ? 'on' : '') + '">' + (r === 1 ? 'عادي' : r + '×') + '</button>';
      }).join('') + '</div>';
    }
    function paint() {
      if (!list.length) { s.body.innerHTML = '<p class="f2hint">لسه مفيش فويس في الغرفة.</p>'; return; }
      s.body.innerHTML = paintRate() +
        '<div class="act" style="margin-bottom:12px"><button class="act__b" id="vp-next">اللي بعده</button><button class="act__b" id="vp-stop">وقف</button></div>' +
        list.map(function (m, i) {
          return '<div class="vp"><button class="vp__p" data-vp="' + i + '">▶</button><div class="vp__i"><div class="vp__t">' + esc(m.body || 'فويس من غير كلام') + '</div>' +
            '<div class="vp__m">' + esc(f2who(m)) + ' · ' + f2ago(m.created_at) + ' · ' + dur(m.media_ms || 0) + '</div></div></div>';
        }).join('');
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-vr]'), function (b) {
        b.onclick = function () {
          f2vRate = parseFloat(b.dataset.vr);
          f2lss('vrate', f2vRate);
          if (f2vAudio) { try { f2vAudio.playbackRate = f2vRate; } catch (e) {} }
          paint();
        };
      });
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-vp]'), function (b) {
        b.onclick = function () { idx = parseInt(b.dataset.vp, 10); playCur(); };
      });
      s.body.querySelector('#vp-stop').onclick = function () { f2stopVoice(); toast('اتوقف'); };
      s.body.querySelector('#vp-next').onclick = function () { next(); };
    }
    function playCur() {
      var m = list[idx];
      if (!m) return;
      f2playVoice(m, function () { next(true); });
      toast('شغال ' + (f2vRate === 1 ? 'عادي' : f2vRate + '×'));
    }
    function next(auto) {
      if (idx + 1 >= list.length) { if (!auto) toast('دي آخر واحدة'); return; }
      idx++;
      var m = list[idx];
      f2playVoice(m, function () { next(true); });
    }
    paint();
  }
  f2reg(107, 'تشغيل الفويس ١.٥', 'الصوت', function () { f2vRate = 1.5; f2voicePlayer({ title: 'الفويس بسرعة ١.٥', sub: 'بيبدأ على ١.٥× وتقدر تغيّرها' }); });
  f2reg(108, 'تخطي للرسالة التالية', 'الصوت', function () { f2voicePlayer({ title: 'تخطي', sub: '«اللي بعده» بينقلك للفويس اللي بعده ويشغله' }); });

  /* ---------- 109 رسالة لملاحظة ---------- */
  function f2notes() { return (state.kv && state.kv.notes && state.kv.notes.list) || []; }
  f2reg(109, 'رسالة لملاحظة', 'الرسايل', function () {
    var s = f2sheet('رسالة لملاحظة', 'احفظ أي رسالة في قايمة ملاحظات');
    function paint() {
      var notes = f2notes();
      s.body.innerHTML = '<div class="card"><p class="card__t">اختار رسالة تحفظها</p>' +
        (state.msgs.length ? f2rows(state.msgs.slice(-30).reverse(), function (m) { return f2who(m) + ': ' + f2txt(m); }) : '<p class="q__s">مفيش رسايل</p>') + '</div>' +
        '<div class="card"><p class="card__t">ملاحظاتكم (' + nf.format(notes.length) + ')</p>' +
        (notes.length ? notes.slice().reverse().map(function (n) {
          return '<div class="nrow"><div class="nrow__t">' + esc(n.t) + '</div><div class="nrow__m"><span>' + esc(n.from || '') + ' · ' + f2ago(n.at) + '</span></div>' +
            '<div class="nrow__b"><button data-ns="' + n.id + '">ابعتها في الكلام</button><button class="d" data-nd="' + n.id + '">امسحها</button></div></div>';
        }).join('') : '<p class="q__s">لسه مفيش ملاحظات</p>') + '</div>';
      f2wire(s.body, state.msgs.slice(-30).reverse(), async function (m) {
        var cur = f2notes().slice();
        cur.push({ id: 'n' + Date.now(), t: f2txt(m).slice(0, 200), at: m.created_at || new Date().toISOString(), from: f2who(m) });
        if (await setKv('notes', { list: cur })) { paint(); toast('اتحفظت'); }
      });
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-nd]'), function (b) {
        b.onclick = async function () {
          var cur = f2notes().filter(function (x) { return x.id !== b.dataset.nd; });
          if (await setKv('notes', { list: cur })) paint();
        };
      });
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-ns]'), function (b) {
        b.onclick = async function () {
          var n = f2notes().filter(function (x) { return x.id === b.dataset.ns; })[0];
          if (!n) return;
          await insert(base('text', { body: n.t }));
          toast('اتبعتت');
        };
      });
    }
    paint();
  });

  /* ---------- 110 تنبيه القراءة ---------- */
  var f2prSeen = null;
  setInterval(function () {
    if (!state.room || !f2ls('readalert', 0)) return;
    var pr = state.partnerReadAt || null;
    if (pr && f2prSeen && pr !== f2prSeen) {
      var nm = (state.partner && state.partner.name) || 'التاني';
      toast('«' + nm + '» قريت الكلام');
      try { if (navigator.vibrate) navigator.vibrate(40); } catch (e) {}
    }
    if (pr) f2prSeen = pr;
  }, 3000);
  f2reg(110, 'تنبيه القراءة', 'الرسايل', function () {
    var s = f2sheet('تنبيه القراءة', 'بيقولهالك لما التاني يقرا الرسايل');
    function paint() {
      var on = f2ls('readalert', 0);
      var pr = state.partnerReadAt ? new Date(state.partnerReadAt) : null;
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (on ? 'شغال' : 'مقفول') + '</p>' +
        '<p class="q__s">' + (on ? 'هيظهرلك تنبيه صغير لما التاني يفتح ويقرا.' : 'مفيش تنبيه.') + '</p>' +
        '<button class="add" id="ra">' + (on ? 'اقفله' : 'شغّله') + '</button>' +
        '<p class="f2hint">آخر مرة التاني قرا فيها: ' + (pr ? esc(pr.toLocaleString('ar-EG')) : 'لسه مفيش') + '</p></div>';
      s.body.querySelector('#ra').onclick = function () { f2lss('readalert', on ? 0 : 1); if (!on) f2prSeen = state.partnerReadAt || null; paint(); toast(on ? 'اتقفل' : 'اتشغل'); };
    }
    paint();
  });

  /* ---------- init ---------- */
  var f2inited = false;
  function f2init() {
    if (f2inited || !state.room) return;
    f2inited = true;
    try {
      f2vRate = parseFloat(f2ls('vrate', 1)) || 1;
      paintPin(); paintQR(); f2restoreDraft(); f2applyArchive();
      var box = document.getElementById('msgs');
      if (box && window.MutationObserver) {
        new MutationObserver(function () { try { f2applyArchive(); } catch (e) {} }).observe(box, { childList: true });
      }
    } catch (e) { console.error('f2init', e); }
  }
  setInterval(f2init, 1200);

  var f2_switchTab = switchTab;
  switchTab = function (which) {
    var sc = document.getElementById('scr-more'), tb = document.getElementById('tab-more');
    if (which !== 'more') {
      if (sc) sc.hidden = true;
      if (tb) tb.classList.remove('on');
      f2_switchTab.apply(null, arguments);
      return;
    }
    ['scr-us', 'scr-chat', 'scr-story', 'scr-mem'].forEach(function (id) { var e = document.getElementById(id); if (e) e.hidden = true; });
    ['tab-us', 'tab-chat', 'tab-story', 'tab-mem'].forEach(function (id) { var e = document.getElementById(id); if (e) e.classList.remove('on'); });
    if (sc) sc.hidden = false;
    if (tb) tb.classList.add('on');
    try { tryMusic(); } catch (e) {}
    renderMore();
  };

  if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
})();
