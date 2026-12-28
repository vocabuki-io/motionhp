// TOPICS（お知らせ）の表示：トップの一覧（#topics-list）と、お知らせページ（#topics-page）
(function () {
  var HOST = /(^|\.)motionhp\.pages\.dev$|(^|\.)shinjyuku-motion\.jp$/;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(d) { var p = d.split('-'); return p[0] + '.' + p[1] + '.' + p[2]; }
  function nowJST() { return new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 16); }
  function visible(t) { var tm = (t.time || '00:00'); if (/^\d:\d\d$/.test(tm)) tm = '0' + tm; return !t.draft && (t.title || '').trim() && (t.date + 'T' + tm) <= nowJST(); }
  // 本文のURLをリンクに（自分のサイトは同じタブ）
  function linkify(text) {
    return esc(text).replace(/https?:\/\/[^\s\u3000<]+/g, function (u) {
      var raw = u.replace(/&amp;/g, '&'), same = false;
      try { same = HOST.test(new URL(raw).hostname); } catch (e) {}
      return '<a href="' + u + '"' + (same ? '' : ' target="_blank" rel="noopener noreferrer"') + ' style="color:#c2b3a8;word-break:break-all">' + u + '</a>';
    });
  }
  var ROW = 'display:grid;grid-template-columns:7.5em minmax(0,1fr) auto;gap:6px 18px;align-items:center;padding:18px 0;border-top:1px solid #2e2a27;text-decoration:none;color:inherit';
  function rows(list, base) {
    if (!list.length) return '<p style="margin:0;padding:22px 0;border-top:1px solid #2e2a27;color:#a39c95;font-size:14px">まだお知らせはありません</p>';
    return list.map(function (t) {
      return '<a href="' + base + '#' + encodeURIComponent(t.id) + '" style="' + ROW + '"><span class="en" style="font-size:13px;color:#a39c95">' + fmt(t.date) + '</span><span style="font-size:15px">' + esc(t.title) + '</span><span aria-hidden="true" style="color:#a39c95">›</span></a>';
    }).join('');
  }
  function detail(t) {
    var body = (t.blocks || []).map(function (b) {
      if (b.type === 'image' && b.url) return '<img src="' + esc(b.url) + '" alt="" loading="lazy" style="display:block;width:100%;height:auto;margin:0 0 20px;border:1px solid #2e2a27">';
      if (b.type === 'text' && b.text) return '<p style="margin:0 0 20px;white-space:pre-wrap;font-size:15px;line-height:2">' + linkify(b.text) + '</p>';
      return '';
    }).join('');
    return '<article><p class="en" style="margin:0;font-size:13px;color:#a39c95">' + fmt(t.date) + '</p><h3 style="margin:6px 0 28px;font-size:clamp(20px,2.6vw,28px);line-height:1.5">' + esc(t.title) + '</h3>' + body + '</article>';
  }
  var cache;
  function load() {
    if (!cache) cache = fetch('/api/topics', { headers: { accept: 'application/json' } }).then(function (r) { return r.ok ? r.json() : { topics: [] }; }).then(function (j) { return (j.topics || []).filter(visible); }).catch(function () { return null; });
    return cache;
  }
  var list = document.getElementById('topics-list');
  if (list) load().then(function (all) {
    if (!all) return; // 読めないときは何もしない
    list.innerHTML = rows(all.slice(0, +list.getAttribute('data-limit') || 5), 'topics.html');
  });
  var page = document.getElementById('topics-page');
  if (page) {
    var render = function () {
      load().then(function (all) {
        all = all || [];
        var id = decodeURIComponent(location.hash.slice(1));
        if (!id) { page.innerHTML = '<div style="border-bottom:1px solid #2e2a27">' + rows(all, '') + '</div>'; document.title = 'お知らせ｜新宿Motion'; return; }
        var t = all.filter(function (x) { return x.id === id; })[0];
        page.innerHTML = t ? detail(t) : '<p style="margin:0;color:#a39c95">このお知らせは見つかりませんでした</p>';
        if (t) document.title = t.title + '｜新宿Motion';
        window.scrollTo(0, 0);
      });
    };
    window.addEventListener('hashchange', render);
    render();
  }
})();
