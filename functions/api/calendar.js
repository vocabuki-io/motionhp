// 公開用：WixCalendar（vocabuki-io/WixCalendar）で「送信」済みの空き状況を返す
// 必要なバインディング：KV の CALENDAR（WixCalendar の DRAFTS と同じ名前空間）。読むだけで書き込まない
// 塗っている途中の下書き（days）は出さず、最後に送信した内容（published.days）だけを出す
import { json, nowJST } from '../_lib/common.js';
import { SNAPSHOT } from '../_lib/calendar-snapshot.js';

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

function fromSnapshot(id) {
  const days = SNAPSHOT.months[id];
  return days ? { id, updateLabel: SNAPSHOT.updateLabel, days, notes: SNAPSHOT.notes, source: 'snapshot' } : null;
}

export async function onRequestGet({ env }) {
  const [y, m] = nowJST().split('-').map(Number);
  const ids = Array.from({ length: MAX_MONTHS }, (_, i) => new Date(Date.UTC(y, m - 1 + i, 1)).toISOString().slice(0, 7));
  const kv = env.CALENDAR;
  let failed = false;
  const drafts = await Promise.all(ids.map((id) => (kv ? kv.get('draft:' + id, 'json').catch(() => { failed = true; return null; }) : null)));
  const months = ids.map((id, i) => {
    const d = drafts[i];
    const sent = toPublic(id, d);
    // 控えより新しい送信があればそれを出す（控えが無い月は送信があれば出す）
    if (sent && (!SNAPSHOT.months[id] || String(d.published.at) >= SNAPSHOT.at)) return { ...sent, source: 'wixcalendar' };
    return fromSnapshot(id);
  }).filter(Boolean);
  // 状態確認用：下書きの有無と送信済みの有無だけ（中身は出さない）
  const status = ids.map((id, i) => ({ id, saved: !!drafts[i], sent: !!drafts[i]?.published }));
  return json({ configured: !!kv, failed, status, months }, 200, { 'cache-control': 'public, max-age=60' });
}
