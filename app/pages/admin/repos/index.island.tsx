import AdminReposPage from '../../../components/admin-repos-page'
import RepoList from '../../../islands/repo-list' with { island: 'load' }
import SyncButton from '../../../islands/sync-button' with { island: 'load' }
import type { Props } from './index.server'

export default function AdminRepos({ repos }: Props) {
  return <AdminReposPage repos={repos} SyncButton={SyncButton} RepoList={RepoList} />
}
