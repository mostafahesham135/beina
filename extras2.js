/* بينا — دفعات 8-10 من المية التانية. بتحمّل من extras.js وبستخدم window.B2. */
(function () {
  'use strict';
  var B = window.B2;
  if (!B) return;
  var reg = B.reg, sheet = B.sheet, toast = B.toast, ask = B.ask, askYes = B.askYes, ls = B.ls, lss = B.lss,
    esc = B.esc, nf = B.nf, S = B.S, setKv = B.setKv;

  /* ---------- ستايل إضافي ---------- */
  var st = document.createElement('style');
  st.textContent = '.f2sw{display:flex;gap:8px;flex-wrap:wrap}' +
    '.f2sw button{flex:1;min-width:70px;border-radius:14px;padding:10px 8px;font-size:12.5px;font-weight:600;background:#f7e9ee;color:var(--rose2);border:1px solid var(--line)}' +
    '.f2sw button.on{background:linear-gradient(135deg,var(--rose),var(--rose2));color:#fff}' +
    '.f2preview{height:64px;border-radius:14px;border:1px solid var(--line);margin:8px 0}';
  document.head.appendChild(st);

  function applyFont(f) {
    var map = { amiri: '"Amiri","Times New Roman",serif', cairo: '"Cairo","Segoe UI",sans-serif', plex: '"IBM Plex Sans Arabic",system-ui,sans-serif', tajawal: '"Tajawal","Segoe UI",sans-serif', almarai: '"Almarai","Segoe UI",sans-serif', reem: '"Reem Kufi","Segoe UI",sans-serif' };
    document.documentElement.style.setProperty('--disp', map[f] || map.amiri);
    localStorage.setItem('look_font', f);
  }
  function applyTheme(name) {
    var T = {
      rose: { '--cream': '#fdf7f1', '--rose': '#b3566a', '--rose2': '#8d3d4e', '--line': '#eadfd6' },
      eid: { '--cream': '#f3f8f2', '--rose': '#2f7d4f', '--rose2': '#1f5a37', '--line': '#d8e6da' },
      ramadan: { '--cream': '#f6f2fb', '--rose': '#6b4fa0', '--rose2': '#4b3277', '--line': '#e2d9f0' },
      newyear: { '--cream': '#1b1a20', '--rose': '#e0b64a', '--rose2': '#f3d98b', '--line': '#3a3742' },
      winter: { '--cream': '#eef4f8', '--rose': '#3f6f8f', '--rose2': '#2b4f68', '--line': '#d3e2ec' }
    };
    var th = T[name] || T.rose;
    Object.keys(th).forEach(function (k) { document.documentElement.style.setProperty(k, th[k]); });
    localStorage.setItem('look_theme', name);
  }

  /* ================= 171 خطوط ================= */
  reg(171, 'خطوط', 'الشكل', function () {
    var s = sheet('خطوط', 'خط العناوين في الأبلكيشن');
    function paint() {
      var cur = localStorage.getItem('look_font') || 'amiri';
      var list = [['amiri', 'أميري'], ['cairo', 'القاهرة'], ['plex', 'بلكس'], ['tajawal', 'تجوال'], ['almarai', 'المراعي'], ['reem', 'ريم كوفي']];
      s.body.innerHTML = '<div class="card"><p class="card__t">اختار الخط</p><div class="f2sw">' +
        list.map(function (x) { return '<button data-fn="' + x[0] + '" class="' + (cur === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<p class="q__s" style="margin-top:12px;font-family:var(--disp);font-size:22px">بينا · مصطفى ومريم</p>' +
        '<p class="f2hint">الخطوط الجديدة بتتحمّل من جوجل فونتس. لو النت قطع بترجع لخط النظام.</p></div>';
      B.$$ = B.$$ || function () {};
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-fn]'), function (b) {
        b.onclick = function () {
          if (['tajawal', 'almarai', 'reem'].indexOf(b.dataset.fn) >= 0 && !document.getElementById('gf-' + b.dataset.fn)) {
            var l = document.createElement('link');
            l.id = 'gf-' + b.dataset.fn;
            l.rel = 'stylesheet';
            l.href = 'https://fonts.googleapis.com/css2?family=' + (b.dataset.fn === 'tajawal' ? 'Tajawal' : b.dataset.fn === 'almarai' ? 'Almarai' : 'Reem+Kufi') + ':wght@400;700&display=swap';
            document.head.appendChild(l);
          }
          applyFont(b.dataset.fn);
          paint(); toast('اتغير');
        };
      });
    }
    paint();
  });

  /* ================= 172 ثيمات مواسم ================= */
  reg(172, 'ثيمات مواسم', 'الشكل', function () {
    var s = sheet('ثيمات مواسم', 'لون الأبلكيشن حسب الموسم');
    function paint() {
      var cur = localStorage.getItem('look_theme') || 'rose';
      var list = [['rose', 'وردي'], ['eid', 'العيد'], ['ramadan', 'رمضان'], ['newyear', 'رأس السنة'], ['winter', 'شتا']];
      s.body.innerHTML = '<div class="card"><p class="card__t">الثيم</p><div class="f2sw">' +
        list.map(function (x) { return '<button data-th2="' + x[0] + '" class="' + (cur === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<div class="f2preview" id="thp" style="background:var(--cream);border-color:var(--line)"></div>' +
        '<p class="f2hint">الثيم ده بيغيّر ألوان الواجهة كلها على الجهاز ده.</p></div>';
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-th2]'), function (b) {
        b.onclick = function () { applyTheme(b.dataset.th2); paint(); toast('اتغير'); };
      });
    }
    paint();
  });

  /* ================= 173 أيقونات بديلة ================= */
  reg(173, 'أيقونات بديلة', 'الشكل', function () {
    var s = sheet('أيقونات بديلة', 'شكل أيقونات التابات');
    function paint() {
      var cur = localStorage.getItem('b2_icons') || 'line';
      s.body.innerHTML = '<div class="card"><p class="card__t">الستايل</p><div class="f2sw">' +
        [['line', 'خطوط'], ['solid', 'مليان'], ['dots', 'نقط']].map(function (x) { return '<button data-ic="' + x[0] + '" class="' + (cur === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<p class="f2hint">بيغيّر سماكة وخطوط أيقونات التابات تحت.</p></div>';
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-ic]'), function (b) {
        b.onclick = function () {
          var v = b.dataset.ic;
          localStorage.setItem('b2_icons', v);
          Array.prototype.forEach.call(document.querySelectorAll('.tabs svg'), function (svg) {
            if (v === 'solid') { svg.setAttribute('fill', 'currentColor'); svg.setAttribute('stroke-width', '0.6'); }
            else if (v === 'dots') { svg.setAttribute('fill', 'none'); svg.setAttribute('stroke-width', '2.4'); }
            else { svg.setAttribute('fill', 'none'); svg.setAttribute('stroke-width', '1.6'); }
          });
          paint(); toast('اتغير');
        };
      });
    }
    paint();
  });

  /* ================= 174 ترتيب التابات ================= */
  reg(174, 'ترتيب التابات', 'الشكل', function () {
    var s = sheet('ترتيب التابات', 'قدّم وقدّم التابات اللي بتستخدمها');
    function order() { try { return JSON.parse(localStorage.getItem('b2_taborder') || 'null') || ['us', 'chat', 'story', 'mem', 'more']; } catch (e) { return ['us', 'chat', 'story', 'mem', 'more']; } }
    function names(id) { return { us: 'بينا', chat: 'الكلام', story: 'حكايتنا', mem: 'ذكرياتنا', more: 'أكتر' }[id] || id; }
    function paint() {
      var o = order();
      s.body.innerHTML = '<div class="card"><p class="card__t">الترتيب</p>' +
        o.map(function (id, i) {
          return '<div class="f2row"><span class="f2row__b">' + esc(names(id)) + '</span>' +
            (i > 0 ? '<button class="f2row__x" data-up2="' + i + '">▲</button>' : '') +
            (i < o.length - 1 ? '<button class="f2row__x" data-dn2="' + i + '">▼</button>' : '') + '</div>';
        }).join('') +
        '<p class="f2hint">الترتيب بيتطبق على شريط التابات تحت.</p></div>';
      function apply() {
        var nav = document.querySelector('.tabs');
        if (!nav) return;
        order().forEach(function (id) {
          var b = document.getElementById('tab-' + id);
          if (b) nav.appendChild(b);
        });
      }
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-up2]'), function (b) {
        b.onclick = function () {
          var o2 = order(), i = parseInt(b.dataset.up2, 10);
          var t = o2[i - 1]; o2[i - 1] = o2[i]; o2[i] = t;
          localStorage.setItem('b2_taborder', JSON.stringify(o2)); apply(); paint();
        };
      });
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-dn2]'), function (b) {
        b.onclick = function () {
          var o2 = order(), i = parseInt(b.dataset.dn2, 10);
          var t = o2[i + 1]; o2[i + 1] = o2[i]; o2[i] = t;
          localStorage.setItem('b2_taborder', JSON.stringify(o2)); apply(); paint();
        };
      });
    }
    paint();
  });

  /* ================= 175 شاشة افتتاحية متحركة ================= */
  reg(175, 'شاشة افتتاحية', 'الشكل', function () {
    var s = sheet('شاشة افتتاحية متحركة', 'شكل الافتتاحية لما تفتح الأبلكيشن');
    function paint() {
      var cur = localStorage.getItem('b2_splash') || 'heart';
      s.body.innerHTML = '<div class="card"><p class="card__t">الشكل</p><div class="f2sw">' +
        [['heart', 'قلب'], ['letters', 'بينا'], ['off', 'من غير']].map(function (x) { return '<button data-sp="' + x[0] + '" class="' + (cur === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<button class="add" id="sp2-test" style="margin-top:10px">شوفها</button>' +
        '<p class="f2hint">الافتتاحية بتظهر ثانية ونص كل مرة تفتح الأبلكيشن.</p></div>';
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-sp]'), function (b) {
        b.onclick = function () { localStorage.setItem('b2_splash', b.dataset.sp); paint(); toast('اتظبط'); };
      });
      s.body.querySelector('#sp2-test').onclick = function () { runSplash(); };
    }
    paint();
  });
  function runSplash() {
    var mode = localStorage.getItem('b2_splash') || 'heart';
    if (mode === 'off') return;
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;inset:0;z-index:95;background:var(--cream);display:grid;place-items:center;transition:opacity .5s';
    d.innerHTML = mode === 'letters'
      ? '<div style="font-family:var(--disp);font-size:46px;color:var(--rose2);animation:b2pop .9s ease"><span>ب</span><span>ي</span><span>ن</span><span>ا</span></div>'
      : '<div style="font-size:64px;color:var(--rose);animation:b2beat 1s ease infinite">♥</div>';
    var k = document.createElement('style');
    k.textContent = '@keyframes b2pop{0%{opacity:0;transform:scale(.8)}100%{opacity:1;transform:scale(1)}}' +
      '@keyframes b2beat{0%,100%{transform:scale(1)}50%{transform:scale(1.16)}}';
    document.head.appendChild(k);
    document.body.appendChild(d);
    setTimeout(function () { d.style.opacity = '0'; setTimeout(function () { d.remove(); }, 500); }, 1300);
  }
  setTimeout(runSplash, 1200);

  /* ================= 176 ملء الشاشة ================= */
  reg(176, 'ملء الشاشة', 'الشكل', function () {
    var s = sheet('ملء الشاشة', 'من غير شريط المتصفح');
    s.body.innerHTML = '<div class="card"><p class="card__t">الشاشة</p>' +
      '<p class="q__s">' + (document.fullscreenElement ? 'دلوقتي ملء الشاشة' : 'عادي') + '</p>' +
      '<div class="act"><button class="act__b" id="fs-on">ملء الشاشة</button><button class="act__b" id="fs-off">رجّع</button></div>' +
      '<p class="f2hint">على الآيفون المتصفح مش بيسمح بملء الشاشة من الويب. لو مثبت الأبلكيشن على الشاشة الرئيسية هو بيفتح كده أصلاً.</p></div>';
    s.body.querySelector('#fs-on').onclick = function () {
      var el = document.documentElement;
      try {
        if (el.requestFullscreen) el.requestFullscreen();
        else toast('مش متاح على المتصفح ده');
      } catch (e) { toast('مش متاح'); }
    };
    s.body.querySelector('#fs-off').onclick = function () { try { if (document.exitFullscreen) document.exitFullscreen(); } catch (e) {} };
  });

  /* ================= 177 ألوان الفقاعات ================= */
  reg(177, 'ألوان الفقاعات', 'الشكل', function () {
    var s = sheet('ألوان الفقاعات', 'لون رسايلك ورسايل التاني');
    var PAL = [['#b3566a', '#fff'], ['#3d7d86', '#fff'], ['#7d5aa0', '#fff'], ['#a9762f', '#fff'], ['#f7e9ee', '#8d3d4e']];
    function paint() {
      var cur = parseInt(localStorage.getItem('b2_bub') || '0', 10);
      s.body.innerHTML = '<div class="card"><p class="card__t">اللون</p><div class="f2sw">' +
        PAL.map(function (p, i) { return '<button data-bb="' + i + '" class="' + (cur === i ? 'on' : '') + '" style="background:' + p[0] + ';color:' + p[1] + '">أنا</button>'; }).join('') + '</div>' +
        '<p class="f2hint">بيتطبق على فقاعات رسايلك في الشات على الجهاز ده.</p></div>';
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-bb]'), function (b) {
        b.onclick = function () { localStorage.setItem('b2_bub', b.dataset.bb); applyBub(); paint(); toast('اتغير'); };
      });
    }
    paint();
  });
  function applyBub() {
    var i = parseInt(localStorage.getItem('b2_bub') || '0', 10);
    var PAL = ['#b3566a', '#3d7d86', '#7d5aa0', '#a9762f', '#f7e9ee'];
    var col = PAL[i] || PAL[0];
    var ink = i === 4 ? '#8d3d4e' : '#fff';
    var el = document.getElementById('b2bub');
    if (!el) { el = document.createElement('style'); el.id = 'b2bub'; document.head.appendChild(el); }
    el.textContent = '#msgs .b--out{background:' + col + ' !important;color:' + ink + ' !important}' +
      '#msgs .b--out *{color:' + ink + ' !important}';
  }
  setTimeout(applyBub, 1500);

  /* ================= 178 خلفية متدرجة ================= */
  reg(178, 'خلفية متدرجة', 'الشكل', function () {
    var s = sheet('خلفية متدرجة', 'خلفية الشات بتدرّج لوني');
    var G = [['none', 'من غير'], ['sunset', 'غروب'], ['mint', 'نعناع'], ['night', 'ليل'], ['rose', 'وردي']];
    function paint() {
      var cur = localStorage.getItem('b2_grad') || 'none';
      s.body.innerHTML = '<div class="card"><p class="card__t">الخلفية</p><div class="f2sw">' +
        G.map(function (x) { return '<button data-gr="' + x[0] + '" class="' + (cur === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<div class="f2preview" id="grp"></div>' +
        '<p class="f2hint">الخلفية دي بتتحط على الشات على الجهاز ده.</p></div>';
      applyGrad(cur);
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-gr]'), function (b) {
        b.onclick = function () { localStorage.setItem('b2_grad', b.dataset.gr); applyGrad(b.dataset.gr); paint(); toast('اتغير'); };
      });
    }
    paint();
  });
  function applyGrad(name) {
    var box = document.getElementById('msgs');
    var map = {
      sunset: 'linear-gradient(180deg,#fde6d4,#f7c9c9)',
      mint: 'linear-gradient(180deg,#e8f5ee,#d6ece4)',
      night: 'linear-gradient(180deg,#1b1a20,#2a2630)',
      rose: 'linear-gradient(180deg,#fdf1f4,#f8e3e8)'
    };
    if (box) box.style.backgroundImage = (!name || name === 'none') ? '' : map[name];
    var prev = document.getElementById('grp');
    if (prev) prev.style.background = (!name || name === 'none') ? 'transparent' : map[name];
  }

  /* ================= 179 مؤثر إرسال ================= */
  reg(179, 'مؤثر إرسال', 'الشكل', function () {
    var s = sheet('مؤثر إرسال', 'قلوب بتطلع لما تبعت');
    function paint() {
      var on = ls('fx', 1);
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (on ? 'شغال' : 'مقفول') + '</p>' +
        '<button class="add" id="fx-t">' + (on ? 'اقفله' : 'شغّله') + '</button>' +
        '<button class="add" id="fx-test" style="margin-top:8px">جرّبه</button>' +
        '<p class="f2hint">قلوب صغيرة بتطلع من زرار الإرسال لما تدوس.</p></div>';
      s.body.querySelector('#fx-t').onclick = function () { lss('fx', on ? 0 : 1); paint(); };
      s.body.querySelector('#fx-test').onclick = function () { burst(); };
    }
    paint();
  });
  function burst() {
    var btn = document.getElementById('btn-send');
    if (!btn) return;
    var r = btn.getBoundingClientRect();
    for (var i = 0; i < 6; i++) {
      (function (i) {
        var d = document.createElement('div');
        d.textContent = '♥';
        d.style.cssText = 'position:fixed;z-index:80;pointer-events:none;color:#b3566a;font-size:18px;left:' + (r.left + r.width / 2) + 'px;top:' + (r.top) + 'px;transition:transform .9s ease,opacity .9s';
        document.body.appendChild(d);
        setTimeout(function () {
          d.style.transform = 'translate(' + (Math.random() * 80 - 40) + 'px,-' + (60 + Math.random() * 60) + 'px) scale(.6)';
          d.style.opacity = '0';
        }, 20 + i * 40);
        setTimeout(function () { d.remove(); }, 1200 + i * 60);
      })(i);
    }
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#btn-send') : null;
    if (t && ls('fx', 1)) burst();
  }, true);

  /* ================= 180 تخصيص الأصوات ================= */
  reg(180, 'تخصيص الأصوات', 'الشكل', function () {
    var s = sheet('تخصيص الأصوات', 'نغمة من ملف عندك');
    function paint() {
      var cur = localStorage.getItem('b2_snd') || '';
      s.body.innerHTML = '<div class="card"><p class="card__t">' + (cur ? 'في نغمة مخصصة' : 'مفيش نغمة مخصصة') + '</p>' +
        '<input type="file" id="sd-f" accept="audio/*" hidden />' +
        '<button class="add" id="sd-pick">اختار ملف صوت</button>' +
        '<div class="act" style="margin-top:10px"><button class="act__b" id="sd-play">اسمعها</button><button class="act__b" id="sd-off">شيلها</button></div>' +
        '<p class="f2hint">الملف بيتخزن على الجهاز ده (مش بيترفع). النغمة دي بتتسمع من جوه الأبلكيشن.</p></div>';
      s.body.querySelector('#sd-pick').onclick = function () { s.body.querySelector('#sd-f').click(); };
      s.body.querySelector('#sd-f').onchange = function () {
        var f = this.files && this.files[0];
        if (!f) return;
        var fr = new FileReader();
        fr.onload = function () { try { localStorage.setItem('b2_snd', fr.result); paint(); toast('اتحفظت'); } catch (e) { toast('الملف كبير'); } };
        fr.readAsDataURL(f);
      };
      s.body.querySelector('#sd-play').onclick = function () { playSnd(); };
      s.body.querySelector('#sd-off').onclick = function () { localStorage.removeItem('b2_snd'); paint(); toast('اتشالت'); };
    }
    paint();
  });
  function playSnd() {
    var d = localStorage.getItem('b2_snd');
    if (!d) { B.playTone && B.playTone('bell'); return; }
    try { new Audio(d).play(); } catch (e) {}
  }
  window.B2.playSnd = playSnd;
})();
