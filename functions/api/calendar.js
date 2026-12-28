// 公開用：WixCalendar（vocabuki-io/WixCalendar）で「送信」済みの空き状況を返す
// 必要なバインディング：KV の CALENDAR（WixCalendar の DRAFTS と同じ名前空間）。読むだけで書き込まない
// 塗っている途中の下書き（days）は出さず、最後に送信した内容（published.days）だけを出す
import { json, nowJST } from '../_lib/common.js';

const MAX_MONTHS = 8;
const STATUS = new Set(['none', 'available', 'inquiry', 'filled']);
const st = (v) => (STATUS.has(v) ? v : 'none');
const str = (v) => (typeof v === 'string' ? v.slice(0, 300) : '');

export function toPublic(id, draft) {
  const p = draft && draft.published;
  if (!p || !p.days) return null;
  const days = {};
  for (const [k, v] of Object.entries(p.days)) {
    if (!/^([1-9]|[12]\d|3[01])$/.test(k) || !v) continue;
    days[k] = v.holiday ? { holiday: true, noon: st(v.noon), night: st(v.night) } : { single: st(v.single) };
  }
  return { id, updateLabel: str(p.updateLabel), days, notes: { caution: str(draft.notes?.caution), footer: str(draft.notes?.footer) } };
}

export async function onRequestGet({ env }) {
  if (!env.CALENDAR) return json({ configured: false, months: [] });
  try {
    const [y, m] = nowJST().split('-').map(Number);
    const ids = Array.from({ length: MAX_MONTHS }, (_, i) => new Date(Date.UTC(y, m - 1 + i, 1)).toISOString().slice(0, 7));
    const drafts = await Promise.all(ids.map((id) => env.CALENDAR.get('draft:' + id, 'json').catch(() => null)));
    const months = drafts.map((d, i) => toPublic(ids[i], d)).filter(Boolean);
    return json({ configured: true, months }, 200, { 'cache-control': 'public, max-age=60' });
  } catch {
    return json({ error: '読み込めませんでした' }, 500);
  }
}
