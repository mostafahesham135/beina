/* بينا — 221-240: أول مرة يفتح الأبلكيشن. */
(function () {
  'use strict';
  var V = window.V3; if (!V) return;
  var PHONE = '201212332353';
  var APP = 'https://mostafahesham135.github.io/beina/';

  V.css('.v3w{position:fixed;inset:0;z-index:80;background:linear-gradient(160deg,#fdf7f1,#f6e7e6 60%,#f3dfe2);display:flex;flex-direction:column;justify-content:center;align-items:center;padding:28px;text-align:center;overflow:auto}' +
    '.v3w{color:#2e2622}' +
    '.v3w__h{font-family:var(--disp);font-size:44px;color:#8d3d4e;margin:0 0 6px}' +
    '.v3w__s{font-size:14px;color:#7d6b63;line-height:2;max-width:340px;margin:0 auto 18px}' +
    '.v3w__b{background:linear-gradient(135deg,var(--rose),var(--rose2));color:#fff;border-radius:18px;padding:16px 34px;font-size:16px;font-weight:600;box-shadow:0 10px 26px rgba(141,61,78,.28)}' +
    '.v3w__l{background:none;color:#8d3d4e;font-size:13px;margin-top:14px;padding:8px}' +
    '.v3dots{display:flex;gap:6px;justify-content:center;margin:16px 0}' +
    '.v3dots i{width:7px;height:7px;border-radius:50%;background:#e2cfd4}.v3dots i.on{background:var(--rose2);width:18px;border-radius:4px}' +
    '.v3w__card{background:#fffdfa;border:1px solid var(--line);border-radius:20px;padding:20px 18px;max-width:360px;width:100%;box-shadow:var(--shadow)}' +
    '.v3w__t{font-family:var(--disp);font-size:22px;color:#8d3d4e;margin:0 0 8px}' +
    '.v3wait{display:flex;align-items:center;gap:10px;background:#fff7f2;border-bottom:1px solid var(--line);padding:10px 14px;font-size:12.5px;color:var(--rose2)}' +
    '.v3wait b{font-weight:600}.v3wait button{background:#f7e9ee;border-radius:10px;padding:6px 10px;font-size:11.5px;font-weight:600;color:var(--rose2)}' +
    '.v3sp{width:16px;height:16px;border-radius:50%;border:2px solid #e7cfd6;border-top-color:var(--rose2);animation:v3spin .9s linear infinite;flex:none}' +
    '@keyframes v3spin{to{transform:rotate(360deg)}}' +
    '.v3faq{border-bottom:1px solid var(--line)}.v3faq:last-child{border:0}' +
    '.v3faq__q{width:100%;text-align:right;background:none;padding:13px 2px;font-size:13.5px;color:var(--ink);font-weight:600}' +
    '.v3faq__a{font-size:12.5px;color:var(--ink2);line-height:1.9;padding:0 2px 13px;display:none}.v3faq.on .v3faq__a{display:block}' +
    '.v3demo{position:fixed;inset:0;z-index:78;background:var(--cream);display:flex;flex-direction:column}' +
    '.v3demo__h{padding:calc(12px + var(--safe-t)) 16px 10px;border-bottom:1px solid var(--line);font-family:var(--disp);font-size:19px;color:var(--rose2);display:flex;justify-content:space-between;align-items:center}' +
    '.v3demo__b{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:8px}' +
    '.v3demo__m{max-width:78%;padding:10px 13px;border-radius:16px;font-size:13.5px;line-height:1.7}' +
    '.v3demo__m.me{align-self:flex-start;background:linear-gradient(135deg,var(--rose),var(--rose2));color:#fff}' +
    '.v3demo__m.her{align-self:flex-end;background:#fff;border:1px solid var(--line);color:var(--ink)}' +
    '.v3demo__f{padding:12px 16px calc(14px + var(--safe-b));border-top:1px solid var(--line);font-size:12px;color:var(--ink2);text-align:center}');

  function flag(k, v) { try { localStorage.setItem('v3_' + k, v); } catch (e) {} }
  function has(k) { try { return localStorage.getItem('v3_' + k); } catch (e) { return null; } }

  /* ---------- 240: احتفال ---------- */
  function confetti() {
    var c = document.createElement('canvas');
    c.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:90';
    c.width = innerWidth; c.height = innerHeight;
    document.body.appendChild(c);
    var g = c.getContext('2d'), P = [];
    for (var i = 0; i < 70; i++) P.push({ x: innerWidth / 2 + (Math.random() - .5) * 120, y: innerHeight * .55, vx: (Math.random() - .5) * 7, vy: -Math.random() * 9 - 2, r: 3 + Math.random() * 4, c: ['#b3566a', '#d98b9c', '#c9a35a', '#8d3d4e'][i % 4], a: 1 });
    var t0 = Date.now();
    (function loop() {
      var dt = 1;
      g.clearRect(0, 0, c.width, c.height);
      P.forEach(function (p) { p.vy += .22 * dt; p.x += p.vx; p.y += p.vy; p.a -= .008; g.globalAlpha = Math.max(0, p.a); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); });
      if (Date.now() - t0 < 1700) requestAnimationFrame(loop); else c.remove();
    })();
  }

  /* ---------- 224: صورة الكود ---------- */
  function codeSvg() {
    return '<svg viewBox="0 0 320 150" width="100%" style="max-width:320px" role="img" aria-label="الكود بينتقل من صاحب الأبلكيشن للشريك">' +
      '<rect x="8" y="24" width="120" height="76" rx="12" fill="#fffdfa" stroke="#eadfd6"/>' +
      '<rect x="18" y="34" width="100" height="14" rx="7" fill="#f7e9ee"/>' +
      '<text x="68" y="45" font-size="10" text-anchor="middle" fill="#8d3d4e" font-family="monospace">THCU-QXZE-YMTL</text>' +
      '<rect x="18" y="58" width="66" height="9" rx="4.5" fill="#f3e4e0"/>' +
      '<rect x="18" y="74" width="86" height="9" rx="4.5" fill="#f3e4e0"/>' +
      '<path d="M136 62h38" stroke="#c9a35a" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="5 5"/>' +
      '<path d="M170 56l8 6-8 6" fill="none" stroke="#c9a35a" stroke-width="2.5" stroke-linecap="round"/>' +
      '<rect x="186" y="14" width="62" height="112" rx="12" fill="#fffdfa" stroke="#eadfd6"/>' +
      '<rect x="196" y="26" width="42" height="7" rx="3.5" fill="#f7e9ee"/>' +
      '<rect x="196" y="40" width="42" height="24" rx="6" fill="#f3e4e0"/>' +
      '<rect x="196" y="70" width="30" height="7" rx="3.5" fill="#f7e9ee"/>' +
      '<circle cx="217" cy="108" r="6" fill="#d98b9c"/>' +
      '<text x="217" y="140" font-size="10" text-anchor="middle" fill="#7d6b63">الشريك بيكتبه ويدخل</text>' +
      '<text x="68" y="140" font-size="10" text-anchor="middle" fill="#7d6b63">صاحب الأبلكيشن</text></svg>';
  }

  /* ---------- الترحيب + الجولة ---------- */
  var STEPS = [
    { t: 'بينا إيه؟', s: 'مكان خاص ليكوا انتو الاتنين بس. مفيش حد تالت يقدر يشوف اللي بينكوا — ولا صاحب الأبلكيشن نفسه.', x: '' },
    { t: 'الكود هو المفتاح', s: 'كل أبلكيشن ليه كود. اللي معاه الكود بيدخل، واللي مش معاه ما بيشوفش حاجة. الكود بيجي من صاحب الأبلكيشن.', x: 'code' },
    { t: 'اعزم شريكك', s: 'بعد ما تدخل، ابعتله الكود ولينك الأبلكيشن في رسالة واحدة. هو بيكتب الكود ويختار اسمه — وخلاص.', x: '' },
    { t: 'استناه ييجي', s: 'لحد ما يدخل، هتلاقي شريط بيقولك مستني مين. لو اتأخر، فيه زرار يبعتله تنبيه تاني.', x: '' },
    { t: 'ابدأوا', s: 'أول رسالة هي البداية. بعدها كل حاجة بتتبني لوحدها: الذكريات، الألعاب، الحكاية.', x: '' }
  ];
  function welcome(force) {
    if (document.getElementById('v3w')) return;
    var w = document.createElement('div'); w.className = 'v3w'; w.id = 'v3w';
    w.innerHTML = '<svg viewBox="0 0 24 24" width="54" height="54" fill="#b3566a"><path d="M12 21s-7.5-4.7-9.4-9A5.3 5.3 0 0 1 12 6.3 5.3 5.3 0 0 1 21.4 12c-1.9 4.3-9.4 9-9.4 9z"/></svg>' +
      '<h1 class="v3w__h">بينا</h1>' +
      '<p class="v3w__s">مكان صغير ليكوا انتو الاتنين.<br>مش تطبيق عام — ده بيتكوا.</p>' +
      '<button class="v3w__b" id="v3w-go">يلا نبدأ</button>' +
      '<button class="v3w__l" id="v3w-skip">عندي كود — دخّلني</button>';
    document.body.appendChild(w);
    document.getElementById('v3w-go').onclick = function () { w.remove(); tour(0); };
    document.getElementById('v3w-skip').onclick = function () { w.remove(); flag('wel', '1'); };
    if (!force) flag('wel', '1');
  }
  function tour(i) {
    var old = document.getElementById('v3w'); if (old) old.remove();
    if (i >= STEPS.length) { flag('wel', '1'); V.toast('أهلاً بيكوا 💗'); return; }
    var st = STEPS[i];
    var w = document.createElement('div'); w.className = 'v3w'; w.id = 'v3w';
    w.innerHTML = '<div class="v3w__card"><p class="v3w__t">' + V.esc(st.t) + '</p>' +
      '<p class="v3w__s" style="margin:0 0 8px">' + V.esc(st.s) + '</p>' +
      (st.x === 'code' ? codeSvg() : '') + '</div>' +
      '<div class="v3dots">' + STEPS.map(function (_, k) { return '<i class="' + (k === i ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
      '<button class="v3w__b" id="v3w-n">' + (i === STEPS.length - 1 ? 'يلا' : 'التالي') + '</button>' +
      '<button class="v3w__l" id="v3w-x">تخطي</button>';
    document.body.appendChild(w);
    document.getElementById('v3w-n').onclick = function () { tour(i + 1); };
    document.getElementById('v3w-x').onclick = function () { w.remove(); flag('wel', '1'); };
  }

  /* ---------- الكود بتاع الغرفة ---------- */
  function roomCode() {
    var sb = V.sb(); if (!sb || !V.room()) return Promise.resolve('');
    return sb.from('rooms').select('code').eq('id', V.room()).then(function (r) {
      var row = (r.data || [])[0];
      return (row && row.code) || '';
    }).catch(function () { return ''; });
  }
  function inviteText(code) {
    var p = V.partner();
    var nm = (p && p.name) ? p.name : '';
    return 'أهلاً' + (nm ? ' ' + nm : '') + ' 💗\n' +
      'عملتلك مكان على «بينا» — أبلكيشن صغير ليكوا انتو الاتنين بس.\n' +
      'افتح اللينك: ' + APP + '\n' +
      'والكود: ' + (code || 'من صاحب الأبلكيشن') + '\n' +
      'اكتب الكود واختار اسمك وخلاص.';
  }
  function shareInvite(code, gentle) {
    var txt = inviteText(code) + (gentle ? '\n\n(مستنيك على بينا 🤍)' : '');
    if (navigator.share) {
      navigator.share({ title: 'بينا', text: txt, url: APP }).catch(function () {});
      return;
    }
    var w = document.createElement('div'); w.className = 'v3w'; w.id = 'v3sh';
    w.innerHTML = '<div class="v3w__card"><p class="v3w__t">ابعتله الرسالة دي</p>' +
      '<p class="v3w__s" style="text-align:right;white-space:pre-wrap;background:#f9f1f2;border-radius:14px;padding:12px;font-size:12.5px">' + V.esc(txt) + '</p>' +
      '<button class="v3w__b" id="v3sh-wa">واتساب</button>' +
      '<button class="v3w__l" id="v3sh-cp">انسخ الكلام</button>' +
      '<button class="v3w__l" id="v3sh-x">قفل</button></div>';
    document.body.appendChild(w);
    document.getElementById('v3sh-wa').onclick = function () { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); };
    document.getElementById('v3sh-cp').onclick = function () {
      try { navigator.clipboard.writeText(txt).then(function () { V.toast('اتنسخ'); }); } catch (e) { V.toast('انسخه من فوق'); }
    };
    document.getElementById('v3sh-x').onclick = function () { w.remove(); };
  }

  /* ---------- 227 + 228: شاشة الانتظار ---------- */
  var waitBar = null, waitSince = 0;
  function paintWait() {
    var app = document.getElementById('app');
    if (!app || app.hidden || !V.room()) { if (waitBar) { waitBar.remove(); waitBar = null; } return; }
    var sb = V.sb(); if (!sb) return;
    sb.from('members').select('uid,name').then(function (r) {
      var rows = r.data || [];
      if (rows.length >= 2) {
        if (waitBar) { waitBar.remove(); waitBar = null; }
        if (waitSince && Date.now() - waitSince > 2000) V.toast('دخل معاك 💗');
        waitSince = 0;
        return;
      }
      if (!waitSince) waitSince = Date.now();
      var mins = Math.floor((Date.now() - waitSince) / 60000);
      if (!waitBar) {
        waitBar = document.createElement('div'); waitBar.className = 'v3wait'; waitBar.id = 'v3wait';
        var msgs = document.getElementById('msgs');
        if (msgs && msgs.parentNode) msgs.parentNode.insertBefore(waitBar, msgs);
      }
      var p = V.partner();
      waitBar.innerHTML = '<span class="v3sp"></span><span style="flex:1">مستنيين <b>' + V.esc((p && p.name) || 'شريكك') + '</b> يدخل' +
        (mins >= 1 ? ' — بقاله ' + V.nf.format(mins) + ' دقيقة' : '') + '</span>' +
        (mins >= 3 ? '<button id="v3nudge">نبّهه تاني</button>' : '') +
        '<button id="v3invite">ابعتله الكود</button>';
      var n = document.getElementById('v3nudge');
      if (n) n.onclick = function () { roomCode().then(function (c) { shareInvite(c, true); }); };
      var iv = document.getElementById('v3invite');
      if (iv) iv.onclick = function () { roomCode().then(function (c) { shareInvite(c); }); };
    }).catch(function () {});
  }

  /* ---------- 231: غرفة تجريبية ---------- */
  function demo() {
    var d = document.createElement('div'); d.className = 'v3demo'; d.id = 'v3demo';
    var lines = [
      ['her', 'انت فين؟ 😴'],
      ['me', 'جاي أهو — بفتح بينا'],
      ['her', 'بينا إيه ده؟'],
      ['me', 'مكان لينا لوحدنا. مفيش حد تالت بيشوفه.'],
      ['her', 'حلو 🥺'],
      ['me', 'وبيفكرني بكل حاجة بينا']
    ];
    d.innerHTML = '<div class="v3demo__h"><span>غرفة تجريبية</span><button class="sheet__x" id="v3demo-x">×</button></div>' +
      '<div class="v3demo__b">' + lines.map(function (l) { return '<div class="v3demo__m ' + l[0] + '">' + V.esc(l[1]) + '</div>'; }).join('') + '</div>' +
      '<div class="v3demo__f">دي غرفة تجريبية — الكلام ده على جهازك بس ومش بيتبعت لحد.</div>';
    document.body.appendChild(d);
    document.getElementById('v3demo-x').onclick = function () { d.remove(); };
  }

  /* ---------- 230: صورة الغرفة ---------- */
  function roomPic() {
    var p = V.kv('room_pic', '');
    if (!p) return;
    var top = document.querySelector('#scr-chat .top__title');
    if (!top || document.getElementById('v3pic')) return;
    V.mediaUrl(p).then(function (u) {
      if (!u || document.getElementById('v3pic')) return;
      var i = document.createElement('img');
      i.id = 'v3pic'; i.src = u; i.alt = '';
      i.style.cssText = 'width:26px;height:26px;border-radius:50%;object-fit:cover;vertical-align:-6px;margin-inline-end:8px';
      top.parentNode.insertBefore(i, top);
    });
  }

  /* ---------- تشغيل ---------- */
  V.when(function () {
    setTimeout(function () {
      var gate = document.getElementById('gate');
      var app = document.getElementById('app');
      var noRoom = !V.room();
      if (noRoom && !has('wel') && gate && !gate.hidden) welcome();
      if (V.room()) { paintWait(); setInterval(paintWait, 20000); roomPic(); }
      if (!has('myname') && V.room()) {
        setTimeout(function () {
          V.ask('اسمك إيه؟ (هيظهر لشريكك)', (V.me() && V.me().name) || '').then(function (v) {
            if (v && v.trim()) { flag('myname', v.trim()); V.toast('أهلاً ' + v.trim()); }
            else flag('myname', (V.me() && V.me().name) || 'أنا');
          });
        }, 2500);
      }
    }, 1200);
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('#btn-send') : null;
      if (!t) return;
      if (V.msgs().filter(function (m) { return m.kind === 'text'; }).length === 0) setTimeout(confetti, 700);
    }, true);
  });

  /* ================= الشاشات ================= */
  V.reg(221, 'شاشة ترحيب', 'أول مرة', function () {
    V.wrap('شاشة ترحيب', 'أول حاجة بيشوفها العميل', function (s) {
      s.body.innerHTML = V.card('إيه اللي بيحصل', V.note('أول مرة يفتح حد الأبلكيشن، بيشوف شاشة فيها اسم بينا وسطرين بيقولوا هو إيه، وزرار واحد كبير «يلا نبدأ». مفيش كلام كتير ولا إعدادات.')) +
        V.card('جرّبها', V.btn('شوفها دلوقتي', 'v3w1')) +
        V.note('بتظهر مرة واحدة بس. لو عايز تشوفها تاني من هنا.');
      document.getElementById('v3w1').onclick = function () { s.el.remove(); welcome(true); };
    });
  });

  V.reg(222, 'جولة ٥ خطوات', 'أول مرة', function () {
    V.wrap('جولة ٥ خطوات', 'بتشرح الأبلكيشن في نص دقيقة', function (s) {
      s.body.innerHTML = V.card('الخطوات', STEPS.map(function (x, i) {
        return '<div class="v3k"><span>' + V.nf.format(i + 1) + '. ' + V.esc(x.t) + '</span></div>';
      }).join('')) + V.card('جرّبها', V.btn('ابدأ الجولة', 'v3t2')) +
        V.note('في أي خطوة فيه «تخطي». الجولة بتظهر أول مرة بس.');
      document.getElementById('v3t2').onclick = function () { s.el.remove(); tour(0); };
    });
  });

  V.reg(223, 'زرار بداية واضح', 'أول مرة', function () {
    V.wrap('زرار بداية واضح', 'زرار واحد كبير بدل زراير كتير', function (s) {
      s.body.innerHTML = V.card('الشكل', '<div style="text-align:center;padding:6px 0"><button class="v3w__b" id="v3b1">يلا نبدأ</button></div>' +
        V.note('زرار واحد كبير في نص الشاشة، لونه واضح، ومكتوب عليه فعل. تحته سطر صغير لللي معاه كود بالفعل.')) +
        V.card('ليه', V.note('العميل الجديد بيتلخبط لو لقى اختيارين متساويين. زرار واحد بيقوله «دوس هنا».')) +
        V.note('الزرار ده بيشتغل في شاشة الترحيب الحقيقية (221).');
    });
  });

  V.reg(224, 'الكود مشروح بصورة', 'أول مرة', function () {
    V.wrap('الكود مشروح بصورة', 'بدل ما تشرح بالكلام', function (s) {
      s.body.innerHTML = V.card('الصورة', '<div style="text-align:center">' + codeSvg() + '</div>' +
        V.note('صاحب الأبلكيشن بيعمل الكود، والشريك بيكتبه على موبايله. الصورة دي بتظهر في الجولة.')) +
        V.note('الصورة مرسومة جوه الأبلكيشن — مش صورة بتحمّل من النت، فبتظهر فوراً.');
    });
  });

  V.reg(225, 'اعزم شريكك', 'أول مرة', function () {
    V.wrap('اعزم شريكك', 'الكود واللينك في رسالة واحدة', function (s) {
      s.body.innerHTML = '<p class="f2hint">بجيب كود الغرفة…</p>';
      roomCode().then(function (c) {
        s.body.innerHTML = V.card('كود الغرفة', '<div class="v3k"><span>الكود</span><b>' + V.esc(c || 'مع صاحب الأبلكيشن') + '</b></div>') +
          V.card('الرسالة', '<p class="q__s" style="white-space:pre-wrap;background:#f9f1f2;border-radius:14px;padding:12px">' + V.esc(inviteText(c)) + '</p>' +
            V.btn('ابعتها', 'v3i2')) + V.note('بتفتح واتساب أو شير الموبايل بالرسالة جاهزة.');
        document.getElementById('v3i2').onclick = function () { shareInvite(c); };
      });
    });
  });

  V.reg(226, 'رسالة جاهزة للشريك', 'أول مرة', function () {
    V.wrap('رسالة جاهزة للشريك', 'مش محتاج تكتب حاجة', function (s) {
      s.body.innerHTML = V.card('النص', '<p class="q__s" style="white-space:pre-wrap;background:#f9f1f2;border-radius:14px;padding:12px">' + V.esc(inviteText('')) + '</p>' +
        V.btn('انسخ النص', 'v3c2')) + V.note('النص بيتبني من اسم شريكك في الغرفة، فمش رسالة عامة.');
      document.getElementById('v3c2').onclick = function () {
        var t = inviteText('');
        try { navigator.clipboard.writeText(t).then(function () { V.toast('اتنسخ'); }); } catch (e) { V.toast('مش قادرة أنسخ'); }
      };
    });
  });

  V.reg(227, 'شاشة انتظار الشريك', 'أول مرة', function () {
    V.wrap('شاشة انتظار الشريك', 'بتعرف إنك مستني مين', function (s) {
      var waiting = !!waitBar;
      s.body.innerHTML = V.card('دلوقتي', '<div class="v3k"><span>حالة الشريك</span><b class="' + (waiting ? '' : 'v3ok') + '">' + (waiting ? 'مستنيين' : 'دخل') + '</b></div>' +
        '<div class="v3k"><span>أعضاء الغرفة</span><b>' + V.nf.format(V.partner() ? 2 : 1) + '</b></div>') +
        V.card('إزاي بيشتغل', V.note('فوق الشات بيظهر شريط فيه دايرة بتلف واسم شريكك: «مستنيين مريم تدخل». أول ما يدخل، الشريط بيختفي وبيجيلك تنبيه.')) +
        V.note('الأبلكيشن بيسأل السيرفر كل ٢٠ ثانية عشان يعرف.');
    });
  });

  V.reg(228, 'تنبيه لو اتأخر', 'أول مرة', function () {
    V.wrap('تنبيه لو اتأخر', 'لو الشريك ما دخلش بعد ٣ دقايق', function (s) {
      s.body.innerHTML = V.card('إيه اللي بيحصل', V.note('بعد ٣ دقايق انتظار، بيظهر زرار «نبّهه تاني» جنب شريط الانتظار. بيدوس عليه فيفتح رسالة قصيرة جاهزة فيها الكود.')) +
        V.card('جرّبه', V.btn('افتح الرسالة', 'v3n2')) + V.note('مفيش إشعار بيتبعت لوحده — الرسالة بتطلع من واتساب بتاعك انت.');
      document.getElementById('v3n2').onclick = function () { roomCode().then(function (c) { shareInvite(c, true); }); };
    });
  });

  V.reg(229, 'الأسماء أول مرة', 'أول مرة', function () {
    V.wrap('الأسماء أول مرة', 'بيسألك اسمك عشان شريكك يعرفه', function (s) {
      var nm = has('myname') || '';
      s.body.innerHTML = V.card('الاسم المحفوظ', '<div class="v3k"><span>اسمك</span><b>' + V.esc(nm || 'لسه') + '</b></div>' +
        '<div class="v3k"><span>اسم الشريك</span><b>' + V.esc((V.partner() && V.partner().name) || 'لسه') + '</b></div>') +
        V.btn('غيّر اسمك', 'v3n3') + V.note('الاسم ده بيظهر لشريكك في الشات وفي التنبيهات.');
      document.getElementById('v3n3').onclick = function () {
        V.ask('اسمك إيه؟', nm).then(function (v) { if (v && v.trim()) { flag('myname', v.trim()); V.toast('اتحفظ'); s.el.remove(); } });
      };
    });
  });

  V.reg(230, 'اسم وصورة الغرفة', 'أول مرة', function () {
    V.wrap('اسم وصورة الغرفة', 'الغرفة ليها اسم وصورة', function (s) {
      var nm = (V.me() && V.me().name) || '';
      var pic = V.kv('room_pic', '');
      s.body.innerHTML = V.card('دلوقتي', '<div class="v3k"><span>اسم الغرفة</span><b>' + V.esc(document.querySelector('#scr-chat .top__title') ? document.querySelector('#scr-chat .top__title').textContent : nm) + '</b></div>' +
        '<div class="v3k"><span>صورة</span><b>' + (pic ? 'موجودة' : 'مفيش') + '</b></div>') +
        V.card('الصورة', V.note('بترفع صورة صغيرة للغرفة وبتظهر جنب الاسم فوق. الصورة بتتحفظ في الغرفة، فشريكك بيشوفها.') +
          V.btn(pic ? 'غيّر الصورة' : 'حط صورة', 'v3p1')) +
        V.note('اسم الغرفة نفسه بييجي من صاحب الأبلكيشن وقت إنشاء الكود.');
      document.getElementById('v3p1').onclick = function () {
        var f = document.createElement('input'); f.type = 'file'; f.accept = 'image/*';
        f.onchange = function () {
          var file = f.files[0]; if (!file) return;
          V.toast('بنرفع…');
          V.shrink ? null : null;
          var img = new Image(), u = URL.createObjectURL(file);
          img.onload = function () {
            var sc = Math.min(1, 320 / Math.max(img.width, img.height));
            var c = document.createElement('canvas'); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
            c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
            c.toBlob(function (b) {
              V.B.uploadBlobToMedia(b, 'jpg', 'image/jpeg').then(function (p) {
                if (!p) { V.toast('مرفعتش'); return; }
                V.kvSave('room_pic', p).then(function () { V.toast('اتحفظت'); s.el.remove(); roomPic(); });
              });
            }, 'image/jpeg', 0.85);
          };
          img.src = u;
        };
        f.click();
      };
    });
  });

  V.reg(231, 'غرفة تجريبية', 'أول مرة', function () {
    V.wrap('غرفة تجريبية', 'العميل يجرب قبل ما يدفع', function (s) {
      s.body.innerHTML = V.card('إيه ده', V.note('غرفة فيها كلام جاهز بيوريك الشكل النهائي. مفيش تسجيل ولا كود ولا سيرفر — كل حاجة على الجهاز.')) +
        V.btn('افتح الغرفة التجريبية', 'v3d1') +
        V.note('اللي بيكتبه جواها مش بيتبعت لحد، وبيتمسح أول ما تقفلها.');
      document.getElementById('v3d1').onclick = function () { s.el.remove(); demo(); };
    });
  });

  V.reg(232, 'شرح ٣٠ ثانية', 'أول مرة', function () {
    V.wrap('شرح ٣٠ ثانية', 'لو حد سألك «ده إيه؟»', function (s) {
      var txt = 'بينا أبلكيشن صغير ليكوا انتو الاتنين بس. كل أبلكيشن ليه كود، واللي معاه الكود بيدخل. جواه شات وصور وفويس وذكريات وألعاب، وحاجات بتفكركوا ببعض. مفيش حد تالت بيشوف حاجة، ولا إعلانات. بتفتحه من الشاشة الرئيسية زي أي أبلكيشن.';
      s.body.innerHTML = V.card('النص', '<p class="q__s" style="line-height:2">' + V.esc(txt) + '</p>' + V.btn('اقراها بصوت', 'v3r2') + V.btn('انسخها', 'v3r3', 'margin-inline-start:8px')) +
        V.note('بيتقرا بصوت الجهاز — مفيد لو هتشرح لحد في مكالمة.');
      document.getElementById('v3r2').onclick = function () {
        try {
          var u = new SpeechSynthesisUtterance(txt); u.lang = 'ar-EG'; u.rate = .95;
          speechSynthesis.cancel(); speechSynthesis.speak(u);
        } catch (e) { V.toast('الصوت مش متاح هنا'); }
      };
      document.getElementById('v3r3').onclick = function () { try { navigator.clipboard.writeText(txt).then(function () { V.toast('اتنسخ'); }); } catch (e) {} };
    });
  });

  V.reg(233, 'أسئلة شائعة', 'أول مرة', function () {
    var QA = [
      ['مين بيشوف رسايلي؟', 'انت وشريكك بس. الرسايل مربوطة بالغرفة، ومحدش تاني يقدر يقراها — ولا صاحب الأبلكيشن.'],
      ['الكود ضاع؟', 'اطلبه من صاحب الأبلكيشن تاني. الكود هو المفتاح، ومفيش استرجاع بكلمة سر.'],
      ['أقدر أدخل من جهازين؟', 'أيوة. نفس الكود ونفس الاسم على جهازين، والاتنين بيشوفوا نفس الكلام.'],
      ['الرسايل بتتمسح؟', 'لأ، إلا لو ظبطت رسالة تختفي لوحدها. ساعتها بتتشال من السيرفر بعد وقتها.'],
      ['فيه إعلانات؟', 'لأ. مفيش إعلانات ولا تتبع.'],
      ['محتاج نت دايم؟', 'الأبلكيشن بيفتح من الكاش، والرسايل اللي بتكتبها من غير نت بتتبعت لما يرجع.'],
      ['الإشعارات مش بتوصل؟', 'لازم تضيف الأبلكيشن للشاشة الرئيسية وتوافق على الإشعارات من جوه. الآيفون بيطلب ده من إعدادات الجهاز.'],
      ['ينفع نمسح كل حاجة؟', 'أيوة من «بيانات وحماية». المسح بيشيل الرسايل والصور نهائي.']
    ];
    V.wrap('أسئلة شائعة', 'أكتر ٨ أسئلة بتتكرر', function (s) {
      s.body.innerHTML = '<div class="card">' + QA.map(function (x, i) {
        return '<div class="v3faq" data-q="' + i + '"><button class="v3faq__q">' + V.esc(x[0]) + '</button><div class="v3faq__a">' + V.esc(x[1]) + '</div></div>';
      }).join('') + '</div>';
      V.qq('.v3faq', s.body).forEach(function (d) {
        d.querySelector('.v3faq__q').onclick = function () { d.classList.toggle('on'); };
      });
    });
  });

  V.reg(234, 'كلم الدعم', 'أول مرة', function () {
    V.wrap('كلم الدعم', 'واتساب على طول', function (s) {
      s.body.innerHTML = V.card('الدعم', '<div class="v3k"><span>واتساب</span><b>+20 121 233 2353</b></div>' +
        V.btn('افتح واتساب', 'v3s3')) +
        V.note('بيفتح واتساب برسالة جاهزة. الرقم ده رقم صاحب الأبلكيشن.');
      document.getElementById('v3s3').onclick = function () {
        window.open('https://wa.me/' + PHONE + '?text=' + encodeURIComponent('السلام عليكم، محتاج مساعدة في بينا'), '_blank');
      };
    });
  });

  V.reg(235, 'استرجاع غرفة منسية', 'أول مرة', function () {
    V.wrap('استرجاع غرفة منسية', 'لو الكود ضاع', function (s) {
      var saved = '';
      try { saved = localStorage.getItem('last_code') || ''; } catch (e) {}
      s.body.innerHTML = V.card('الكود اللي اتسجل على الجهاز', '<div class="v3k"><span>الكود</span><b>' + V.esc(saved || 'مفيش') + '</b></div>') +
        V.card('إزاي ترجّعها', V.note('١. لو الكود محفوظ على الجهاز ده، اكتبه في شاشة الدخول وهتدخل على طول.\n٢. لو الكود ضاع، كلّم صاحب الأبلكيشن وهو بيجيبلك نفس الكود — الرسايل بتفضل مكانها.\n٣. الغرفة نفسها مش بتتمسح لو الكود ضاع؛ الكود هو المفتاح بس.')) +
        V.btn('كلم الدعم', 'v3s4') + V.note('مفيش استرجاع بالإيميل أو رقم الموبايل، لأن الأبلكيشن مش فيه حسابات.');
      document.getElementById('v3s4').onclick = function () { window.open('https://wa.me/' + PHONE + '?text=' + encodeURIComponent('السلام عليكم، ضاع مني كود بينا'), '_blank'); };
    });
  });

  V.reg(236, 'دخول سهل على جهاز جديد', 'أول مرة', function () {
    V.wrap('دخول سهل على جهاز جديد', 'من غير ما تفتكر حاجة', function (s) {
      s.body.innerHTML = V.card('اللينك', '<div class="v3k"><span>لينك الأبلكيشن</span><b style="font-size:11px">' + V.esc(APP.replace('https://', '')) + '</b></div>' +
        V.btn('انسخ اللينك', 'v3l1')) +
        V.card('الخطوات', V.note('١. افتح اللينك على الجهاز الجديد.\n٢. اكتب الكود.\n٣. اختار نفس اسمك.\n٤. أضفه للشاشة الرئيسية من قائمة المتصفح.')) +
        V.note('نفس الاسم على جهازين معناه إنك انت — مش شخص تالت. شخص تالت بيتقدم له رسالة إن المكان كامل.');
      document.getElementById('v3l1').onclick = function () { try { navigator.clipboard.writeText(APP).then(function () { V.toast('اتنسخ'); }); } catch (e) {} };
    });
  });

  V.reg(237, 'ليه بنطلب الإشعارات', 'أول مرة', function () {
    V.wrap('ليه بنطلب الإشعارات', 'بنشرح قبل ما نسأل', function (s) {
      s.body.innerHTML = V.card('الشرح', V.note('الإشعارات برّه الأبلكيشن لسه مش متفعّلة عندنا. اللي شغال دلوقتي إن الرسالة بتظهر أول ما تفتح الأبلكيشن، والزرار تحت بيسجّل الجهاز عشان يبقى جاهز لما تتفعّل.')) +
        V.card('بنسأل إزاي', V.note('مش بنطلب الإذن أول ما تفتح. بنشرح الأول، وبعدها بتدوس انت على الزرار. لو رفضت، الأبلكيشن بيشتغل عادي — بس من غير تنبيهات.')) +
        V.btn('فعّل الإشعارات', 'v3n4') +
        V.note('على الآيفون لازم تضيف الأبلكيشن للشاشة الرئيسية الأول، وبعدها الإشعارات بتشتغل من جوه.');
      document.getElementById('v3n4').onclick = function () {
        var b = document.getElementById('btn-bell');
        if (b) { s.el.remove(); b.click(); } else V.toast('مش لاقيها');
      };
    });
  });

  V.reg(238, 'أول رسالة جاهزة', 'أول مرة', function () {
    var S = ['وحشتني 🤍', 'صباح الخير ☕', 'انت فين؟', 'مشتاقلك', 'قولي إيه اللي عملته النهارده'];
    V.wrap('أول رسالة جاهزة', 'مش محتاج تفكر تكتب إيه', function (s) {
      s.body.innerHTML = V.card('اختار', '<div class="f2sw" style="flex-direction:column">' +
        S.map(function (x, i) { return '<button data-m="' + i + '" style="width:100%">' + V.esc(x) + '</button>'; }).join('') + '</div>') +
        V.note('بتحط الكلام في مكان الكتابة وانت اللي بتدوس إرسال.');
      V.qq('[data-m]', s.body).forEach(function (b) {
        b.onclick = function () {
          var i = document.getElementById('input');
          if (i) { i.value = S[parseInt(b.dataset.m, 10)]; i.dispatchEvent(new Event('input')); i.focus(); }
          s.el.remove();
        };
      });
    });
  });

  V.reg(239, 'أول صورة مقترحة', 'أول مرة', function () {
    V.wrap('أول صورة مقترحة', 'أسهل حاجة تبدأوا بيها', function (s) {
      s.body.innerHTML = V.card('الفكرة', V.note('أول صورة مش لازم تكون حاجة مهمة. صورة قهوتك، السما، أو حاجة بتفكرك فيه — دي أسهل بداية.')) +
        V.btn('افتح الكاميرا/الصور', 'v3p2') + V.note('بيفتح اختيار الصور بتاع الموبايل على طول.');
      document.getElementById('v3p2').onclick = function () {
        var b = document.getElementById('btn-photo');
        if (b) { s.el.remove(); b.click(); }
      };
    });
  });

  V.reg(240, 'احتفال أول رسالة', 'أول مرة', function () {
    V.wrap('احتفال أول رسالة', 'لمسة صغيرة أول ما تبدأوا', function (s) {
      s.body.innerHTML = V.card('إيه ده', V.note('أول رسالة في الغرفة بتطلع معاها شوية ورق ملوّن بيسقط من فوق الشاشة لثانية ونص. مرة واحدة بس.')) +
        V.btn('شوف الاحتفال', 'v3c3') + V.note('بيحترم إعداد «تقليل الحركة» في الجهاز.');
      document.getElementById('v3c3').onclick = function () { confetti(); };
    });
  });
})();
