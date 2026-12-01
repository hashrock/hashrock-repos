import { defineEnv, string } from 'void/env'

export default defineEnv({
  /** GitHub 同期と説明文・タグの書き戻しに使う */
  GITHUB_TOKEN: string().optional(),
  /** 各サービスの GET /api/stats に付ける Bearer トークン */
  STATS_TOKEN: string().optional(),
  /** "1" のとき UI テスト用シナリオの DB 種まき (/__scenarios の admin-*) を許可する */
  SCENARIOS_ENABLED: string().optional(),
})
