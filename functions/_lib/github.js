// GitHub への読み書き（サーバー側だけでトークンを使う）
// 必要な環境変数：GITHUB_TOKEN（motionhp の Contents 読み書き）。任意：GH_REPO（既定 vocabuki-io/motionhp）、GH_BRANCH（既定 main）
export const DATA_PATH = 'data/topics.json';
export const IMG_DIR = 'mockups/topics-img/';

export function gh(env) {
  const repo = env.GH_REPO || 'vocabuki-io/motionhp';
  const branch = env.GH_BRANCH || 'main';
  if (!env.GITHUB_TOKEN) throw new Error('GITHUB_TOKEN が設定されていません');
  const call = async (path, init = {}) => {
    const r = await fetch(`https://api.github.com/repos/${repo}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${env.GITHUB_TOKEN}`,
        accept: 'application/vnd.github+json',
        'user-agent': 'motionhp-topics',
        'x-github-api-version': '2022-11-28',
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        ...(init.headers || {}),
      },
    });
    return r;
  };
  return { repo, branch, call };
}

const decodeB64Utf8 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\n/g, '')), (c) => c.charCodeAt(0)));

// 今の topics.json（下書き込み）と、そのファイルのsha
export async function readTopics(env) {
  const { branch, call } = gh(env);
  const r = await call(`/contents/${DATA_PATH}?ref=${encodeURIComponent(branch)}`);
  if (r.status === 404) return { sha: null, topics: [] };
  if (!r.ok) throw new Error(`GitHubの読み込みに失敗しました（${r.status}）`);
  const j = await r.json();
  const data = JSON.parse(decodeB64Utf8(j.content));
  return { sha: j.sha, topics: Array.isArray(data.topics) ? data.topics : [] };
}

export class Conflict extends Error {}

// topics.json と画像（作成済みblobのsha）を1つのコミットにまとめて書き込む
export async function writeTopics(env, { baseSha, topics, images, who }) {
  const { branch, call } = gh(env);
  const ref = await call(`/git/ref/heads/${encodeURIComponent(branch)}`);
  if (!ref.ok) throw new Error(`ブランチを読めません（${ref.status}）`);
  const headSha = (await ref.json()).object.sha;

  // 読み込み後に別の場所で更新されていないか
  const cur = await call(`/contents/${DATA_PATH}?ref=${headSha}`);
  const curSha = cur.status === 404 ? null : cur.ok ? (await cur.json()).sha : undefined;
  if (curSha === undefined) throw new Error(`GitHubの読み込みに失敗しました（${cur.status}）`);
  if ((curSha || null) !== (baseSha || null)) throw new Conflict('conflict');

  const commit = await (await call(`/git/commits/${headSha}`)).json();
  const body = JSON.stringify({ topics }, null, 2) + '\n';
  const tree = [{ path: DATA_PATH, mode: '100644', type: 'blob', content: body }];
  for (const im of images) tree.push({ path: IMG_DIR + im.name, mode: '100644', type: 'blob', sha: im.sha });
  const t = await call('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: commit.tree.sha, tree }) });
  if (!t.ok) throw new Error(`保存に失敗しました（tree ${t.status}）`);
  const stamp = new Date().toISOString();
  const msg = `Update topics.json ${stamp}${images.length ? `（画像 ${images.length} 枚）` : ''}\n\nby ${who} via /admin`;
  const c = await call('/git/commits', { method: 'POST', body: JSON.stringify({ message: msg, tree: (await t.json()).sha, parents: [headSha] }) });
  if (!c.ok) throw new Error(`保存に失敗しました（commit ${c.status}）`);
  const newSha = (await c.json()).sha;
  const u = await call(`/git/refs/heads/${encodeURIComponent(branch)}`, { method: 'PATCH', body: JSON.stringify({ sha: newSha, force: false }) });
  if (u.status === 422) throw new Conflict('conflict');
  if (!u.ok) throw new Error(`保存に失敗しました（ref ${u.status}）`);
  return newSha;
}
