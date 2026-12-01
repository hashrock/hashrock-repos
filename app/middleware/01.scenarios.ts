import { defineMiddleware } from 'void'

/**
 * UI テスト用シナリオは /__scenarios で配る。先頭が _ のディレクトリはルートに
 * ならないため、void.config.ts の rewrites で /scenarios へ書き換えている。
 * 書き換えを経ずに /scenarios を直接叩かれたら、無いページとして扱う。
 */
export default defineMiddleware(async (c, next) => {
  const path = c.req.path
  if ((path === '/scenarios' || path.startsWith('/scenarios/')) && !c.isRewritten()) {
    return c.notFound()
  }
  await next()
})
