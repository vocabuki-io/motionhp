// 管理画面用：お知らせの読み込み（下書き込み）と保存
import { json, cleanTopics } from '../../_lib/common.js';
import { requireAdmin, sameOrigin, AuthError } from '../../_lib/auth.js';
import { readTopics, writeTopics, Conflict } from '../../_lib/github.js';

const RE_NAME = /^\d{8}-[a-z0-9]{6}\.(jpg|png|gif|webp)$/;
const RE_SHA = /^[0-9a-f]{40}$/;

export async function onRequestGet({ request, env }) {
  try {
    const email = await requireAdmin(request, env);
    const { sha, topics } = await readTopics(env);
    return json({ email, sha, topics });
  } catch (e) {
    return json({ error: e.message }, e instanceof AuthError ? 403 : 500);
  }
}

export async function onRequestPut({ request, env }) {
  try {
    const email = await requireAdmin(request, env);
    if (!sameOrigin(request)) return json({ error: '不正な呼び出しです' }, 403);
    const body = await request.json();
    const topics = cleanTopics(body.topics);
    // 本文で使っている画像だけを書き込む
    const used = new Set();
    for (const t of topics) for (const b of t.blocks) if (b.type === 'image' && b.url.startsWith('/topics-img/')) used.add(b.url.slice('/topics-img/'.length));
    const images = (Array.isArray(body.images) ? body.images : [])
      .filter((im) => im && RE_NAME.test(im.name || '') && RE_SHA.test(im.sha || '') && used.has(im.name));
    const commit = await writeTopics(env, { baseSha: body.baseSha || null, topics, images, who: email });
    return json({ ok: true, commit });
  } catch (e) {
    if (e instanceof AuthError) return json({ error: e.message }, 403);
    if (e instanceof Conflict) return json({ error: '他の場所で更新されていて保存できませんでした。変更をメモしてから再読み込みしてください' }, 409);
    return json({ error: e.message || '保存に失敗しました' }, 400);
  }
}
