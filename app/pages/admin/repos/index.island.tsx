import SyncButton from "../../../islands/sync-button" with { island: "load" };
import RepoList from "../../../islands/repo-list" with { island: "load" };
import AdminNav from "../../../components/admin-nav";
import type { AdminRepo } from "../../../lib/repo";

/**
 * 管理画面の一覧。props だけで描けるので、本番の route と UI テスト用
 * シナリオ (撒いた分だけを見せるページ) の両方から使う。
 */
export default function AdminReposPage({ repos }: { repos: AdminRepo[] }) {
  return (
    <div className="py-8 px-6 max-w-6xl mx-auto">
      <AdminNav crumbs={[{ href: "/admin", label: "Admin" }]} />
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">Repositories</h1>
        <SyncButton />
      </div>
      <RepoList repos={repos} />
    </div>
  );
}
