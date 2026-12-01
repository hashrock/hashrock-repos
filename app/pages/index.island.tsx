import TopPage from '../components/top-page'
import RepoFilter from '../islands/repo-filter' with { island: 'load' }
import type { Props } from './index.server'

export default function Index(props: Props) {
  return <TopPage {...props} RepoFilter={RepoFilter} />
}
