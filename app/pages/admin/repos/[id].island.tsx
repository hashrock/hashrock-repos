import RepoEditor from '../../../islands/repo-editor' with { island: 'load' }
import AdminNav from '../../../components/admin-nav'
import type { Props } from './[id].server'

export default function AdminRepoPage({ repo }: Props) {
  return (
    <div className="py-8 px-6 max-w-3xl mx-auto">
      <AdminNav
        crumbs={[
          { href: '/admin', label: 'Admin' },
          { href: '/admin/repos', label: 'Repositories' },
        ]}
      />
      <RepoEditor repo={repo} />
    </div>
  )
}
