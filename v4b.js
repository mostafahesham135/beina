/* بينا — الدفعة الرابعة، حزمة ٢: لوحة صاحب الكود بقت بتعمل حاجة.
   ١٨٤ «تجديد» كان بيعرض أرقام وبس ويقولك روح اعمله في Supabase.
   دلوقتي: تمديد المدة من جوه الأبلكيشن، ومسح غرفة غلط — الاتنين بتوكن لوحة الأكواد بس. */
(function () {
  'use strict';
  var V = window.V3; if (!V) return;
  var NF = new Intl.NumberFormat('ar-EG', { useGrouping: false });
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function tok() { try { return localStorage.getItem('adm_token') || ''; } catch (e) { return ''; } }
  function sb() { return (window.B2 && window.B2.S && window.B2.S.sb) || null; }
  function toast(t) { try { window.B2.toast(t); } catch (e) {} }
  function left(t) { if (!t) return null; return Math.ceil((new Date(t).getTime() - Date.now()) / 86400000); }
  function F2() { return (window.B2 && window.B2.F2) || []; }

  function extend(id, days) {
    var s = sb(); if (!s) return Promise.reject(new Error('no sb'));
    return s.rpc('admin_extend', { p_token: tok(), p_room: id, p_days: days }).then(function (r) {
      if (r.error) throw r.error;
      return r.data;
    });
  }
  function removeRoom(id) {
    var s = sb(); if (!s) return Promise.reject(new Error('no sb'));
    return s.rpc('admin_delete_room', { p_token: tok(), p_room: id }).then(function (r) {
      if (r.error) throw r.error;
      return r.data;
    });
  }

  /* ---------- أزرار جوه لوحة الأكواد ---------- */
  function decorate() {
    var list = document.getElementById('adm-list');
    if (!list || !tok()) return;
    Array.prototype.forEach.call(list.querySelectorAll('.arow'), function (row) {
      if (row.dataset.v4b) return;
      var bar = row.querySelector('.arow__b');
      var idb = bar ? bar.querySelector('[data-free]') : null;
      var revb = bar ? bar.querySelector('[data-rev]') : null;
      var id = idb ? idb.dataset.free : (revb ? revb.dataset.rev : '');
      var codeEl = row.querySelector('.code');
      var code = codeEl ? codeEl.textContent.trim() : '';
      if (!bar || !id) return;
      row.dataset.v4b = '1';
      [7, 30, 365].forEach(function (d) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = '+' + NF.format(d) + ' يوم';
        b.style.cssText = 'border-radius:11px;padding:8px 12px;font-size:12.5px;font-weight:600;background:#eef4ff;color:#24508f';
        b.onclick = function () {
          b.disabled = true;
          extend(id, d).then(function (nt) {
            b.disabled = false;
            var line = row.querySelector('.v4b-tr');
            if (!line) { line = document.createElement('div'); line.className = 'arow__m v4b-tr'; row.appendChild(line); }
            line.style.color = '#1f7a4d';
            line.textContent = 'المدة بقت: فاضل ' + NF.format(left(nt)) + ' يوم (لحد ' + new Date(nt).toLocaleDateString('ar-EG') + ')';
            toast('اتمددت ' + NF.format(d) + ' يوم');
          }).catch(function (e) { b.disabled = false; console.error('v4b extend', e); toast('مش عارفة أمدد'); });
        };
        bar.appendChild(b);
      });
      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'danger';
      del.textContent = 'امسح الغرفة';
      del.onclick = function () {
        var typed = prompt('ده بيمسح الغرفة «' + (code || '') + '» وكل رسايلها وصورها نهائي.\nاكتب الكود نفسه عشان تأكد:');
        if (!typed) return;
        if (typed.trim().toUpperCase() !== code.toUpperCase()) return toast('الكود مش مطابق — ممسحتش حاجة');
        del.disabled = true;
        removeRoom(id).then(function () {
          row.remove();
          toast('الغرفة اتمسحت');
        }).catch(function (e) { del.disabled = false; console.error('v4b del', e); toast('مش عارفة أمسح'); });
      };
      bar.appendChild(del);
    });
  }
  function watchPanel() {
    setInterval(function () {
      var list = document.getElementById('adm-list');
      if (list && !list.hidden) decorate();
    }, 1200);
  }

  /* ---------- ١٨٤ «تجديد»: بقى بيمدد فعلاً ---------- */
  function fixRenew() {
    var f = F2().filter(function (x) { return x.id === 184; })[0];
    if (!f || f.__v4b) return;
    f.__v4b = 1;
    f.open = function () {
      var s = V.wrap('تجديد', 'مدة كل غرفة — والتمديد من هنا', function (s2) {
        if (!tok()) { s2.body.innerHTML = V.card('محتاج تدخل من لوحة الأكواد', V.note('افتح لينك اللوحة (#adm=…) على الجهاز ده الأول.')); return; }
        s2.body.innerHTML = '<p class="f2hint">بجيب الغرف…</p>';
        var s3 = sb(); if (!s3) { s2.body.innerHTML = V.card('مش جاهز', V.note('الموقع لسه بيفتح — جرّب تاني.')); return; }
        s3.rpc('admin_list', { p_token: tok() }).then(function (r) {
          if (r.error) throw r.error;
          var rows = r.data || [];
          if (!rows.length) { s2.body.innerHTML = V.card('مفيش غرف', V.note('لسه مفيش أكواد.')); return; }
          function paint() {
            s2.body.innerHTML = V.card('الغرف', rows.map(function (x, i) {
              var d = left(x.trial_until);
              return '<div style="border-bottom:1px dashed var(--line);padding:10px 0">' +
                '<div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline">' +
                '<b style="font-size:13.5px;color:var(--ink)">' + esc(x.label || x.code) + '</b>' +
                '<span style="font-size:11.5px;color:var(--ink2)">' + esc(x.code) + '</span></div>' +
                '<div class="v3k"><span>المدة</span><b class="' + (d === null ? '' : d > 0 ? 'v3ok' : 'v3bad') + '">' + (d === null ? 'من غير مدة' : d > 0 ? 'فاضل ' + NF.format(d) + ' يوم' : 'خلصت') + '</b></div>' +
                '<div class="v3k"><span>داخل</span><b>' + NF.format(x.members || 0) + '</b></div>' +
                '<div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">' +
                [7, 30, 365].map(function (n) { return '<button data-x="' + i + '" data-d="' + n + '" class="act__b" style="font-size:12px">+' + NF.format(n) + ' يوم</button>'; }).join('') +
                '</div></div>';
            }).join('')) + V.note('التمديد بيزود على المدة الحالية، ولو الغرفة من غير مدة بيبدأ من النهارده.');
            Array.prototype.forEach.call(s2.body.querySelectorAll('[data-x]'), function (b) {
              b.onclick = function () {
                var row = rows[parseInt(b.dataset.x, 10)], d = parseInt(b.dataset.d, 10);
                b.disabled = true;
                extend(row.id, d).then(function (nt) {
                  row.trial_until = nt; paint(); toast('اتمددت ' + NF.format(d) + ' يوم');
                }).catch(function (e) { b.disabled = false; console.error('v4b 184', e); toast('مش عارفة أمدد'); });
              };
            });
          }
          paint();
        }).catch(function (e) {
          console.error('v4b 184 list', e);
          s2.body.innerHTML = V.card('مش عارفة أجيب الغرف', V.note('اتأكد إنك داخل بلينك اللوحة.'));
        });
      });
      return s;
    };
  }


  /* ---------- ٥) «ضيف حاجة» في بينا كان ميت: نفس الـid متكرر على سطر «فكرة تعملها» ---------- */
  function fixTodoButton() {
    var all = document.querySelectorAll('#us-todo');
    for (var i = 0; i < all.length; i++) {
      var b = all[i];
      if (b.tagName !== 'BUTTON' || b.__v4b) continue;
      b.__v4b = 1;
      b.onclick = function () {
        var btn = this;
        V.ask('حاجة نعملها مع بعض', '').then(function (v) {
          if (!v || !v.trim()) return;
          var list = (V.kv('todo', {}) || {}).list || [];
          var next = list.concat([v.trim().slice(0, 80)]);
          V.kvSave('todo', { list: next }).then(function (ok) {
            if (!ok) return;
            var card = btn.parentNode;
            var line = document.createElement('div');
            line.className = 'lbx__cm';
            line.textContent = '• ' + v.trim().slice(0, 80);
            card.insertBefore(line, btn);
            var empty = card.querySelector('.q__s');
            if (empty) empty.remove();
          });
        });
      };
    }
  }

  function start() { fixRenew(); watchPanel(); decorate(); fixTodoButton(); setInterval(fixTodoButton, 1500); V.v4b = { extend: extend, removeRoom: removeRoom, decorate: decorate }; }
  (function wait() {
    if (typeof V.when !== 'function' || !V.ready) { setTimeout(wait, 250); return; }
    start();
  })();
})();
