/* بينا — 276-290: البيع والنمو. الأرقام والأسعار بيدخلها صاحب الأبلكيشن بنفسه. */
(function () {
  'use strict';
  var V = window.V3; if (!V) return;
  var APP = 'https://mostafahesham135.github.io/beina/';
  var SELL = APP + 'sell-page.html';
  var PHONE = '201212332353';

  function ledger() { try { return JSON.parse(localStorage.getItem('v3_ledger') || '[]'); } catch (e) { return []; } }
  function saveLedger(a) { try { localStorage.setItem('v3_ledger', JSON.stringify(a)); } catch (e) {} }
  function price(k, d) { return V.ls('price_' + k, d || ''); }

  /* ---------- صورة قابلة للمشاركة ---------- */
  function card(title, lines, foot) {
    var W = 1080, H = 1350;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d');
    var grd = g.createLinearGradient(0, 0, W, H);
    grd.addColorStop(0, '#fdf7f1'); grd.addColorStop(.6, '#f6e7e6'); grd.addColorStop(1, '#f0d8dc');
    g.fillStyle = grd; g.fillRect(0, 0, W, H);
    g.fillStyle = '#b3566a'; g.font = '700 92px "Amiri",serif'; g.textAlign = 'center';
    g.fillText('بينا', W / 2, 170);
    g.font = '600 54px "IBM Plex Sans Arabic",sans-serif'; g.fillStyle = '#8d3d4e';
    g.fillText(title, W / 2, 280);
    g.font = '400 40px "IBM Plex Sans Arabic",sans-serif'; g.fillStyle = '#2e2622';
    lines.forEach(function (l, i) { g.fillText(l, W / 2, 400 + i * 78); });
    if (foot) { g.font = '400 34px "IBM Plex Sans Arabic",sans-serif'; g.fillStyle = '#7d6b63'; g.fillText(foot, W / 2, H - 110); }
    g.font = '400 30px "IBM Plex Sans Arabic",sans-serif'; g.fillStyle = '#8d3d4e';
    g.fillText('mostafahesham135.github.io/beina', W / 2, H - 50);
    return new Promise(function (res) { c.toBlob(res, 'image/jpeg', 0.9); });
  }
  function shareImg(blob, name) {
    var file = null;
    try { file = new File([blob], name, { type: 'image/jpeg' }); } catch (e) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], text: 'بينا' }).catch(function () { V.downloadBlob(blob, name); });
      return;
    }
    V.downloadBlob(blob, name);
    V.toast('اتنزّلت — ابعتها من معرض الصور');
  }

  /* ================= الشاشات ================= */
  V.reg(276, 'صفحة الأسعار', 'البيع', function () {
    V.wrap('صفحة الأسعار', 'الأسعار انت اللي بتكتبها — مش جاهزة', function (s) {
      var PL = [['شهر', 'month'], ['٣ شهور', 'q'], ['سنة', 'year']];
      function paint() {
        s.body.innerHTML = '<div class="card"><p class="card__t">الأسعار</p>' +
          PL.map(function (p) {
            var v = price(p[1], '');
            return '<div class="v3k"><span>' + V.esc(p[0]) + '</span><b>' + V.esc(v || 'كلّمنا') + '</b></div>';
          }).join('') +
          V.btn('اكتب الأسعار', 'v3pr') +
          V.note('الأسعار دي على جهازك انت بس — بتكتبها هنا وتوريها للعميل. مفيش سعر متحطوط من عندنا.') + '</div>' +
          V.card('الخطة', V.note('كل خطة بتفتح أبلكيشن كامل ليكوا انتو الاتنين: شات، صور، فويس، ذكريات، ألعاب، وكل الحاجات اللي في «أكتر».')) +
          V.card('ابعت الصفحة', V.btn('افتح صفحة الأسعار', 'v3sl1'));
        document.getElementById('v3sl1').onclick = function () { window.open(SELL, '_blank'); };
        document.getElementById('v3pr').onclick = function () {
          var i = 0;
          (function next() {
            if (i >= PL.length) { V.toast('اتحفظ'); paint(); return; }
            V.ask('سعر ' + PL[i][0] + ' (اكتب زي ما تحب)', price(PL[i][1], '')).then(function (v) {
              if (v != null) V.lss('price_' + PL[i][1], v.trim());
              i++; next();
            });
          })();
        };
      }
      paint();
    });
  });

  V.reg(277, 'التجربة المجانية', 'البيع', function () {
    V.wrap('التجربة المجانية', 'العميل يجرب قبل ما يدفع', function (s) {
      s.body.innerHTML = V.card('إيه اللي بيحصل', V.note('كل كود بيبدأ بفترة تجربة. لو خلصت، الغرفة بتفضل موجودة والرسايل مكانها — بس الدخول بيتقفل لحد التجديد.')) +
        V.card('تجربة على صفحة البيع', V.note('صفحة البيع فيها قسم «جرّب الأول» بيوديه على الأبلكيشن مباشرة. مفيش فلوس في التجربة.') +
          V.btn('افتح صفحة البيع', 'v3fr1')) +
        V.note('مدة التجربة بتتحدد من لوحة الأكواد وقت ما تعمل الكود.');
      document.getElementById('v3fr1').onclick = function () { window.open(SELL, '_blank'); };
    });
  });

  V.reg(278, 'كود خصم أول ٢٠', 'البيع', function () {
    V.wrap('كود خصم أول ٢٠', 'عشرين كود لأول عشرين عميل', function (s) {
      function paint() {
        var a = ledger().filter(function (x) { return x.kind === 'discount'; });
        s.body.innerHTML = V.card('الأكواد', '<div class="v3k"><span>اتعمل</span><b>' + V.nf.format(a.length) + ' من ٢٠</b></div>' +
          '<div class="v3k"><span>اتسلّم</span><b>' + V.nf.format(a.filter(function (x) { return x.given; }).length) + '</b></div>') +
          V.btn('اعمل ٥ أكواد', 'v3dc1') +
          V.card('الأكواد الحالية', a.slice(-8).reverse().map(function (x) {
            return '<div class="v3k"><span style="font-family:monospace">' + V.esc(x.code) + '</span><button class="add" data-cp="' + V.esc(x.code) + '" style="margin:0;padding:4px 10px">انسخ</button></div>';
          }).join('') || V.note('لسه مفيش أكواد.')) +
          V.note('الأكواد دي بتتسجل عندك انت. التفعيل بيتم من لوحة الأكواد وقت ما العميل يدفع — الأبلكيشن مش بيخصم لوحده.');
        document.getElementById('v3dc1').onclick = function () {
          var a2 = ledger();
          var have = a2.filter(function (x) { return x.kind === 'discount'; }).length;
          var add = Math.min(5, 20 - have);
          if (add <= 0) return V.toast('عملت العشرين خلاص');
          for (var i = 0; i < add; i++) {
            var code = 'BEINA-' + Math.random().toString(36).slice(2, 6).toUpperCase();
            a2.push({ kind: 'discount', code: code, at: new Date().toISOString(), given: 0 });
          }
          saveLedger(a2); V.toast('اتعملوا ' + add); paint();
        };
        V.qq('[data-cp]', s.body).forEach(function (b) {
          b.onclick = function () { try { navigator.clipboard.writeText(b.dataset.cp).then(function () { V.toast('اتنسخ'); }); } catch (e) {} };
        });
      }
      paint();
    });
  });

  V.reg(279, 'مشاركة واتساب وتيليجرام', 'البيع', function () {
    V.wrap('مشاركة واتساب وتيليجرام', 'بضغطة واحدة', function (s) {
      var txt = 'بينا — مكان خاص ليكوا انتو الاتنين 💗\nشات وصور وفويس وذكريات، ومحدش تالت بيشوفه.\n' + APP;
      s.body.innerHTML = V.card('الرسالة', '<p class="q__s" style="white-space:pre-wrap;background:#f9f1f2;border-radius:14px;padding:12px">' + V.esc(txt) + '</p>') +
        '<div class="f2sw" style="margin-top:10px"><button id="v3wa">واتساب</button><button id="v3tg">تيليجرام</button><button id="v3cp3">انسخ</button></div>' +
        V.note('واتساب وتيليجرام بيفتحوا برسالة جاهزة. لو الجهاز فيه شير عام، بيستخدمه.');
      document.getElementById('v3wa').onclick = function () { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); };
      document.getElementById('v3tg').onclick = function () { window.open('https://t.me/share/url?url=' + encodeURIComponent(APP) + '&text=' + encodeURIComponent(txt), '_blank'); };
      document.getElementById('v3cp3').onclick = function () { try { navigator.clipboard.writeText(txt).then(function () { V.toast('اتنسخ'); }); } catch (e) {} };
    });
  });

  V.reg(280, 'لينك إحالة', 'البيع', function () {
    V.wrap('لينك إحالة', 'كل عميل بيجيب عميل', function (s) {
      var ref = V.ls('refcode', '');
      if (!ref) { ref = 'R' + Math.random().toString(36).slice(2, 7).toUpperCase(); V.lss('refcode', ref); }
      var link = APP + '?ref=' + ref;
      s.body.innerHTML = V.card('لينكك', '<div class="v3k"><span>الكود</span><b style="font-family:monospace">' + V.esc(ref) + '</b></div>' +
        '<p class="q__s" style="word-break:break-all;font-size:11.5px">' + V.esc(link) + '</p>' +
        '<div class="f2sw" style="margin-top:8px"><button id="v3rf-c">انسخ اللينك</button><button id="v3rf-w">واتساب</button></div>') +
        V.card('إزاي بيتحسب', V.note('لما حد يفتح اللينك ده، الكود بيتسجل على جهازه وبيتبعت مع الغرفة لما يدخل. فبتعرف مين جابه مين.')) +
        V.note('الإحالة مش بتخصم فلوس لوحدها — دي بتسجّل مصدر العميل.');
      document.getElementById('v3rf-c').onclick = function () { try { navigator.clipboard.writeText(link).then(function () { V.toast('اتنسخ'); }); } catch (e) {} };
      document.getElementById('v3rf-w').onclick = function () { window.open('https://wa.me/?text=' + encodeURIComponent('جرّب بينا: ' + link), '_blank'); };
    });
  });

  V.reg(281, 'شهادة عميل', 'البيع', function () {
    V.wrap('شهادة عميل', 'كلام عميل يتحول لصورة تبعتها', function (s) {
      s.body.innerHTML = '<div class="card"><p class="card__t">الشهادة</p>' +
        '<div class="field" style="margin-bottom:8px"><input id="v3tst-n" type="text" placeholder="اسم العميل" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14px;background:#fffdfa"></div>' +
        '<textarea id="v3tst-t" rows="3" placeholder="كتب إيه؟" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14px;background:#fffdfa"></textarea>' +
        V.btn('اعمل الصورة', 'v3tst1') + '</div>' +
        V.note('بتتحول لصورة بمقاس ستوري، تقدر تبعتها لعميل تاني أو تحطها في صفحة البيع.');
      document.getElementById('v3tst1').onclick = function () {
        var n = document.getElementById('v3tst-n').value.trim() || 'عميل';
        var t = document.getElementById('v3tst-t').value.trim();
        if (!t) return V.toast('اكتب الشهادة الأول');
        card('«' + t.slice(0, 90) + '»', ['— ' + n], 'شهادة من عميل على بينا').then(function (b) { shareImg(b, 'beina-testimonial.jpg'); });
      };
    });
  });

  V.reg(282, 'جاليري من الأبلكيشن', 'البيع', function () {
    V.wrap('جاليري من الأبلكيشن', 'صورة واحدة بتوري كل حاجة', function (s) {
      s.body.innerHTML = V.card('إيه ده', V.note('بيعمل صورة فيها أهم حاجات الأبلكيشن: الشات، الصور، الفويس، الذكريات، الألعاب، والعداد. تبعتها لأي عميل.')) +
        V.btn('اعمل الصورة', 'v3g1') + V.note('الصورة بتتعمل على جهازك — مفيش صور من شاتك انت بتظهر فيها.');
      document.getElementById('v3g1').onclick = function () {
        card('كل حاجة في مكان واحد', ['شات خاص ليكوا انتو الاتنين', 'صور وفويس', 'ذكريات وعداد أيام', 'ألعاب وأسئلة', 'حوالي ٣٠٠ حاجة جوه'], 'مفيش إعلانات. مفيش حد تالت.').then(function (b) { shareImg(b, 'beina-gallery.jpg'); });
      };
    });
  });

  V.reg(283, 'ليه بينا مختلفة', 'البيع', function () {
    V.wrap('ليه بينا مختلفة', 'الكلام اللي تقوله للعميل', function (s) {
      s.body.innerHTML = V.card('الفرق', [
        'مش تطبيق عام — كل أبلكيشن ليكوا انتو الاتنين بكود.',
        'محدش بيقدر يعمل كود لوحده — الكود بييجي من صاحب الأبلكيشن.',
        'مفيش إعلانات ولا تتبع ولا بيع بيانات.',
        'مش محتاج تسجيل بإيميل أو رقم — الكود والاسم.',
        'بيشتغل من الشاشة الرئيسية زي أي أبلكيشن.',
        'فيه حاجات ملهاش لازمة في التطبيقات التانية: عدّاد أيام، ذكريات، ألعاب بينكوا.'
      ].map(function (x) { return '<div class="v3k"><span>' + V.esc(x) + '</span></div>'; }).join('')) +
        V.btn('اعملها صورة', 'v3d3');
      document.getElementById('v3d3').onclick = function () {
        card('ليه بينا مختلفة', ['كل أبلكيشن بكود خاص', 'محدش تالت بيشوف', 'مفيش إعلانات', 'مفيش تسجيل معقّد'], 'بينا — مكان ليكوا انتو الاتنين').then(function (b) { shareImg(b, 'beina-why.jpg'); });
      };
    });
  });

  V.reg(284, 'مقارنة مع دعوة فرح', 'البيع', function () {
    V.wrap('مقارنة مع دعوة فرح', 'حاجة ملموسة العميل فاهمها', function (s) {
      var rows = [
        ['بتفضل موجودة', 'الدعوة بتترمي بعد الفرح', 'بينا بيفضل معاكوا'],
        ['بتكبر', 'الدعوة ثابتة', 'كل يوم بيزيد كلام وذكريات'],
        ['التكلفة', 'طباعة وتوزيع', 'مرة واحدة'],
        ['بتوصل لمين', 'كل المعازيم', 'ليكوا انتو الاتنين بس']
      ];
      s.body.innerHTML = V.card('المقارنة', '<div class="v3k"><span>الحاجة</span><b>دعوة فرح · بينا</b></div>' +
        rows.map(function (r) { return '<div class="v3k"><span style="font-size:11.5px"><b style="color:var(--ink)">' + V.esc(r[0]) + '</b><br>' + V.esc(r[1]) + ' → ' + V.esc(r[2]) + '</span></div>'; }).join('')) +
        V.note('ده مش بديل عن الدعوة — ده حاجة تفضل بعدها.');
    });
  });

  V.reg(285, 'زرار اشتري دلوقتي', 'البيع', function () {
    V.wrap('اشتري دلوقتي', 'رسالة شراء جاهزة', function (s) {
      var txt = 'السلام عليكم 👋\nعايز أشترك في بينا.\nالاسم: \nالخطة: ';
      s.body.innerHTML = V.card('الرسالة', '<p class="q__s" style="white-space:pre-wrap;background:#f9f1f2;border-radius:14px;padding:12px">' + V.esc(txt) + '</p>') +
        V.btn('افتح واتساب', 'v3buy') +
        V.note('بيفتح واتساب على رقمك انت، والعميل بيكمّل اسمه. مفيش بوابة دفع في الأبلكيشن — الدفع بيتم بينكوا.');
      document.getElementById('v3buy').onclick = function () { window.open('https://wa.me/' + PHONE + '?text=' + encodeURIComponent(txt), '_blank'); };
    });
  });

  V.reg(286, 'فودافون كاش وإنستاباي', 'البيع', function () {
    V.wrap('فودافون كاش وإنستاباي', 'تعليمات الدفع', function (s) {
      var vod = V.ls('pay_vodafone', ''), insta = V.ls('pay_instapay', '');
      s.body.innerHTML = V.card('أرقامك', '<div class="v3k"><span>فودافون كاش</span><b>' + V.esc(vod || 'لسه محطوط') + '</b></div>' +
        '<div class="v3k"><span>إنستاباي</span><b>' + V.esc(insta || 'لسه محطوط') + '</b></div>' + V.btn('حط الأرقام', 'v3pay')) +
        V.card('التعليمات للعميل', V.note('١. حوّل المبلغ على الرقم اللي فوق.\n٢. ابعت صورة التحويل على واتساب.\n٣. هتوصلك رسالة فيها الكود.\n٤. اكتب الكود في الأبلكيشن واختار اسمك.')) +
        V.note('الأرقام دي انت اللي بتحطها — الأبلكيشن مش بيعرفها من نفسه.');
      document.getElementById('v3pay').onclick = function () {
        V.ask('رقم فودافون كاش', vod).then(function (a) {
          if (a != null) V.lss('pay_vodafone', a.trim());
          V.ask('عنوان إنستاباي', insta).then(function (b) { if (b != null) V.lss('pay_instapay', b.trim()); V.toast('اتحفظ'); s.el.remove(); });
        });
      };
    });
  });

  V.reg(287, 'فعّل الكود بعد الدفع', 'البيع', function () {
    V.wrap('فعّل الكود بعد الدفع', 'بعد ما الفلوس توصل', function (s) {
      s.body.innerHTML = '<div class="card"><p class="card__t">العميل</p>' +
        '<input id="v3ac-c" type="text" placeholder="كود الغرفة" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14px;background:#fffdfa;margin-bottom:8px">' +
        '<input id="v3ac-d" type="text" placeholder="عدد الأيام (٣٠ مثلاً)" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14px;background:#fffdfa">' +
        V.btn('سجّل الدفع', 'v3ac1') + '</div>' +
        V.card('التمديد', V.note('التمديد نفسه بيتم من لوحة الأكواد (أو بسطر SQL في سوبابيز). السطر الجاهز بيظهرلك بعد ما تسجل الدفع — بتلصقه زي ما هو.')) +
        V.note('الأبلكيشن مش بيقدر يمدد غرفة غيره لوحده، عشان مفيش مفتاح سري جوه المتصفح.');
      document.getElementById('v3ac1').onclick = function () {
        var code = (document.getElementById('v3ac-c').value || '').trim().toUpperCase();
        var days = parseInt(document.getElementById('v3ac-d').value, 10) || 30;
        if (!code) return V.toast('اكتب الكود');
        var a = ledger();
        a.push({ kind: 'sale', code: code, days: days, at: new Date().toISOString(), status: 'paid' });
        saveLedger(a);
        var sql = "update public.rooms set trial_until = now() + interval '" + days + " days' where code = '" + code.replace(/'/g, '') + "';";
        s.body.innerHTML = V.card('اتسجل ✓', '<div class="v3k"><span>الكود</span><b>' + V.esc(code) + '</b></div>' +
          '<div class="v3k"><span>المدة</span><b>' + V.nf.format(days) + ' يوم</b></div>') +
          V.card('سطر التمديد', '<textarea readonly style="width:100%;height:80px;border:1px solid var(--line);border-radius:12px;padding:10px;font-size:11px;direction:ltr;text-align:left">' + V.esc(sql) + '</textarea>' + V.btn('انسخ السطر', 'v3ac2')) +
          V.note('الصقه في SQL Editor في سوبابيز وشغّله. بعدها الكود بيفتح للعميل.');
        document.getElementById('v3ac2').onclick = function () { try { navigator.clipboard.writeText(sql).then(function () { V.toast('اتنسخ'); }); } catch (e) {} };
      };
    });
  });

  V.reg(288, 'إيصال للعميل', 'البيع', function () {
    V.wrap('إيصال للعميل', 'ورقة تبعتها بعد الدفع', function (s) {
      s.body.innerHTML = '<div class="card"><p class="card__t">بيانات الإيصال</p>' +
        '<input id="v3rc-n" type="text" placeholder="اسم العميل" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14px;background:#fffdfa;margin-bottom:8px">' +
        '<input id="v3rc-p" type="text" placeholder="الخطة (شهر / ٣ شهور / سنة)" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14px;background:#fffdfa;margin-bottom:8px">' +
        '<input id="v3rc-a" type="text" placeholder="المبلغ" style="width:100%;border:1px solid var(--line);border-radius:12px;padding:10px 12px;font-size:14px;background:#fffdfa">' +
        V.btn('اعمل الإيصال', 'v3rc1') + '</div>' +
        V.note('المبلغ انت اللي بتكتبه — الأبلكيشن مش بيعرف الأسعار.');
      document.getElementById('v3rc1').onclick = function () {
        var n = (document.getElementById('v3rc-n').value || '').trim() || 'عميل';
        var p = (document.getElementById('v3rc-p').value || '').trim() || 'خطة';
        var a = (document.getElementById('v3rc-a').value || '').trim() || '—';
        var d = new Date().toLocaleDateString('ar-EG');
        card('إيصال', ['الاسم: ' + n, 'الخطة: ' + p, 'المبلغ: ' + a, 'التاريخ: ' + d], 'شكراً — بينا').then(function (b) { shareImg(b, 'beina-receipt.jpg'); });
      };
    });
  });

  V.reg(289, 'متابعة العملاء', 'البيع', function () {
    V.wrap('متابعة العملاء', 'مين كلّمك ومين دفع', function (s) {
      function paint() {
        var a = ledger().filter(function (x) { return x.kind === 'sale'; });
        s.body.innerHTML = V.card('المبيعات المسجلة', '<div class="v3k"><span>عدد</span><b>' + V.nf.format(a.length) + '</b></div>') +
          V.card('آخر العمليات', a.slice(-10).reverse().map(function (x) {
            return '<div class="v3k"><span>' + V.esc(x.code) + '</span><b style="font-size:10px">' + V.esc((x.at || '').slice(0, 10)) + ' · ' + V.nf.format(x.days || 0) + ' يوم</b></div>';
          }).join('') || V.note('مفيش مبيعات مسجلة. سجّلها من 287 بعد كل دفعة.')) +
          V.card('كل الغرف على السيرفر', '<p class="f2hint" id="v3c-rooms">بحسب…</p>') +
          V.note('السجل ده على الجهاز ده. الغرف نفسها بتيجي من السيرفر.');
        V.B && V.B.reg ? null : null;
        var t = localStorage.getItem('adm_token');
        if (t && V.S.sb) {
          V.S.sb.rpc('admin_list', { p_token: t }).then(function (r) {
            var list = r.data || [];
            var el = document.getElementById('v3c-rooms');
            if (el) el.innerHTML = list.length ? list.map(function (x) {
              return '<span style="display:block;font-size:11.5px;padding:4px 0">' + V.esc(x.label || x.code) + ' · ' + V.nf.format(x.members || 0) + ' عضو · ' + V.nf.format(x.msgs || 0) + ' رسالة</span>';
            }).join('') : 'مفيش غرف.';
          }).catch(function () {});
        } else {
          var el = document.getElementById('v3c-rooms');
          if (el) el.innerHTML = 'محتاج تدخل من لوحة الأكواد (#adm=…) عشان تشوف الغرف.';
        }
      }
      paint();
    });
  });

  V.reg(290, 'تقرير مبيعات شهري', 'البيع', function () {
    V.wrap('تقرير مبيعات شهري', 'أرقام الشهر', function (s) {
      var a = ledger().filter(function (x) { return x.kind === 'sale'; });
      var m = new Date().toISOString().slice(0, 7);
      var inMonth = a.filter(function (x) { return (x.at || '').slice(0, 7) === m; });
      var byDay = {};
      inMonth.forEach(function (x) { var d = (x.at || '').slice(0, 10); byDay[d] = (byDay[d] || 0) + 1; });
      s.body.innerHTML = V.card('الشهر ' + m, '<div class="v3k"><span>مبيعات</span><b>' + V.nf.format(inMonth.length) + '</b></div>' +
        '<div class="v3k"><span>إجمالي</span><b>' + V.nf.format(a.length) + '</b></div>' +
        '<div class="v3k"><span>أيام فيها مبيعات</span><b>' + V.nf.format(Object.keys(byDay).length) + '</b></div>') +
        V.card('بالتاريخ', Object.keys(byDay).sort().reverse().map(function (d) {
          return '<div class="v3k"><span>' + V.esc(d) + '</span><b>' + V.nf.format(byDay[d]) + '</b></div>';
        }).join('') || V.note('مفيش مبيعات الشهر ده.')) +
        V.btn('نزّل التقرير', 'v3mr1') +
        V.note('التقرير من السجل اللي انت مسجله. المبالغ مش محسوبة هنا لأنها بتتكتب في الإيصال.');
      document.getElementById('v3mr1').onclick = function () {
        var txt = 'تقرير بينا — ' + m + '\n\n' + Object.keys(byDay).sort().map(function (d) { return d + ': ' + byDay[d]; }).join('\n') + '\n\nإجمالي المبيعات المسجلة: ' + a.length;
        V.downloadBlob(new Blob([txt], { type: 'text/plain' }), 'beina-sales-' + m + '.txt');
      };
    });
  });
})();
