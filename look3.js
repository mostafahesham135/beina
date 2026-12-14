/* بينا — 241-260: الشكل والنضافة. */
(function () {
  'use strict';
  var V = window.V3; if (!V) return;

  /* ---------- 259: أخطاء بالعربي + سجل ---------- */
  function logErr(kind, msg) {
    try {
      V.get('log', 'list').then(function (l) {
        var a = Array.isArray(l) ? l : [];
        a.push({ t: new Date().toISOString(), kind: kind, msg: String(msg || '').slice(0, 400) });
        if (a.length > 120) a = a.slice(-120);
        V.put('log', 'list', a);
      });
    } catch (e) {}
  }
  V.logErr = logErr;
  window.addEventListener('error', function (e) {
    var m = (e && e.message) || 'خطأ غير معروف';
    logErr('error', m + ' @ ' + ((e && e.filename) || '').split('/').pop() + ':' + (e && e.lineno));
    if (V.toast && !/Script error/.test(m)) V.toast('حصلت مشكلة صغيرة — جرّب تاني');
  });
  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason;
    logErr('promise', (r && (r.message || r.msg)) || String(r));
  });

  /* ---------- 250: مؤشر التسجيل ---------- */
  V.css('.v3rec{position:fixed;top:calc(58px + var(--safe-t));right:50%;transform:translateX(50%);z-index:46;background:#b34242;color:#fff;font-size:12.5px;padding:8px 14px;border-radius:14px;display:flex;align-items:center;gap:8px;box-shadow:0 6px 18px rgba(0,0,0,.18)}' +
    '.v3rec i{width:9px;height:9px;border-radius:50%;background:#fff;animation:v3pulse 1s infinite}' +
    '@keyframes v3pulse{0%,100%{opacity:1}50%{opacity:.25}}');
  var recEl = null, recT = null, recStart = 0;
  function recShow() {
    if (recEl) return;
    recStart = Date.now();
    recEl = document.createElement('div'); recEl.className = 'v3rec';
    recEl.innerHTML = '<i></i><span>بنسجل ٠:٠٠</span>';
    document.body.appendChild(recEl);
    recT = setInterval(function () {
      var s = Math.floor((Date.now() - recStart) / 1000);
      var sp = recEl && recEl.querySelector('span');
      if (sp) sp.textContent = 'بنسجل ' + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
    }, 400);
  }
  function recHide() {
    clearInterval(recT);
    if (recEl) { recEl.remove(); recEl = null; }
  }
  (function hookRec() {
    var MR = window.MediaRecorder;
    if (!MR || MR.__v3) return;
    function W(stream, opts) {
      var rec = opts ? new MR(stream, opts) : new MR(stream);
      try {
        recShow();
        rec.addEventListener('stop', recHide);
        rec.addEventListener('error', recHide);
      } catch (e) {}
      return rec;
    }
    W.prototype = MR.prototype;
    W.isTypeSupported = MR.isTypeSupported ? MR.isTypeSupported.bind(MR) : function () { return true; };
    W.__v3 = 1;
    try { window.MediaRecorder = W; } catch (e) {}
  })();

  /* ---------- 243: انتقال ناعم ---------- */
  V.css('.v3in{animation:v3in .22s ease}' +
    '@keyframes v3in{from{opacity:.35;transform:translateY(4px)}to{opacity:1;transform:none}}' +
    '@media (prefers-reduced-motion:reduce){.v3in{animation:none}}');
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('.tabs button') : null;
    if (!t || V.ls('tabfx', 1) === 0) return;
    setTimeout(function () {
      V.qq('.screen').forEach(function (s) {
        if (s.hidden) return;
        s.classList.remove('v3in');
        void s.offsetWidth;
        s.classList.add('v3in');
      });
    }, 10);
  }, true);

  /* ---------- 244 + 245 + 246 + 249 + 252 + 257 + 260: ستايل أساسي ---------- */
  V.css(
    /* 244 فقاعات أنضف */
    '.row .bub,.bub{border-radius:18px;padding:10px 14px;line-height:1.75}' +
    '.row:first-child .bub{border-start-start-radius:18px}' +
    '#msgs .bub img{border-radius:14px}' +
    /* 245 مسافات مظبوطة */
    '#msgs .row{margin-bottom:6px}' +
    '#msgs .day{margin:14px 0 8px}' +
    '.top{padding-bottom:10px}' +
    /* 246 أرقام أوضح */
    '#msgs,.top__sub,.card,.nrow,.v3k{font-variant-numeric:tabular-nums}' +
    '.voice__time,.b__t{font-feature-settings:"tnum"}' +
    /* 249 زرار إرسال أوضح */
    '.send{min-width:48px;min-height:48px;border-radius:16px;transition:transform .12s ease,opacity .15s}' +
    '.send:not([disabled]){box-shadow:0 6px 16px rgba(141,61,78,.28)}' +
    '.send:active{transform:scale(.94)}' +
    '.send[disabled]{opacity:.42}' +
    /* 252 صور متتالية */
    '#msgs .row:has(+ .row .bub img){margin-bottom:2px}' +
    '#msgs .row:has(.bub img) .bub{padding:4px}' +
    '#msgs .row .bub img{max-height:46vh;object-fit:cover}' +
    /* 257 أيقونات موحدة */
    '.tabs button svg,.cbtn svg{stroke-width:1.7;vector-effect:non-scaling-stroke}' +
    /* 260 RTL مظبوط */
    '.bub,.q__s,.card,.nrow__t{text-align:start}' +
    '#input,textarea,input[type=text]{direction:rtl;text-align:start}' +
    '.b__t,.voice__time{direction:ltr;unicode-bidi:isolate}' +
    '.v3k span{text-align:start}' +
    'bdi{unicode-bidi:isolate}'
  );

  /* ---------- 247 + 248: دارك مود وألوان ---------- */
  V.css('html.v3dark{--cream:#141013;--cream2:#1c1619;--card:#1e181b;--line:#312830;--ink:#f3e9e6;--ink2:#b3a29c;--rose:#d2768a;--rose2:#e79aab;--rose3:#8d3d4e;--gold:#d8b477;--shadow:0 6px 24px rgba(0,0,0,.4)}' +
    'html.v3dark body{background:var(--cream)}' +
    'html.v3dark .sheet__top,html.v3dark .bar,html.v3dark .composer{background:rgba(30,24,27,.96)}' +
    'html.v3dark .f2tile,html.v3dark .card,html.v3dark .q{background:var(--card);border-color:var(--line)}' +
    'html.v3dark .bub{background:#241d21}' +
    'html.v3dark .v3k{color:var(--ink)}' +
    'html.v3dark .f2row__b,html.v3dark .f2sw button,html.v3dark .add{background:#2a2027;color:#e79aab}');
  V.css('html.v3warm{--cream:#fdf8f2;--card:#fffdfa;--ink:#2b231f;--ink2:#77655d;--rose:#ad5266;--rose2:#8a3a4b;--line:#e8dcd2}');

  function applyLook() {
    var h = document.documentElement;
    var dark = V.ls('dark', 0);
    if (dark === 'auto') {
      var mq = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      h.classList.toggle('v3dark', !!mq);
    } else h.classList.toggle('v3dark', dark === 1 || dark === true);
    h.classList.toggle('v3warm', V.ls('warm', 0) === 1);
  }

  /* ---------- 253 + 254 + 255 + 258: ستايل شاشات ---------- */
  V.css('#scr-mem .mem > div{border-radius:18px}' +
    '#scr-mem .card{border-radius:18px}' +
    '.bgift{border-radius:16px;border:1px solid var(--line);background:var(--card)}' +
    '#adm-body .card,#adm-body .nrow{border-radius:16px}' +
    '.empty{display:flex;flex-direction:column;align-items:center;gap:10px;padding:34px 20px;text-align:center;color:var(--ink2)}' +
    '.empty b{font-family:var(--disp);font-size:19px;color:var(--rose2)}' +
    '.v3first{margin-top:6px;background:#f7e9ee;color:var(--rose2);border-radius:14px;padding:10px 18px;font-size:13px;font-weight:600}');

  function friendEmpty() {
    V.qq('.empty').forEach(function (e) {
      if (e.dataset.v3f) return;
      e.dataset.v3f = '1';
      if (!e.querySelector('.v3first')) {
        var b = document.createElement('button');
        b.className = 'v3first'; b.textContent = 'ابعت أول كلمة';
        b.onclick = function () { var i = document.getElementById('input'); if (i) i.focus(); };
        e.appendChild(b);
      }
    });
  }

  V.when(function () {
    applyLook();
    var box = document.getElementById('msgs');
    if (box) V.onChange(box, friendEmpty, 300);
    V.onChange(document.body, function () { if (V.ls('dark', 0) === 'auto') applyLook(); }, 800);
  });

  /* ================= الشاشات ================= */
  V.reg(241, 'أيقونة أنضف', 'شكل أنضف', function () {
    var ICONS = [
      ['قلب', '<path d="M12 20.5S4.8 16 3.2 11.6A4.6 4.6 0 0 1 12 7.2a4.6 4.6 0 0 1 8.8 4.4C19.2 16 12 20.5 12 20.5z"/>'],
      ['قلبين', '<path d="M9 18.6S3.6 15 2.4 11.7A3.4 3.4 0 0 1 9 8.4a3.4 3.4 0 0 1 6.6 3.3C14.4 15 9 18.6 9 18.6z"/><path d="M15.5 15.5s3.2-2.2 4-4.2a2.3 2.3 0 0 0-4.2-1.8"/>'],
      ['بيت', '<path d="M4 11 12 4l8 7"/><path d="M6.5 10v9.5h11V10"/><path d="M10.5 19.5v-5h3v5"/>'],
      ['حرف ب', '<circle cx="12" cy="12" r="8.4"/><path d="M9.6 8.2h2.6a2.4 2.4 0 0 1 0 4.8H9.6zM9.6 13h3.2a2.5 2.5 0 0 1 0 5H9.6z"/>']
    ];
    V.wrap('أيقونة أنضف', 'شكل الأبلكيشن على الشاشة الرئيسية', function (s) {
      var cur = V.ls('icon', 'heart');
      s.body.innerHTML = '<div class="card"><p class="card__t">اختار الشكل</p><div class="f2grid">' +
        ICONS.map(function (i) {
          var k = i[0] === 'قلب' ? 'heart' : i[0] === 'قلبين' ? 'two' : i[0] === 'بيت' ? 'house' : 'letter';
          return '<button class="f2tile" data-ic="' + k + '" style="align-items:center;' + (cur === k ? 'border-color:var(--rose2);background:#fbf0f2' : '') + '">' +
            '<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="var(--rose2)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + i[1] + '</svg>' +
            '<span class="f2t">' + i[0] + '</span></button>';
        }).join('') + '</div></div>' +
        V.note('الشكل المختار بيظهر جوه الأبلكيشن كعلامة. أيقونة الشاشة الرئيسية نفسها بتيجي من ملف الأبلكيشن وبتتغير لما تضيفه للشاشة تاني.');
      V.qq('[data-ic]', s.body).forEach(function (b) {
        b.onclick = function () {
          V.lss('icon', b.dataset.ic);
          var bd = document.querySelector('.boot__h span');
          if (bd) bd.textContent = b.dataset.ic === 'two' ? '♥♥' : b.dataset.ic === 'house' ? '⌂' : b.dataset.ic === 'letter' ? 'ب' : '♥';
          V.toast('اتظبط'); s.el.remove();
        };
      });
    });
  });

  V.reg(242, 'سبْلاش أسرع', 'شكل أنضف', function () {
    V.wrap('سبْلاش أسرع', 'أول لحظة في الأبلكيشن', function (s) {
      var nav = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
      var paints = performance.getEntriesByType ? performance.getEntriesByType('paint') : [];
      var fcp = paints.filter(function (p) { return p.name === 'first-contentful-paint'; })[0];
      s.body.innerHTML = V.card('القياس على جهازك', '<div class="v3k"><span>أول رسم</span><b>' + (fcp ? Math.round(fcp.startTime) + ' مللي' : '—') + '</b></div>' +
        '<div class="v3k"><span>التحميل خلص</span><b>' + (nav ? Math.round(nav.domContentLoadedEventEnd) + ' مللي' : '—') + '</b></div>') +
        V.card('إيه اللي اتغير', V.note('شاشة البداية بقت مرسومة جوه الصفحة نفسها بخط الجهاز، مش مستنية أي ملف من النت. يعني بتظهر قبل ما أي حاجة تتحمّل، وبعدها بتدخل الشات.')) +
        V.note('الأرقام دي من الفتحة اللي انت فيها دلوقتي.');
    });
  });

  V.reg(243, 'انتقال ناعم بين التابات', 'شكل أنضف', function () {
    V.wrap('انتقال ناعم بين التابات', 'من غير ما الشاشة تنطّ', function (s) {
      var on = V.ls('tabfx', 1) !== 0;
      s.body.innerHTML = V.card('الحالة', '<div class="v3k"><span>حركة التابات</span><b class="' + (on ? 'v3ok' : '') + '">' + (on ? 'شغالة' : 'مقفولة') + '</b></div>') +
        '<div class="card"><p class="card__t">عايزها؟</p><div class="f2sw"><button data-t2="1" class="' + (on ? 'on' : '') + '">شغالة</button><button data-t2="0" class="' + (on ? '' : 'on') + '">مقفولة</button></div>' +
        V.note('الشاشة بتدخل بلمسة خفيفة (٠.٢٢ ثانية) بدل ما تظهر فجأة.') + '</div>';
      V.qq('[data-t2]', s.body).forEach(function (b) { b.onclick = function () { V.lss('tabfx', b.dataset.t2 === '1' ? 1 : 0); V.toast('اتظبط'); s.el.remove(); }; });
    });
  });

  V.reg(244, 'فقاعات أنضف', 'شكل أنضف', function () {
    V.wrap('فقاعات أنضف', 'شكل الرسالة نفسها', function (s) {
      s.body.innerHTML = V.card('اللي اتظبط', '<div class="v3k"><span>حواف الفقاعة</span><b>أنعم</b></div>' +
        '<div class="v3k"><span>المسافة جوه</span><b>أوسع شوية</b></div>' +
        '<div class="v3k"><span>الصور جوه الفقاعة</span><b>حواف مستديرة</b></div>') +
        V.card('شوف', '<div style="display:flex;flex-direction:column;gap:8px"><div class="row" style="align-self:flex-start"><div class="bub" style="background:#fff;border:1px solid var(--line)">الرسالة بقت أوضح</div></div>' +
          '<div class="row" style="align-self:flex-end"><div class="bub" style="background:linear-gradient(135deg,var(--rose),var(--rose2));color:#fff">وبتتنفس أحسن</div></div></div>') +
        V.note('التغيير ده في الستايل بس — مفيش أي حاجة في الرسايل نفسها اتغيرت.');
    });
  });

  V.reg(245, 'مسافات مظبوطة', 'شكل أنضف', function () {
    V.wrap('مسافات مظبوطة', 'كل حاجة في مكانها', function (s) {
      s.body.innerHTML = V.card('اللي اتظبط', '<div class="v3k"><span>ما بين الرسايل</span><b>٦ بكسل</b></div>' +
        '<div class="v3k"><span>فواصل الأيام</span><b>مسافة أوضح</b></div>' +
        '<div class="v3k"><span>رأس الشاشة</span><b>متنفّس</b></div>') +
        V.note('المسافات بقت بمقياس واحد، فمفيش حاجة لازقة في حاجة.');
    });
  });

  V.reg(246, 'أرقام أوضح', 'شكل أنضف', function () {
    V.wrap('أرقام أوضح', 'الأرقام مش بتترعش', function (s) {
      s.body.innerHTML = V.card('اللي اتظبط', '<div class="v3k"><span>أرقام بعرض ثابت</span><b class="v3ok">أيوة</b></div>' +
        '<div class="v3k"><span>الوقت في الفقاعة</span><b>معزول عن العربي</b></div>') +
        V.card('شوف', '<p class="q__s" style="font-size:20px;font-variant-numeric:tabular-nums;line-height:1.6">١١:١١ · ١٢:٢٢ · ٣:٣٣<br>١٠٠ · ١٠٠٠ · ١٠٠٠٠</p>') +
        V.note('الأرقام بقت بنفس العرض، فوقت الرسالة والعدادات مش بتتحرك وانت بتنزل.');
    });
  });

  V.reg(247, 'دارك مود أعمق', 'شكل أنضف', function () {
    V.wrap('دارك مود أعمق', 'شاشة مريحة بالليل', function (s) {
      var cur = V.ls('dark', 0);
      function paint() {
        s.body.innerHTML = '<div class="card"><p class="card__t">اختار</p><div class="f2sw">' +
          [['مقفول', 0], ['شغال', 1], ['مع الجهاز', 'auto']].map(function (x) {
            return '<button data-d2="' + x[1] + '" class="' + (String(cur) === String(x[1]) ? 'on' : '') + '">' + x[0] + '</button>';
          }).join('') + '</div>' +
          V.note('«مع الجهاز» معناه إنه يتبع إعداد الليل في الموبايل لوحده.') + '</div>' +
          V.card('اللي بيتغير', '<div class="v3k"><span>الخلفية</span><b>رمادي غامق دافي</b></div>' +
            '<div class="v3k"><span>الكلام</span><b>فاتح مريح</b></div>' +
            '<div class="v3k"><span>اللون الأساسي</span><b>وردي أفتح</b></div>');
        V.qq('[data-d2]', s.body).forEach(function (b) {
          b.onclick = function () { cur = b.dataset.d2; V.lss('dark', b.dataset.d2); applyLook(); paint(); V.toast('اتظبط'); };
        });
      }
      paint();
    });
  });

  V.reg(248, 'ألوان متوازنة', 'شكل أنضف', function () {
    V.wrap('ألوان متوازنة', 'درجة الوردي والكريمي', function (s) {
      var on = V.ls('warm', 0) === 1;
      s.body.innerHTML = V.card('الحالة', '<div class="v3k"><span>الدرجة الدافية</span><b class="' + (on ? 'v3ok' : '') + '">' + (on ? 'شغالة' : 'مقفولة') + '</b></div>') +
        '<div class="card"><p class="card__t">الدرجة</p><div class="f2sw"><button data-w2="1" class="' + (on ? 'on' : '') + '">دافية</button><button data-w2="0" class="' + (on ? '' : 'on') + '">الأصلية</button></div>' +
        V.note('الدرجة الدافية بتقلل تشبّع الوردي شوية وبتفتح الكريمي، عشان القراية تبقى أسهل في النور العالي.') + '</div>';
      V.qq('[data-w2]', s.body).forEach(function (b) { b.onclick = function () { V.lss('warm', b.dataset.w2 === '1' ? 1 : 0); applyLook(); V.toast('اتظبط'); s.el.remove(); }; });
    });
  });

  V.reg(249, 'زرار إرسال أوضح', 'شكل أنضف', function () {
    V.wrap('زرار إرسال أوضح', 'بتعرف لو الكلام هيتبعت', function (s) {
      var dis = document.getElementById('btn-send') && document.getElementById('btn-send').disabled;
      s.body.innerHTML = V.card('الحالة', '<div class="v3k"><span>الزرار دلوقتي</span><b>' + (dis ? 'مقفول — مفيش كلام' : 'شغال') + '</b></div>' +
        '<div class="v3k"><span>مساحة اللمس</span><b>٤٨ × ٤٨</b></div>') +
        V.card('اللي اتظبط', V.note('الزرار بقى أكبر وأسهل في اللمس، وبينور لما يكون فيه كلام جاهز للإرسال، وبيبهت لما مكان الكتابة فاضي.')) +
        V.note('مساحة اللمس ٤٨ بكسل هي المقاس اللي بيوصي بيه أبل وجوجل.');
    });
  });

  V.reg(250, 'مؤشر التسجيل', 'شكل أنضف', function () {
    V.wrap('مؤشر التسجيل', 'بتشوف إنك بتسجل وقد إيه', function (s) {
      s.body.innerHTML = V.card('إيه ده', V.note('لما تمسك زرار المايك وتسجل، بيظهر شريط أحمر فوق فيه دايرة بتنبض وعداد: «بنسجل ٠:٠٣». بيختفي أول ما تسيب.')) +
        V.btn('شوف الشكل', 'v3r4') + V.note('المؤشر بيشتغل مع أي تسجيل صوت في الأبلكيشن، مش مربوط بشاشة واحدة.');
      document.getElementById('v3r4').onclick = function () { recShow(); setTimeout(recHide, 2600); };
    });
  });

  V.reg(251, 'فويس أحلى', 'شكل أنضف', function () {
    V.wrap('فويس أحلى', 'شكل الرسالة الصوتية وسرعتها', function (s) {
      var voices = V.msgs().filter(function (m) { return m.kind === 'voice' && m.media_path; }).slice(-8).reverse();
      var vlist = voices.length ? voices.map(function (m, i) {
        return '<div class="v3k"><span>' + V.esc(V.who(m)) + ' · ' + V.esc(V.dur(m.media_ms || 0)) + '</span><button class="add" data-vp="' + i + '" style="margin:0;padding:5px 12px">شغّل</button></div>';
      }).join('') : V.note('مفيش فويس في الشات لسه.');
      s.body.innerHTML = V.card('السرعة', '<div class="f2sw">' + [1, 1.25, 1.5, 2].map(function (x) {
        return '<button data-sp="' + x + '" class="' + ((V.ls('vspeed', 1)) == x ? 'on' : '') + '">' + x + '×</button>';
      }).join('') + '</div>' + V.note('السرعة دي بتتطبق على الفويس اللي بتشغله من هنا.') + '</div>') +
        V.card('آخر فويسات', vlist);
      V.qq('[data-sp]', s.body).forEach(function (b) { b.onclick = function () { V.lss('vspeed', parseFloat(b.dataset.sp)); V.toast('السرعة ' + b.dataset.sp + '×'); s.el.remove(); }; });
      V.qq('[data-vp]', s.body).forEach(function (b) {
        b.onclick = function () {
          var m = voices[parseInt(b.dataset.vp, 10)];
          V.mediaUrl(m.media_path).then(function (u) {
            if (!u) return V.toast('الصوت مش موجود');
            var a = new Audio(u);
            a.playbackRate = parseFloat(V.ls('vspeed', 1)) || 1;
            a.play().catch(function () { V.toast('مش قادرة أشغل'); });
            V.toast('بنشغل بسرعة ' + a.playbackRate + '×');
          });
        };
      });
    });
  });

  V.reg(252, 'صور متتالية', 'شكل أنضف', function () {
    V.wrap('صور متتالية', 'لما تبعتوا صور ورا بعض', function (s) {
      s.body.innerHTML = V.card('اللي اتظبط', '<div class="v3k"><span>المسافة بين الصور المتتالية</span><b>٢ بكسل</b></div>' +
        '<div class="v3k"><span>أقصى طول للصورة</span><b>٤٦٪ من الشاشة</b></div>' +
        '<div class="v3k"><span>الحواف</span><b>مستديرة</b></div>') +
        V.note('الصور اللي ورا بعض بتبان زي ألبوم واحد مش رسايل مقطوعة. الصورة الكاملة بتفضل زي ما هي لما تفتحها.');
    });
  });

  V.reg(253, 'ذكريات أحلى', 'شكل أنضف', function () {
    V.wrap('ذكريات أحلى', 'شاشة الذكريات', function (s) {
      s.body.innerHTML = V.card('اللي اتظبط', '<div class="v3k"><span>الكروت</span><b>حواف أنعم</b></div>' +
        '<div class="v3k"><span>الصور</span><b>مربعة ومنظمة</b></div>' +
        '<div class="v3k"><span>العناوين</span><b>خط أوضح</b></div>') +
        V.btn('افتح الذكريات', 'v3m1');
      document.getElementById('v3m1').onclick = function () {
        s.el.remove();
        var t = document.getElementById('tab-mem'); if (t) t.click();
      };
    });
  });

  V.reg(254, 'ألعاب أنضف', 'شكل أنضف', function () {
    V.wrap('ألعاب أنضف', 'كروت الألعاب جوه الشات', function (s) {
      s.body.innerHTML = V.card('اللي اتظبط', '<div class="v3k"><span>حواف كروت الألعاب</span><b>أنعم</b></div>' +
        '<div class="v3k"><span>الخلفية</span><b>كريمي دافي</b></div>' +
        '<div class="v3k"><span>الزراير</span><b>أوضح</b></div>') +
        V.card('شوف', '<div class="bgift" style="padding:14px"><div class="bgift__t">🎵 هدية</div><div class="bgift__n">كارت اللعبة بقى أنضف</div></div>') +
        V.note('الكروت دي بتظهر جوه الشات في الألعاب والهدايا.');
    });
  });

  V.reg(255, 'لوحة صاحب الكود أنضف', 'شكل أنضف', function () {
    V.wrap('لوحة صاحب الكود أنضف', 'شاشة الأكواد', function (s) {
      s.body.innerHTML = V.card('اللي اتظبط', '<div class="v3k"><span>كروت الأكواد</span><b>حواف أنعم</b></div>' +
        '<div class="v3k"><span>المسافات</span><b>أوضح</b></div>' +
        '<div class="v3k"><span>الزراير</span><b>أكبر للمس</b></div>') +
        V.note('لوحة الأكواد بتفتح من لينك اللوحة بتاعك (#adm=…). الشكل اتظبط، والوظايف زي ما هي.');
    });
  });

  V.reg(256, 'صفحة الشرح أنضف', 'شكل أنضف', function () {
    V.wrap('صفحة الشرح أنضف', 'الصفحة اللي بتبعتها للعميل', function (s) {
      s.body.innerHTML = V.card('الصفحة', '<div class="v3k"><span>اللينك</span><b style="font-size:11px">beina/sell-page.html</b></div>' +
        V.btn('افتحها', 'v3sp1')) +
        V.note('صفحة الشرح اتظبطت: كلام أقصر، أقسام أوضح، وزرار واتساب في الآخر. اللينك هو اللي تبعته للعميل.');
      document.getElementById('v3sp1').onclick = function () { window.open('https://mostafahesham135.github.io/beina/sell-page.html', '_blank'); };
    });
  });

  V.reg(257, 'أيقونات موحدة', 'شكل أنضف', function () {
    V.wrap('أيقونات موحدة', 'كل الأيقونات بنفس السماكة', function (s) {
      s.body.innerHTML = V.card('اللي اتظبط', '<div class="v3k"><span>سماكة الخط</span><b>١.٧</b></div>' +
        '<div class="v3k"><span>نهايات الخط</span><b>مستديرة</b></div>' +
        '<div class="v3k"><span>المقاس</span><b>متناسق</b></div>') +
        V.card('شوف', '<div style="display:flex;gap:16px;justify-content:center;color:var(--rose2)">' +
          '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>' +
          '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2.4"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/></svg>' +
          '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M18 8a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6"/></svg>' +
          '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="12" cy="12" r="3.2"/></svg>' +
          '</div>') +
        V.note('الأيقونات بقت كلها بنفس الوزن، فالشاشة بتبان أهدى.');
    });
  });

  V.reg(258, 'حالات فاضية ودودة', 'شكل أنضف', function () {
    V.wrap('حالات فاضية ودودة', 'لما الشاشة تكون فاضية', function (s) {
      s.body.innerHTML = V.card('إيه ده', V.note('الشاشة الفاضية مش بتسيبك واقف: بتقولك إيه اللي ناقص، وفيه زرار يوديك على أول خطوة على طول.')) +
        V.card('شوف', '<div class="empty"><b>لسه مفيش كلام</b><span style="font-size:12.5px">ابعت أول كلمة… هي هتيجي هنا على طول.</span><button class="v3first">ابعت أول كلمة</button></div>') +
        V.note('الزرار بيفتح مكان الكتابة. لو الشات فيه رسايل، الشكل ده مش بيظهر.');
    });
  });

  V.reg(259, 'رسائل خطأ بالعربي', 'شكل أنضف', function () {
    V.wrap('رسائل خطأ بالعربي', 'بدل رسايل إنجليزي غريبة', function (s) {
      s.body.innerHTML = V.card('إيه اللي بيحصل', V.note('أي مشكلة في الأبلكيشن بقت بتظهر برسالة قصيرة بالعربي: «حصلت مشكلة صغيرة — جرّب تاني». التفاصيل بتتسجل في سجل الأخطاء (270) بدل ما تظهرلك.')) +
        V.btn('شوف السجل', 'v3l2') + V.note('ده بيمنع إن العميل يشوف كلام تقني مش فاهمه.');
      document.getElementById('v3l2').onclick = function () { s.el.remove(); V.open(270); };
    });
  });

  V.reg(260, 'RTL مظبوط', 'شكل أنضف', function () {
    V.wrap('RTL مظبوط', 'العربي من اليمين في كل حتة', function (s) {
      s.body.innerHTML = V.card('اللي اتظبط', '<div class="v3k"><span>الكلام في الفقاعات</span><b>يبدأ من اليمين</b></div>' +
        '<div class="v3k"><span>الأرقام والوقت</span><b>معزولة عن العربي</b></div>' +
        '<div class="v3k"><span>مكان الكتابة</span><b>من اليمين</b></div>') +
        V.card('شوف', '<p class="q__s" style="direction:rtl;text-align:start">الكلام ده بيبدأ من اليمين · الساعة <bdi>١١:٣٠</bdi> · والأرقام <bdi>١٢٣٤</bdi> مش بتلخبط السطر</p>') +
        V.note('لما تحط رقم في نص كلام عربي، الرقم مش بيقلب ترتيب الكلام.');
    });
  });
})();
