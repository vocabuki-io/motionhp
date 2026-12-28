// Cloudflare Access のJWTを確かめて、管理者のメールアドレスを返す
// 必要な環境変数：ACCESS_TEAM_DOMAIN（https://<チーム名>.cloudflareaccess.com）、ACCESS_AUD、ADMIN_EMAILS（カンマ区切り）
const b64urlToBytes = (s) => {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(s + '='.repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};
const b64urlJSON = (s) => JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));

let certCache = { at: 0, keys: [] };
async function getKeys(team) {
  if (Date.now() - certCache.at < 10 * 60 * 1000 && certCache.keys.length) return certCache.keys;
  const r = await fetch(`${team}/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error('certs');
  const j = await r.json();
  certCache = { at: Date.now(), keys: j.keys || [] };
  return certCache.keys;
}

export class AuthError extends Error {}

export async function requireAdmin(request, env) {
  const host = new URL(request.url).hostname;
  // ローカル確認用（localhost のときだけ）。本番では DEV_ADMIN_EMAIL を設定しないこと
  if (env.DEV_ADMIN_EMAIL && (host === 'localhost' || host === '127.0.0.1')) return env.DEV_ADMIN_EMAIL;

  const team = (env.ACCESS_TEAM_DOMAIN || '').replace(/\/$/, '');
  const aud = env.ACCESS_AUD;
  const allowed = (env.ADMIN_EMAILS || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
  if (!team || !aud || !allowed.length) throw new AuthError('管理画面の設定（Cloudflare Access）がまだです');

  const token = request.headers.get('cf-access-jwt-assertion');
  if (!token) throw new AuthError('ログインしていません');
  const [h, p, sig] = token.split('.');
  if (!h || !p || !sig) throw new AuthError('ログイン情報が不正です');
  const header = b64urlJSON(h);
  const payload = b64urlJSON(p);
  const jwk = (await getKeys(team)).find((k) => k.kid === header.kid);
  if (!jwk || header.alg !== 'RS256') throw new AuthError('ログイン情報を確認できません');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(sig), new TextEncoder().encode(`${h}.${p}`));
  const now = Math.floor(Date.now() / 1000);
  const auds = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!ok || payload.iss !== team || !auds.includes(aud) || (payload.exp && payload.exp < now) || (payload.nbf && payload.nbf > now + 60))
    throw new AuthError('ログイン情報を確認できません');
  const email = String(payload.email || '').toLowerCase();
  if (!allowed.includes(email)) throw new AuthError('このアカウントでは管理画面を使えません');
  return email;
}

// 書き込み系は同じサイトからの呼び出しだけを受け付ける
export function sameOrigin(request) {
  const o = request.headers.get('origin');
  const u = new URL(request.url);
  return request.headers.get('x-motion-admin') === '1' && (!o || o === u.origin);
}
