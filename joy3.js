/* بينا — 291-300: لمسات صغيرة. */
(function () {
  'use strict';
  var V = window.V3; if (!V) return;
  var deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredPrompt = e; });

  /* ---------- 292: صوت إرسال ---------- */
  var AC = null;
  function blip() {
    if (V.ls('snd', 1) === 0) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = 'sine'; o.frequency.value = 660;
      g.gain.setValueAtTime(0.0001, AC.currentTime);
      g.gain.exponentialRampToValueAtTime(0.06, AC.currentTime + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + 0.14);
      o.connect(g); g.connect(AC.destination);
      o.start(); o.stop(AC.currentTime + 0.15);
    } catch (e) {}
  }
  function buzz() {
    if (V.ls('haptic', 1) === 0) return;
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {}
  }

  /* ---------- 294: عداد الأيام ---------- */
  function daysTogether() {
    var ms = V.msgs();
    var first = ms.length ? new Date(ms[0].created_at) : null;
    if (!first || isNaN(first.getTime())) return null;
    var d = Math.floor((Date.now() - first.getTime()) / 86400000);
    return { days: Math.max(0, d), since: first };
  }

  /* ---------- 295: تحية ---------- */
  function greet() {
    var h = new Date().getHours();
    if (h < 5) return 'سهرانين؟ 🌙';
    if (h < 12) return 'صباح الخير ☀️';
    if (h < 17) return 'نهارك سعيد 🌤️';
    if (h < 22) return 'مساء الخير 🌇';
    return 'ليلة هادية 🌙';
  }

  /* ---------- 296: قولها أحلى ---------- */
  function nicer(t) {
    t = (t || '').trim();
    if (!t) return [];
    var out = [];
    out.push('وحشتني والله — ' + t);
    out.push(t.replace(/\.$/, '') + ' 🤍');
    if (/مش|لأ|لا |زعل|مضايق|سيب/.test(t)) out.push('متزعلش مني، ' + t + ' — مش قصدي حاجة وحشة.');
    else out.push(t + ' — وبحبك.');
    return out.slice(0, 3);
  }

  /* ---------- تشغيل ---------- */
  V.when(function () {
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('#btn-send') : null;
      if (t && !t.disabled) { blip(); buzz(); }
    }, true);
    setTimeout(function () {
      var app = document.getElementById('app');
      if (!app || app.hidden) return;
      var c = document.createElement('div');
      c.style.cssText = 'position:fixed;top:calc(52px + var(--safe-t));right:50%;transform:translateX(50%);z-index:35;background:rgba(255,253,250,.95);border:1px solid var(--line);border-radius:14px;padding:7px 14px;font-size:12px;color:var(--rose2);box-shadow:var(--shadow);transition:opacity .4s';
      c.textContent = greet();
      document.body.appendChild(c);
      setTimeout(function () { c.style.opacity = '0'; setTimeout(function () { c.remove(); }, 500); }, 3200);
    }, 2500);
  });

  /* ================= الشاشات ================= */
  V.reg(291, 'خلفية متحركة هادية', 'لمسات', function () {
    V.wrap('خلفية متحركة هادية', 'حركة خفيفة جداً', function (s) {
      var on = V.ls('bg', 1) !== 0;
      function paint() {
        s.body.innerHTML = V.card('الحالة', '<div class="v3k"><span>الحركة</span><b class="' + (on ? 'v3ok' : '') + '">' + (on ? 'شغالة' : 'مقفولة') + '</b></div>') +
          '<div class="card"><p class="card__t">الخلفية</p><div class="f2sw"><button data-bg="1" class="' + (on ? 'on' : '') + '">شغالة</button><button data-bg="0" class="' + (on ? '' : 'on') + '">مقفولة</button></div>' +
          V.note('تدرّج لوني بيمشي ببطء شديد في خلفية الشات. مش بيأثر على القراية، وبيوقف لوحده لو الجهاز مظبوط على تقليل الحركة.') + '</div>';
        V.qq('[data-bg]', s.body).forEach(function (b) {
          b.onclick = function () { V.lss('bg', b.dataset.bg === '1' ? 1 : 0); bgApply(); on = b.dataset.bg === '1'; paint(); };
        });
      }
      paint();
    });
  });
  function bgApply() {
    var id = 'v3bgfx';
    var e = document.getElementById(id);
    if (V.ls('bg', 1) === 0) { if (e) e.remove(); return; }
    if (e) return;
    var st = document.createElement('style'); st.id = id;
    st.textContent = '#msgs{background:linear-gradient(160deg,rgba(253,247,241,1),rgba(247,236,231,1) 40%,rgba(249,232,235,1) 70%,rgba(253,247,241,1));background-size:200% 200%;animation:v3bg 24s ease-in-out infinite}' +
      '@keyframes v3bg{0%{background-position:0% 0%}50%{background-position:100% 100%}100%{background-position:0% 0%}}' +
      '@media (prefers-reduced-motion:reduce){#msgs{animation:none}}';
    document.head.appendChild(st);
  }
  V.when(function () { bgApply(); });

  V.reg(292, 'صوت إرسال خفيف', 'لمسات', function () {
    V.wrap('صوت إرسال خفيف', 'نغمة صغيرة لما تبعت', function (s) {
      var on = V.ls('snd', 1) !== 0;
      s.body.innerHTML = V.card('الحالة', '<div class="v3k"><span>الصوت</span><b class="' + (on ? 'v3ok' : '') + '">' + (on ? 'شغال' : 'مقفول') + '</b></div>') +
        '<div class="card"><p class="card__t">ظبطه</p><div class="f2sw"><button data-snd="1" class="' + (on ? 'on' : '') + '">شغال</button><button data-snd="0" class="' + (on ? '' : 'on') + '">مقفول</button></div>' +
        V.note('نغمة قصيرة جداً (٠.١٥ ثانية) وقت الإرسال بس. مش بتحتاج تحميل ملف صوت.') + '</div>' + V.btn('اسمعه', 'v3snd');
      document.getElementById('v3snd').onclick = function () { blip(); };
      V.qq('[data-snd]', s.body).forEach(function (b) { b.onclick = function () { V.lss('snd', b.dataset.snd === '1' ? 1 : 0); V.toast('اتظبط'); s.el.remove(); }; });
    });
  });

  V.reg(293, 'هزة خفيفة', 'لمسات', function () {
    V.wrap('هزة خفيفة', 'لمسة في الإيد لما تبعت', function (s) {
      var has = !!navigator.vibrate;
      var on = V.ls('haptic', 1) !== 0;
      s.body.innerHTML = V.card('الحالة', '<div class="v3k"><span>الجهاز بيدعم الهزة</span><b class="' + (has ? 'v3ok' : 'v3bad') + '">' + (has ? 'أيوة' : 'لأ') + '</b></div>' +
        '<div class="v3k"><span>الهزة</span><b class="' + (on ? 'v3ok' : '') + '">' + (on ? 'شغالة' : 'مقفولة') + '</b></div>') +
        '<div class="card"><p class="card__t">ظبطها</p><div class="f2sw"><button data-hp="1" class="' + (on ? 'on' : '') + '">شغالة</button><button data-hp="0" class="' + (on ? '' : 'on') + '">مقفولة</button></div>' + V.btn('جرّبها', 'v3hb') + '</div>' +
        V.note(has ? 'هزة ٨ مللي — قصيرة جداً، مش بتزعج.' : 'الآيفون مش بيدّي للمواقع إنها تهز الجهاز. على أندرويد بتشتغل.');
      document.getElementById('v3hb').onclick = function () { if (navigator.vibrate) { navigator.vibrate(30); V.toast('حسّيت؟'); } else V.toast('الجهاز مش بيدعمها'); };
      V.qq('[data-hp]', s.body).forEach(function (b) { b.onclick = function () { V.lss('haptic', b.dataset.hp === '1' ? 1 : 0); V.toast('اتظبط'); s.el.remove(); }; });
    });
  });

  V.reg(294, 'عداد أيام مع بعض', 'لمسات', function () {
    V.wrap('عداد الأيام', 'بقالكوا قد إيه مع بعض على بينا', function (s) {
      var d = daysTogether();
      if (!d) { s.body.innerHTML = V.card('لسه', V.note('العداد بيبدأ من أول رسالة في الغرفة. ابعت أول رسالة وارجع هنا.')); return; }
      var total = Math.floor((Date.now() - d.since.getTime()) / 1000);
      s.body.innerHTML = V.card('العداد', '<p style="text-align:center;font-family:var(--disp);font-size:52px;color:var(--rose2);margin:8px 0">' + V.nf.format(d.days) + '</p>' +
        '<p style="text-align:center;font-size:12.5px;color:var(--ink2);margin:0 0 6px">يوم مع بعض</p>' +
        '<div class="v3k"><span>بدأتوا</span><b>' + V.esc(d.since.toLocaleDateString('ar-EG')) + '</b></div>' +
        '<div class="v3k"><span>بالساعات</span><b>' + V.nf.format(Math.floor(total / 3600)) + ' ساعة</b></div>' +
        '<div class="v3k"><span>رسايل</span><b>' + V.nf.format(V.msgs().length) + '</b></div>') +
        V.note('بيتحسب من أول رسالة في الغرفة، مش من يوم التثبيت.');
    });
  });

  V.reg(295, 'تحية حسب الوقت', 'لمسات', function () {
    V.wrap('تحية حسب الوقت', 'صباح الخير ولا مساء الخير', function (s) {
      s.body.innerHTML = V.card('دلوقتي', '<p style="text-align:center;font-size:22px;font-family:var(--disp);color:var(--rose2);margin:10px 0">' + V.esc(greet()) + '</p>') +
        V.card('إمتى إيه', ['٥ – ١٢ صباح الخير', '١٢ – ٥ نهارك سعيد', '٥ – ١٠ مساء الخير', '١٠ – ٥ ليلة هادية'].map(function (x) {
          return '<div class="v3k"><span>' + V.esc(x) + '</span></div>';
        }).join('')) +
        V.note('التحية بتظهر فوق الشات أول ما تفتحه، وبتختفي لوحدها بعد ٣ ثواني.');
    });
  });

  V.reg(296, 'قولها أحلى', 'لمسات', function () {
    V.wrap('قولها أحلى', 'اقتراحات جاهزة للكلام', function (s) {
      var draft = (document.getElementById('input') || {}).value || '';
      s.body.innerHTML = '<div class="card"><p class="card__t">الكلام اللي كتبته</p>' +
        '<textarea id="v3nh-in" rows="3" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14px;background:#fffdfa">' + V.esc(draft) + '</textarea>' +
        V.btn('قولي ٣ طرق تانية', 'v3nh1') + '<div id="v3nh-out" style="margin-top:10px"></div></div>' +
        V.note('دي اقتراحات مبنية على قواعد بسيطة (زيادة ود، وتخفيف الكلام الحاد) — مش ذكاء اصطناعي. الكلام النهائي انت اللي بتختاره.');
      document.getElementById('v3nh1').onclick = function () {
        var t = document.getElementById('v3nh-in').value;
        var out = nicer(t);
        var box = document.getElementById('v3nh-out');
        if (!out.length) { box.innerHTML = V.note('اكتب حاجة الأول.'); return; }
        box.innerHTML = out.map(function (x, i) { return '<button class="f2row__b" data-nh="' + i + '" style="width:100%;margin-bottom:8px;text-align:start">' + V.esc(x) + '</button>'; }).join('');
        V.qq('[data-nh]', box).forEach(function (b) {
          b.onclick = function () {
            var i = document.getElementById('input');
            if (i) { i.value = out[parseInt(b.dataset.nh, 10)]; i.dispatchEvent(new Event('input')); i.focus(); }
            V.toast('حطيتها في مكان الكتابة'); s.el.remove();
          };
        });
      };
    });
  });

  V.reg(297, 'فاجئني', 'لمسات', function () {
    V.wrap('فاجئني', 'رسالة جاهزة تبعتها، أو فكرة تعملها', function (s) {
      var LINES = [
        'فكرت فيك دلوقتي من غير أي مناسبة 🤍',
        'لو يومي كله كان زحمة، انت الحاجة الحلوة فيه.',
        'وحشتني وأنا لسه مكلمك.',
        'انت أحلى حاجة حصلتلي من غير ترتيب.',
        'لسه بفكر في آخر مرة ضحكنا فيها.',
        'لو الدنيا كلها مزعجة، انت المكان الهادي.'
      ];
      var TODOS = [
        'افتح الذكريات واختار صورة قديمة وابعتها.',
        'اسأله سؤال مش متوقع: أحلى يوم في السنة اللي فاتت؟',
        'ابعت فويس قصير — الصوت بيفرق.',
        'اكتب ٣ حاجات بتحبها فيه.',
        'خد صورة لحاجة بتفكرك فيه وابعتها.',
        'اقترح خروجة الأسبوع الجاي.'
      ];
      function paint() {
        s.body.innerHTML = V.card('رسالة تبعتها', '<p style="font-size:16px;line-height:1.9;color:var(--ink);margin:6px 0" id="v3jl">' + V.esc(LINES[Math.floor(Math.random() * LINES.length)]) + '</p>' +
          '<div class="f2sw" style="margin-top:10px"><button id="v3js">ابعتها</button><button id="v3jn">واحدة تانية</button></div>' +
          V.note('دي رسالة جاهزة بتتبعت زي ما هي.')) +
          V.card('فكرة تعملها', '<p style="font-size:15px;line-height:1.9;color:var(--ink);margin:6px 0" id="v3jt">' + V.esc(TODOS[Math.floor(Math.random() * TODOS.length)]) + '</p>' +
            '<button class="add" id="v3jn2" style="margin-top:8px">فكرة تانية</button>' + V.note('دي حاجة تعملها انت — مش رسالة بتتبعت.'));
        document.getElementById('v3jn').onclick = function () { document.getElementById('v3jl').textContent = LINES[Math.floor(Math.random() * LINES.length)]; };
        document.getElementById('v3jn2').onclick = function () { document.getElementById('v3jt').textContent = TODOS[Math.floor(Math.random() * TODOS.length)]; };
        document.getElementById('v3js').onclick = function () {
          var txt = document.getElementById('v3jl').textContent;
          V.send(txt).then(function (r) { V.toast(r ? 'اتبعتت' : 'مبعتتش، جرّب تاني'); if (r) s.el.remove(); });
        };
      }
      paint();
    });
  });

  V.reg(298, 'سرعة الفويس', 'لمسات', function () {
    V.wrap('سرعة الفويس', 'اسمع الفويس أسرع', function (s) {
      var cur = parseFloat(V.ls('vspeed', 1)) || 1;
      s.body.innerHTML = V.card('السرعة الافتراضية', '<div class="f2sw">' + [1, 1.25, 1.5, 2].map(function (x) {
        return '<button data-sp2="' + x + '" class="' + (cur === x ? 'on' : '') + '">' + x + '×</button>';
      }).join('') + '</div>' + V.note('ده بيحدد سرعة الفويس اللي بتشغله من 251. الفويس اللي بيشتغل من الشات نفسه بيفضل على سرعته العادية.') + '</div>');
      V.qq('[data-sp2]', s.body).forEach(function (b) { b.onclick = function () { V.lss('vspeed', parseFloat(b.dataset.sp2)); V.toast('اتظبط'); s.el.remove(); }; });
    });
  });

  V.reg(299, 'شارك لحظة كصورة', 'لمسات', function () {
    V.wrap('شارك لحظة كصورة', 'رسالة تتحول لصورة', function (s) {
      var list = V.msgs().filter(function (m) { return (m.body || '').trim() || m.kind === 'photo'; }).slice(-12).reverse();
      s.body.innerHTML = V.card('اختار لحظة', list.length ? list.map(function (m, i) {
        return '<div class="v3k"><span>' + V.esc(V.txtOf(m)) + '</span><button class="add" data-mk="' + i + '" style="margin:0;padding:4px 10px">صورة</button></div>';
      }).join('') : V.note('مفيش رسايل لسه.')) +
        V.note('الصورة بتطلع بخلفية بينا والكلام — تنفع تبعتها أو تحفظها.');
      V.qq('[data-mk]', s.body).forEach(function (b) {
        b.onclick = function () {
          var m = list[parseInt(b.dataset.mk, 10)];
          moment(m);
        };
      });
    });
  });
  function moment(m) {
    var W = 1080, H = 1080;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d');
    var grd = g.createLinearGradient(0, 0, W, H);
    grd.addColorStop(0, '#fdf7f1'); grd.addColorStop(1, '#f3dfe2');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = '#b3566a'; g.font = '700 64px "Amiri",serif'; g.textAlign = 'center';
    g.fillText('بينا', W / 2, 120);
    var txt = (m.body || V.txtOf(m)).slice(0, 180);
    g.fillStyle = '#2e2622'; g.font = '400 46px "IBM Plex Sans Arabic",sans-serif';
    var words = txt.split(' '), line = '', y = 420;
    words.forEach(function (w) {
      var t2 = line ? line + ' ' + w : w;
      if (g.measureText(t2).width > W - 200) { g.fillText(line, W / 2, y); y += 66; line = w; }
      else line = t2;
    });
    if (line) g.fillText(line, W / 2, y);
    g.fillStyle = '#8d3d4e'; g.font = '400 32px "IBM Plex Sans Arabic",sans-serif';
    g.fillText((new Date(m.created_at)).toLocaleDateString('ar-EG'), W / 2, H - 120);
    c.toBlob(function (b) { shareImg2(b, 'beina-moment.jpg'); }, 'image/jpeg', 0.9);
  }
  function shareImg2(blob, name) {
    var file = null;
    try { file = new File([blob], name, { type: 'image/jpeg' }); } catch (e) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file] }).catch(function () { V.downloadBlob(blob, name); });
      return;
    }
    V.downloadBlob(blob, name);
    V.toast('اتنزّلت — ابعتها من معرض الصور');
  }

  V.reg(300, 'تثبيت بضغطة', 'لمسات', function () {
    V.wrap('تثبيت بضغطة', 'حط بينا على الشاشة الرئيسية', function (s) {
      var standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
      s.body.innerHTML = V.card('الحالة', '<div class="v3k"><span>مثبّت</span><b class="' + (standalone ? 'v3ok' : '') + '">' + (standalone ? 'أيوة' : 'لأ') + '</b></div>' +
        '<div class="v3k"><span>زرار التثبيت</span><b>' + (deferredPrompt ? 'جاهز' : 'مش متاح دلوقتي') + '</b></div>') +
        V.card('إزاي', V.note('أندرويد: زرار التثبيت بيظهر لوحده، أو من قائمة المتصفح «إضافة للشاشة الرئيسية».\nآيفون: من سفاري، زرار المشاركة تحت ← «إضافة إلى الشاشة الرئيسية». لازم يكون سفاري، مش متصفح تاني.')) +
        V.btn('ثبّت دلوقتي', 'v3in1') +
        V.note('التثبيت مجاني ومش بينزّل حاجة من المتجر.');
      document.getElementById('v3in1').onclick = function () {
        if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; }
        else V.toast('افتحها من قائمة المتصفح: إضافة للشاشة الرئيسية');
      };
    });
  });
})();
