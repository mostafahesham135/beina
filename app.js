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

  var state = { uid: null, room: null, me: null, partner: null, story: null, msgs: [], urls: {}, opened: {}, isAdmin: false, session: null };

  /* ---------- tiny ui ---------- */
  function toast(t) { var h = document.createElement('div'); h.className = 'toast'; h.innerHTML = '<span></span>'; h.firstChild.textContent = t; document.body.appendChild(h); setTimeout(function () { h.remove(); }, 2200); }
  function modal(html) { var m = document.createElement('div'); m.className = 'modal'; m.innerHTML = html; m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.modal__close')) m.remove(); }); $('#modal-host').appendChild(m); return m; }
  function lightbox(src) { var l = document.createElement('div'); l.className = 'lightbox'; l.innerHTML = '<img src="' + esc(src) + '" alt="">'; l.addEventListener('click', function () { l.remove(); }); document.body.appendChild(l); }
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
      step2();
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
  function step2() {
    var h = gateHost();
    h.innerHTML =
      '<form id="g2" class="gate__form" autocomplete="on">' +
      '<div class="field"><label>اسمك</label><input id="g-name" type="text" maxlength="24" placeholder="اكتب اسمك" /></div>' +
      '<div class="field"><label>إيميلك</label><input id="g-email" type="email" inputmode="email" autocapitalize="none" spellcheck="false" placeholder="you@example.com" /></div>' +
      '<div class="field"><label>كلمة السر (٦ حروف على الأقل)</label><input id="g-pass" type="password" placeholder="••••••••" /></div>' +
      '<button class="gate__btn" type="submit">ادخل</button>' +
      '<div class="gate__msg" id="g-msg"></div></form>' +
      '<p class="gate__note">إيميلك وكلمة السر بتوعك انت بس. مش بنبعت أي إيميل تأكيد.</p>' +
      '<button class="gate__link" id="g-back">رجوع</button>';
    document.getElementById('g-back').onclick = function () { showGate(); };
    var nameIn = document.getElementById('g-name');
    if (nameIn) { nameIn.value = localStorage.getItem('my_name') || ''; }
    document.getElementById('g2').onsubmit = async function (e) {
      e.preventDefault();
      var email = document.getElementById('g-email').value.trim();
      var pass = document.getElementById('g-pass').value;
      var nm = nameIn ? (nameIn.value.trim() || email.split('@')[0]) : '';
      var msg = document.getElementById('g-msg');
      if (!email || email.indexOf('@') < 1) { msg.textContent = 'اكتب إيميل صح'; return; }
      if (pass.length < 6) { msg.textContent = 'كلمة السر قصيرة'; return; }
      var btn = e.target.querySelector('.gate__btn'); btn.disabled = true; msg.textContent = '';
      try {
        var s = await sb.auth.getSession();
        var user = s.data.session && s.data.session.user;
        if (!user) {
          var su = await sb.auth.signUp({ email: email, password: pass });
          if (su.error && /registered|exists/i.test(su.error.message)) {
            var si = await sb.auth.signInWithPassword({ email: email, password: pass });
            if (si.error) { btn.disabled = false; msg.textContent = 'الإيميل ده متسجل قبل كده، وكلمة السر مش صح'; return; }
            user = si.data.user;
          } else if (su.error) { btn.disabled = false; msg.textContent = su.error.message; return; }
          else {
            if (!su.data.session) { btn.disabled = false; msg.textContent = 'محتاج تأكيد الإيميل، بلاش'; return; }
            user = su.data.user;
          }
        }
        state.session = (await sb.auth.getSession()).data.session;
        var r = await sb.rpc('join_room', { p_code: gateCode, p_name: nm });
        if (r.error) throw r.error;
        var map = { bad: 'الكود مش صح', revoked: 'الكود ده اتقفل', full: 'المكان ده كامل', already: 'انت داخل مكان بالفعل' };
        if (r.data !== 'ok' && r.data !== 'already') { btn.disabled = false; msg.textContent = map[r.data] || 'حصلت مشكلة'; return; }
        localStorage.setItem('my_name', nm);
        await start();
      } catch (err) { console.error(err); btn.disabled = false; msg.textContent = 'مش قادرة أوصل، اتأكد من النت'; }
    };
    var f = document.getElementById('g-email'); if (f) f.focus();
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
      '<div class="q"><p class="q__t">كود جديد</p><p class="q__s">اكتب اسم العروسين أو أي حاجة تعرفها بيها، واضغط. هيطلعلك كود تبعته لهم.</p><input type="text" id="adm-label" placeholder="مثلاً: أحمد وسارة" maxlength="40" /><button class="add" id="adm-new" style="margin-top:12px">اعمل كود جديد</button><div id="adm-out"></div></div><div id="adm-list"></div>';
    body.querySelector('#adm-link').onclick = function () {
      var u = 'https://mostafahesham135.github.io/beina/#adm=' + encodeURIComponent(state.adminToken);
      navigator.clipboard.writeText(u).then(function () { toast('اتنسخ — احفظه في مكان أمين'); }).catch(function () { prompt('انسخ اللينك ده', u); });
    };
    body.querySelector('#adm-new').onclick = async function () {
      var label = body.querySelector('#adm-label').value.trim();
      var r = await sb.rpc('admin_new_room', { p_token: state.adminToken, p_label: label });
      if (r.error) return toast('مش عارفة أعمل كود');
      var d = r.data;
      body.querySelector('#adm-out').innerHTML = '<div class="code">' + esc(d.code) + '</div><button class="add" id="adm-copy">انسخ الكود</button>';
      body.querySelector('#adm-copy').onclick = function () { navigator.clipboard.writeText(d.code).then(function () { toast('اتنسخ'); }); };
      body.querySelector('#adm-label').value = '';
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
        '<div class="arow__m">' + nf.format(x.members) + ' داخل · ' + nf.format(x.msgs) + ' رسالة · ' + esc(when.toLocaleDateString('ar-EG')) + (x.revoked_at ? ' · مقفول' : '') + '</div>' +
        ((x.people || []).length ? '<div class="arow__m">' + (x.people || []).map(function (p) { return esc(p.name || '') + (p.email ? ' · ' + esc(p.email) : ''); }).join('<br>') + '</div>' : '') +
        '<div class="arow__b"><button data-copy="' + esc(x.code) + '">انسخ</button>' +
        '<a href="https://wa.me/?text=' + encodeURIComponent('دي دعوة أبلكيشن بينا 🤍\nكودكوا: ' + x.code + '\nhttps://mostafahesham135.github.io/beina/') + '" target="_blank" rel="noopener" style="border-radius:11px;padding:8px 14px;font-size:12.5px;font-weight:600;background:#e7f5ec;color:#1f7a4d;text-decoration:none">واتساب</a>' +
        ((x.people || []).filter(function (p) { return p.email; }).length ? '<button data-reset="' + esc((x.people || []).filter(function (p) { return p.email; })[0].email) + '">كلمة سر مؤقتة</button>' : '') +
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
    var mem = await sb.from('members').select('uid,name');
    if (!mem.data || !mem.data.length) return showGate();
    state.me = mem.data.filter(function (m) { return m.uid === state.uid; })[0] || { name: '' };
    state.partner = mem.data.filter(function (m) { return m.uid !== state.uid; })[0] || null;
    try {
      var at = localStorage.getItem('adm_token');
      if (at) { var ac = await sb.rpc('admin_check', { p_token: at }); if (ac.data === true) state.adminToken = at; }
    } catch (e) {}

    $('#boot').hidden = true; $('#gate').hidden = true; $('#app').hidden = false;
    paintTop();
    var st = await sb.from('story').select('data').eq('room', state.room).maybeSingle();
    state.story = (st.data && st.data.data) || null;
    if (!state.story || !hasStory(state.story)) { openBuilder('wizard'); }
    renderStory();
    await loadMsgs();
    subscribe(); joinPresence(); initMusic();
    if (state.story && state.story.song) warmUrls([state.story.song]);
  }
  function paintTop() {
    $('#top-sub').innerHTML = state.partner ? 'بتتكلم مع <b>' + esc(state.partner.name) + '</b>' : 'مستني اللي هيدخل معاك';
  }
  function hasStory(s) {
    if (!s) return false;
    var n = s.names || [];
    return !!(n[0] || n[1] || (s.hero && s.hero.line) || (s.first && s.first.line) || (s.album && s.album.length) || (s.today && s.today.msgs && s.today.msgs.length));
  }

  /* ================= CHAT ================= */
  async function loadMsgs() {
    var r = await sb.from('messages').select('*').eq('room', state.room).order('created_at', { ascending: true }).limit(300);
    state.msgs = r.data || [];
    renderMsgs();
    warmUrls(state.msgs.map(function (m) { return m.media_path; }));
    scrollDown(false);
  }
  function renderMsgs() {
    var box = $('#msgs'); box.innerHTML = '';
    if (!state.msgs.length) { box.innerHTML = '<div class="empty"><b>لسه مفيش كلام</b>ابعت أول كلمة… هي هتيجي هنا على طول.</div>'; return; }
    var last = '';
    state.msgs.forEach(function (m) {
      var d = new Date(m.created_at), k = dayKey(d);
      if (k !== last) { last = k; var s = document.createElement('div'); s.className = 'day'; s.textContent = dayLabel(d); box.appendChild(s); }
      box.appendChild(bubble(m));
    });
  }
  function playIcon() { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>'; }
  function bubble(m) {
    var mine = m.sender === state.uid, el = document.createElement('div');
    el.className = 'b ' + (mine ? 'b--out' : 'b--in') + (m.kind !== 'text' ? ' b--media' : '');
    var t = document.createElement('span'); t.className = 'b__t'; t.textContent = hhmm(new Date(m.created_at));
    if (m.kind === 'text') { el.textContent = m.body || ''; el.appendChild(t); }
    else if (m.kind === 'photo') {
      var img = document.createElement('img'); img.alt = ''; img.loading = 'lazy';
      img.style.minHeight = '120px'; img.style.background = 'rgba(0,0,0,.05)';
      el.appendChild(img); el.appendChild(t);
      mediaUrl(m.media_path).then(function (u) { if (u) img.src = u; });
      el.addEventListener('click', function () { if (img.src) lightbox(img.src); });
    } else {
      var wrap = document.createElement('div'); wrap.className = 'voice';
      var bars = '<div class="voice__bars">';
      for (var i = 0; i < 16; i++) bars += '<i style="height:' + (7 + ((i * 7) % 17)) + 'px"></i>';
      wrap.innerHTML = '<button class="voice__btn" aria-label="تشغيل">' + playIcon() + '</button>' + bars + '</div><span class="voice__time">' + dur(m.media_ms || 0) + '</span>';
      el.appendChild(wrap); el.appendChild(t);
      var audio = null;
      wrap.querySelector('.voice__btn').addEventListener('click', async function () {
        var btn = this;
        if (!audio) { var u = await mediaUrl(m.media_path); if (!u) return toast('الصوت مش موجود'); audio = new Audio(u); audio.onended = function () { btn.innerHTML = playIcon(); }; }
        if (audio.paused) { audio.play(); btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'; }
        else { audio.pause(); btn.innerHTML = playIcon(); }
      });
    }
    return el;
  }
  function scrollDown(smooth) { var b = $('#msgs'); requestAnimationFrame(function () { b.scrollTo({ top: b.scrollHeight, behavior: smooth === false ? 'auto' : 'smooth' }); }); }
  function addMsg(m) {
    if (state.msgs.some(function (x) { return x.id === m.id; })) return;
    state.msgs.push(m);
    var box = $('#msgs'); if (box.querySelector('.empty')) box.innerHTML = '';
    var d = new Date(m.created_at), sep = $$('.day', box).pop();
    if (!sep || sep.textContent !== dayLabel(d)) { var s = document.createElement('div'); s.className = 'day'; s.textContent = dayLabel(d); box.appendChild(s); }
    box.appendChild(bubble(m)); scrollDown(true);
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
    if (r.error) { toast('مبعتتش، جرّب تاني'); console.error(r.error); return null; }
    addMsg(r.data); return r.data;
  }
  function base(kind, extra) { return Object.assign({ room: state.room, sender: state.uid, sender_name: state.me.name, kind: kind }, extra || {}); }

  $('#input').addEventListener('input', function () { this.style.height = 'auto'; this.style.height = Math.min(this.scrollHeight, 110) + 'px'; $('#btn-send').disabled = !this.value.trim(); });
  $('#btn-send').addEventListener('click', async function () {
    var v = $('#input').value.trim(); if (!v) return;
    $('#input').value = ''; $('#input').style.height = 'auto'; $('#btn-send').disabled = true;
    await insert(base('text', { body: v }));
  });
  $('#btn-photo').addEventListener('click', function () { $('#file-photo').click(); });
  $('#file-photo').addEventListener('change', async function () {
    var f = this.files && this.files[0]; this.value = ''; if (!f) return;
    toast('بنبعتها…');
    try { var p = await upload(f, true); await insert(base('photo', { media_path: p, media_mime: 'image/jpeg' })); }
    catch (e) { console.error(e); toast('الصورة مبعتتش'); }
  });
  var rec = null, chunks = [], startedAt = 0, tick = null, recMime = '';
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
      tick = setInterval(function () { var el = $('#rec-t'); if (el) el.textContent = dur(Date.now() - startedAt); if (Date.now() - startedAt > 90000) { if (rec && rec.state !== 'inactive') rec.stop(); ov.remove(); } }, 250);
    } catch (e) { toast('مش قادرة أفتح المايك'); }
  });
  async function finishRec() {
    clearInterval(tick);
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
      await insert(base('voice', { media_path: path, media_mime: recMime, media_ms: ms }));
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
      el.innerHTML = '<div class="empty-cta"><h3>حكايتكم لسه فاضية</h3><p>خدنا شوية أسئلة صغيرة، وهنعمل منها صفحة تبقى ليكوا انتو الاتنين.</p><button id="cta-build">يلا نحكي حكايتنا</button></div>';
      $('#cta-build').onclick = function () { openBuilder('wizard'); };
      return;
    }
    var n = S.names || ['', ''], p = [];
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
    p.push('<div style="text-align:center;padding:6px 20px 26px"><button class="add" id="edit-story">تعديل حكايتنا</button> <button class="add" id="show-code">كودنا</button>' + (state.adminToken ? ' <button class="add" id="open-admin">لوحة الأكواد</button>' : '') + '</div>');
    el.innerHTML = p.join('');

    $$('[data-m]', el).forEach(function (node) { mediaUrl(node.dataset.m).then(function (u) { var im = node.querySelector('img'); if (im && u) im.src = u; }); });
    $$('.hero__photo img, .mid__photo img, .firstmeet__frame img, .final__photo img', el).forEach(function (im) { im.addEventListener('click', function () { if (im.src) lightbox(im.src); }); });
    var ed = $('#edit-story'); if (ed) ed.onclick = function () { openBuilder('edit'); };
    var oa = $('#open-admin'); if (oa) oa.onclick = openAdmin;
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

  /* ================= TABS ================= */
  $('#tab-chat').onclick = function () { switchTab('chat'); };
  $('#tab-story').onclick = function () { switchTab('story'); };
  function switchTab(which) {
    $('#scr-chat').hidden = which !== 'chat';
    $('#scr-story').hidden = which !== 'story';
    $('#tab-chat').classList.toggle('on', which === 'chat');
    $('#tab-story').classList.toggle('on', which === 'story');
    if (which === 'chat') scrollDown(false); else tryMusic();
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

  if ('serviceWorker' in navigator) window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
})();
