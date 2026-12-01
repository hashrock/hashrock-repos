import AdminNav from '../../components/admin-nav'

export default function AdminIndex() {
  return (
    <div className="py-8 px-6 max-w-4xl mx-auto">
      <AdminNav />
      <h1 className="text-3xl font-bold mb-6">Admin</h1>
      <div className="grid gap-4">
        <a href="/admin/repos" className="block p-4 border rounded hover:bg-gray-50 transition-colors">
          <h2 className="text-xl font-semibold mb-2">Repositories</h2>
          <p className="text-gray-600">リポジトリの管理・同期・タグ編集</p>
        </a>
        <a href="/admin/stats" className="block p-4 border rounded hover:bg-gray-50 transition-colors">
          <h2 className="text-xl font-semibold mb-2">Signups</h2>
          <p className="text-gray-600">各サービスのサインアップ数と直近 30 日の推移</p>
        </a>
      </div>
    </div>
  )
}
