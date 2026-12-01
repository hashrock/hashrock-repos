import { defineHandler, defineHead, type InferProps } from 'void'
import { listRepos } from '../../../lib/db'

export type Props = InferProps<typeof loader>

export const loader = defineHandler(async (c) => {
  const repos = await listRepos(c.env.DB, {
    includePrivate: true,
    includeHidden: true,
    includeArchived: true,
  })
  return { repos }
})

export const head = defineHead(() => ({ title: 'Repositories' }))
