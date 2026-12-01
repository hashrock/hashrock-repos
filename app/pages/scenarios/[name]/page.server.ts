import { defineHandler, defineHead, type InferProps } from 'void'
import { hasAccessSession } from '../../../lib/access'
import { listRepos } from '../../../lib/db'
import { findScenario } from '../../../scenarios'
import { seedsToTopPageProps } from '../../../scenarios/render'
import { isScope, scopePrefix } from '../../../scenarios/scope'

export type Props = InferProps<typeof loader>

/** props 直描画のページ。DB 種まきのシナリオでは撒いた scope の分だけを描く */
export const loader = defineHandler(async (c) => {
  const scenario = findScenario(c.req.param('name') ?? '')
  if (!scenario) {
    return c.notFound()
  }

  if (scenario.kind === 'props') {
    const signedIn = hasAccessSession(c.req.header('cookie'))
    return { view: 'top' as const, props: seedsToTopPageProps(scenario.seeds(), signedIn) }
  }

  const scope = c.req.query('scope')
  if (!scenario.showsScopedList || !isScope(scope)) {
    return c.notFound()
  }
  const prefix = scopePrefix(scope)
  const repos = (
    await listRepos(c.env.DB, { includePrivate: true, includeHidden: true, includeArchived: true })
  ).filter((r) => r.fullName.startsWith(prefix))
  return { view: 'admin-repos' as const, repos }
})

export const head = defineHead<Props>((_c, props) => ({
  title: props.view === 'top' ? 'hashrock repos' : 'Repositories',
}))
