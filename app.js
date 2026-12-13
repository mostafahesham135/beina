/* بينا — private app */
(function () {
  'use strict';

  var URL_ = 'https://ghfxifprjciospkulysa.supabase.co';
  var KEY_ = 'sb_publishable_4qtPKTTASQxtNNyoH-Ai3g_DK7oWo2W';
  var sb = window.supabase.createClient(URL_, KEY_, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
  });

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); };
  var nf = new Intl.NumberFormat('ar-EG', { useGrouping: false });

  var state = { uid: null, me: null, partner: null, story: null, msgs: [], urls: {}, opened: {}, chan: null, playing: null };

  /* ---------------- helpers ---------------- */
  function toast(t) {
    var host = document.createElement('div');
    host.className = 'toast';
    host.innerHTML = '<span></span>';
    host.firstChild.textContent = t;
    document.body.appendChild(host);
    setTimeout(function () { host.remove(); }, 2200);
  }
  function modal(html, cls) {
    var m = document.createElement('div');
    m.className = 'modal' + (cls ? ' ' + cls : '');
    m.innerHTML = html;
    m.addEventListener('click', function (e) { if (e.target === m || e.target.closest('.modal__close')) m.remove(); });
    $('#modal-host').appendChild(m);
    return m;
  }
  function lightbox(src) {
    var l = document.createElement('div');
    l.className = 'lightbox';
    l.innerHTML = '<img src="' + esc(src) + '" alt="">';
    l.addEventListener('click', function () { l.remove(); });
    document.body.appendChild(l);
  }
  function hhmm(d) {
    try { return new Intl.DateTimeFormat('ar-EG', { hour: '2-digit', minute: '2-digit' }).format(d); }
    catch (e) { return d.toTimeString().slice(0, 5); }
  }
  function dayKey(d) { return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
  function dayLabel(d) {
    var t = new Date(); var y = new Date(); y.setDate(y.getDate() - 1);
    if (dayKey(d) === dayKey(t)) return 'النهارده';
    if (dayKey(d) === dayKey(y)) return 'امبارح';
    try { return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' }).format(d); }
    catch (e) { return d.toLocaleDateString(); }
  }
  function dur(ms) {
    var s = Math.max(1, Math.round(ms / 1000));
    return (Math.floor(s / 60) ? Math.floor(s / 60) + ':' : '') + String(s % 60).padStart(Math.floor(s / 60) ? 2 : 1, '0');
  }

  /* ---------------- media urls ---------------- */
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

  /* ---------------- gate ---------------- */
  var gateMode = 'join';
  function showGate(mode) {
    gateMode = mode;
    $('#boot').hidden = true;
    $('#gate').hidden = false;
    $('#app').hidden = true;
    if (mode === 'first') {
      $('#gate-sub').textContent = 'أول مرة؟ اعملوا كود يبقى بينكوا انتو الاتنين بس.';
      $('#lbl-code').textContent = 'كود جديد (٨ حروف على الأقل)';
      $('#in-code').placeholder = 'اختار كود';
      $('#gate-note').textContent = 'الكود ده هو مفتاح الباب. لما تعمله، ابعت نفس الكود لخطيبتك وهي تكتبه على تليفونها، وهتلاقوا بعض جوه.';
      $('#gate-btn').textContent = 'اعمل الكود وافتح';
    } else {
      $('#gate-sub').textContent = 'اكتب الكود اللي بينكوا، وهتلاقي كل حاجة زي ما سيبتها.';
      $('#lbl-code').textContent = 'كود الدخول';
      $('#in-code').placeholder = '••••••••';
      $('#gate-note').textContent = 'الكود ده انتو اللي عملتوه. لو نسيته، اسأل اللي عمله معاك.';
      $('#gate-btn').textContent = 'افتح';
    }
    $('#in-code').focus();
  }
  function gateMsg(t) { $('#gate-msg').textContent = t || ''; }

  $('#gate-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    var code = $('#in-code').value.trim();
    var name = $('#in-name').value.trim();
    if (!code) return gateMsg('اكتب الكود الأول');
    if (!name) return gateMsg('اكتب اسمك');
    var btn = $('#gate-btn'); btn.disabled = true; gateMsg('');
    try {
      if (!state.session) { var s = await sb.auth.signInAnonymously(); if (s.error) throw s.error; state.session = s.data.session; }
      if (gateMode === 'first') {
        var r1 = await sb.rpc('set_join_code', { p_code: code });
        if (r1.error) throw r1.error;
        if (r1.data === 'too_short') { btn.disabled = false; return gateMsg('الكود لازم ٨ حروف على الأقل'); }
        if (r1.data === 'already_set') { gateMode = 'join'; btn.disabled = false; showGate('join'); return gateMsg('فيه كود متسجل بالفعل، اكتبه هو'); }
      }
      var r2 = await sb.rpc('claim', { p_code: code, p_name: name });
      if (r2.error) throw r2.error;
      if (r2.data === 'bad_code') { btn.disabled = false; return gateMsg('الكود غلط، جرّب تاني'); }
      if (r2.data !== 'ok') { btn.disabled = false; return gateMsg('حصلت مشكلة، جرّب تاني'); }
      await start();
    } catch (err) {
      btn.disabled = false;
      gateMsg('مش قادرة أوصل دلوقتي، اتأكد من النت وجرّب تاني');
      console.error(err);
    }
  });

  /* ---------------- start ---------------- */
  async function start() {
    var u = await sb.auth.getUser();
    if (!u.data || !u.data.user) { showGate('join'); return; }
    state.uid = u.data.user.id;

    var mem = await sb.from('members').select('uid,name');
    if (mem.error || !mem.data || !mem.data.length) { showGate('join'); return; }
    var mine = mem.data.filter(function (m) { return m.uid === state.uid; })[0];
    if (!mine) { showGate('join'); return; }
    state.me = mine;
    state.partner = mem.data.filter(function (m) { return m.uid !== state.uid; })[0] || null;

    $('#boot').hidden = true;
    $('#gate').hidden = true;
    $('#app').hidden = false;
    paintTop();

    loadStory();
    await loadMsgs();
    subscribe();
    joinPresence();
  }

  function paintTop() {
    var p = state.partner;
    $('#top-sub').innerHTML = p
      ? 'بتتكلم مع <b>' + esc(p.name) + '</b>'
      : 'مستني اللي هيكتب الكود معاك';
  }

  /* ---------------- messages ---------------- */
  async function loadMsgs() {
    var r = await sb.from('messages').select('*').order('created_at', { ascending: true }).limit(300);
    state.msgs = (r.data || []);
    renderMsgs();
    warmUrls(state.msgs.map(function (m) { return m.media_path; }));
    scrollDown(false);
  }

  function renderMsgs() {
    var box = $('#msgs');
    box.innerHTML = '';
    if (!state.msgs.length) {
      box.innerHTML = '<div class="empty"><b>لسه مفيش كلام</b>ابعت أول كلمة… هي هتيجي هنا على طول.</div>';
      return;
    }
    var lastDay = '';
    state.msgs.forEach(function (m) {
      var d = new Date(m.created_at);
      var k = dayKey(d);
      if (k !== lastDay) {
        lastDay = k;
        var sep = document.createElement('div');
        sep.className = 'day';
        sep.textContent = dayLabel(d);
        box.appendChild(sep);
      }
      box.appendChild(bubble(m));
    });
  }

  function bubble(m) {
    var mine = m.sender === state.uid;
    var el = document.createElement('div');
    el.className = 'b ' + (mine ? 'b--out' : 'b--in') + (m.kind !== 'text' ? ' b--media' : '');
    el.dataset.id = m.id;
    var t = document.createElement('span');
    t.className = 'b__t';
    t.textContent = hhmm(new Date(m.created_at));

    if (m.kind === 'text') {
      el.textContent = m.body || '';
      el.appendChild(t);
    } else if (m.kind === 'photo') {
      var img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.style.minHeight = '120px';
      img.style.background = 'rgba(0,0,0,.05)';
      el.appendChild(img);
      el.appendChild(t);
      mediaUrl(m.media_path).then(function (u) { if (u) img.src = u; });
      el.addEventListener('click', function () { if (img.src) lightbox(img.src); });
    } else {
      var wrap = document.createElement('div');
      wrap.className = 'voice';
      var bars = '<div class="voice__bars">';
      for (var i = 0; i < 16; i++) bars += '<i style="height:' + (7 + ((i * 7) % 17)) + 'px"></i>';
      bars += '</div>';
      wrap.innerHTML = '<button class="voice__btn" aria-label="تشغيل"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg></button>' + bars + '<span class="voice__time">' + dur(m.media_ms || 0) + '</span>';
      el.appendChild(wrap);
      el.appendChild(t);
      var audio = null;
      wrap.querySelector('.voice__btn').addEventListener('click', async function () {
        var btn = this;
        if (state.playing && state.playing !== btn) { state.playing.el.pause(); state.playing.btn.innerHTML = playIcon(); }
        if (!audio) {
          var u = await mediaUrl(m.media_path);
          if (!u) return toast('الصوت مش موجود');
          audio = new Audio(u);
          audio.addEventListener('timeupdate', function () {
            var s = Math.round(audio.currentTime);
            wrap.querySelector('.voice__time').textContent = (Math.floor(s / 60) ? Math.floor(s / 60) + ':' : '') + String(s % 60).padStart(Math.floor(s / 60) ? 2 : 1, '0');
          });
          audio.addEventListener('ended', function () { btn.innerHTML = playIcon(); state.playing = null; });
        }
        if (audio.paused) {
          audio.play();
          btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>';
          state.playing = { el: audio, btn: btn };
        } else {
          audio.pause();
          btn.innerHTML = playIcon();
          state.playing = null;
        }
      });
    }
    return el;
  }
  function playIcon() { return '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>'; }

  function scrollDown(smooth) {
    var box = $('#msgs');
    requestAnimationFrame(function () {
      box.scrollTo({ top: box.scrollHeight, behavior: smooth === false ? 'auto' : 'smooth' });
    });
  }

  function addMsg(m) {
    if (state.msgs.some(function (x) { return x.id === m.id; })) return;
    state.msgs.push(m);
    var box = $('#msgs');
    if (box.querySelector('.empty')) box.innerHTML = '';
    var d = new Date(m.created_at);
    var sep = $$('.day', box).pop();
    if (!sep || sep.textContent !== dayLabel(d)) {
      var s = document.createElement('div'); s.className = 'day'; s.textContent = dayLabel(d); box.appendChild(s);
    }
    box.appendChild(bubble(m));
    if (m.media_path) mediaUrl(m.media_path);
    scrollDown(true);
  }

  function subscribe() {
    state.chan = sb.channel('room-' + state.uid)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, function (p) {
        if (p.new) addMsg(p.new);
      })
      .subscribe();
  }

  /* presence */
  function joinPresence() {
    try {
      var ch = sb.channel('here', { config: { presence: { key: state.uid } } });
      ch.on('presence', { event: 'sync' }, function () {
        var st = ch.presenceState();
        var others = Object.keys(st).filter(function (k) { return k !== state.uid; });
        var sub = $('#top-sub');
        if (others.length && state.partner) {
          sub.innerHTML = '<span class="dot"></span>معاك دلوقتي · <b>' + esc(state.partner.name) + '</b>';
        } else paintTop();
      }).subscribe(function (status) {
        if (status === 'SUBSCRIBED') ch.track({ at: Date.now() });
      });
    } catch (e) {}
  }

  /* ---------------- send ---------------- */
  async function insert(row) {
    var r = await sb.from('messages').insert(row).select().single();
    if (r.error) { toast('مبعتتش، جرّب تاني'); console.error(r.error); return null; }
    addMsg(r.data);
    return r.data;
  }
  function base(kind, extra) {
    return Object.assign({ sender: state.uid, sender_name: state.me.name, kind: kind }, extra || {});
  }

  $('#input').addEventListener('input', function () {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 110) + 'px';
    $('#btn-send').disabled = !this.value.trim();
  });
  $('#input').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey && window.innerWidth > 720) { e.preventDefault(); sendText(); }
  });
  $('#btn-send').addEventListener('click', sendText);
  async function sendText() {
    var v = $('#input').value.trim();
    if (!v) return;
    $('#input').value = ''; $('#input').style.height = 'auto'; $('#btn-send').disabled = true;
    await insert(base('text', { body: v }));
  }

  /* photo */
  $('#btn-photo').addEventListener('click', function () { $('#file-photo').click(); });
  $('#file-photo').addEventListener('change', async function () {
    var f = this.files && this.files[0];
    this.value = '';
    if (!f) return;
    toast('بنبعتها…');
    try {
      var blob = await shrink(f, 1400, 0.74);
      var path = 'chat/' + crypto.randomUUID() + '.jpg';
      var up = await sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg' });
      if (up.error) throw up.error;
      await insert(base('photo', { media_path: path, media_mime: 'image/jpeg' }));
    } catch (e) { console.error(e); toast('الصورة مبعتتش'); }
  });
  function shrink(file, max, q) {
    return new Promise(function (res, rej) {
      var img = new Image();
      var url = URL.createObjectURL(file);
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

  /* voice */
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
      rec.onstop = finishRec;
      rec.start();
      var ov = modal('<div class="rec__card"><div class="rec__dot"></div><p class="rec__t" id="rec-t">0:00</p><p class="rec__s">بتسجل… دوس خلص</p><button class="rec__stop" id="rec-stop">خلصت</button></div>');
      ov.dataset.rec = '1';
      $('#rec-stop').addEventListener('click', function () { if (rec && rec.state !== 'inactive') rec.stop(); ov.remove(); });
      tick = setInterval(function () {
        var el = $('#rec-t'); if (el) el.textContent = dur(Date.now() - startedAt);
        if (Date.now() - startedAt > 90000) { if (rec && rec.state !== 'inactive') rec.stop(); ov.remove(); }
      }, 250);
    } catch (e) { toast('مش قادرة أفتح المايك'); }
  });
  async function finishRec() {
    clearInterval(tick);
    var ms = Date.now() - startedAt;
    var tracks = rec && rec.stream ? rec.stream.getTracks() : [];
    tracks.forEach(function (t) { t.stop(); });
    var blob = new Blob(chunks, { type: recMime || 'audio/webm' });
    rec = null;
    if (ms < 700 || !blob.size) return;
    toast('بنبعتها…');
    try {
      var ext = (recMime.indexOf('mp4') >= 0) ? 'm4a' : 'webm';
      var path = 'chat/' + crypto.randomUUID() + '.' + ext;
      var up = await sb.storage.from('media').upload(path, blob, { contentType: recMime || 'audio/webm' });
      if (up.error) throw up.error;
      await insert(base('voice', { media_path: path, media_mime: recMime, media_ms: ms }));
    } catch (e) { console.error(e); toast('الصوت مبعتش'); }
  }

  /* ---------------- story ---------------- */
  async function loadStory() {
    var r = await sb.from('story').select('data').eq('id', 'main').single();
    if (r.data && r.data.data) { state.story = r.data.data; renderStory(); }
  }

  function renderStory() {
    var S = state.story, M = S.media;
    var el = $('#story');
    var p = [];
    var names = S.names || ['', ''];
    p.push('<section class="hero">');
    p.push('<p class="hero__eyebrow">' + esc(S.eyebrow || '') + '</p>');
    p.push('<h1 class="hero__names">' + esc(names[0]) + '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.7-9.4-9A5.3 5.3 0 0 1 12 6.3 5.3 5.3 0 0 1 21.4 12c-1.9 4.3-9.4 9-9.4 9z"/></svg>' + esc(names[1]) + '</h1>');
    p.push('<p class="hero__line">' + esc(S.heroLine) + '</p>');
    p.push('<figure class="hero__photo" data-m="' + esc(M.hero) + '"><img alt="" loading="eager"></figure>');
    p.push('<div class="count" id="count"></div>');
    p.push('</section>');
    p.push('<section class="sec"><p class="mid__line">' + esc(S.midLine) + '</p><figure class="mid__photo" data-m="' + esc(M.mid) + '"><img alt="" loading="lazy"></figure></section>');
    p.push('<section class="sec"><h2 class="sec__t">' + esc(S.boxesTitle) + '</h2><p class="sec__s">' + esc(S.boxesSub) + '</p><div class="boxes" id="boxes"></div><div class="progress" id="box-progress"></div></section>');
    p.push('<section class="sec"><h2 class="sec__t">' + esc(S.album.cover) + '</h2><p class="sec__s">' + esc(S.album.stripHint) + '</p><div class="album"><div class="album__stage" data-m="' + esc(M.album[0]) + '"><img alt="" id="alb-img"></div><p class="album__cap" id="alb-cap"></p><div class="thumbs" id="alb-thumbs"></div></div></section>');
    p.push('<section class="sec"><h2 class="sec__t">' + esc(S.clips.cover) + '</h2><p class="sec__s">' + esc(S.clips.stripHint) + '</p><div class="clips" id="clips"></div></section>');
    p.push('<section class="sec"><h2 class="sec__t">' + esc(S.today.title) + '</h2><div class="today"><p class="today__date">' + esc(S.today.date) + '</p><p class="today__greet">' + esc(S.today.greet) + '</p><div class="today__msg" id="t-msg"></div><button class="today__btn" id="t-btn">' + esc(S.today.next) + '</button><div class="today__count" id="t-count"></div></div></section>');
    p.push('<section class="sec"><h2 class="sec__t">' + esc(S.firstMeet.title) + '</h2><figure class="firstmeet__frame" data-m="' + esc(M.first) + '"><img alt="" loading="lazy"></figure><p class="firstmeet__line">' + esc(S.firstMeet.line) + '</p></section>');
    p.push('<section class="sec"><div class="final" id="final"></div></section>');
    p.push('<p class="foot">' + esc(S.closing) + '</p>');
    el.innerHTML = p.join('');

    // media
    $$('[data-m]', el).forEach(function (n) {
      mediaUrl(n.dataset.m).then(function (u) {
        var im = n.querySelector('img'); if (im && u) im.src = u;
      });
    });
    $$('.hero__photo img, .mid__photo img, .firstmeet__frame img', el).forEach(function (im) {
      im.addEventListener('click', function () { if (im.src) lightbox(im.src); });
    });

    // countdown
    (function () {
      var c = $('#count'); if (!c) return;
      var t = new Date(S.targetDate).getTime() - Date.now();
      if (t <= 0) { c.innerHTML = 'اليوم اللي كنا مستنيينه وصل'; return; }
      var d = Math.ceil(t / 86400000);
      var tpl = d > 2 ? S.countTemplate : S.countTemplateHours;
      c.innerHTML = tpl.replace('{d}', nf.format(d)).replace('{h}', nf.format(Math.ceil(t / 3600000)));
    })();

    // boxes
    var opened = JSON.parse(localStorage.getItem('opened') || '{}');
    state.opened = opened;
    var bx = $('#boxes');
    S.boxes.forEach(function (msg, i) {
      var b = document.createElement('button');
      b.className = 'box' + (opened[i] ? ' open' : '');
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5h17v11h-17z"/><path d="M2.5 8.5 5 4.5h14l2.5 4"/><path d="M12 8.5v11"/><path d="M12 8.5C12 6 10.5 4.5 9 4.5S6.5 6 8 8.5"/></svg><span class="box__n">' + nf.format(i + 1) + '</span>';
      b.addEventListener('click', function () {
        state.opened[i] = 1;
        localStorage.setItem('opened', JSON.stringify(state.opened));
        b.classList.add('open');
        modal('<div class="modal__card"><p>' + esc(msg) + '</p><button class="modal__close">قفل</button></div>');
        paintProgress(); paintFinal();
      });
      bx.appendChild(b);
    });
    paintProgress();

    // album
    var idx = 0;
    var albImg = $('#alb-img'), cap = $('#alb-cap'), thumbs = $('#alb-thumbs');
    function showAlbum(i) {
      idx = i;
      albImg.style.opacity = 0;
      mediaUrl(M.album[i]).then(function (u) {
        if (u) albImg.src = u;
        albImg.style.opacity = 1;
      });
      cap.textContent = S.album.captions[i] || '';
      $$('img', thumbs).forEach(function (t, k) { t.classList.toggle('on', k === i); });
    }
    M.album.forEach(function (path, i) {
      var im = document.createElement('img');
      im.alt = ''; im.loading = 'lazy';
      mediaUrl(path).then(function (u) { if (u) im.src = u; });
      im.addEventListener('click', function () { showAlbum(i); });
      thumbs.appendChild(im);
    });
    showAlbum(0);
    $('.album__stage', el).addEventListener('click', function () { if (albImg.src) lightbox(albImg.src); });

    // clips
    var cl = $('#clips');
    M.clips.forEach(function (c, i) {
      var d = document.createElement('div');
      d.className = 'clip';
      d.innerHTML = '<video playsinline preload="none" loop></video><div class="clip__play"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg></div>';
      var v = d.querySelector('video');
      mediaUrl(c.p).then(function (u) { if (u) v.poster = u; });
      d.addEventListener('click', async function () {
        if (!v.src) { var u = await mediaUrl(c.v); if (u) v.src = u; }
        if (v.paused) {
          $$('video', cl).forEach(function (o) { if (o !== v) o.pause(); });
          v.controls = true; v.play(); d.querySelector('.clip__play').style.display = 'none';
        } else { v.pause(); d.querySelector('.clip__play').style.display = ''; }
      });
      cl.appendChild(d);
    });

    // today
    var ti = 0, tmsg = $('#t-msg'), tbtn = $('#t-btn'), tcount = $('#t-count');
    function paintToday() {
      if (ti === 0) { tmsg.textContent = S.today.greet; tbtn.textContent = S.today.next; }
      else tmsg.textContent = S.today.messages[ti - 1];
      tbtn.disabled = ti >= S.today.messages.length;
      if (tbtn.disabled) tbtn.textContent = S.today.done;
      tcount.textContent = S.today.counter.replace('{total}', nf.format(S.today.messages.length)).replace('{n}', nf.format(ti));
    }
    tbtn.addEventListener('click', function () { if (ti < S.today.messages.length) { ti++; paintToday(); } });
    paintToday();

    paintFinal();
    function paintFinal() {
      var f = $('#final');
      var done = Object.keys(state.opened).filter(function (k) { return state.opened[k]; }).length;
      if (done < S.boxes.length) {
        f.innerHTML = '<div class="final__lock">فاضل ' + nf.format(S.boxes.length - done) + ' صناديق… افتحهم كلهم وهتلاقي اللي مستنيك هنا.</div>';
        return;
      }
      if (f.dataset.done) return;
      f.dataset.done = '1';
      f.innerHTML = '<div class="final__clip"><video playsinline controls preload="none" data-src="' + esc(M.reveal.v) + '" poster=""></video></div>' +
        '<figure class="final__photo" data-m="' + esc(M.final) + '"><img alt=""></figure>' +
        '<div class="final__msg">' + (S.final.msg || []).map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>' +
        '<p class="final__sign"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21s-7.5-4.7-9.4-9A5.3 5.3 0 0 1 12 6.3 5.3 5.3 0 0 1 21.4 12c-1.9 4.3-9.4 9-9.4 9z"/></svg>' + esc(S.final.sign) + '</p>';
      var v = f.querySelector('video');
      mediaUrl(M.reveal.v).then(function (u) { if (u) v.src = u; });
      mediaUrl(M.reveal.p).then(function (u) { if (u) v.poster = u; });
      mediaUrl(M.final).then(function (u) { var im = f.querySelector('.final__photo img'); if (u) im.src = u; });
    }
    function paintProgress() {
      var done = Object.keys(state.opened).filter(function (k) { return state.opened[k]; }).length;
      $('#box-progress').textContent = 'فتحت ' + nf.format(done) + ' من ' + nf.format(S.boxes.length);
    }

    // music
    var song = new Audio();
    mediaUrl(M.song).then(function (u) { if (u) song.src = u; });
    song.loop = true;
    var snd = $('#btn-snd');
    snd.addEventListener('click', function () {
      if (!song.src) return toast('الصوت مش جاهز');
      if (song.paused) { song.volume = 0.55; song.play(); snd.style.color = 'var(--gold)'; }
      else { song.pause(); snd.style.color = ''; }
    });
  }

  /* ---------------- tabs ---------------- */
  $('#tab-chat').addEventListener('click', function () { switchTab('chat'); });
  $('#tab-story').addEventListener('click', function () { switchTab('story'); });
  function switchTab(which) {
    $('#scr-chat').hidden = which !== 'chat';
    $('#scr-story').hidden = which !== 'story';
    $('#tab-chat').classList.toggle('on', which === 'chat');
    $('#tab-story').classList.toggle('on', which === 'story');
    if (which === 'chat') scrollDown(false);
  }

  /* ---------------- boot ---------------- */
  (async function boot() {
    try {
      var s = await sb.auth.getSession();
      state.session = s.data.session || null;
      if (state.session) {
        var m = await sb.rpc('is_member');
        if (m.data === true) { await start(); return; }
        // signed in but not a member yet
        var ex = await sb.rpc('code_exists');
        showGate(ex.data ? 'join' : 'first');
        return;
      }
      var ex2 = await sb.rpc('code_exists');
      showGate(ex2.data ? 'join' : 'first');
    } catch (e) {
      console.error(e);
      $('#boot').hidden = true;
      showGate('join');
      gateMsg('مش قادرة أوصل دلوقتي، اتأكد من النت');
    }
  })();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
