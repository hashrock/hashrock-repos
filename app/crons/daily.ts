import { defineScheduled } from 'void'
import { runScheduledJobs } from '../lib/scheduled'

/**
 * 毎日 UTC 0 時に、サインアップ数のスナップショットと GitHub リポジトリ同期を独立に走らせる。
 * ⚠ 同期は GitHub で消えたリポジトリを D1 からも消す (手で付けた star / hide / notes /
 * カバー画像 / logo ごと)。詳細は lib/scheduled.ts のコメント。
 */
export const cron = '0 0 * * *'

export default defineScheduled(async (_controller, env, ctx) => {
  ctx.waitUntil(runScheduledJobs(env))
})
