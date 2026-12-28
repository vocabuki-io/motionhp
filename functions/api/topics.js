// 公開用：下書きと公開前（予約）を除いたお知らせ
import data from '../../data/topics.json';
import { json, isVisible, sortTopics, nowJST } from '../_lib/common.js';

export function onRequestGet() {
  const now = nowJST();
  const topics = sortTopics((data.topics || []).filter((t) => isVisible(t, now))).map(({ draft, ...t }) => t);
  return json({ topics }, 200, { 'cache-control': 'public, max-age=60' });
}
