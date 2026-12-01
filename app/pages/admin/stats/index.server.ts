import { defineHandler, defineHead } from 'void'
import { listSignupSnapshotsSince } from '../../../lib/db'
import { parseStatsSources, snapshotDate, type StatsSource } from '../../../lib/signupStats'
import { STATS_CHART_DAYS, buildAdminStatsPageProps, dateRange } from '../../../lib/signup-stats-view'

// 表も折れ線も signup_snapshots から描く。開くたびに各サービスへ取りに行くと
// 落ちているサービスのタイムアウトを毎回待つので、収集は Cron と「今すぐ記録」に任せる
export const loader = defineHandler(async (c) => {
  let sources: StatsSource[] = []
  let configError: string | null = null
  try {
    sources = parseStatsSources(c.env.STATS_SOURCES)
  } catch (e) {
    configError = e instanceof Error ? e.message : String(e)
  }

  const today = snapshotDate(new Date())
  const snapshots = await listSignupSnapshotsSince(c.env.DB, dateRange(today, STATS_CHART_DAYS)[0])

  return buildAdminStatsPageProps({ sources, snapshots, today, configError })
})

export const head = defineHead(() => ({ title: 'Signups' }))
