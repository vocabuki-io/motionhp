// 管理画面用：写真をGitHubに先に置く（中身はそのまま中継して、shaだけ返す）
// 送られてくる本文は {"content":"<base64>","encoding":"base64"}
import { json } from '../../_lib/common.js';
import { requireAdmin, sameOrigin, AuthError } from '../../_lib/auth.js';
import { gh } from '../../_lib/github.js';

const MAX = 6 * 1024 * 1024; // base64で約4.5MBの画像まで

export async function onRequestPost({ request, env }) {
  try {
    await requireAdmin(request, env);
    if (!sameOrigin(request)) return json({ error: '不正な呼び出しです' }, 403);
    const len = Number(request.headers.get('content-length') || 0);
    if (!len || len > MAX) return json({ error: '写真が大きすぎます' }, 413);
    const { call } = gh(env);
    const r = await call('/git/blobs', { method: 'POST', body: request.body, duplex: 'half', headers: { 'content-type': 'application/json' } });
    if (!r.ok) return json({ error: `写真の保存に失敗しました（${r.status}）` }, 502);
    return json({ sha: (await r.json()).sha });
  } catch (e) {
    return json({ error: e.message }, e instanceof AuthError ? 403 : 500);
  }
}
