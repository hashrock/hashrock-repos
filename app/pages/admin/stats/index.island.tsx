import StatsRefreshButton from "../../../islands/stats-refresh-button" with { island: "load" };
import AdminNav from "../../../components/admin-nav";
import {
  CHART_HEIGHT,
  CHART_WIDTH,
  type AdminStatsPageProps,
  type ServiceChart,
} from "../../../lib/signup-stats-view";

function TotalChart({ chart, from, to }: { chart: ServiceChart; from: string; to: string }) {
  return (
    <section className="border rounded p-4">
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <h3 className="font-semibold">{chart.service}</h3>
        <span className="text-sm text-gray-500 tabular-nums">
          {chart.latest === null ? "記録なし" : `最新 ${chart.latest.toLocaleString("en-US")}`}
        </span>
      </div>
      {chart.dots.length === 0 ? (
        <p className="text-sm text-gray-400 py-6 text-center">この期間の記録がありません</p>
      ) : (
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="w-full h-auto text-blue-600"
          role="img"
          aria-label={`${chart.service} の総数 ${from} 〜 ${to}`}
        >
          <line
            x1="0"
            y1={CHART_HEIGHT - 1}
            x2={CHART_WIDTH}
            y2={CHART_HEIGHT - 1}
            className="stroke-gray-200"
            strokeWidth="1"
          />
          <path d={chart.path} fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          {chart.dots.map((d) => (
            <circle key={d.date} cx={d.x} cy={d.y} r="3" fill="currentColor">
              <title>{`${d.date}: ${d.total.toLocaleString("en-US")}`}</title>
            </circle>
          ))}
        </svg>
      )}
      <div className="flex justify-between text-xs text-gray-400 mt-1 tabular-nums">
        <span>{from}</span>
        {chart.min !== null && chart.max !== null && (
          <span>
            {chart.min === chart.max
              ? `${chart.min.toLocaleString("en-US")} で横ばい`
              : `${chart.min.toLocaleString("en-US")} 〜 ${chart.max.toLocaleString("en-US")}`}
          </span>
        )}
        <span>{to}</span>
      </div>
    </section>
  );
}

/** サインアップ数の管理画面。props だけで描く */
export default function AdminStatsPage(props: AdminStatsPageProps) {
  const { rows, charts, from, to, configError } = props;
  return (
    <div className="py-8 px-6 max-w-5xl mx-auto">
      <AdminNav crumbs={[{ href: "/admin", label: "Admin" }]} />
      <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
        <h1 className="text-3xl font-bold">Signups</h1>
        <StatsRefreshButton />
      </div>

      {configError && (
        <p className="mb-4 p-3 rounded bg-red-50 text-red-700 text-sm">設定エラー: {configError}</p>
      )}

      <h2 className="text-lg font-semibold mb-2">最新の記録</h2>
      <p className="text-sm text-gray-500 mb-2">
        記録済みのスナップショットのうち、サービスごとに一番新しい行です。今の値を見たいときは
        「今すぐ記録」を押してください。
      </p>
      <div className="overflow-x-auto mb-10">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b text-left text-gray-500">
              <th className="py-2 pr-4 font-medium">service</th>
              <th className="py-2 pr-4 font-medium text-right">total</th>
              <th className="py-2 pr-4 font-medium text-right">new_7d</th>
              <th className="py-2 pr-4 font-medium text-right">new_30d</th>
              <th className="py-2 font-medium">記録時刻 (JST)</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="py-4 text-center text-gray-400">
                  STATS_SOURCES にサービスがありません
                </td>
              </tr>
            )}
            {rows.map((row) => (
              <tr key={row.service} className="border-b align-top">
                <td className="py-2 pr-4">
                  {row.url ? (
                    <a href={row.url} className="text-blue-700 hover:underline" target="_blank" rel="noopener noreferrer">
                      {row.service}
                    </a>
                  ) : (
                    row.service
                  )}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums">{row.total}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{row.new7d}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{row.new30d}</td>
                <td className="py-2 tabular-nums whitespace-nowrap">{row.takenAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="text-lg font-semibold mb-2">総数の推移 (直近 30 日)</h2>
      <p className="text-sm text-gray-500 mb-4">
        スナップショットは毎日 UTC 0 時 (JST 9 時) の Cron と「今すぐ記録」で取ります。
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {charts.map((chart) => (
          <TotalChart key={chart.service} chart={chart} from={from} to={to} />
        ))}
      </div>
    </div>
  );
}
