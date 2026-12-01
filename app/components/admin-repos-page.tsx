import type SyncButtonIsland from "../islands/sync-button";
import type RepoListIsland from "../islands/repo-list";
import AdminNav from "./admin-nav";
import type { AdminRepo } from "../lib/repo";

/**
 * 管理画面の一覧。props だけで描けるので、本番のページと UI テスト用
 * シナリオ (撒いた分だけを見せるページ) の両方から使う。
 * 島はページファイルでしか宣言できない (Void の制約) ので、ページから受け取る。
 */
export default function AdminReposPage({
  repos,
  SyncButton,
  RepoList,
}: {
  repos: AdminRepo[];
  SyncButton: typeof SyncButtonIsland;
  RepoList: typeof RepoListIsland;
}) {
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
