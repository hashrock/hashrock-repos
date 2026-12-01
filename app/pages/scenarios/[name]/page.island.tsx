// 本番と同じページ部品で描く。島はそれぞれのページファイルで宣言済み
import TopPage from '../../index.island'
import AdminReposPage from '../../admin/repos/index.island'
import type { Props } from './page.server'

export default function ScenarioPage(props: Props) {
  return props.view === 'top' ? <TopPage {...props.props} /> : <AdminReposPage repos={props.repos} />
}
