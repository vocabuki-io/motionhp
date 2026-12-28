# 予約カレンダーの設定（最初の1回だけ）

HPの予約カレンダーは、WixCalendar（vocabuki-io/WixCalendar）と同じ保存先（Cloudflare KV）を読んで表示します。
WixCalendar 側の変更は不要です。

1. Cloudflare → Workers & Pages → **motionhp** → Settings → **Bindings** → Add → **KV namespace**
2. Variable name に `CALENDAR`、KV namespace に WixCalendar が使っているものを選んで Save
   （ID が `c8896b8bd0d8454c8ea8bb160fe85f81` のもの）
3. Deployments → いちばん上の「…」→ **Retry deployment**

## 表示のルール

- WixCalendar で「Wixに送信」が成功した月だけが、送信した時点の内容で出る（塗りかけの下書きは出ない）
- 今月から8か月先までを対象に、送信済みの月だけを出す
- HPへの反映は送信から1分ほど
- HP側は読むだけで、WixCalendar のデータは書き換えない
- 送信済みデータがまだ無い月は、2026-12-26更新の公開カレンダーを読み取った控え（functions/_lib/calendar-snapshot.js）を出す

## 動いているかの確認

`/api/calendar` を開き、各月の `source` を見る。`wixcalendar` なら連動中、`snapshot` なら控え。
`status` の `saved` が全部 false なら、KV の選び間違いか、WixCalendar 側がKVに保存できていない。
