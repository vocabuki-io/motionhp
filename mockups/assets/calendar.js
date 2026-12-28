// 予約カレンダー：WixCalendar で「送信」した内容（/api/calendar）を表示する
(function () {
  var box = document.getElementById('mcal');
  if (!box) return;
  var LINE = 'https://line.me/R/ti/p/@699omvkl', WD = ['月', '火', '水', '木', '金', '土', '日'];
  var css = '#mcal .mc-nav{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}#mcal button{width:48px;height:44px;background:none;border:1px solid #4a4540;border-radius:4px;color:#fff;font-size:18px;cursor:pointer}#mcal button:disabled{opacity:.25;cursor:default}' +
    '#mcal table{width:100%;border-collapse:collapse;table-layout:fixed}#mcal th{padding:6px 0;font-size:12px;color:#a39c95}#mcal th.sat,#mcal .sat .n{color:#6fa8ff}#mcal th.sun,#mcal .sun .n,#mcal .hol .n{color:#ff7a7a}' +
    '#mcal td{height:78px;padding:0;border:1px solid #3a3531;vertical-align:top}#mcal td.out{background:#0c0c0c;border-color:#24201e}#mcal td.past{opacity:.35}#mcal td.today{outline:2px solid #fff;outline-offset:-2px}' +
    '#mcal .d{display:flex;justify-content:space-between;align-items:center;height:24px;padding:0 5px}#mcal .n{font:700 13px Inter,sans-serif}#mcal .h{font-size:10px;color:#ff7a7a}' +
    '#mcal .s{display:flex;align-items:center;justify-content:center;gap:5px;height:52px;font-size:13px;font-weight:700}#mcal .two .s{height:26px;border-top:1px solid #3a3531;font-size:12px}#mcal .s i{font-style:normal;font-weight:500;font-size:11px;opacity:.75}' +
    '#mcal .available{background:#fff;color:#111}#mcal .inquiry{background:#24465f;color:#fff}#mcal .filled{background:#2b2826;color:#8a837c}' +
    '#mcal .sm{display:none}@media(max-width:560px){#mcal .lg,#mcal .h{display:none}#mcal .sm{display:inline}#mcal .s{gap:3px}}' +
    '#mcal .lgd{display:flex;flex-wrap:wrap;gap:8px 16px;margin:12px 0 0;font-size:12px;color:#d8d2cb}#mcal .lgd span{display:inline-flex;align-items:center;gap:6px}#mcal .lgd b{display:inline-flex;align-items:center;justify-content:center;width:26px;height:20px;font-size:11px}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fail(t) { box.innerHTML = '<p style="margin:0;padding:22px;border:1px solid #2e2a27;font-size:14px;line-height:1.9">' + t + '<br>空き状況は<a href="' + LINE + '">LINE</a>か<a href="#contact">フォーム</a>からお問い合わせください。</p>'; }
  var LABEL = { available: ['空き', '空'], inquiry: ['お問合せ', '問'], filled: ['埋', '埋'], none: ['', ''] };
  function slot(s, part) {
    var l = LABEL[s] || LABEL.none;
    return '<div class="s ' + (LABEL[s] ? s : 'none') + '">' + (part ? '<i>' + part + '</i>' : '') + '<span class="lg">' + l[0] + '</span><span class="sm">' + l[1] + '</span></div>';
  }
  var months = [], at = 0;
  function render() {
    var m = months[at], p = m.id.split('-'), y = +p[0], mo = +p[1];
    var lead = (new Date(y, mo - 1, 1).getDay() + 6) % 7, total = new Date(y, mo, 0).getDate();
    var today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
    var h = '<div class="mc-nav"><button type="button" data-go="-1" aria-label="前の月"' + (at === 0 ? ' disabled' : '') + '>‹</button><b class="en" aria-live="polite" style="font-size:20px">' + y + '.' + p[1] + '</b><button type="button" data-go="1" aria-label="次の月"' + (at === months.length - 1 ? ' disabled' : '') + '>›</button></div><table><thead><tr>';
    WD.forEach(function (w, i) { h += '<th scope="col" class="' + (i === 5 ? 'sat' : i === 6 ? 'sun' : '') + '">' + w + '</th>'; });
    h += '</tr></thead><tbody>';
    for (var i = 0; i < Math.ceil((lead + total) / 7) * 7; i++) {
      if (i % 7 === 0) h += '<tr>';
      var d = i - lead + 1;
      if (d < 1 || d > total) h += '<td class="out"></td>';
      else {
        var x = m.days[d] || {}, iso = m.id + '-' + (d < 10 ? '0' : '') + d, c = i % 7 === 5 ? 'sat' : i % 7 === 6 ? 'sun' : x.holiday ? 'hol' : '';
        if (iso < today) c += ' past'; if (iso === today) c += ' today'; if (x.holiday) c += ' two';
        h += '<td class="' + c + '"><div class="d"><span class="n">' + d + '</span>' + (x.holiday ? '<span class="h">休日料金</span>' : '') + '</div>' + (x.holiday ? slot(x.noon, '昼') + slot(x.night, '夜') : slot(x.single)) + '</td>';
      }
      if (i % 7 === 6) h += '</tr>';
    }
    h += '</tbody></table><p class="lgd"><span><b class="available">空</b>空き</span><span><b class="inquiry">問</b>お問い合わせください</span><span><b class="filled">埋</b>埋まり</span><span>昼・夜に分かれた日は休日料金</span></p>';
    if (m.notes.caution) h += '<p style="margin:12px 0 0;font-size:12px;line-height:1.8;color:#a39c95;white-space:pre-line">' + esc(m.notes.caution) + '</p>';
    if (m.notes.footer) h += '<p style="margin:6px 0 0;font-size:12px;line-height:1.8;color:#a39c95">' + esc(m.notes.footer) + '</p>';
    if (m.updateLabel) h += '<p style="margin:6px 0 0;font-size:12px;color:#a39c95">更新日：' + esc(m.updateLabel) + '</p>';
    box.innerHTML = h;
  }
  box.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-go]'); if (!b) return;
    var go = +b.getAttribute('data-go'); at = Math.max(0, Math.min(months.length - 1, at + go)); render();
    var n = box.querySelector('button[data-go="' + go + '"]'); if (n && !n.disabled) n.focus({ preventScroll: true });
  });
  fetch('/api/calendar').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
    months = j.months || [];
    if (months.length) render(); else fail('カレンダーは準備中です。');
  }).catch(function () { fail('カレンダーを読み込めませんでした。'); });
})();
