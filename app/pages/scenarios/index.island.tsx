import type { Props } from './index.server'

/** /__scenarios — シナリオ一覧 (名前・説明・リンク) */
export default function ScenarioList({ seeding, scenarios }: Props) {
  return (
    <div className="py-8 px-6 max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">UI test scenarios</h1>
      <p className="text-sm text-gray-600 mb-6">
        リンクを開くとその状態の画面へ移動します。末尾に <code>?format=json</code> を付けると
        移動せずに URL や props を JSON で返します。
      </p>
      <ul className="space-y-3">
        {scenarios.map((s) => {
          const disabled = s.kind === 'db' && !seeding
          return (
            <li key={s.name} className={`p-4 border rounded ${disabled ? 'opacity-60' : ''}`}>
              <div className="flex items-center gap-2 flex-wrap">
                <a href={`/__scenarios/${s.name}`} className="font-semibold text-blue-600 hover:underline">
                  {s.name}
                </a>
                <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
                  {s.kind === 'props' ? 'props 直描画' : 'DB に撒く'}
                </span>
                {s.kind === 'db' && (
                  <span className="text-xs px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">admin</span>
                )}
                <a href={`/__scenarios/${s.name}?format=json`} className="text-xs text-gray-400 hover:underline">
                  json
                </a>
              </div>
              <p className="text-sm text-gray-600 mt-1">{s.description}</p>
              {disabled && (
                <p className="text-xs text-red-600 mt-1">
                  無効: DB に書くため SCENARIOS_ENABLED=1 (または vite dev) が要ります
                </p>
              )}
            </li>
          )
        })}
      </ul>
      <p className="text-xs text-gray-500 mt-6">
        admin 付きのシナリオは /admin 配下へ移動するため Cloudflare Access のログインが要ります
        (ローカル開発では保護が無いのでそのまま開けます)。撒いた行は
        <code> DELETE /__scenarios/scopes/:scope </code>で消せます。
      </p>
      <p className="mt-6">
        <a href="/" className="text-xs text-gray-400 hover:text-gray-600">
          ← Projects
        </a>
      </p>
    </div>
  )
}
