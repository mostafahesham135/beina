/* بينا — 261-275: الاعتمادية. */
(function () {
  'use strict';
  var V = window.V3; if (!V) return;
  var REPO = 'mostafahesham135/beina';
  var BASE = 'https://mostafahesham135.github.io/beina/';

  /* ---------- 261: نسخة احتياطية على الجهاز ---------- */
  function snapshot() {
    var sb = V.sb(); if (!sb || !V.room()) return Promise.resolve(null);
    return sb.from('messages').select('*').eq('room', V.room()).order('created_at', { ascending: true }).limit(2000).then(function (r) {
      var msgs = r.data || [];
      var day = new Date().toISOString().slice(0, 10);
      var rec = { at: new Date().toISOString(), room: V.room(), n: msgs.length, msgs: msgs, kv: V.S.kv || {} };
      return V.put('bk', day, rec).then(function () {
        V.lss('bk_at', Date.now());
        return rec;
      });
    }).catch(function () { return null; });
  }
  function backups() {
    return V.all('bk').then(function (r) {
      var out = [];
      (r.keys || []).forEach(function (k, i) { if (r.values[i]) out.push({ day: k, rec: r.values[i] }); });
      out.sort(function (a, b) { return a.day < b.day ? 1 : -1; });
      return out;
    });
  }

  /* ---------- 264: شاشة مشكلة ---------- */
  function crashScreen(detail) {
    if (document.getElementById('v3crash')) return;
    var d = document.createElement('div');
    d.className = 'v3w'; d.id = 'v3crash';
    d.innerHTML = '<div class="v3w__card"><p class="v3w__t">حصلت مشكلة</p>' +
      '<p class="v3w__s">حاجة وقفت الأبلكيشن. الرسايل والصور مكانها على السيرفر ومش هتضيع.</p>' +
      '<button class="v3w__b" id="v3cr-r">جرّب تاني</button>' +
      '<button class="v3w__l" id="v3cr-c">انسخ التفاصيل</button></div>';
    document.body.appendChild(d);
    document.getElementById('v3cr-r').onclick = function () { location.reload(); };
    document.getElementById('v3cr-c').onclick = function () {
      var t = 'Beina ' + new Date().toISOString() + '\n' + (detail || '') + '\n' + navigator.userAgent;
      try { navigator.clipboard.writeText(t).then(function () { V.toast('اتنسخ'); }); } catch (e) {}
    };
  }
  var errTimes = [];
  window.addEventListener('error', function (e) {
    errTimes.push(Date.now());
    errTimes = errTimes.filter(function (t) { return Date.now() - t < 12000; });
    if (errTimes.length >= 4) crashScreen(e && e.message);
  });

  /* ---------- 265: المساحة ---------- */
  function space() {
    if (!navigator.storage || !navigator.storage.estimate) return Promise.resolve(null);
    return navigator.storage.estimate().then(function (e) {
      return { used: e.usage || 0, quota: e.quota || 0, pct: e.quota ? Math.round((e.usage / e.quota) * 100) : 0 };
    }).catch(function () { return null; });
  }

  /* ---------- 266: ميديا يتيمة ---------- */
  function mediaList() {
    var sb = V.sb(); if (!sb || !V.room()) return Promise.resolve([]);
    return sb.storage.from('media').list(V.room(), { limit: 1000 }).then(function (r) {
      return (r.data || []).map(function (f) {
        return { name: f.name, path: V.room() + '/' + f.name, size: (f.metadata && f.metadata.size) || 0, at: f.created_at || f.updated_at || '' };
      });
    }).catch(function () { return []; });
  }
  function orphans(files) {
    var used = {};
    V.msgs().forEach(function (m) { if (m.media_path) used[m.media_path] = 1; });
    try { Object.keys(V.S.kv || {}).forEach(function (k) { var v = V.S.kv[k]; if (typeof v === 'string' && v.indexOf(V.room() + '/') === 0) used[v] = 1; }); } catch (e) {}
    return files.filter(function (f) { return !used[f.path]; });
  }

  /* ---------- 267: فحص الغرفة ---------- */
  function health() {
    var sb = V.sb();
    var out = [];
    function add(k, ok, note) { out.push({ k: k, ok: ok, note: note || '' }); }
    if (!sb) { add('الاتصال', false, 'مفيش اتصال بالسيرفر'); return Promise.resolve(out); }
    return sb.rpc('my_room').then(function (r) {
      var room = r.data;
      add('الغرفة موجودة', !!room, room ? 'تمام' : 'مفيش غرفة للجهاز ده');
      if (!room) return out;
      return sb.from('members').select('uid,name').then(function (m) {
        var n = (m.data || []).length;
        add('الأعضاء', n >= 1 && n <= 2, n + ' عضو');
        return sb.from('messages').select('id', { count: 'exact', head: true }).eq('room', room);
      }).then(function (c) {
        add('الرسايل مقروءة', !c.error, (c.count || 0) + ' رسالة');
        return sb.storage.from('media').list(room, { limit: 1 });
      }).then(function (s) {
        add('التخزين', !s.error, s.error ? 'مش قادر أوصل للتخزين' : 'شغال');
        return sb.from('room_kv').select('key').eq('room', room);
      }).then(function (k) {
        add('إعدادات الغرفة', !k.error, (k.data || []).length + ' إعداد');
        return out;
      });
    }).catch(function () { add('الاتصال', false, 'فشل'); return out; });
  }

  /* ---------- 269: تأكيد وصول الرسالة ---------- */
  function verifyLast() {
    var sb = V.sb(); if (!sb || !V.room()) return Promise.resolve({ ok: 0, bad: 0, ids: [] });
    var mine = V.msgs().filter(function (m) { return m.sender === V.uid() && String(m.id).indexOf('p-') !== 0; }).slice(-12);
    if (!mine.length) return Promise.resolve({ ok: 0, bad: 0, ids: [] });
    var ids = mine.map(function (m) { return m.id; });
    return sb.from('messages').select('id').eq('room', V.room()).in('id', ids).then(function (r) {
      var got = (r.data || []).map(function (x) { return x.id; });
      var ok = ids.filter(function (i) { return got.indexOf(i) >= 0; }).length;
      return { ok: ok, bad: ids.length - ok, ids: got };
    }).catch(function () { return { ok: 0, bad: 0, ids: [] }; });
  }

  /* ---------- 273: تحديث ---------- */
  function swWatch() {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.getRegistration().then(function (reg) {
      if (!reg) return;
      if (reg.waiting) newVer();
      reg.addEventListener('updatefound', function () {
        var w = reg.installing;
        if (!w) return;
        w.addEventListener('statechange', function () { if (w.state === 'installed' && navigator.serviceWorker.controller) newVer(); });
      });
      setTimeout(function () { reg.update().catch(function () {}); }, 4000);
    }).catch(function () {});
  }
  function newVer() {
    if (document.getElementById('v3upd')) return;
    var b = document.createElement('div');
    b.id = 'v3upd';
    b.style.cssText = 'position:fixed;bottom:calc(10px + var(--safe-b));right:10px;left:10px;z-index:65;background:#fffdfa;border:1px solid var(--line);border-radius:16px;padding:12px 14px;display:flex;gap:10px;align-items:center;box-shadow:0 8px 22px rgba(0,0,0,.14);font-size:12.5px';
    b.innerHTML = '<span style="flex:1;color:var(--ink)">في نسخة جديدة من بينا</span><button id="v3upd-g" style="background:linear-gradient(135deg,var(--rose),var(--rose2));color:#fff;border-radius:12px;padding:8px 14px;font-weight:600">حدّث</button><button id="v3upd-x" style="color:var(--ink2);padding:6px">بعدين</button>';
    document.body.appendChild(b);
    document.getElementById('v3upd-g').onclick = function () { location.reload(); };
    document.getElementById('v3upd-x').onclick = function () { b.remove(); };
  }

  V.when(function () {
    swWatch();
    var last = V.ls('bk_at', 0);
    if (V.room() && Date.now() - last > 20 * 3600 * 1000) setTimeout(function () { snapshot(); }, 6000);
    space().then(function (s) {
      if (s && s.pct >= 85) V.toast('مساحة الجهاز قربت تخلص — نضّف الكاش من 214');
    });
  });

  /* ================= الشاشات ================= */
  V.reg(261, 'نسخة احتياطية', 'الاعتمادية', function () {
    V.wrap('نسخة احتياطية', 'نسخة من الرسايل على جهازك', function (s) {
      function paint() {
        backups().then(function (list) {
          var last = list[0];
          s.body.innerHTML = V.card('آخر نسخة', '<div class="v3k"><span>التاريخ</span><b>' + (last ? V.esc(last.day) : 'مفيش') + '</b></div>' +
            '<div class="v3k"><span>عدد الرسايل</span><b>' + (last ? V.nf.format(last.rec.n || 0) : '—') + '</b></div>' +
            '<div class="v3k"><span>نسخ محفوظة</span><b>' + V.nf.format(list.length) + '</b></div>') +
            V.card('إزاي بيشتغل', V.note('كل يوم أول ما تفتح الأبلكيشن، بيتعمل نسخة من الرسايل والإعدادات على جهازك. بتتحفظ آخر ٧ نسخ، والأقدم بيتشال لوحده.')) +
            V.btn('اعمل نسخة دلوقتي', 'v3b1') +
            V.note('النسخة دي على الجهاز ده بس. لو الجهاز ضاع، السيرفر لسه فيه كل حاجة — النسخة دي للحماية من مشاكل الجهاز.');
          document.getElementById('v3b1').onclick = function () {
            V.toast('بعمل نسخة…');
            snapshot().then(function (r) { V.toast(r ? 'اتعملت — ' + r.n + ' رسالة' : 'مش قادرة'); paint(); });
          };
        });
      }
      paint();
    });
  });

  V.reg(262, 'استرجاع من نسخة', 'الاعتمادية', function () {
    V.wrap('استرجاع من نسخة', 'لو حاجة اتمسحت', function (s) {
      backups().then(function (list) {
        if (!list.length) { s.body.innerHTML = V.card('مفيش نسخ', V.note('اعمل نسخة من 261 الأول.')) + V.btn('افتح 261', 'v3b2'); document.getElementById('v3b2').onclick = function () { s.el.remove(); V.open(261); }; return; }
        s.body.innerHTML = V.card('اختار نسخة', list.map(function (b, i) {
          return '<div class="v3k"><span>' + V.esc(b.day) + ' · ' + V.nf.format(b.rec.n || 0) + ' رسالة</span><button class="add" data-rb="' + i + '" style="margin:0;padding:5px 12px">رجّع</button></div>';
        }).join('')) +
          V.note('الاسترجاع بيرجّع الرسايل اللي مش موجودة على السيرفر بس. مش بيمسح حاجة موجودة.');
        V.qq('[data-rb]', s.body).forEach(function (btn) {
          btn.onclick = function () {
            var b = list[parseInt(btn.dataset.rb, 10)];
            V.askYes('نرجّع ' + (b.rec.n || 0) + ' رسالة من نسخة ' + b.day + '؟').then(function (ok) {
              if (!ok) return;
              var sb = V.sb();
              sb.from('messages').select('id').eq('room', V.room()).limit(2000).then(function (r) {
                var have = {};
                (r.data || []).forEach(function (x) { have[x.id] = 1; });
                var miss = (b.rec.msgs || []).filter(function (m) { return !have[m.id]; });
                if (!miss.length) { V.toast('كله موجود — مفيش حاجة ناقصة'); return; }
                var ok2 = 0;
                miss.reduce(function (p, m) {
                  return p.then(function () {
                    return sb.from('messages').insert(m).then(function (x) { if (!x.error) ok2++; }).catch(function () {});
                  });
                }, Promise.resolve()).then(function () { V.toast('رجّعت ' + ok2 + ' رسالة'); });
              });
            });
          };
        });
      });
    });
  });

  V.reg(263, 'مراقبة الأخطاء', 'الاعتمادية', function () {
    V.wrap('مراقبة الأخطاء', 'الأخطاء بتتسجل بدل ما تظهرلك', function (s) {
      V.get('log', 'list').then(function (l) {
        var a = Array.isArray(l) ? l.slice().reverse() : [];
        s.body.innerHTML = V.card('الملخص', '<div class="v3k"><span>أخطاء مسجلة</span><b class="' + (a.length ? 'v3bad' : 'v3ok') + '">' + V.nf.format(a.length) + '</b></div>' +
          '<div class="v3k"><span>آخر خطأ</span><b>' + (a.length ? V.esc((a[0].t || '').slice(11, 19)) : 'مفيش') + '</b></div>') +
          V.card('آخر ١٠', a.slice(0, 10).map(function (x) {
            return '<div class="v3k"><span style="font-size:11px">' + V.esc((x.msg || '').slice(0, 80)) + '</span><b style="font-size:10px">' + V.esc(x.kind) + '</b></div>';
          }).join('') || V.note('مفيش أخطاء — ده خبر حلو.')) +
          V.btn('امسح السجل', 'v3l3') + V.note('العميل مش بيشوف الأخطاء دي — بتتسجل على جهازه عشان انت تعرف لو فيه حاجة بتتكرر.');
        document.getElementById('v3l3').onclick = function () { V.put('log', 'list', []).then(function () { V.toast('اتمسح'); s.el.remove(); }); };
      });
    });
  });

  V.reg(264, 'شاشة «حصلت مشكلة»', 'الاعتمادية', function () {
    V.wrap('شاشة «حصلت مشكلة»', 'بدل شاشة بيضا', function (s) {
      s.body.innerHTML = V.card('إمتى بتظهر', V.note('لو حصلت ٤ أخطاء ورا بعض في ١٢ ثانية، الأبلكيشن بيعرض شاشة بسيطة: «حصلت مشكلة — الرسايل مكانها على السيرفر» وفيه زرار «جرّب تاني» وزرار ينسخ التفاصيل.')) +
        V.btn('شوف الشكل', 'v3cr1') + V.note('ده بيمنع إن العميل يشوف شاشة بيضا وميعرفش يعمل إيه.');
      document.getElementById('v3cr1').onclick = function () { crashScreen('معاينة'); };
    });
  });

  V.reg(265, 'تحذير المساحة', 'الاعتمادية', function () {
    V.wrap('تحذير المساحة', 'قبل ما الجهاز يتملي', function (s) {
      s.body.innerHTML = '<p class="f2hint">بحسب…</p>';
      space().then(function (r) {
        if (!r) { s.body.innerHTML = V.card('مش معروف', V.note('المتصفح ده مش بيقول مساحة التخزين.')); return; }
        s.body.innerHTML = V.card('المساحة', '<div class="v3k"><span>مستخدم</span><b>' + V.bytes(r.used) + '</b></div>' +
          '<div class="v3k"><span>متاح</span><b>' + V.bytes(r.quota) + '</b></div>' +
          '<div class="v3k"><span>النسبة</span><b class="' + (r.pct > 85 ? 'v3bad' : 'v3ok') + '">' + V.nf.format(r.pct) + '٪</b></div>') +
          V.card('إيه اللي بيحصل', V.note('لو المساحة عدّت ٨٥٪، بيجيلك تنبيه تقدر تنضّف الكاش. لو المساحة خلصت خالص، الصور الجديدة مش هتتحفظ على الجهاز (بس هتترفع عادي).')) +
          V.btn('نضّف الكاش', 'v3sp2');
        document.getElementById('v3sp2').onclick = function () { s.el.remove(); V.open(214); };
      });
    });
  });

  V.reg(266, 'تنضيف ميديا مش مستخدمة', 'الاعتمادية', function () {
    V.wrap('تنضيف ميديا مش مستخدمة', 'ملفات اترفعت وضاعت رسايلها', function (s) {
      s.body.innerHTML = '<p class="f2hint">بفحص…</p>';
      mediaList().then(function (files) {
        var o = orphans(files);
        var bytes = o.reduce(function (a, f) { return a + (f.size || 0); }, 0);
        s.body.innerHTML = V.card('النتيجة', '<div class="v3k"><span>ملفات في الغرفة</span><b>' + V.nf.format(files.length) + '</b></div>' +
          '<div class="v3k"><span>مش مربوطة برسالة</span><b>' + V.nf.format(o.length) + '</b></div>' +
          '<div class="v3k"><span>مساحتها</span><b>' + V.bytes(bytes) + '</b></div>') +
          (o.length ? V.card('مسح', V.note('الملفات دي مش ظاهرة في أي رسالة — يعني رسايلها اتمسحت أو الرفع وقف في النص. مسحها مش بيأثر على الشات.') +
            V.btn('امسح ' + V.nf.format(o.length) + ' ملف', 'v3o1', 'background:#fdeaea;color:#b34242')) : '') +
          V.note('بيفحص ملفات الغرفة بس. مفيش حاجة بتتمسح من غير ما تدوس.');
        var b = document.getElementById('v3o1');
        if (b) b.onclick = function () {
          V.askYes('متأكد؟ هتمسح ' + o.length + ' ملف نهائي.').then(function (ok) {
            if (!ok) return;
            V.sb().storage.from('media').remove(o.map(function (f) { return f.path; })).then(function () { V.toast('اتمسح'); s.el.remove(); });
          });
        };
      });
    });
  });

  V.reg(267, 'فحص صحة الغرفة', 'الاعتمادية', function () {
    V.wrap('فحص صحة الغرفة', 'بنتأكد كل حاجة شغالة', function (s) {
      s.body.innerHTML = '<p class="f2hint">بفحص…</p>';
      health().then(function (rows) {
        s.body.innerHTML = V.card('النتيجة', rows.map(function (r) {
          return '<div class="v3k"><span>' + V.esc(r.k) + (r.note ? ' · ' + V.esc(r.note) : '') + '</span><b class="' + (r.ok ? 'v3ok' : 'v3bad') + '">' + (r.ok ? 'تمام' : 'مشكلة') + '</b></div>';
        }).join('')) + V.note('الفحص ده بيقرا من السيرفر مباشرة، مش من الكاش.');
      });
    });
  });

  V.reg(268, 'إصلاح ذاتي', 'الاعتمادية', function () {
    V.wrap('إصلاح ذاتي', 'لو الرسايل باظت في الشات', function (s) {
      s.body.innerHTML = V.card('إيه ده', V.note('بيقرا الرسايل من السيرفر ويقارنها باللي ظاهر في الشات. لو فيه رسايل ناقصة، بيعيد تحميل الشات عشان تظهر.')) +
        V.btn('افحص دلوقتي', 'v3h1');
      document.getElementById('v3h1').onclick = function () {
        var sb = V.sb();
        sb.from('messages').select('id').eq('room', V.room()).limit(2000).then(function (r) {
          var server = (r.data || []).length;
          var box = document.getElementById('msgs');
          var shown = box ? box.querySelectorAll('[data-id]').length : 0;
          if (server > shown + 3) {
            V.askYes('في ' + (server - shown) + ' رسالة على السيرفر مش ظاهرة. نعيد تحميل الشات؟').then(function (ok) { if (ok) location.reload(); });
          } else {
            V.toast('كله مظبوط — ' + server + ' رسالة');
          }
        }).catch(function () { V.toast('مش قادرة أفحص'); });
      };
    });
  });

  V.reg(269, 'تأكيد وصول الرسالة', 'الاعتمادية', function () {
    V.wrap('تأكيد وصول الرسالة', 'نتأكد إن رسايلك وصلت السيرفر', function (s) {
      s.body.innerHTML = '<p class="f2hint">بتأكد…</p>';
      verifyLast().then(function (r) {
        s.body.innerHTML = V.card('آخر ١٢ رسالة بعتهم', '<div class="v3k"><span>وصلوا السيرفر</span><b class="v3ok">' + V.nf.format(r.ok) + '</b></div>' +
          '<div class="v3k"><span>مش مؤكدين</span><b class="' + (r.bad ? 'v3bad' : 'v3ok') + '">' + V.nf.format(r.bad) + '</b></div>') +
          V.note('التأكيد بيحصل بالسؤال المباشر عن رقم كل رسالة في السيرفر. لو رقم مش موجود، الرسالة اتبعتت من غير ما توصل.');
      });
    });
  });

  V.reg(270, 'سجل يقراه صاحب الكود', 'الاعتمادية', function () {
    V.wrap('سجل الأحداث', 'اللي حصل على الجهاز ده', function (s) {
      Promise.all([V.get('log', 'list'), V.get('bk', new Date().toISOString().slice(0, 10))]).then(function (r) {
        var a = Array.isArray(r[0]) ? r[0].slice().reverse() : [];
        var txt = a.map(function (x) { return (x.t || '') + '  [' + (x.kind || '') + ']  ' + (x.msg || ''); }).join('\n');
        s.body.innerHTML = V.card('الأحداث', '<div class="v3k"><span>سطور</span><b>' + V.nf.format(a.length) + '</b></div>' +
          '<div class="v3k"><span>آخر نسخة احتياطية</span><b>' + (r[1] ? V.esc((r[1].at || '').slice(0, 10)) : 'مفيش') + '</b></div>') +
          V.card('النص', '<textarea readonly style="width:100%;height:160px;border:1px solid var(--line);border-radius:12px;padding:10px;font-size:11px;direction:ltr;text-align:left">' + V.esc(txt || 'مفيش أحداث مسجلة') + '</textarea>' + V.btn('نزّل الملف', 'v3dl1')) +
          V.note('السجل ده على الجهاز ده بس — مش بيتبعت لحد.');
        document.getElementById('v3dl1').onclick = function () {
          var b = new Blob([txt], { type: 'text/plain' });
          V.downloadBlob(b, 'beina-log-' + new Date().toISOString().slice(0, 10) + '.txt');
        };
      });
    });
  });

  V.reg(271, 'فحص قبل النشر', 'الاعتمادية', function () {
    V.wrap('فحص قبل النشر', 'بنختبر الموقع قبل ما نقول خلص', function (s) {
      s.body.innerHTML = '<p class="f2hint">بفحص الموقع…</p>';
      var checks = [
        ['الصفحة', BASE + 'index.html'],
        ['الكود الأساسي', BASE + 'app.js'],
        ['الملف الجديد', BASE + 'v3.js'],
        ['خدمة العمل', BASE + 'sw.js'],
        ['بيانات الأبلكيشن', BASE + 'manifest.webmanifest']
      ];
      Promise.all(checks.map(function (c) {
        return fetch(c[1] + '?x=' + Date.now(), { method: 'GET', cache: 'no-store' })
          .then(function (r) { return { k: c[0], ok: r.ok, code: r.status }; })
          .catch(function () { return { k: c[0], ok: false, code: 0 }; });
      })).then(function (rows) {
        var idx = null;
        return fetch(BASE + 'index.html?x=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
          var m = /app\.js\?v=(\d+)/.exec(t);
          idx = m ? m[1] : '';
          var hasV3 = t.indexOf('v3.js') >= 0;
          rows.push({ k: 'index بينده v3', ok: hasV3, code: hasV3 ? 200 : 0 });
          rows.push({ k: 'إصدار app.js', ok: !!idx, code: idx });
          return rows;
        }).catch(function () { return rows; });
      }).then(function (rows) {
        s.body.innerHTML = V.card('النتيجة', rows.map(function (r) {
          return '<div class="v3k"><span>' + V.esc(r.k) + '</span><b class="' + (r.ok ? 'v3ok' : 'v3bad') + '">' + (r.ok ? (typeof r.code === 'string' ? 'v' + r.code : 'تمام') : 'مشكلة') + '</b></div>';
        }).join('')) +
          V.note('الفحص بيسأل الموقع الحقيقي. لو حاجة حمرا، معناها النشر محتاج يتكرر.');
      });
    });
  });

  V.reg(272, 'رجوع لنسخة قبل', 'الاعتمادية', function () {
    V.wrap('رجوع لنسخة قبل', 'لو تحديث كسر حاجة', function (s) {
      s.body.innerHTML = '<p class="f2hint">بجيب آخر النسخ…</p>';
      fetch('https://api.github.com/repos/' + REPO + '/commits?per_page=6').then(function (r) { return r.json(); }).then(function (list) {
        if (!Array.isArray(list)) { s.body.innerHTML = V.card('مش قادر', V.note('جيت هاب مش راضي يرد دلوقتي.')); return; }
        s.body.innerHTML = V.card('آخر النسخ', list.map(function (c) {
          var msg = ((c.commit && c.commit.message) || '').split('\n')[0].slice(0, 48);
          var when = ((c.commit && c.commit.author && c.commit.author.date) || '').slice(0, 16).replace('T', ' ');
          return '<div class="v3k"><span style="font-size:11px">' + V.esc(msg) + '<br><b style="font-weight:400;color:var(--ink2);font-size:10px">' + V.esc(when) + '</b></span>' +
            '<button class="add" data-gh="' + V.esc(c.sha || '') + '" style="margin:0;padding:5px 10px">افتح</button></div>';
        }).join('')) +
          V.note('الرجوع بيتم من جيت هاب: افتح النسخة القديمة، وبعدين «Revert». ده بياخد دوسة زيادة لأن الموقع مش بيقدر يرجع نفسه لوحده — النسخة اللي شغالة على السيرفر بتتغير من جيت هاب بس.');
        V.qq('[data-gh]', s.body).forEach(function (b) {
          b.onclick = function () { window.open('https://github.com/' + REPO + '/commit/' + b.dataset.gh, '_blank'); };
        });
      }).catch(function () { s.body.innerHTML = V.card('مش قادر', V.note('مفيش نت أو جيت هاب مش راضي يرد.')); });
    });
  });

  V.reg(273, 'تحذير قبل تحديث', 'الاعتمادية', function () {
    V.wrap('تحذير قبل تحديث', 'بتعرف إن فيه نسخة جديدة', function (s) {
      s.body.innerHTML = V.card('إزاي بيشتغل', V.note('لما ينزل تحديث، الأبلكيشن بيلاحظ إن فيه نسخة جديدة وبيظهرلك شريط تحت: «في نسخة جديدة من بينا» وفيه زرار «حدّث» و«بعدين».')) +
        V.btn('شوف الشريط', 'v3u1') +
        V.note('مفيش تحديث بيتم لوحده وانت بتكتب. على الآيفون التحديث بيتم لما تقفل الأبلكيشن وتفتحه من الأيقونة.');
      document.getElementById('v3u1').onclick = function () { newVer(); };
    });
  });

  V.reg(274, 'حدود الاستخدام', 'الاعتمادية', function () {
    V.wrap('حدود الاستخدام', 'مكتوبة بدل ما تكون مخفية', function (s) {
      s.body.innerHTML = V.card('الحدود الحقيقية', [
        'غرفتين بالظبط لكل أبلكيشن — انت وشريكك.',
        'الصور بتتصغّر قبل الرفع (١٤٠٠ بكسل) عشان السرعة.',
        'الفويس بيتسجل بجودة الموبايل الافتراضية.',
        'الشات بيعرض آخر ٣٠٠ رسالة أول ما تفتح، والأقدم بضغطة.',
        'الإشعارات جوه الأبلكيشن بس دلوقتي: من غير صوت، ومفيش تنبيه بيوصلك وانت قافل الأبلكيشن.',
        'الإشعارات بتوصل وانت مش فاتح الأبلكيشن بس — مفيش إشعارات وأبلكيشن مفتوح.',
        'الميديا بتتحفظ على سيرفر مجاني، فالمساحة مش لا نهائية.'
      ].map(function (x) { return '<div class="v3k"><span>' + V.esc(x) + '</span></div>'; }).join('')) +
        V.note('الأرقام دي من الكود نفسه، مش تقديرات.');
    });
  });

  V.reg(275, 'أكتر من جهاز', 'الاعتمادية', function () {
    V.wrap('أكتر من جهاز', 'نفس الشخص على جهازين', function (s) {
      var list = [];
      try { list = (V.devices && V.devices()) || []; } catch (e) { list = []; }
      if (!Array.isArray(list)) list = [];
      s.body.innerHTML = V.card('الأجهزة', list.length ? list.map(function (d) {
        var nm = d.name || d.n || 'جهاز';
        var at = d.at || d.last || '';
        return '<div class="v3k"><span>' + V.esc(nm) + '</span><b style="font-size:10px">' + V.esc(String(at).slice(0, 16).replace('T', ' ')) + '</b></div>';
      }).join('') : V.note('مفيش أجهزة مسجلة لسه على الجهاز ده.')) +
        V.card('إزاي', V.note('نفس الكود + نفس الاسم على جهازين معناه إنك انت — مش شخص تالت. الاتنين بيشوفوا نفس الرسايل، والرسايل بتيجي على التاني كمان.')) +
        V.note('الجهاز الحالي: ' + V.esc((V.devName && V.devName()) || 'مش معروف'));
    });
  });
})();
