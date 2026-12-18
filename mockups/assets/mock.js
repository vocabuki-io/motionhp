/* 新宿Motion HPモック：閲覧用の簡易パスワードと「一覧にもどる」ボタン */
(function () {
  var KEY = 'motionhp-ok', CHECK = 2085913444;
  var d = document.documentElement;
  var me = document.currentScript;
  var back = me && me.getAttribute('data-back');
  var ok = false;
  try { ok = localStorage.getItem(KEY) === '1'; } catch (e) {}
  if (!ok) d.classList.add('mh-locked');

  var css = document.createElement('style');
  css.textContent =
    'html.mh-locked body>*:not(#mh-gate){display:none!important}' +
    '#mh-gate{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;background:#111;color:#f2f0eb;font:16px/1.6 system-ui,-apple-system,"Hiragino Sans",sans-serif}' +
    '#mh-gate form{width:min(100%,320px);text-align:center}' +
    '#mh-gate h1{margin:0 0 6px;font-size:18px;font-weight:600;letter-spacing:.06em}' +
    '#mh-gate p{margin:0 0 22px;font-size:14px;color:#b9b5ad}' +
    '#mh-gate input{width:100%;box-sizing:border-box;min-height:60px;border:1px solid #6b6863;border-radius:12px;background:#1c1c1c;color:#f2f0eb;font:inherit;font-size:28px;letter-spacing:.6em;text-align:center;padding:0 0 0 .6em}' +
    '#mh-gate input:focus{outline:2px solid #f2f0eb;outline-offset:2px}' +
    '#mh-gate .err{min-height:22px;margin:12px 0 0;color:#ff8f8f;font-size:14px}' +
    '#mh-gate.shake form{animation:mhshake .3s}' +
    '@keyframes mhshake{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}' +
    '#mh-back{position:fixed;left:max(14px,env(safe-area-inset-left));bottom:max(14px,env(safe-area-inset-bottom));z-index:2147483646;display:flex;flex-direction:column;gap:2px;min-height:44px;justify-content:center;padding:8px 16px;border-radius:12px;background:rgba(17,17,17,.88);color:#f2f0eb;text-decoration:none;font:13px/1.4 system-ui,-apple-system,"Hiragino Sans",sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.3);border:1px solid rgba(242,240,235,.25)}' +
    '#mh-back b{font-size:11px;letter-spacing:.12em;color:#ffd400;font-weight:600}' +
    '#mh-back:focus-visible{outline:2px solid #ffd400;outline-offset:2px}';
  (document.head || d).appendChild(css);

  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h; }

  function unlock() {
    d.classList.remove('mh-locked');
    var g = document.getElementById('mh-gate'); if (g) g.remove();
    try { document.dispatchEvent(new Event('mh-unlock')); } catch (e) {}
  }

  function gate() {
    var g = document.createElement('div');
    g.id = 'mh-gate';
    g.innerHTML = '<form autocomplete="off"><h1>新宿Motion HP モック</h1><p>閲覧用のパスワード（4桁）を入力してください</p>' +
      '<label for="mh-pin" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">パスワード（4桁）</label>' +
      '<input id="mh-pin" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"><div class="err" role="alert"></div></form>';
    document.body.appendChild(g);
    var input = g.querySelector('input'), err = g.querySelector('.err');
    function check() {
      if (input.value.length < 4) return;
      if (hash(input.value) === CHECK) {
        try { localStorage.setItem(KEY, '1'); } catch (e) {}
        unlock();
      } else {
        err.textContent = 'パスワードが違います';
        g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake');
        input.value = '';
      }
    }
    input.addEventListener('input', function () { input.value = input.value.replace(/\D/g, '').slice(0, 4); err.textContent = ''; check(); });
    g.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); check(); });
    setTimeout(function () { input.focus(); }, 50);
  }

  function backLink() {
    var a = document.createElement('a');
    a.id = 'mh-back'; a.href = back;
    a.innerHTML = '<b>テスト中</b><span>← 一覧にもどる</span>';
    document.body.appendChild(a);
  }

  window.mhUnlocked = function () { return !d.classList.contains('mh-locked'); };
  document.addEventListener('DOMContentLoaded', function () {
    if (back) backLink();
    if (!ok) gate();
  });
})();
