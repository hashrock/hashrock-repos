import AdminReposPage from '../../../components/admin-repos-page'
import TopPage from '../../../components/top-page'
import RepoFilter from '../../../islands/repo-filter' with { island: 'load' }
import RepoList from '../../../islands/repo-list' with { island: 'load' }
import SyncButton from '../../../islands/sync-button' with { island: 'load' }
import type { Props } from './page.server'

/** 本番と同じ部品で描く。島はこのページファイルで宣言しないと JS が載らない */
export default function ScenarioPage(props: Props) {
  return props.view === 'top' ? (
    <TopPage {...props.props} RepoFilter={RepoFilter} />
  ) : (
    <AdminReposPage repos={props.repos} SyncButton={SyncButton} RepoList={RepoList} />
  )
}
