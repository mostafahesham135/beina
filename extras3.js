/* بينا — دفعات 9 و10 (181-200). بتحمّل من extras.js. */
(function () {
  'use strict';
  var B = window.B2;
  if (!B) return;
  var reg = B.reg, sheet = B.sheet, toast = B.toast, ask = B.ask, askYes = B.askYes, ls = B.ls, lss = B.lss,
    esc = B.esc, nf = B.nf, S = B.S, setKv = B.setKv, send = B.send, sendK = B.sendK, rows = B.rows, wire = B.wire,
    ago = B.ago, txtOf = B.txtOf, who = B.who, photoOnly = B.photoOnly, mediaUrl = B.mediaUrl, downloadBlob = B.downloadBlob;

  var TOKEN = function () { try { return localStorage.getItem('adm_token') || ''; } catch (e) { return ''; } };
  function adminList() {
    var t = TOKEN();
    if (!t) return Promise.resolve(null);
    return S.sb.rpc('admin_list', { p_token: t }).then(function (r) { return r.data || null; });
  }
  function ownerNote() {
    return '<p class="f2hint">دي شاشة صاحب الكود. لو مفتوحة عندك هنا، يعني انت داخل من لينك لوحة الأكواد (#adm=…).</p>';
  }

  /* ================= 181 تحليلات ================= */
  reg(181, 'تحليلات', 'إدارة الأبلكيشن', function () {
    var s = sheet('تحليلات', 'أرقام الغرف والاستخدام');
    adminList().then(function (list) {
      if (!list) { s.body.innerHTML = '<p class="f2hint">محتاج تدخل من لوحة الأكواد الأول (#adm=…). الشاشة دي بتقرا من نفس صلاحية صاحب الكود.</p>'; return; }
      var rooms = list.length;
      var members = list.reduce(function (a, r) { return a + (r.members || 0); }, 0);
      var msgs = list.reduce(function (a, r) { return a + (r.msgs || 0); }, 0);
      var wk = list.reduce(function (a, r) { return a + (r.msgs7 || 0); }, 0);
      var active = list.filter(function (r) { return (r.msgs7 || 0) > 0; }).length;
      s.body.innerHTML = '<div class="card"><p class="card__t">نظرة عامة</p>' +
        '<p class="q__s">' + nf.format(rooms) + ' غرفة · ' + nf.format(members) + ' عضو<br>' +
        nf.format(msgs) + ' رسالة إجمالي · ' + nf.format(wk) + ' في آخر ٧ أيام<br>' +
        nf.format(active) + ' غرفة نشطة الأسبوع ده</p></div>' +
        '<div class="card"><p class="card__t">أكتر غرفة كلاماً</p>' +
        (list.slice().sort(function (a, b) { return (b.msgs || 0) - (a.msgs || 0); }).slice(0, 5).map(function (r) {
          return '<div class="f2row"><span class="f2row__b">' + esc(r.label || r.code) + ' · ' + nf.format(r.msgs || 0) + ' رسالة</span></div>';
        }).join('') || '<p class="q__s">مفيش</p>') + ownerNote() + '</div>';
    });
  });

  /* ================= 182 إدارة العملاء ================= */
  reg(182, 'إدارة العملاء', 'إدارة الأبلكيشن', function () {
    var s = sheet('إدارة العملاء', 'كل الغرف وأعضاؤها');
    function paint() {
      adminList().then(function (list) {
        if (!list) { s.body.innerHTML = '<p class="f2hint">محتاج تدخل من لوحة الأكواد (#adm=…).</p>'; return; }
        s.body.innerHTML = '<div class="card"><p class="card__t">' + nf.format(list.length) + ' غرفة</p>' +
          list.map(function (r) {
            var people = (r.people || []).map(function (p) { return p.name; }).join(' و ');
            return '<div class="nrow"><div class="nrow__t">' + esc(r.label || '') + ' · ' + esc(people || 'فاضية') + '</div>' +
              '<div class="nrow__m"><span>' + esc(r.code) + ' · ' + nf.format(r.members || 0) + ' عضو · ' + nf.format(r.msgs || 0) + ' رسالة' +
              (r.revoked_at ? ' · موقوفة' : '') + '</span></div>' +
              '<div class="nrow__b"><button data-rv="' + esc(r.code) + '">' + (r.revoked_at ? 'رجّعها' : 'وقفها') + '</button>' +
              '<button data-fs="' + esc(r.code) + '">فك المقاعد</button>' +
              '<button data-cp="' + esc(r.code) + '">انسخ الكود</button></div></div>';
          }).join('') + ownerNote() + '</div>';
        Array.prototype.forEach.call(s.body.querySelectorAll('[data-rv]'), function (b) {
          b.onclick = function () {
            var r = list.filter(function (x) { return x.code === b.dataset.rv; })[0];
            var on = r && r.revoked_at ? '0' : '1';
            askYes((on === '1' ? 'توقف' : 'ترجّع') + ' الغرفة ' + b.dataset.rv + '؟', 'تمام').then(function (ok) {
              if (!ok) return;
              S.sb.rpc('admin_revoke', { p_token: TOKEN(), p_room: b.dataset.rv, p_on: on === '1' }).then(function (res) {
                if (res.error) return toast('مش عارفة: ' + (res.error.message || ''));
                paint(); toast('اتعمل');
              });
            });
          };
        });
        Array.prototype.forEach.call(s.body.querySelectorAll('[data-fs]'), function (b) {
          b.onclick = function () {
            askYes('تفك مقاعد ' + b.dataset.fs + '؟ (هيرجعوا يدخلوا بالاسم من جديد)', 'فك').then(function (ok) {
              if (!ok) return;
              S.sb.rpc('admin_free_seats', { p_token: TOKEN(), p_room: b.dataset.fs }).then(function (res) {
                if (res.error) return toast('مش عارفة');
                paint(); toast('اتفكت');
              });
            });
          };
        });
        Array.prototype.forEach.call(s.body.querySelectorAll('[data-cp]'), function (b) {
          b.onclick = function () {
            try { navigator.clipboard.writeText(b.dataset.cp); toast('اتنسخ'); } catch (e) { toast(b.dataset.cp); }
          };
        });
      });
    }
    paint();
  });

  /* ================= 183 إرسال كود تلقائي ================= */
  reg(183, 'إرسال كود', 'إدارة الأبلكيشن', function () {
    var s = sheet('إرسال الكود', 'ابعت الكود للعميل في ثانية');
    function paint() {
      adminList().then(function (list) {
        if (!list) { s.body.innerHTML = '<p class="f2hint">محتاج تدخل من لوحة الأكواد (#adm=…).</p>'; return; }
        s.body.innerHTML = '<div class="card"><p class="card__t">الغرف</p>' +
          list.map(function (r) {
            var txt = 'أهلاً! ده كود بينا بتاعكم: ' + r.code + '\nافتحوا https://mostafahesham135.github.io/beina/ واكتبوا الكود، وكل واحد يختار اسمه.';
            return '<div class="nrow"><div class="nrow__t">' + esc(r.label || r.code) + '</div>' +
              '<div class="nrow__m"><span>' + esc(r.code) + '</span></div>' +
              '<div class="nrow__b"><button data-wa="' + esc(encodeURIComponent(txt)) + '">واتساب</button>' +
              '<button data-cp2="' + esc(txt) + '">انسخ الرسالة</button></div></div>';
          }).join('') +
          '<p class="f2hint">مفيش إرسال تلقائي من غير ما تدوس — الأبلكيشن مش بيبعت رسايل لوحده. الزرار بيفتح واتساب بالرسالة جاهزة.</p></div>';
        Array.prototype.forEach.call(s.body.querySelectorAll('[data-wa]'), function (b) {
          b.onclick = function () { window.open('https://wa.me/?text=' + b.dataset.wa, '_blank'); };
        });
        Array.prototype.forEach.call(s.body.querySelectorAll('[data-cp2]'), function (b) {
          b.onclick = function () { try { navigator.clipboard.writeText(b.dataset.cp2); toast('اتنسخت'); } catch (e) { toast('مش عارفة أنسخ'); } };
        });
      });
    }
    paint();
  });

  /* ================= 184 تجديد ================= */
  reg(184, 'تجديد', 'إدارة الأبلكيشن', function () {
    var s = sheet('تجديد', 'مدة كل غرفة');
    adminList().then(function (list) {
      if (!list) { s.body.innerHTML = '<p class="f2hint">محتاج تدخل من لوحة الأكواد (#adm=…).</p>'; return; }
      var now = Date.now();
      s.body.innerHTML = '<div class="card"><p class="card__t">الحالة</p>' +
        list.map(function (r) {
          var d = r.trial_until ? Math.ceil((new Date(r.trial_until).getTime() - now) / 86400000) : null;
          return '<div class="nrow"><div class="nrow__t">' + esc(r.label || r.code) + '</div>' +
            '<div class="nrow__m"><span>' + (d === null ? 'من غير مدة محددة' : d > 0 ? 'فاضل ' + nf.format(d) + ' يوم' : 'خلصت') + '</span></div></div>';
        }).join('') +
        '<p class="f2hint">تمديد المدة بيتم من لوحة صاحب الكود في Supabase (عمود trial_until). مفيش زرار هنا بيمدد، عشان مفيش أمر آمن بيرجع لوحده.</p></div>';
    });
  });

  /* ================= 185 تنبيه انتهاء ================= */
  reg(185, 'تنبيه انتهاء', 'إدارة الأبلكيشن', function () {
    var s = sheet('تنبيه انتهاء', 'الغرف اللي قربت تخلص');
    adminList().then(function (list) {
      if (!list) { s.body.innerHTML = '<p class="f2hint">محتاج تدخل من لوحة الأكواد (#adm=…).</p>'; return; }
      var now = Date.now();
      var soon = list.filter(function (r) { return r.trial_until && (new Date(r.trial_until).getTime() - now) < 4 * 86400000; });
      s.body.innerHTML = '<div class="card"><p class="card__t">' + nf.format(soon.length) + ' غرفة قربت</p>' +
        (soon.length ? soon.map(function (r) {
          var d = Math.ceil((new Date(r.trial_until).getTime() - now) / 86400000);
          return '<div class="nrow"><div class="nrow__t">' + esc(r.label || r.code) + '</div><div class="nrow__m"><span>' + (d > 0 ? 'فاضل ' + nf.format(d) + ' يوم' : 'خلصت') + ' · ' + esc(r.code) + '</span></div></div>';
        }).join('') : '<p class="q__s">مفيش حاجة قربت</p>') + '</div>';
    });
  });

  /* ================= 186 فواتير ================= */
  reg(186, 'فواتير', 'إدارة الأبلكيشن', function () {
    var s = sheet('فواتير', 'فاتورة بسيطة تتطبع أو تتحفظ');
    s.body.innerHTML = '<div class="card"><p class="card__t">فاتورة جديدة</p>' +
      '<input id="iv-n" type="text" placeholder="اسم العميل" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px" />' +
      '<input id="iv-a" type="text" inputmode="numeric" placeholder="المبلغ (جنيه)" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin-top:8px" />' +
      '<input id="iv-d" type="text" placeholder="الوصف (اشتراك بينا ٣ شهور)" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin-top:8px" />' +
      '<button class="add" id="iv-go" style="margin-top:10px">اعمل الفاتورة</button>' +
      '<p class="f2hint">بتتفتح صفحة للطباعة. مفيش ربط بمحاسبة أو دفع.</p></div>';
    s.body.querySelector('#iv-go').onclick = function () {
      var n = (s.body.querySelector('#iv-n').value || '').trim();
      var a = (s.body.querySelector('#iv-a').value || '').trim();
      var d = (s.body.querySelector('#iv-d').value || '').trim();
      if (!n || !a) return toast('اكتب الاسم والمبلغ');
      var w = window.open('', '_blank');
      if (!w) return toast('المتصفح منع الفتح');
      w.document.write('<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>فاتورة</title>' +
        '<style>body{font-family:system-ui;padding:32px;color:#2e2622}h1{color:#8d3d4e;font-size:22px}table{width:100%;border-collapse:collapse;margin-top:18px}td,th{border-bottom:1px solid #eadfd6;padding:10px;text-align:right;font-size:14px}.t{font-size:26px;color:#8d3d4e;margin-top:18px}</style></head><body>' +
        '<h1>بينا — فاتورة</h1><p>العميل: ' + n + '</p><p>التاريخ: ' + new Date().toLocaleDateString('ar-EG') + '</p>' +
        '<table><tr><th>الوصف</th><th>المبلغ</th></tr><tr><td>' + (d || 'اشتراك') + '</td><td>' + a + ' جنيه</td></tr></table>' +
        '<p class="t">الإجمالي: ' + a + ' جنيه</p><p style="font-size:12px;color:#7d6b63">شكراً ليكم ♥</p></body></html>');
      w.document.close();
    };
  });

  /* ================= 187 رابط دفع ================= */
  reg(187, 'رابط دفع', 'إدارة الأبلكيشن', function () {
    var s = sheet('رابط دفع', 'رسالة دفع جاهزة تبعتها للعميل');
    s.body.innerHTML = '<div class="card"><p class="card__t">التفاصيل</p>' +
      '<input id="py-n" type="text" placeholder="اسم العميل" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px" />' +
      '<input id="py-a" type="text" inputmode="numeric" placeholder="المبلغ" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin-top:8px" />' +
      '<input id="py-h" type="text" placeholder="رقم المحفظة/الحساب اللي هيحوّل عليه" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin-top:8px" />' +
      '<button class="add" id="py-go" style="margin-top:10px">جهّز الرسالة</button>' +
      '<p class="q__s" id="py-out" style="margin-top:10px"></p>' +
      '<p class="f2hint">مفيش بوابة دفع مربوطة. الرسالة دي بتتبعت بواتساب، والتحويل بيتم على محفظتك انت.</p></div>';
    s.body.querySelector('#py-go').onclick = function () {
      var n = (s.body.querySelector('#py-n').value || '').trim();
      var a = (s.body.querySelector('#py-a').value || '').trim();
      var h = (s.body.querySelector('#py-h').value || '').trim();
      if (!a) return toast('اكتب المبلغ');
      var txt = 'أهلاً ' + n + ' 👋\nاشتراك بينا: ' + a + ' جنيه.' + (h ? '\nتحويل على: ' + h : '') + '\nوبعد التحويل ابعتلي صورة التحويل وأنا أفعّل الكود.';
      s.body.querySelector('#py-out').textContent = txt;
      var b = document.createElement('button');
      b.className = 'add'; b.textContent = 'ابعتها بواتساب';
      b.onclick = function () { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); };
      s.body.querySelector('#py-out').appendChild(document.createElement('br'));
      s.body.querySelector('#py-out').appendChild(b);
    };
  });

  /* ================= 188 كوبونات ================= */
  reg(188, 'كوبونات', 'إدارة الأبلكيشن', function () {
    var s = sheet('كوبونات', 'أكواد خصم بتستخدمها بنفسك');
    function coupons() { return ls('coupons', []); }
    function paint() {
      var list = coupons();
      s.body.innerHTML = '<div class="card"><p class="card__t">كوبون جديد</p>' +
        '<input id="cp-c" type="text" placeholder="الكود (BINA20)" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px" />' +
        '<input id="cp-p" type="text" inputmode="numeric" placeholder="نسبة الخصم %" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin-top:8px" />' +
        '<button class="add" id="cp-add" style="margin-top:10px">ضيف</button>' +
        '<p class="f2hint">الكوبونات دي قايمة عندك على الجهاز؛ مفيش تحقق تلقائي عند العميل.</p></div>' +
        '<div class="card"><p class="card__t">الكوبونات (' + nf.format(list.length) + ')</p>' +
        (list.length ? list.map(function (c, i) {
          return '<div class="f2row"><span class="f2row__b">' + esc(c.c) + ' · ' + nf.format(c.p) + '%</span><button class="f2row__x" data-cpd="' + i + '">×</button></div>';
        }).join('') : '<p class="q__s">مفيش كوبونات</p>') + '</div>';
      s.body.querySelector('#cp-add').onclick = function () {
        var c = (s.body.querySelector('#cp-c').value || '').trim().toUpperCase();
        var p = parseInt(s.body.querySelector('#cp-p').value || '0', 10);
        if (!c || !p) return toast('اكتب الكود والنسبة');
        var l = list.slice(); l.push({ c: c.slice(0, 20), p: Math.min(100, p) });
        lss('coupons', l); paint(); toast('اتضاف');
      };
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-cpd]'), function (b) {
        b.onclick = function () { var l = list.slice(); l.splice(parseInt(b.dataset.cpd, 10), 1); lss('coupons', l); paint(); };
      });
    }
    paint();
  });

  /* ================= 189 إحالة ================= */
  reg(189, 'إحالة', 'إدارة الأبلكيشن', function () {
    var s = sheet('إحالة', 'كل عميل يجيب عميل بكود');
    function refs() { return ls('refs', {}); }
    function paint() {
      var r = refs();
      s.body.innerHTML = '<div class="card"><p class="card__t">أكواد الإحالة</p>' +
        '<input id="rf-n" type="text" placeholder="اسم العميل" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px" />' +
        '<button class="add" id="rf-add" style="margin-top:10px">اعمل كود</button>' +
        '<p class="f2hint">الكود بيتعمل من اسم العميل. لما حد جديد يدخل بكوده، سجّلها هنا +1.</p></div>' +
        '<div class="card"><p class="card__t">المسجلين (' + nf.format(Object.keys(r).length) + ')</p>' +
        (Object.keys(r).length ? Object.keys(r).map(function (k) {
          return '<div class="f2row"><span class="f2row__b">' + esc(k) + ' · ' + nf.format(r[k]) + ' إحالة</span><button class="f2row__x" data-rf="' + esc(k) + '">+1</button></div>';
        }).join('') : '<p class="q__s">مفيش حد لسه</p>') + '</div>';
      s.body.querySelector('#rf-add').onclick = function () {
        var n = (s.body.querySelector('#rf-n').value || '').trim();
        if (!n) return;
        var key = (n.slice(0, 6).toUpperCase().replace(/\s/g, '') + '-' + Math.floor(Math.random() * 900 + 100));
        var m = refs(); m[key] = 0; lss('refs', m); paint(); toast(key);
      };
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-rf]'), function (b) {
        b.onclick = function () { var m = refs(); m[b.dataset.rf] = (m[b.dataset.rf] || 0) + 1; lss('refs', m); paint(); };
      });
    }
    paint();
  });

  /* ================= 190 تقييم عميل ================= */
  reg(190, 'تقييم عميل', 'إدارة الأبلكيشن', function () {
    var s = sheet('تقييم عميل', 'سجّل رأي كل عميل');
    function rate() { return ls('ratings', []); }
    function paint() {
      var list = rate();
      s.body.innerHTML = '<div class="card"><p class="card__t">تقييم جديد</p>' +
        '<input id="rt-n" type="text" placeholder="اسم العميل" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px" />' +
        '<div class="f2sw" style="margin-top:8px">' + [1, 2, 3, 4, 5].map(function (i) { return '<button data-rt="' + i + '">' + i + ' ★</button>'; }).join('') + '</div>' +
        '<p class="f2hint">دوس على النجوم بعد ما تكتب الاسم.</p></div>' +
        '<div class="card"><p class="card__t">التقييمات (' + nf.format(list.length) + ')</p>' +
        (list.length ? list.slice().reverse().map(function (x) {
          return '<div class="nrow"><div class="nrow__t">' + esc(x.n) + ' — ' + '★'.repeat(x.r) + '</div><div class="nrow__m"><span>' + esc(ago(x.at)) + '</span></div></div>';
        }).join('') : '<p class="q__s">مفيش تقييمات</p>') + '</div>';
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-rt]'), function (b) {
        b.onclick = function () {
          var n = (s.body.querySelector('#rt-n').value || '').trim();
          if (!n) return toast('اكتب اسم العميل');
          var l = list.slice(); l.push({ n: n.slice(0, 40), r: parseInt(b.dataset.rt, 10), at: new Date().toISOString() });
          lss('ratings', l); paint(); toast('اتسجل');
        };
      });
    }
    paint();
  });

  /* ================= 191 ردود أذكى ================= */
  reg(191, 'ردود أذكى', 'ذكاء', function () {
    var s = sheet('ردود أذكى', 'اقتراحات من كلامكم انتو');
    var mine = S.msgs.filter(function (m) { return m.kind === 'text' && m.body && m.body.length < 40; });
    var freq = {};
    mine.forEach(function (m) { var k = m.body.trim(); freq[k] = (freq[k] || 0) + 1; });
    var top = Object.keys(freq).sort(function (a, b) { return freq[b] - freq[a]; }).slice(0, 8);
    s.body.innerHTML = '<div class="card"><p class="card__t">أكتر حاجة بتقولوها</p>' +
      (top.length ? top.map(function (t, i) { return '<button class="add" data-sg="' + i + '" style="display:block;width:100%;text-align:right;margin-top:8px">' + esc(t) + ' <span style="color:var(--ink2);font-size:10px">×' + nf.format(freq[t]) + '</span></button>'; }).join('') : '<p class="q__s">لسه مفيش كلام كفاية</p>') +
      '<p class="f2hint">الاقتراحات دي من رسايلكم انتو، مش من خدمة برّه.</p></div>';
    Array.prototype.forEach.call(s.body.querySelectorAll('[data-sg]'), function (b) {
      b.onclick = function () { send(top[parseInt(b.dataset.sg, 10)]).then(function () { toast('اتبعت'); }); };
    });
  });

  /* ================= 192 ترتيب المهم ================= */
  function stars() { return (S.kv && S.kv.stars && S.kv.stars.list) || []; }
  reg(192, 'ترتيب المهم', 'ذكاء', function () {
    var s = sheet('ترتيب المهم', 'علّم الرسايل المهمة');
    function paint() {
      var st = stars();
      var list = S.msgs.slice(-40).reverse();
      s.body.innerHTML = '<div class="card"><p class="card__t">المهم (' + nf.format(st.length) + ')</p>' +
        (st.length ? st.slice().reverse().map(function (x, i) {
          return '<div class="f2row"><span class="f2row__b" style="white-space:normal">' + esc(x.t) + '</span><button class="f2row__x" data-std="' + esc(x.id) + '">×</button></div>';
        }).join('') : '<p class="q__s">مفيش رسايل معلّمة</p>') + '</div>' +
        '<div class="card"><p class="card__t">آخر الرسايل</p>' + rows(list, function (m) { return (st.some(function (x) { return x.id === m.id; }) ? '⭐ ' : '') + who(m) + ': ' + txtOf(m); }) + '</div>';
      wire(Array.prototype.slice.call(s.body.querySelectorAll('.card'))[1], list, function (m) {
        var cur = stars().slice();
        if (cur.some(function (x) { return x.id === m.id; })) cur = cur.filter(function (x) { return x.id !== m.id; });
        else cur.push({ id: m.id, t: txtOf(m).slice(0, 100), at: m.created_at });
        setKv('stars', { list: cur }).then(function (ok) { if (ok) paint(); });
      });
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-std]'), function (b) {
        b.onclick = function () {
          var cur = stars().filter(function (x) { return x.id !== b.dataset.std; });
          setKv('stars', { list: cur }).then(function () { paint(); });
        };
      });
    }
    paint();
  });

  /* ================= 193 تذكير مهمة ================= */
  function tasks() { return (S.kv && S.kv.tasks && S.kv.tasks.list) || []; }
  reg(193, 'تذكير مهمة', 'ذكاء', function () {
    var s = sheet('تذكير مهمة', 'مهمة ووقتها، والأبلكيشن يفكّرك');
    function paint() {
      var list = tasks();
      s.body.innerHTML = '<div class="card"><p class="card__t">مهمة جديدة</p>' +
        '<input id="tk-t" type="text" placeholder="المهمة" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px" />' +
        '<input id="tk-a" type="datetime-local" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px;margin-top:8px" />' +
        '<button class="add" id="tk-add" style="margin-top:10px">ضيف</button>' +
        '<p class="f2hint">التنبيه بيظهر جوه الأبلكيشن لما يكون مفتوح. مفيش إشعار من السيرفر.</p></div>' +
        '<div class="card"><p class="card__t">المهام (' + nf.format(list.filter(function (x) { return !x.done; }).length) + ' مفتوحة)</p>' +
        (list.length ? list.map(function (x, i) {
          return '<div class="f2row"><span class="f2row__b" style="white-space:normal;' + (x.done ? 'opacity:.55;text-decoration:line-through' : '') + '">' + esc(x.t) + '<br><span style="font-size:10.5px;color:var(--ink2)">' + esc(new Date(x.at).toLocaleString('ar-EG')) + '</span></span>' +
            '<button class="f2row__x" data-tkd="' + i + '">' + (x.done ? '↺' : '✓') + '</button></div>';
        }).join('') : '<p class="q__s">مفيش مهام</p>') + '</div>';
      s.body.querySelector('#tk-add').onclick = function () {
        var t = (s.body.querySelector('#tk-t').value || '').trim();
        var at = s.body.querySelector('#tk-a').value;
        if (!t || !at) return toast('اكتب المهمة والوقت');
        var l = list.slice(); l.push({ t: t.slice(0, 90), at: new Date(at).toISOString(), done: false });
        setKv('tasks', { list: l }).then(function (ok) { if (ok) { paint(); toast('اتضافت'); } });
      };
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-tkd]'), function (b) {
        b.onclick = function () { var l = list.slice(); var i = parseInt(b.dataset.tkd, 10); l[i].done = !l[i].done; setKv('tasks', { list: l }).then(paint); };
      });
    }
    paint();
  });
  setInterval(function () {
    if (!S.ready) return;
    var l = tasks();
    var now = Date.now(), changed = false;
    l.forEach(function (x) {
      if (x.done || x.fired || new Date(x.at).getTime() > now) return;
      x.fired = true; changed = true;
      toast('⏰ ' + x.t);
    });
    if (changed) setKv('tasks', { list: l });
  }, 30000);

  /* ================= 194 رسالة لموعد ================= */
  reg(194, 'رسالة لموعد', 'ذكاء', function () {
    var s = sheet('رسالة لموعد', 'حوّل كلامكم لموعد في تقويمك');
    var list = S.msgs.slice(-30).reverse();
    s.body.innerHTML = '<div class="card"><p class="card__t">اختار رسالة فيها موعد</p>' +
      (list.length ? rows(list, function (m) { return who(m) + ': ' + txtOf(m); }) : '<p class="q__s">مفيش رسايل</p>') +
      '<p class="f2hint">هيتنزّل ملف موعد (ics) تفتحه في تقويم الموبايل. الموعد بتحطه انت — مفيش قراءة تلقائية للتاريخ من الكلام.</p></div>';
    wire(s.body, list, function (m) {
      ask('اسم الموعد', txtOf(m).slice(0, 60)).then(function (title) {
        if (!title) return;
        ask('التاريخ والوقت زي 2026-12-20 19:00', '').then(function (when) {
          if (!when) return;
          var d = new Date(when.replace(' ', 'T'));
          if (isNaN(d.getTime())) return toast('الصيغة مش مفهومة');
          var dt = d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
          var ics = 'BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//beina//ar//EN\nBEGIN:VEVENT\nUID:' + Date.now() + '@beina\nDTSTAMP:' + dt + '\nDTSTART:' + dt + '\nSUMMARY:' + title.replace(/[\n,]/g, ' ') + '\nDESCRIPTION:' + txtOf(m).replace(/[\n,]/g, ' ') + '\nEND:VEVENT\nEND:VCALENDAR';
          downloadBlob(new Blob([ics], { type: 'text/calendar' }), 'beina-event.ics');
          toast('اتنزّل — افتحه في التقويم');
        });
      });
    });
  });

  /* ================= 195 ملخص أسبوعي ================= */
  reg(195, 'ملخص أسبوعي', 'ذكاء', function () {
    var week = S.msgs.filter(function (m) { return Date.now() - new Date(m.created_at).getTime() < 7 * 86400000; });
    var t = week.filter(function (m) { return m.kind === 'text'; }).length;
    var p = week.filter(function (m) { return m.kind === 'photo' || m.kind === 'video'; }).length;
    var v = week.filter(function (m) { return m.kind === 'voice'; }).length;
    var mine = week.filter(function (m) { return m.sender === S.uid; }).length;
    var s = sheet('ملخص أسبوعي', 'آخر ٧ أيام');
    var text = 'الأسبوع ده: ' + t + ' رسالة، ' + p + ' صورة، ' + v + ' فويس. أنا بعت ' + mine + ' والتاني ' + (week.length - mine) + '.';
    s.body.innerHTML = '<div class="card"><p class="card__t">الملخص</p><p class="q__s">' + esc(text) + '</p>' +
      '<button class="add" id="wk-send">ابعته في الشات</button></div>';
    s.body.querySelector('#wk-send').onclick = function () { send(text).then(function () { toast('اتبعت'); }); };
  });

  /* ================= 196 ترجمة فورية ================= */
  reg(196, 'ترجمة فورية', 'ذكاء', function () {
    var s = sheet('ترجمة', 'ترجمة رسالة بلينك جوجل ترانسليت');
    var list = S.msgs.slice(-30).reverse();
    s.body.innerHTML = '<div class="card"><p class="card__t">اختار رسالة</p>' +
      (list.length ? rows(list, function (m) { return who(m) + ': ' + txtOf(m); }) : '<p class="q__s">مفيش رسايل</p>') +
      '<p class="f2hint">الترجمة بتفتح في جوجل ترانسليت برّه الأبلكيشن. مفيش ترجمة جوه الأبلكيشن من غير خدمة مدفوعة.</p></div>';
    wire(s.body, list, function (m) {
      var txt = (m.body || '').trim();
      if (!txt) return toast('الرسالة دي مش نص');
      window.open('https://translate.google.com/?sl=ar&tl=en&text=' + encodeURIComponent(txt), '_blank');
    });
  });

  /* ================= 197 تصحيح إملائي ================= */
  var FIX = [['انا', 'أنا'], ['انت', 'انت'], ['انتي', 'انتي'], ['مش عارف', 'مش عارف'], ['حبيبتي', 'حبيبتي'], ['ان شاء الله', 'إن شاء الله'], ['بكره', 'بكرة'], ['دلوقتي', 'دلوقتي'], ['اكيد', 'أكيد'], ['طيب', 'طيب']];
  reg(197, 'تصحيح إملائي', 'ذكاء', function () {
    var s = sheet('تصحيح إملائي', 'تنضيف سريع للكلام قبل ما يتبعت');
    s.body.innerHTML = '<div class="card"><p class="card__t">النص</p>' +
      '<textarea id="fx2-in" rows="4" placeholder="الصق أو اكتب الكلام" style="width:100%;border:1px solid var(--line);border-radius:14px;padding:12px;font-size:15px"></textarea>' +
      '<button class="add" id="fx2-go" style="margin-top:10px">صحّح</button>' +
      '<p class="q__s" id="fx2-out" style="margin-top:10px"></p>' +
      '<button class="add" id="fx2-send">ابعت المصحح</button>' +
      '<p class="f2hint">تصحيح بسيط لقواعد شائعة (همزات، مسافات، تكرار حروف). مش مدقق لغوي كامل.</p></div>';
    s.body.querySelector('#fx2-go').onclick = function () {
      var v = (s.body.querySelector('#fx2-in').value || '');
      v = v.replace(/\s+/g, ' ').replace(/\s+([،.!؟])/g, '$1').trim();
      FIX.forEach(function (p) { v = v.split(p[0]).join(p[1]); });
      s.body.querySelector('#fx2-out').textContent = v;
    };
    s.body.querySelector('#fx2-send').onclick = function () {
      var v = s.body.querySelector('#fx2-out').textContent;
      if (!v) return toast('صحّح الأول');
      send(v).then(function () { toast('اتبعت'); });
    };
  });

  /* ================= 198 اقتراح أغنية ================= */
  var MOODS = {
    'مبسوط': ['أغاني فرح عربي', 'happy arabic songs 2026'],
    'زعلان': ['أغاني حزينة عربي', 'sad arabic songs'],
    'مشتاق': ['أغاني شوق عربي', 'arabic love songs'],
    'رومانسي': ['أغاني رومانسية عربي', 'romantic arabic songs'],
    'مشغول': ['موسيقى هادية للشغل', 'lofi arabic']
  };
  reg(198, 'اقتراح أغنية', 'ذكاء', function () {
    var s = sheet('اقتراح أغنية', 'حسب المزاج');
    function paint(mood) {
      var m = mood || Object.keys(MOODS)[0];
      var q = MOODS[m][0];
      s.body.innerHTML = '<div class="card"><p class="card__t">المزاج</p><div class="f2sw">' +
        Object.keys(MOODS).map(function (k) { return '<button data-md="' + esc(k) + '" class="' + (k === m ? 'on' : '') + '">' + esc(k) + '</button>'; }).join('') + '</div>' +
        '<p class="q__s" style="margin-top:12px">اقتراح: ' + esc(q) + '</p>' +
        '<div class="act"><button class="act__b" id="md-open">افتح يوتيوب</button><button class="act__b" id="md-send">ابعتها</button></div></div>';
      Array.prototype.forEach.call(s.body.querySelectorAll('[data-md]'), function (b) { b.onclick = function () { paint(b.dataset.md); }; });
      s.body.querySelector('#md-open').onclick = function () { window.open('https://www.youtube.com/results?search_query=' + encodeURIComponent(q), '_blank'); };
      s.body.querySelector('#md-send').onclick = function () { send('اسمع دي، حاسة تنفع لمزاجك: ' + q).then(function () { toast('اتبعت'); }); };
    }
    paint();
  });

  /* ================= 199 اقتراح صورة ================= */
  reg(199, 'اقتراح صورة', 'ذكاء', function () {
    var s = sheet('اقتراح صورة', 'صورة من ذكرياتكم للنهارده');
    var list = photoOnly();
    if (!list.length) { s.body.innerHTML = '<p class="f2hint">محتاجين صور الأول.</p>'; return; }
    function paint() {
      var m = list[Math.floor(Math.random() * list.length)];
      s.body.innerHTML = '<div class="card"><p class="card__t">' + esc(ago(m.created_at)) + '</p>' +
        '<div class="shot" style="margin:8px 0"><img data-mp="' + esc(m.media_path) + '" alt="" /></div>' +
        '<p class="q__s">' + esc(txtOf(m)) + '</p>' +
        '<div class="act"><button class="act__b" id="p19-new">واحدة تانية</button><button class="act__b" id="p19-send">ابعتها</button></div></div>';
      B.fillImgs(s.body);
      s.body.querySelector('#p19-new').onclick = paint;
      s.body.querySelector('#p19-send').onclick = function () { send('فاكرة الصورة دي؟ ♥').then(function () { toast('اتبعت'); }); };
    }
    paint();
  });

  /* ================= 200 تحليل الكلام ================= */
  reg(200, 'تحليل الكلام', 'ذكاء', function () {
    var mine = S.msgs.filter(function (m) { return m.sender === S.uid; }).length;
    var theirs = S.msgs.length - mine;
    var hours = {};
    S.msgs.forEach(function (m) { var h = new Date(m.created_at).getHours(); hours[h] = (hours[h] || 0) + 1; });
    var topH = Object.keys(hours).sort(function (a, b) { return hours[b] - hours[a]; })[0];
    var days = {};
    S.msgs.forEach(function (m) { var d = new Date(m.created_at).toLocaleDateString('ar-EG', { weekday: 'long' }); days[d] = (days[d] || 0) + 1; });
    var topD = Object.keys(days).sort(function (a, b) { return days[b] - days[a]; })[0];
    var words = {};
    S.msgs.forEach(function (m) {
      if (!m.body || m.kind !== 'text') return;
      m.body.split(/\s+/).forEach(function (w) { if (w.length > 3) words[w] = (words[w] || 0) + 1; });
    });
    var topW = Object.keys(words).sort(function (a, b) { return words[b] - words[a]; }).slice(0, 5);
    var s = sheet('تحليل الكلام', 'مين بيبعت أكتر وامتى');
    s.body.innerHTML = '<div class="card"><p class="card__t">مين بيبعت أكتر</p>' +
      '<p class="q__s">انت: ' + nf.format(mine) + '<br>' + esc((S.partner && S.partner.name) || 'التاني') + ': ' + nf.format(theirs) + '</p></div>' +
      '<div class="card"><p class="card__t">امتى بتتكلموا</p>' +
      '<p class="q__s">' + (topH !== undefined ? 'أكتر ساعة: ' + nf.format(parseInt(topH, 10)) + ':00' : 'مفيش داتا') + '<br>' +
      (topD ? 'أكتر يوم: ' + esc(topD) : '') + '</p></div>' +
      '<div class="card"><p class="card__t">كلمات متكررة</p><p class="q__s">' +
      (topW.length ? topW.map(function (w) { return esc(w) + ' (' + nf.format(words[w]) + ')'; }).join(' · ') : 'مفيش') + '</p></div>';
  });
})();
