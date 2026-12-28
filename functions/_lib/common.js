// 共通：日本時間の公開判定・並び順・JSONレスポンス
export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

// 日本時間の「いま」を YYYY-MM-DDTHH:MM で返す
export function nowJST(ms = Date.now()) {
  return new Date(ms + 9 * 3600 * 1000).toISOString().slice(0, 16);
}

export function publishAt(t) {
  let time = (t.time || '00:00').trim();
  if (/^\d:\d\d$/.test(time)) time = '0' + time;
  return `${t.date}T${time}`;
}

export function isVisible(t, now = nowJST()) {
  return !t.draft && !!(t.title || '').trim() && publishAt(t) <= now;
}

export function sortTopics(list) {
  return [...list].sort((a, b) =>
    a.date === b.date ? (a.id < b.id ? 1 : a.id > b.id ? -1 : 0) : a.date < b.date ? 1 : -1);
}

// 管理画面から来たデータの形をそろえる（変な値は落とす）
const RE_ID = /^[A-Za-z0-9_-]{1,40}$/;
const RE_DATE = /^\d{4}-\d{2}-\d{2}$/;
const RE_TIME = /^\d{1,2}:\d{2}$/;
const RE_IMG = /^\/topics-img\/\d{8}-[a-z0-9]{6}\.(jpg|png|gif|webp)$/;
export function cleanTopics(input) {
  if (!Array.isArray(input)) throw new Error('topics が配列ではありません');
  const seen = new Set();
  const out = input.map((t) => {
    if (!t || !RE_ID.test(t.id || '') || seen.has(t.id)) throw new Error('id が不正です');
    seen.add(t.id);
    if (!RE_DATE.test(t.date || '')) throw new Error('日付が不正です');
    const o = { id: t.id, date: t.date };
    if (t.time) {
      if (!RE_TIME.test(t.time)) throw new Error('時刻が不正です');
      o.time = t.time;
    }
    o.title = String(t.title || '').slice(0, 200);
    if (t.draft) o.draft = true;
    o.blocks = (Array.isArray(t.blocks) ? t.blocks : []).slice(0, 60).map((b) => {
      if (b && b.type === 'text') return { type: 'text', text: String(b.text || '').slice(0, 10000) };
      if (b && b.type === 'image') {
        const url = String(b.url || '');
        if (url && !RE_IMG.test(url) && !/^https:\/\/\S+$/.test(url)) throw new Error('画像のURLが不正です');
        return { type: 'image', url };
      }
      throw new Error('本文ブロックが不正です');
    });
    return o;
  });
  return sortTopics(out);
}
export const IMG_RE = RE_IMG;
