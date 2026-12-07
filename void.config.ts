import { defineConfig } from 'void/config'

export default defineConfig({
  sourceDir: 'app',
  head: {
    htmlAttrs: { lang: 'ja' },
    meta: [
      { charset: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1.0' },
      // og:image は絶対 URL でないとクローラが解決できない
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: 'hashrock repos' },
      { property: 'og:title', content: 'hashrock repos' },
      { property: 'og:description', content: '自分用リポジトリカンバン' },
      { property: 'og:url', content: 'https://repos.hashrock.info/' },
      { property: 'og:image', content: 'https://repos.hashrock.info/og.jpg' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    script: [
      {
        // data-remove-on-error の画像は読み込みに失敗したら消す (壊れた画像アイコンを出さない)
        innerHTML:
          "addEventListener('error',e=>{e.target instanceof HTMLImageElement&&e.target.hasAttribute('data-remove-on-error')&&e.target.remove()},true)",
      },
    ],
    link: [
      { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
    ],
  },
  routing: {
    // HonoX 版と同じく毎リクエスト描画する (プリレンダ・ISR キャッシュを作らない)
    isr: false,
    // 先頭が _ のディレクトリはルートにならないので、/__scenarios は /scenarios へ書き換えて配る。
    // /scenarios を直接叩いたときは middleware/01.scenarios.ts が 404 にする
    rewrites: {
      '/__scenarios': '/scenarios',
      '/__scenarios/*': '/scenarios/:splat',
    },
  },
  inference: {
    // R2 のバインディング名は HonoX 版の IMAGES を引き継ぐ
    bindings: { storage: 'IMAGES' },
  },
  worker: {
    compatibility_date: '2026-02-14',
    compatibility_flags: ['nodejs_compat'],
    vars: {
      // サインアップ数を集めるサービス (JSON 文字列)。各サービスの GET /api/stats を叩く。
      // url が null のものは本番 URL が未記入 (取得せず「URL 未設定」と表示)。
      // Bearer トークンは secret の STATS_TOKEN
      STATS_SOURCES: JSON.stringify([
        { name: 'edane', url: 'https://edane.hashrock.info' },
        { name: 'ganttpad-cf', url: 'https://ganttpad.app' },
        { name: 'grid24', url: 'https://grid.hashrock.info' },
        { name: 'jam', url: 'https://jam.hashrock.info' },
        { name: 'nansuka', url: 'https://nansuka.hashrock.info' },
        { name: 'homupe', url: 'https://homupe.dev' },
      ]),
    },
  },
  cloudflare: {
    name: 'hashrock-repos',
    // hashrock.info ゾーン上のルート。repos.hashrock.info のプロキシ済み DNS レコードはダッシュボードで作る。
    // 証明書は Universal (*.hashrock.info) を使う
    routes: [{ pattern: 'repos.hashrock.info/*', zone_name: 'hashrock.info' }],
    // repos.hashrock.info で公開しているため workers.dev は無効化
    workers_dev: false,
    preview_urls: false,
    r2_buckets: [{ binding: 'IMAGES', bucket_name: 'hashrock-repos-images' }],
    d1_databases: [
      {
        binding: 'DB',
        database_name: 'hashrock-repos-db',
        database_id: 'a8f5ed42-3464-4556-b33b-d958f07a130d',
        migrations_dir: 'app/db/migrations',
        // wrangler d1 migrations と同じ履歴テーブルを使い、適用済みを二重に流さない
        migrations_table: 'd1_migrations',
      },
    ],
  },
})
